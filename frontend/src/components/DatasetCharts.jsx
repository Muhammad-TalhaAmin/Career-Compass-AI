import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer,
  Scatter, ScatterChart, Tooltip, XAxis, YAxis,
} from 'recharts'
import RequestState from './RequestState'
import Icon from './Icon'

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const roleColors = [
  'var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)',
  'var(--chart-5)', 'var(--chart-6)', 'var(--chart-7)', 'var(--chart-8)',
]

function ChartCard({ title, eyebrow, detail, children, className = '', icon = 'chart' }) {
  return (
    <section className={`panel chart-panel data-chart ${className}`}>
      <div className="panel-heading">
        <div className="panel-title-group">
          <span className="section-icon"><Icon name={icon} /></span>
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h2>{title}</h2>
          </div>
        </div>
        {detail && <span className="chart-unit">{detail}</span>}
      </div>
      {children}
    </section>
  )
}

function SalaryDistribution({ request }) {
  return (
    <ChartCard title="Salary distribution" eyebrow="Target variable" detail="Observed records · USD" icon="distribution">
      <RequestState loading={request.loading} error={request.error} retry={request.retry}>
        <div className="chart-container" role="img" aria-label="Histogram of salaries in the filtered training dataset">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart accessibilityLayer data={request.data?.items || []} margin={{ top: 10, right: 12, left: 0, bottom: 8 }}>
              <CartesianGrid stroke="var(--grid)" vertical={false} />
              <XAxis dataKey="range" tick={{ fill: 'var(--muted)', fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fill: 'var(--muted)', fontSize: 10 }} axisLine={false} tickLine={false} width={48} />
              <Tooltip
                formatter={(value) => [Number(value).toLocaleString('en-US'), 'Records']}
                labelFormatter={(label) => `Salary range: $${label}`}
                cursor={{ fill: 'var(--chart-hover)' }}
              />
              <Bar dataKey="count" name="Records" fill="var(--accent)" radius={[5, 5, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="chart-caption">Counts are computed across all matching records, not a sample.</p>
      </RequestState>
    </ChartCard>
  )
}

function RoleDistribution({ request }) {
  const items = request.data?.items || []
  return (
    <ChartCard title="Records by job role" eyebrow="Career landscape" detail="Share of filtered records" icon="roles">
      <RequestState loading={request.loading} error={request.error} retry={request.retry}>
        <div className="chart-container donut-container" role="img" aria-label="Donut chart showing the share of records by job role">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart accessibilityLayer>
              <Pie data={items} dataKey="count" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3} stroke="var(--surface)">
                {items.map((item, index) => (
                  <Cell key={item.name} fill={roleColors[index % roleColors.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => [Number(value).toLocaleString('en-US'), 'Records']} />
              <Legend verticalAlign="bottom" height={42} wrapperStyle={{ fontSize: 10, color: 'var(--text)' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <p className="chart-caption">Each slice represents observed job records in this dataset.</p>
      </RequestState>
    </ChartCard>
  )
}

function RoleSalary({ request }) {
  const items = request.data?.items || []
  return (
    <ChartCard title="Salary by job role" eyebrow="Target comparison" detail="Mean and median · USD" icon="compare">
      <RequestState loading={request.loading} error={request.error} retry={request.retry}>
        <div className="chart-container role-salary-container" role="img" aria-label="Average and median salaries by job role">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart accessibilityLayer data={items} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
              <CartesianGrid stroke="var(--grid)" horizontal={false} />
              <XAxis type="number" tickFormatter={(value) => `$${Math.round(value / 1000)}k`} tick={{ fill: 'var(--muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" width={142} tick={{ fill: 'var(--muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(value, name) => [currency.format(value), name]} />
              <Legend wrapperStyle={{ fontSize: 10, color: 'var(--text)' }} />
              <Bar dataKey="avg_salary" name="Average" fill="var(--accent)" radius={[0, 4, 4, 0]} maxBarSize={12} />
              <Bar dataKey="median_salary" name="Median" fill="var(--accent-teal)" radius={[0, 4, 4, 0]} maxBarSize={12} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="chart-caption">Hover a bar for its salary value and compare with the matching record count in the data table.</p>
      </RequestState>
    </ChartCard>
  )
}

function SalaryScatter({ request }) {
  const data = request.data
  return (
    <ChartCard title="Experience and salary" eyebrow="Feature relationship" detail="Real job records · USD" icon="scatter">
      <RequestState loading={request.loading} error={request.error} retry={request.retry}>
        <div className="chart-container" role="img" aria-label="Scatterplot of observed salary against experience years">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart accessibilityLayer margin={{ top: 12, right: 18, bottom: 12, left: 6 }}>
              <CartesianGrid stroke="var(--grid)" />
              <XAxis
                type="number"
                dataKey="experience_years"
                name="Experience"
                unit=" years"
                domain={['dataMin', 'dataMax']}
                tick={{ fill: 'var(--muted)', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="number"
                dataKey="salary_usd"
                name="Salary"
                tickFormatter={(value) => `$${Math.round(value / 1000)}k`}
                tick={{ fill: 'var(--muted)', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                width={48}
              />
              <Tooltip
                cursor={{ strokeDasharray: '3 3' }}
                formatter={(value, name) => [name === 'Salary' ? currency.format(value) : `${value} years`, name]}
              />
              <Scatter data={data?.items || []} fill="var(--accent)" fillOpacity={0.45} />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
        <p className="chart-caption">
          Showing {Number(data?.sampled_records || 0).toLocaleString('en-US')} of {Number(data?.total_records || 0).toLocaleString('en-US')} matching observed records (reproducible sample).
        </p>
      </RequestState>
    </ChartCard>
  )
}

function SalaryBoxPlot({ request }) {
  const items = request.data?.items || []
  if (!items.length) {
    return (
      <ChartCard title="Salary by experience level" eyebrow="Five-number summary" detail="Observed salaries · USD" icon="boxplot">
        <RequestState loading={request.loading} error={request.error} retry={request.retry}>
          <div className="empty-state">No salary summaries are available for these filters.</div>
        </RequestState>
      </ChartCard>
    )
  }
  const minimum = Math.min(...items.map((item) => item.min))
  const maximum = Math.max(...items.map((item) => item.max))
  const spread = maximum - minimum || 1
  const position = (value) => `${((value - minimum) / spread) * 100}%`

  return (
    <ChartCard title="Salary by experience level" eyebrow="Five-number summary" detail="Observed salaries · USD" icon="boxplot">
      <RequestState loading={request.loading} error={request.error} retry={request.retry}>
        <div className="boxplot-list" role="img" aria-label="Box and whisker summaries of salaries by experience level">
          {items.map((item) => (
            <div className="boxplot-row" key={item.name}>
              <span className="boxplot-label">{item.name}</span>
              <div
                className="boxplot-track"
                title={`${item.name}: min ${currency.format(item.min)}, Q1 ${currency.format(item.q1)}, median ${currency.format(item.median)}, Q3 ${currency.format(item.q3)}, max ${currency.format(item.max)} · ${item.count.toLocaleString('en-US')} records`}
              >
                <span className="boxplot-whisker" style={{ left: position(item.min), width: `calc(${position(item.max)} - ${position(item.min)})` }} />
                <span className="boxplot-range" style={{ left: position(item.q1), width: `calc(${position(item.q3)} - ${position(item.q1)})` }} />
                <span className="boxplot-median" style={{ left: position(item.median) }} />
              </div>
              <span className="boxplot-value">{currency.format(item.median)}</span>
            </div>
          ))}
          <div className="boxplot-axis">
            <span>{currency.format(minimum)}</span>
            <span>Median and quartiles</span>
            <span>{currency.format(maximum)}</span>
          </div>
        </div>
        <p className="chart-caption">Box = middle 50% (Q1–Q3); center line = median; whiskers = min–max. Hover a row for all five values and its sample size.</p>
      </RequestState>
    </ChartCard>
  )
}

function CorrelationHeatmap({ request }) {
  const { columns = [], matrix = [] } = request.data || {}
  return (
    <ChartCard title="Numeric feature correlations" eyebrow="Dataset relationships" detail="Pearson r · selected features" icon="correlation">
      <RequestState loading={request.loading} error={request.error} retry={request.retry}>
        <div className="heatmap-wrap">
          <table className="heatmap-table">
            <thead>
              <tr>
                <th scope="col">Feature</th>
                {columns.map((column) => <th scope="col" key={column}>{column.replaceAll('_', ' ')}</th>)}
              </tr>
            </thead>
            <tbody>
              {columns.map((row, rowIndex) => (
                <tr key={row}>
                  <th scope="row">{row.replaceAll('_', ' ')}</th>
                  {columns.map((column, columnIndex) => {
                    const value = Number(matrix[rowIndex]?.[columnIndex] || 0)
                    const tint = Math.round(Math.abs(value) * 72)
                    const color = value >= 0 ? 'var(--accent)' : 'var(--correlation-negative)'
                    return (
                      <td
                        key={column}
                        title={`${row.replaceAll('_', ' ')} × ${column.replaceAll('_', ' ')}: ${value.toFixed(3)}`}
                        style={{ backgroundColor: `color-mix(in srgb, ${color} ${tint}%, var(--surface))` }}
                      >
                        {value.toFixed(2)}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="chart-caption">
          Top numeric associations with salary, calculated from {Number(request.data?.records || 0).toLocaleString('en-US')} matching records. Correlation is descriptive, not causal; some fields may be outcomes of salary.
        </p>
      </RequestState>
    </ChartCard>
  )
}

function FeatureImportance({ request }) {
  const items = request.data?.feature_importance || []
  return (
    <ChartCard title="What influences the model" eyebrow="Random Forest · feature importance" detail="Relative importance · not confidence" icon="model">
      <RequestState loading={request.loading} error={request.error} retry={request.retry}>
        <div className="chart-container importance-container" role="img" aria-label="Relative feature importance reported by the trained Random Forest model">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart accessibilityLayer data={items} layout="vertical" margin={{ top: 4, right: 24, bottom: 4, left: 12 }}>
              <CartesianGrid stroke="var(--grid)" horizontal={false} />
              <XAxis type="number" domain={[0, 'dataMax']} tickFormatter={(value) => `${Math.round(value * 100)}%`} tick={{ fill: 'var(--muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="feature" width={170} tick={{ fill: 'var(--muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(value) => [`${(Number(value) * 100).toFixed(1)}%`, 'Relative importance']} />
              <Bar dataKey="importance" name="Importance" fill="var(--accent)" radius={[0, 4, 4, 0]} maxBarSize={15} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="chart-caption">Model feature-importance scores describe contribution to tree splits; they are not probabilities, causal effects, or prediction confidence.</p>
      </RequestState>
    </ChartCard>
  )
}

export default function DatasetCharts({ distribution, roles, scatter, boxplot, correlations, modelInfo }) {
  return (
    <div className="dataset-chart-grid">
      <SalaryDistribution request={distribution} />
      <RoleDistribution request={roles} />
      <RoleSalary request={roles} />
      <SalaryScatter request={scatter} />
      <SalaryBoxPlot request={boxplot} />
      <CorrelationHeatmap request={correlations} />
      <FeatureImportance request={modelInfo} />
    </div>
  )
}
