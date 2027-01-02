import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import Icon from './Icon'

const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

export default function SalaryChart({ title, data }) {
  const items = Object.entries(data || {}).map(([name, value]) => ({ name, value }))
  return (
    <section className="panel chart-panel">
      <div className="panel-heading">
        <div className="panel-title-group">
          <span className="section-icon"><Icon name="chart" /></span>
          <div>
            <p className="eyebrow">Compensation breakdown</p>
            <h2>{title}</h2>
          </div>
        </div>
        <span className="chart-unit">Average salary · USD</span>
      </div>
      <div className="chart-container">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={items} margin={{ top: 10, right: 12, left: 4, bottom: 8 }}>
            <CartesianGrid stroke="var(--grid)" vertical={false} />
            <XAxis dataKey="name" tick={{ fill: 'var(--muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis
              tickFormatter={(value) => `$${Math.round(value / 1000)}k`}
              tick={{ fill: 'var(--muted)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={48}
            />
            <Tooltip formatter={(value) => money.format(value)} cursor={{ fill: 'var(--chart-hover)' }} />
            <Bar dataKey="value" fill="var(--accent)" radius={[5, 5, 0, 0]} maxBarSize={48} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
