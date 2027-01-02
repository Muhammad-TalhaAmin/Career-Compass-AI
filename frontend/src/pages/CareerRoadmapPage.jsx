import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import './CareerRoadmap.css'
import { apiRequest } from '../api/client'
import Icon from '../components/Icon'

function readProgress(role) {
  try {
    const saved = window.localStorage.getItem(`career-compass-roadmap:${role}`)
    const parsed = saved ? JSON.parse(saved) : []
    return new Set(Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [])
  } catch {
    return new Set()
  }
}

function RoadmapNode({ data }) {
  return (
    <article className={`roadmap-node roadmap-node-${data.type}${data.completed ? ' roadmap-node-completed' : ''}${data.selected ? ' roadmap-node-selected' : ''}`}>
      <Handle type="target" position={data.targetPosition} className="roadmap-handle" />
      <div className="roadmap-node-topline">
        <span className="roadmap-node-number">STAGE {data.number}</span>
        <span className="roadmap-node-kind">{data.type}</span>
      </div>
      <h3>{data.title}</h3>
      <p>{data.description}</p>
      <button
        className="roadmap-node-progress nodrag"
        type="button"
        aria-pressed={data.completed}
        onClick={(event) => {
          event.stopPropagation()
          data.onToggle(data.id)
        }}
      >
        <span aria-hidden="true">{data.completed ? '✓' : '○'}</span>
        {data.completed ? 'Completed' : 'Mark complete'}
      </button>
      <Handle type="source" position={data.sourcePosition} className="roadmap-handle" />
    </article>
  )
}

const nodeTypes = { roadmapStage: RoadmapNode }

function getNodePositions(stages) {
  return stages.map((stage, index) => {
    const row = Math.floor(index / 2)
    const isRight = index % 2 === 1
    const x = isRight ? 390 : 32
    const y = 44 + row * 222
    const previousRight = index > 0 && (index - 1) % 2 === 1
    const nextRight = (index + 1) % 2 === 1
    const targetPosition = index === 0
      ? (row > 0 ? Position.Top : Position.Left)
      : previousRight === isRight ? Position.Top : (previousRight ? Position.Right : Position.Left)
    const sourcePosition = index === stages.length - 1
      ? (row > 0 && isRight === false && index % 2 === 0 ? Position.Top : Position.Right)
      : nextRight === isRight ? Position.Bottom : (isRight ? Position.Left : Position.Right)

    return { stage, index, position: { x, y }, targetPosition, sourcePosition }
  })
}

function buildGraph(roadmap, completed, selectedId, onToggle) {
  const nodes = getNodePositions(roadmap.stages).map((item) => ({
    id: item.stage.id,
    type: 'roadmapStage',
    position: item.position,
    sourcePosition: item.sourcePosition,
    targetPosition: item.targetPosition,
    data: {
      ...item.stage,
      selected: selectedId === item.stage.id,
      completed: completed.has(item.stage.id),
      onToggle,
      sourcePosition: item.sourcePosition,
      targetPosition: item.targetPosition,
    },
  }))
  const edges = roadmap.stages.flatMap((stage) => stage.prerequisites.map((prerequisite) => ({
    id: `${prerequisite}-${stage.id}`,
    source: prerequisite,
    target: stage.id,
    type: 'smoothstep',
    animated: false,
    markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--accent)' },
    style: { stroke: 'var(--accent)', strokeWidth: 2 },
  })))
  return { nodes, edges }
}

