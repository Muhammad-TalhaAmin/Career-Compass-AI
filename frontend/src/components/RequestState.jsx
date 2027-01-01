export default function RequestState({ loading, error, retry, empty, children }) {
  if (loading) {
    return (
      <div className="request-state" role="status" aria-live="polite">
        <span className="spinner" aria-hidden="true" />
        <span>Loading live data…</span>
        <div className="skeleton-line" />
        <div className="skeleton-line skeleton-line-short" />
      </div>
    )
  }

  if (error && empty) {
    return <div className="empty-state">{empty}</div>
  }

  if (error) {
    return (
      <div className="request-state error-state" role="alert">
        <p>{error.message || 'We could not load this data right now.'}</p>
        <button className="button button-secondary" type="button" onClick={retry}>
          Retry
        </button>
      </div>
    )
  }

  if (empty) return <div className="empty-state">{empty}</div>
  return children
}
