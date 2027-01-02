import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useFilters } from '../context/filters'
import useApi from '../hooks/useApi'
import Icon from './Icon'
import RequestState from './RequestState'

const filterFields = [
  { key: 'country', label: 'Country', allLabel: 'All countries' },
  { key: 'job_role', label: 'Job role', allLabel: 'All job roles' },
  { key: 'experience_level', label: 'Experience level', allLabel: 'All experience levels' },
  { key: 'year', label: 'Year', allLabel: 'All years' },
]

function FilterBar() {
  const { filters, setFilters, data, loading, error, retry } = useFilters()

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }))
  }

  return (
    <section className="filter-bar" aria-label="Dataset filters">
      <div className="filter-heading">
        <div className="section-title-group">
          <span className="section-icon"><Icon name="filter" /></span>
          <div>
            <p className="eyebrow">Refine your view</p>
            <h2>Global filters</h2>
          </div>
        </div>
        {Object.values(filters).some(Boolean) && (
          <button
            type="button"
            className="text-button"
            onClick={() => setFilters({ country: '', job_role: '', experience_level: '', year: '' })}
          >
            Clear all
          </button>
        )}
      </div>
      <RequestState loading={loading} error={error} retry={retry}>
        <div className="filter-controls">
          {filterFields.map(({ key, label, allLabel }) => (
            <label className="field" key={key}>
              <span>{label}</span>
              <select value={filters[key]} onChange={(event) => updateFilter(key, event.target.value)}>
                <option value="">{allLabel}</option>
                {(data?.[key] || []).map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </RequestState>
    </section>
  )
}

function getInitialTheme() {
  try {
    const savedTheme = window.localStorage.getItem('career-compass-theme')
    if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme
  } catch {
    // Continue with the system preference when browser storage is unavailable.
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export default function AppLayout() {
  const [theme, setTheme] = useState(getInitialTheme)
  const location = useLocation()
  const isAssistant = location.pathname === '/assistant'
  const pageTitle = {
    '/': 'Overview',
    '/explore': 'Explore Data',
    '/assistant': 'AI Career Assistant',
    '/predict': 'Salary predictor',
    '/roadmap': 'Career roadmap',
  }[location.pathname] || 'Overview'
  const pageIcon = {
    '/': 'dashboard',
    '/explore': 'database',
    '/assistant': 'sparkles',
    '/predict': 'chart',
    '/roadmap': 'route',
  }[location.pathname] || 'dashboard'
  const pageIntro = {
    '/': 'Explore salary patterns across the job dataset used to train the model.',
    '/explore': 'Browse and compare observed AI job records from the training dataset.',
    '/predict': 'Estimate salary with the same model trained on the dashboard dataset.',
    '/roadmap': 'Build a practical learning path grounded in the technology careers knowledge base.',
  }[location.pathname] || 'Explore compensation patterns in the training dataset.'
  const health = useApi('/health')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      window.localStorage.setItem('career-compass-theme', theme)
    } catch {
      // The selected theme remains active for the current session.
    }
  }, [theme])

  return (
    <div className={`app-shell${isAssistant ? ' chat-shell' : ''}`}>
      <aside className="sidebar">
        <NavLink className="brand" to="/" aria-label="CareerCompass AI home">
          <span className="brand-mark">
            <img className="brand-logo" src="/favicon.svg" alt="" />
          </span>
          <span>CareerCompass<span className="brand-ai"> AI</span></span>
        </NavLink>
        <p className="nav-label">Workspace</p>
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <Icon className="nav-icon" name="dashboard" />Overview
          </NavLink>
          <NavLink to="/explore" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <Icon className="nav-icon" name="database" />Explore data
          </NavLink>
          <NavLink to="/assistant" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <Icon className="nav-icon" name="sparkles" />Career assistant
          </NavLink>
          <NavLink to="/predict" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <Icon className="nav-icon" name="chart" />Predict salary
          </NavLink>
          <NavLink to="/roadmap" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <Icon className="nav-icon" name="route" />Career roadmap
          </NavLink>
        </nav>
        <div className="sidebar-foot">
          <span className={`status-dot${health.error ? ' status-dot-offline' : ''}`} />
          <span>{health.loading ? 'Checking API connection' : health.error ? 'API unavailable' : 'Live API connection'}</span>
        </div>
      </aside>

      <main className={`main-area${isAssistant ? ' chat-mode' : ''}`}>
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> {pageTitle}</div>
          <button
            className="theme-toggle"
            type="button"
            onClick={() => setTheme((current) => current === 'light' ? 'dark' : 'light')}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            aria-pressed={theme === 'dark'}
          >
            <Icon name={theme === 'light' ? 'moon' : 'sun'} size={15} />
            <span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span>
          </button>
        </header>
        <div className={`page-content${isAssistant ? ' chat-content' : ''}`}>
          {!isAssistant && (
            <>
              <div className="page-heading">
                <div>
                  <p className="eyebrow">CareerCompass AI · Data intelligence</p>
                  <div className="page-title-line">
                    <span className="page-title-icon"><Icon name={pageIcon} size={19} /></span>
                    <h1>{pageTitle}</h1>
                  </div>
                  <p className="page-intro">{pageIntro}</p>
                </div>
                <div className="live-tag">
                  <span className={`status-dot${health.error ? ' status-dot-offline' : ''}`} />
                  {health.loading ? 'Checking API…' : health.error ? 'API unavailable' : 'Connected to API'}
                </div>
              </div>
              {location.pathname !== '/predict' && location.pathname !== '/roadmap' && <FilterBar />}
            </>
          )}
          <Outlet />
        </div>
        <footer className="page-footer">
          CareerCompass AI <span>·</span> Career data, made clearer. <span>·</span> Created by M. Talha Amin
        </footer>
      </main>
    </div>
  )
}
