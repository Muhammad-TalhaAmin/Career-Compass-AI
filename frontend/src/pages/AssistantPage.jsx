import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ApiError, apiRequest } from '../api/client'
import Icon from '../components/Icon'

const DataChart = lazy(() => import('../components/AssistantDataChart'))

const suggestions = [
  'Which country pays the most?',
  'What is the average salary of NLP Engineers in Germany?',
  'Which skills will matter most by 2032?',
  'How is AI changing jobs?',
]

function friendlyError(error) {
  if (error instanceof ApiError && error.status === 503) {
    return 'The knowledge service is not ready right now. Please try again in a moment.'
  }
  if (error instanceof ApiError && error.status === 422) {
    return 'Please enter a question between 3 and 500 characters.'
  }
  if (!error.status) {
    return 'CareerCompass could not reach the API. Check that the FastAPI server is running, then retry.'
  }
  return error.message || 'We could not get an answer right now. Please try again.'
}

function AnswerText({ text, sources, messageId }) {
  function renderTokens(line, lineIndex) {
    const tokens = line.split(/(\*\*[^*]+\*\*|\[\d+\])/g).filter(Boolean)
    return tokens.map((token, tokenIndex) => {
      const key = `${lineIndex}-${tokenIndex}`
      const citation = token.match(/^\[(\d+)\]$/)
      if (citation) {
        const source = sources.find((item) => String(item.id) === citation[1])
        if (!source) return token
        return (
          <button
            className="citation-badge"
            type="button"
            key={key}
            aria-label={`Jump to source ${citation[1]}`}
            onClick={() => {
              const card = document.getElementById(`source-${messageId}-${citation[1]}`)
              card?.scrollIntoView({ behavior: 'smooth', block: 'center' })
              card?.classList.add('source-highlight')
              window.setTimeout(() => card?.classList.remove('source-highlight'), 1800)
            }}
          >
            {citation[1]}
          </button>
        )
      }
      if (token.startsWith('**') && token.endsWith('**')) {
        return <strong key={key}>{token.slice(2, -2)}</strong>
      }
      return token
    })
  }

  return (
    <div className="answer-text">
      {text.split('\n').map((line, index) => {
        const bullet = line.match(/^\s*[-*]\s+(.*)$/)
        if (!line.trim()) return <div className="answer-spacer" key={index} />
        if (bullet) {
          return (
            <div className="answer-bullet" key={index}>
              <span aria-hidden="true">•</span>
              <span>{renderTokens(bullet[1], index)}</span>
            </div>
          )
        }
        return <p key={index}>{renderTokens(line, index)}</p>
      })}
    </div>
  )
}