function StageDetails({ stage, stages, sources, onToggle, completed }) {
  if (!stage) {
    return (
      <aside className="roadmap-detail-panel roadmap-detail-empty">
        <span className="roadmap-detail-icon" aria-hidden="true">✦</span>
        <h2>Select a stage</h2>
        <p>Choose a roadmap node to review its prerequisites, practice ideas, and cited source pages.</p>
      </aside>
    )
  }

  const prerequisites = stage.prerequisites
    .map((id) => stages.find((item) => item.id === id))
    .filter(Boolean)

  return (
    <aside className="roadmap-detail-panel" aria-live="polite">
      <div className="roadmap-detail-heading">
        <div>
          <p className="eyebrow">Stage {stage.number} · {stage.type}</p>
          <h2>{stage.title}</h2>
        </div>
        <button
          type="button"
          className={`roadmap-complete-button${completed ? ' is-complete' : ''}`}
          aria-pressed={completed}
          onClick={() => onToggle(stage.id)}
        >
          <span aria-hidden="true">{completed ? '✓' : '○'}</span>
          {completed ? 'Completed' : 'Mark complete'}
        </button>
      </div>
      <p className="roadmap-detail-description">{stage.description}</p>

      <section className="roadmap-detail-section">
        <h3>Learn this first</h3>
        {prerequisites.length ? (
          <ul className="roadmap-prerequisites">
            {prerequisites.map((item) => <li key={item.id}>{item.title}</li>)}
          </ul>
        ) : <p className="roadmap-detail-muted">No earlier roadmap stage is required.</p>}
      </section>

      {stage.project_suggestions.length > 0 && (
        <section className="roadmap-detail-section">
          <h3>Practice and portfolio ideas</h3>
          <ul className="roadmap-prerequisites">
            {stage.project_suggestions.map((project) => <li key={project}>{project}</li>)}
          </ul>
        </section>
      )}

      {stage.resource_urls.length > 0 && (
        <section className="roadmap-detail-section">
          <h3>Resources from the guide</h3>
          {stage.resource_urls.map((url) => (
            <a className="roadmap-resource-link" href={url} key={url} target="_blank" rel="noreferrer">
              {url} <span aria-hidden="true">↗</span>
            </a>
          ))}
        </section>
      )}

      {stage.source_ids.length > 0 && (
        <section className="roadmap-detail-section">
          <h3>Knowledge-base references</h3>
          <div className="roadmap-reference-chips">
            {stage.source_ids.map((id) => {
              const source = sources.find((item) => item.id === id)
              return source ? (
                <a href={source.source_url} target="_blank" rel="noreferrer" key={id}>
                  Page {source.page} <span aria-hidden="true">↗</span>
                </a>
              ) : null
            })}
          </div>
        </section>
      )}
    </aside>
  )
}

