import { useEffect, useState } from 'react'
import RequestState from '../components/RequestState'
import { useFilters } from '../context/filters'
import useApi from '../hooks/useApi'
import Icon from '../components/Icon'

const columns = [
  { key: 'year', label: 'Year' },
  { key: 'country', label: 'Country' },
  { key: 'job_role', label: 'Job role' },
  { key: 'ai_specialization', label: 'AI specialization' },
  { key: 'experience_level', label: 'Experience' },
  { key: 'experience_years', label: 'Years' },
  { key: 'salary_usd', label: 'Salary (USD)' },
]

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

export default function ExplorePage() {
  const { filters } = useFilters()
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [pageState, setPageState] = useState({ page: 1, queryKey: '' })
  const [sort, setSort] = useState({ by: 'salary_usd', order: 'desc' })

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(search.trim()), 400)
    return () => window.clearTimeout(timeout)
  }, [search])

  const queryKey = JSON.stringify({ filters, debouncedSearch, sort })
  const page = pageState.queryKey === queryKey ? pageState.page : 1

  function changePage(nextPage) {
    setPageState({ page: nextPage, queryKey })
  }

  const records = useApi('/records', {
    params: {
      ...filters,
      page,
      page_size: 25,
      sort_by: sort.by,
      order: sort.order,
      search: debouncedSearch,
    },
  })

  function sortBy(key) {
    setSort((current) => ({
      by: key,
      order: current.by === key && current.order === 'desc' ? 'asc' : 'desc',
    }))
  }

  const totalPages = records.data ? Math.max(1, Math.ceil(records.data.total / records.data.page_size)) : 1

  return (
    <section className="page-section">
      <div className="panel table-panel">
        <div className="table-toolbar">
          <div>
            <div className="section-title-group">
              <span className="section-icon"><Icon name="table" /></span>
              <div>
                <p className="eyebrow">Dataset browser</p>
                <h2>AI job records</h2>
              </div>
            </div>
            <p className="table-summary">
              {records.loading ? 'Loading matching records…' : `${(records.data?.total || 0).toLocaleString('en-US')} matching rows`}
              {records.data?.total > 0 && ` · Page ${records.data.page.toLocaleString('en-US')} of ${totalPages.toLocaleString('en-US')}`}
            </p>
          </div>
          <label className="search-field">
            <span className="sr-only">Search records</span>
            <Icon className="search-icon" name="search" size={16} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search roles, countries…"
            />
          </label>
        </div>
        <RequestState
          loading={records.loading}
          error={records.error}
          retry={records.retry}
          empty={records.data?.items?.length === 0 ? 'No records found. Try a different search or filter.' : null}
        >
          {records.data && records.data.items.length > 0 && (
            <>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      {columns.map(({ key, label }) => (
                        <th key={key} aria-sort={sort.by === key ? (sort.order === 'asc' ? 'ascending' : 'descending') : 'none'}>
                          <button type="button" className="sort-button" onClick={() => sortBy(key)}>
                            {label}<span aria-hidden="true">{sort.by === key ? (sort.order === 'asc' ? ' ↑' : ' ↓') : ' ↕'}</span>
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {records.data.items.map((row) => (
                      <tr key={row.id}>
                        <td>{row.year}</td>
                        <td>{row.country}</td>
                        <td className="table-role">{row.job_role}</td>
                        <td>{row.ai_specialization}</td>
                        <td><span className="level-chip">{row.experience_level}</span></td>
                        <td>{row.experience_years}</td>
                        <td className="salary-cell">{currency.format(row.salary_usd)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="pagination">
                <span>Showing {((page - 1) * records.data.page_size + 1).toLocaleString('en-US')}–{Math.min(page * records.data.page_size, records.data.total).toLocaleString('en-US')} of {records.data.total.toLocaleString('en-US')}</span>
                <div className="pagination-actions">
                  <button type="button" className="button button-secondary" disabled={page <= 1} onClick={() => changePage(page - 1)}>Previous</button>
                  <span className="page-count">{page} / {totalPages}</span>
                  <button type="button" className="button button-secondary" disabled={page >= totalPages} onClick={() => changePage(page + 1)}>Next</button>
                </div>
              </div>
            </>
          )}
        </RequestState>
      </div>
    </section>
  )
}