function Sources({ items, messageId }) {
  if (!items.length) return null
  return (
    <details className="sources-details">
      <summary>Sources <span className="source-count">{items.length}</span></summary>
      <div className="sources-list">
        {items.map((source) => (
          <article
            className="source-card"
            id={`source-${messageId}-${source.id}`}
            key={`${messageId}-${source.id}`}
          >
            <span className="source-number">{source.id}</span>
            <div className="source-content">
              <h3>{source.title || 'Reference source'}</h3>
              {source.page !== null && source.page !== undefined && (
                <p className="source-page">Page {source.page}</p>
              )}
              {source.snippet && <p className="source-snippet">{source.snippet}</p>}
              {source.source_url?.startsWith('http') && (
                <a href={source.source_url} target="_blank" rel="noreferrer">
                  Open source <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </details>
  )
}

function AssistantMessage({ message, onCopy, copied }) {
  const sources = message.sources || []
  return (
    <article className="message-row assistant-row">
      <div className="assistant-avatar" aria-hidden="true">C</div>
      <div className="message-column">
        <div className="message-meta">
          <span>CareerCompass</span>
          <span className={`route-badge ${message.route === 'analytics' ? 'dataset-badge' : 'documents-badge'}`}>
            {message.route === 'analytics' ? 'Dataset' : 'Documents'}
          </span>
        </div>
        <div className="message-bubble assistant-bubble">
          <AnswerText text={message.content} sources={sources} messageId={message.id} />
          {message.data && (
            <Suspense fallback={<div className="assistant-chart-loading" role="status">Preparing chart…</div>}>
              <DataChart data={message.data} />
            </Suspense>
          )}
        </div>
        <Sources items={sources} messageId={message.id} />
        <button className="copy-answer" type="button" onClick={() => onCopy(message, 'response')}>
          {copied ? 'Response copied' : 'Copy response'}
        </button>
      </div>
    </article>
  )
}

export default function AssistantPage() {
  const [messages, setMessages] = useState([])
  const [question, setQuestion] = useState('')
  const [sending, setSending] = useState(false)
  const [failedQuestion, setFailedQuestion] = useState('')
  const [requestError, setRequestError] = useState('')
  const [copiedId, setCopiedId] = useState(null)
  const activeRequest = useRef(null)
  const requestId = useRef(0)
  const transcriptRef = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    transcriptRef.current?.scrollTo({
      top: transcriptRef.current.scrollHeight,
      behavior: 'smooth',
    })
  }, [messages, sending, requestError])

  useEffect(() => () => activeRequest.current?.abort(), [])

  async function submitQuestion(rawQuestion, appendUser = true) {
    const trimmed = rawQuestion.trim()
    if (sending || trimmed.length < 3 || trimmed.length > 500) return

    activeRequest.current?.abort()
    const currentRequest = ++requestId.current
    const controller = new AbortController()
    activeRequest.current = controller
    setSending(true)
    setRequestError('')
    setFailedQuestion(trimmed)
    setQuestion('')
    if (appendUser) {
      setMessages((current) => [...current, {
        id: `user-${currentRequest}`,
        role: 'user',
        content: trimmed,
      }])
    }

    try {
      const result = await apiRequest('/chat', {
        method: 'POST',
        body: { question: trimmed },
        signal: controller.signal,
      })
      if (requestId.current !== currentRequest) return
      setMessages((current) => [...current, {
        id: `assistant-${currentRequest}`,
        role: 'assistant',
        content: result.answer,
        route: result.route,
        sources: result.sources || [],
        data: result.data || null,
      }])
      setFailedQuestion('')
    } catch (error) {
      if (error.name !== 'AbortError' && requestId.current === currentRequest) {
        setRequestError(friendlyError(error))
      }
    } finally {
      if (requestId.current === currentRequest) {
        activeRequest.current = null
        setSending(false)
      }
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    submitQuestion(question)
  }

  function handleInputKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      if (!sending && question.trim().length >= 3 && question.trim().length <= 500) {
        submitQuestion(question)
      }
    }
  }

  function clearChat() {
    requestId.current += 1
    activeRequest.current?.abort()
    activeRequest.current = null
    setMessages([])
    setQuestion('')
    setSending(false)
    setFailedQuestion('')
    setRequestError('')
    setCopiedId(null)
    textareaRef.current?.focus()
  }

  async function copyMessage(message, contentType) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard access is unavailable.')
      await navigator.clipboard.writeText(message.content)
      setCopiedId(message.id)
      window.setTimeout(() => setCopiedId((current) => current === message.id ? null : current), 1600)
    } catch {
      setRequestError(`The ${contentType} could not be copied. Check your browser clipboard permissions.`)
    }
  }

  const normalizedLength = question.trim().length
  const invalidLength = normalizedLength > 0 && normalizedLength < 3

  return (
    <section className="assistant-page" aria-label="AI Career Assistant">
      <div className="assistant-header">
        <div className="assistant-heading">
          <div className="assistant-heading-icon"><Icon name="sparkles" size={20} /></div>
          <div>
            <h1>AI Career Assistant</h1>
            <p>Grounded career insights, shaped around your next move.</p>
          </div>
        </div>
        <button className="clear-chat-button" type="button" onClick={clearChat} disabled={!messages.length && !sending}>
          <span aria-hidden="true">⌫</span> Clear chat
        </button>
      </div>

      <div className="chat-transcript" ref={transcriptRef} aria-live="polite" aria-relevant="additions text">
        {!messages.length && !sending && (
          <div className="welcome-panel">
            <div className="welcome-sparkle" aria-hidden="true">✦</div>
            <p className="eyebrow">Your career research companion</p>
            <h2>A clearer career path starts here.</h2>
            <p className="welcome-copy">
              Ask about salaries, in-demand skills, or your next opportunity. Get thoughtful answers grounded in real job data and trusted research.
            </p>
            <div className="suggestion-grid">
              {suggestions.map((suggestion) => (
                <button
                  type="button"
                  className="suggestion-chip"
                  key={suggestion}
                  onClick={() => submitQuestion(suggestion)}
                >
                  <span>{suggestion}</span><span aria-hidden="true">↗</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => message.role === 'user' ? (
          <article className="message-row user-row" key={message.id}>
            <div className="user-message-column">
              <div className="message-bubble user-bubble">{message.content}</div>
              <button
                className="copy-answer copy-prompt-button"
                type="button"
                onClick={() => copyMessage(message, 'prompt')}
                aria-label={copiedId === message.id ? 'Prompt copied to clipboard' : 'Copy prompt to clipboard'}
              >
                {copiedId === message.id ? 'Prompt copied' : 'Copy prompt'}
              </button>
            </div>
          </article>
        ) : (
          <AssistantMessage
            key={message.id}
            message={message}
            onCopy={copyMessage}
            copied={copiedId === message.id}
          />
        ))}

        {requestError && (
          <div className="chat-error" role="alert">
            <p>{requestError}</p>
            {failedQuestion && (
              <button
                className="button button-secondary"
                type="button"
                disabled={sending}
                onClick={() => submitQuestion(failedQuestion, false)}
              >
                Retry
              </button>
            )}
          </div>
        )}

        {sending && (
          <div className="message-row assistant-row" role="status" aria-label="Assistant is thinking">
            <div className="assistant-avatar" aria-hidden="true">C</div>
            <div className="typing-indicator"><span /><span /><span /></div>
          </div>
        )}
        <div className="transcript-end" />
      </div>

      <form className="chat-composer" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="assistant-question">Your question</label>
        <textarea
          ref={textareaRef}
          id="assistant-question"
          rows="1"
          maxLength="500"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={handleInputKeyDown}
          placeholder="Ask a career or salary question…"
          disabled={sending}
        />
        <div className="composer-footer">
          <span className={invalidLength ? 'character-count invalid-count' : 'character-count'}>
            {invalidLength ? 'Enter at least 3 characters · ' : 'Enter to send · Shift+Enter for a new line · '}
            {question.length}/500
          </span>
          <button
            className="send-button"
            type="submit"
            disabled={sending || normalizedLength < 3 || normalizedLength > 500}
            aria-label={sending ? 'Sending message' : 'Send message'}
            title={sending ? 'Sending message' : 'Send message'}
          >
            {sending ? (
              <span className="send-button-spinner" aria-hidden="true" />
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M12 19V5M6 11l6-6 6 6" />
              </svg>
            )}
          </button>
        </div>
      </form>
    </section>
  )
}
