import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

export default function AssistantDataChart({ data }) {
  if (!data?.labels?.length || !data.values?.length) return null
  const chartData = data.labels.map((name, index) => ({
    name,
    value: data.values[index],
  }))

  return (
    <div className="assistant-chart">
      <p className="assistant-chart-title">
        Salary by {String(data.group_by || 'category').replaceAll('_', ' ')}
      </p>
      <ResponsiveContainer width="100%" height={210}>
        <BarChart data={chartData} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
          <CartesianGrid stroke="var(--grid)" vertical={false} />
          <XAxis dataKey="name" tick={{ fill: 'var(--muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis
            tickFormatter={(value) => `$${Math.round(value / 1000)}k`}
            tick={{ fill: 'var(--muted)', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            width={48}
          />
          <Tooltip formatter={(value) => currency.format(value)} />
          <Bar dataKey="value" fill="var(--accent)" radius={[5, 5, 0, 0]} maxBarSize={42} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