export default function CareerRoadmapPage() {
  const [roles, setRoles] = useState([])
  const [roleSource, setRoleSource] = useState(null)
  const [selectedRole, setSelectedRole] = useState('')
  const [roadmap, setRoadmap] = useState(null)
  const [completed, setCompleted] = useState(new Set())
  const [selectedStageId, setSelectedStageId] = useState('')
  const [rolesLoading, setRolesLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const requestRef = useRef(null)
  const flowInstanceRef = useRef(null)
  const toggleCompleted = useCallback((stageId) => {
    setSelectedStageId(stageId)
    const next = new Set(completed)
    if (next.has(stageId)) next.delete(stageId)
    else next.add(stageId)
    setCompleted(next)
    try {
      if (roadmap?.role) {
        window.localStorage.setItem(
          `career-compass-roadmap:${roadmap.role}`,
          JSON.stringify([...next]),
        )
      }
    } catch {
      setError('Progress could not be saved in this browser. You can still track it during this visit.')
    }
  }, [completed, roadmap])
  const flow = useMemo(
    () => roadmap ? buildGraph(roadmap, completed, selectedStageId, toggleCompleted) : { nodes: [], edges: [] },
    [roadmap, completed, selectedStageId, toggleCompleted],
  )

  async function loadRoles() {
    setRolesLoading(true)
    setError('')
    try {
      const result = await apiRequest('/roadmap/roles')
      setRoles(result.roles)
      setRoleSource(result.source)
      setSelectedRole((current) => current && result.roles.includes(current) ? current : result.roles[0] || '')
    } catch (loadError) {
      setError(loadError.message || 'Career roles could not be loaded from the knowledge base.')
    } finally {
      setRolesLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    apiRequest('/roadmap/roles', { signal: controller.signal })
      .then((result) => {
        setRoles(result.roles)
        setRoleSource(result.source)
        setSelectedRole((current) => current && result.roles.includes(current) ? current : result.roles[0] || '')
      })
      .catch((loadError) => {
        if (loadError.name !== 'AbortError') {
          setError(loadError.message || 'Career roles could not be loaded from the knowledge base.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setRolesLoading(false)
      })
    return () => {
      controller.abort()
      requestRef.current?.abort()
    }
  }, [])

  async function generateRoadmap(event) {
    event?.preventDefault()
    if (!selectedRole || generating) return
    requestRef.current?.abort()
    const controller = new AbortController()
    requestRef.current = controller
    setGenerating(true)
    setError('')
    try {
      const result = await apiRequest('/roadmap', {
        method: 'POST',
        body: { role: selectedRole },
        signal: controller.signal,
      })
      const savedProgress = readProgress(result.role)
      const validIds = new Set(result.stages.map((stage) => stage.id))
      const nextCompleted = new Set([...savedProgress].filter((id) => validIds.has(id)))
      setRoadmap(result)
      setCompleted(nextCompleted)
      setSelectedStageId(
        result.stages.find((stage) => !nextCompleted.has(stage.id))?.id || result.stages[0]?.id || '',
      )
    } catch (generationError) {
      if (generationError.name !== 'AbortError') {
        setError(generationError.message || 'The roadmap could not be generated. Please try again.')
      }
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null
        setGenerating(false)
      }
    }
  }

  const selectedStage = roadmap?.stages.find((stage) => stage.id === selectedStageId)
  const progressPercent = roadmap?.stages.length
    ? Math.round((completed.size / roadmap.stages.length) * 100)
    : 0

  return (
    <section className="roadmap-page" aria-label="Career roadmap generator">
      <header className="roadmap-hero">
        <div className="roadmap-hero-copy">
          <div className="roadmap-hero-icon"><Icon name="route" size={22} /></div>
          <p className="eyebrow">A learning path grounded in career research</p>
          <h1>Build your next career move, one stage at a time.</h1>
          <p className="roadmap-hero-description">
            Explore a connected, role-specific roadmap sourced from the CareerCompass technology careers guide.
            Work through foundations, practical skills, and portfolio evidence at your own pace.
          </p>
        </div>
        <form className="roadmap-picker" onSubmit={generateRoadmap}>
          <label htmlFor="roadmap-role">Choose a technology career</label>
          <select
            id="roadmap-role"
            value={selectedRole}
            onChange={(event) => setSelectedRole(event.target.value)}
            disabled={rolesLoading || !roles.length || generating}
          >
            {rolesLoading && <option value="">Loading documented roles…</option>}
            {!rolesLoading && !roles.length && <option value="">Roles unavailable</option>}
            {roles.map((role) => <option value={role} key={role}>{role}</option>)}
          </select>
          <button type="submit" className="roadmap-generate-button" disabled={!selectedRole || rolesLoading || generating}>
            {generating ? <><span className="roadmap-button-spinner" aria-hidden="true" /> Building roadmap…</> : <><span aria-hidden="true">✦</span> Generate roadmap</>}
          </button>
          {roleSource?.source_url && (
            <a href={roleSource.source_url} className="roadmap-source-link" target="_blank" rel="noreferrer">
              Roles sourced from {roleSource.title} <span aria-hidden="true">↗</span>
            </a>
          )}
        </form>
      </header>

      {error && (
        <div className="roadmap-error" role="alert">
          <span>{error}</span>
          {roles.length === 0 ? (
            <button type="button" className="roadmap-error-action" onClick={loadRoles}>Retry</button>
          ) : roadmap ? (
            <button type="button" className="roadmap-error-action" onClick={generateRoadmap}>Try again</button>
          ) : null}
        </div>
      )}

      {generating && (
        <div className="roadmap-loading" role="status">
          <span className="roadmap-loading-spinner" />
          <div><strong>Connecting the learning stages</strong><span>Retrieving role-specific skills, tools, projects, and references.</span></div>
        </div>
      )}

      {!roadmap && !generating && !rolesLoading && roles.length > 0 && (
        <div className="roadmap-empty">
          <span className="roadmap-empty-symbol" aria-hidden="true">✧</span>
          <h2>Your roadmap starts with a role.</h2>
          <p>Choose a career above to retrieve a learning sequence and source references from the knowledge base.</p>
        </div>
      )}

      {roadmap && (
        <div className="roadmap-results">
          <div className="roadmap-summary-card">
            <div className="roadmap-summary-copy">
              <p className="eyebrow">Your roadmap · {roadmap.role}</p>
              <h2>{roadmap.summary || `A staged path toward ${roadmap.role}`}</h2>
              <p>Suggested sequence, not a hiring guarantee. Tailor tools and expectations to current job descriptions in your region.</p>
            </div>
            <button
              type="button"
              className="roadmap-regenerate-button"
              onClick={generateRoadmap}
              disabled={generating}
            >
              <span aria-hidden="true">↻</span> Regenerate
            </button>
            <div className="roadmap-progress">
              <div className="roadmap-progress-copy">
                <span>Learning progress</span>
                <strong>{completed.size} of {roadmap.stages.length} stages · {progressPercent}%</strong>
              </div>
              <div className="roadmap-progress-track" role="progressbar" aria-valuenow={progressPercent} aria-valuemin={0} aria-valuemax={100} aria-label="Roadmap completion">
                <span style={{ width: `${progressPercent}%` }} />
              </div>
            </div>
          </div>

          <div className="roadmap-workspace">
            <section className="roadmap-flow-panel" aria-label={`${roadmap.role} learning stages`}>
              <div className="roadmap-panel-heading">
                <div className="section-title-group">
                  <span className="section-icon"><Icon name="route" /></span>
                  <div>
                    <p className="eyebrow">Interactive learning map</p>
                    <h2>Follow the connections</h2>
                  </div>
                </div>
                <button
                  type="button"
                  className="roadmap-reset-view"
                  onClick={() => flowInstanceRef.current?.fitView({ padding: 0.18, duration: 250 })}
                >
                  Reset view
                </button>
              </div>
              <div className="roadmap-flow-canvas">
                <ReactFlow
                  nodes={flow.nodes}
                  edges={flow.edges}
                  nodeTypes={nodeTypes}
                  fitView
                  fitViewOptions={{ padding: 0.16, maxZoom: 0.9 }}
                  minZoom={0.25}
                  maxZoom={1.5}
                  nodesDraggable={false}
                  nodesConnectable={false}
                  elementsSelectable
                  onInit={(instance) => { flowInstanceRef.current = instance }}
                  onNodeClick={(_event, node) => setSelectedStageId(node.id)}
                >
                  <Background color="var(--border-strong)" gap={22} size={1} />
                  <Controls showInteractive={false} />
                  <MiniMap
                    pannable
                    zoomable
                    nodeColor={(node) => node.data.completed ? '#2aa77a' : 'var(--accent)'}
                    maskColor="rgba(20, 20, 35, 0.08)"
                  />
                </ReactFlow>
              </div>
              <div className="roadmap-legend" aria-label="Stage categories">
                {['foundation', 'skill', 'tool', 'project', 'milestone'].map((type) => (
                  <span key={type}><i className={`roadmap-legend-dot roadmap-legend-${type}`} />{type}</span>
                ))}
                <span><i className="roadmap-legend-dot roadmap-legend-done" />completed</span>
              </div>
            </section>
            <StageDetails
              stage={selectedStage}
              stages={roadmap.stages}
              sources={roadmap.sources}
              completed={completed.has(selectedStageId)}
              onToggle={toggleCompleted}
            />
          </div>

          {roadmap.learning_resources.length > 0 && (
            <section className="roadmap-resources-card">
              <div>
                <p className="eyebrow">Retrieved from the guide</p>
                <h2>Learning resources</h2>
                <p>These links appear in the retrieved knowledge-base passages.</p>
              </div>
              <div className="roadmap-resources-list">
                {roadmap.learning_resources.map((resource) => (
                  <a key={resource.url} href={resource.url} target="_blank" rel="noreferrer">
                    <span>{resource.title}</span><span aria-hidden="true">↗</span>
                  </a>
                ))}
              </div>
            </section>
          )}

          <details className="roadmap-sources-card">
            <summary>
              <span>Knowledge-base references</span>
              <span className="roadmap-source-count">{roadmap.sources.length} retrieved pages</span>
            </summary>
            <div className="roadmap-sources-list">
              {roadmap.sources.map((source) => (
                <article key={source.id}>
                  <span className="roadmap-source-number">{source.id}</span>
                  <div>
                    <h3>{source.title} · page {source.page}</h3>
                    <p>{source.snippet}</p>
                    {source.source_url && <a href={source.source_url} target="_blank" rel="noreferrer">Open source PDF ↗</a>}
                  </div>
                </article>
              ))}
            </div>
          </details>
        </div>
      )}
    </section>
  )
}
