import { lazy, Suspense } from 'react'
import { useFilters } from '../context/filters'
import useApi from '../hooks/useApi'
import Icon from '../components/Icon'
import RequestState from '../components/RequestState'

const SalaryChart = lazy(() => import('../components/SalaryChart'))
const DatasetCharts = lazy(() => import('../components/DatasetCharts'))

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

function KpiCard({ label, value, detail, icon }) {
  return (
    <article className="kpi-card">
      <div className="kpi-top">
        <span>{label}</span>
        <span className="kpi-icon"><Icon name={icon} size={16} /></span>
      </div>
      <strong>{value}</strong>
      <p>{detail}</p>
    </article>
  )
}

function OverviewContent({ stats, visualizations }) {
  return (
    <>
      <div className="kpi-grid">
        <KpiCard label="Total records" value={stats.total_records.toLocaleString('en-US')} detail="Matching dataset entries" icon="records" />
        <KpiCard label="Average salary" value={currency.format(stats.avg_salary)} detail="Across selected records" icon="salary" />
        <KpiCard label="Median salary" value={currency.format(stats.median_salary)} detail="Middle salary value" icon="median" />
        <KpiCard label="Top-paying country" value={stats.top_country} detail="Highest average salary" icon="globe" />
        <KpiCard label="Top-paying role" value={stats.top_role} detail="Highest average salary" icon="briefcase" />
      </div>
      <Suspense fallback={<div className="chart-loading" role="status">Preparing charts…</div>}>
        <div className="chart-grid overview-charts">
          <SalaryChart title="Average salary by country" data={stats.salary_by_country} />
          <SalaryChart title="Average salary by experience" data={stats.salary_by_experience_level} />
        </div>
        <DatasetCharts {...visualizations} />
      </Suspense>
      <section className="insight-banner">
        <div className="insight-symbol"><Icon name="lightbulb" /></div>
        <div>
          <p className="eyebrow">Key findings</p>
          <h2>{stats.top_country} leads average compensation, while {stats.top_role} is the highest-paying role.</h2>
          <p>These findings reflect the current filter selection and are calculated from the live dataset.</p>
        </div>
      </section>
    </>
  )
}

export default function OverviewPage() {
  const { filters } = useFilters()
  const stats = useApi('/stats', { params: filters })
  const distribution = useApi('/stats/distribution', { params: { ...filters, bins: 18 } })
  const roles = useApi('/stats/group', { params: { ...filters, by: 'job_role' } })
  const scatter = useApi('/stats/scatter', { params: filters })
  const boxplot = useApi('/stats/boxplot', { params: { ...filters, by: 'experience_level' } })
  const correlations = useApi('/stats/correlation', { params: filters })
  const modelInfo = useApi('/model-info')
  const visualizations = { distribution, roles, scatter, boxplot, correlations, modelInfo }

  return (
    <section className="page-section" aria-label="Overview analytics">
      <RequestState
        loading={stats.loading}
        error={stats.error}
        retry={stats.retry}
        empty={stats.error?.status === 404
          ? 'No records match these filters. Try clearing or adjusting your selections.'
          : null}
      >
        {stats.data && <OverviewContent stats={stats.data} visualizations={visualizations} />}
      </RequestState>
    </section>
  )
}
