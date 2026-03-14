import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  PieChart, Pie, Cell, ScatterChart, Scatter,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer
} from 'recharts'
import { AlertTriangle } from 'lucide-react'

// NexusBI color palette for charts
const COLORS = ['#4158f5', '#6480ff', '#a855f7', '#ec4899', '#f97316', '#22c55e', '#06b6d4', '#eab308']
const ANOMALY_COLOR = '#ef4444'

interface ChartRendererProps {
  chartType: string
  data: any[]
  xAxis?: string
  yAxis?: string
  series?: string
  title?: string
  anomalies?: any[]
  height?: number
}

const fmt = (v: any) => {
  if (typeof v === 'number') {
    if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`
    if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`
    return typeof v === 'number' && v % 1 !== 0 ? v.toFixed(2) : v
  }
  return v
}

const anomalyIndices = (anomalies?: any[]) => new Set(anomalies?.map(a => a.index) || [])

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: 'var(--bg-card)', border: '1px solid var(--border-strong)',
      borderRadius: 10, padding: '10px 14px', fontSize: 13,
      boxShadow: '0 8px 32px rgba(0,0,0,0.12)'
    }}>
      <div style={{ fontWeight: 600, marginBottom: 6, color: 'var(--text-primary)' }}>{label}</div>
      {payload.map((p: any, i: number) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-secondary)' }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: p.color }} />
          <span>{p.name}:</span>
          <strong style={{ color: 'var(--text-primary)' }}>{fmt(p.value)}</strong>
        </div>
      ))}
    </div>
  )
}

export default function ChartRenderer({ chartType, data, xAxis, yAxis, series, title, anomalies, height = 300 }: ChartRendererProps) {
  if (!data || data.length === 0) {
    return (
      <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
        No data to display
      </div>
    )
  }

  const anom = anomalyIndices(anomalies)

  const commonProps = {
    data,
    margin: { top: 8, right: 20, bottom: 8, left: 8 }
  }

  const axisStyle = { fontSize: 12, fill: 'var(--text-muted)', fontFamily: 'var(--font-body)' }

  switch (chartType) {
    case 'area':
      return (
        <ResponsiveContainer width="100%" height={height}>
          <AreaChart {...commonProps}>
            <defs>
              <linearGradient id="grad0" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={COLORS[0]} stopOpacity={0.2} />
                <stop offset="95%" stopColor={COLORS[0]} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey={xAxis} tick={axisStyle} axisLine={false} tickLine={false} />
            <YAxis tick={axisStyle} axisLine={false} tickLine={false} tickFormatter={fmt} />
            <Tooltip content={<CustomTooltip />} />
            <Area type="monotone" dataKey={yAxis || 'value'} stroke={COLORS[0]} strokeWidth={2}
              fill="url(#grad0)" dot={(props: any) => {
                const isAnom = anom.has(props.index)
                return <circle key={props.index} cx={props.cx} cy={props.cy} r={isAnom ? 6 : 3}
                  fill={isAnom ? ANOMALY_COLOR : COLORS[0]} stroke="none" />
              }} />
          </AreaChart>
        </ResponsiveContainer>
      )

    case 'line':
      return (
        <ResponsiveContainer width="100%" height={height}>
          <LineChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey={xAxis} tick={axisStyle} axisLine={false} tickLine={false} />
            <YAxis tick={axisStyle} axisLine={false} tickLine={false} tickFormatter={fmt} />
            <Tooltip content={<CustomTooltip />} />
            {series
              ? Array.from(new Set(data.map((d: any) => d[series!]))).map((s, i) => (
                  <Line key={String(s)} type="monotone" dataKey={yAxis!}
                    data={data.filter((d: any) => d[series!] === s)}
                    stroke={COLORS[i % COLORS.length]} strokeWidth={2} dot={false} name={String(s)} />
                ))
              : <Line type="monotone" dataKey={yAxis || 'value'} stroke={COLORS[0]} strokeWidth={2} dot={false} />
            }
            {series && <Legend />}
          </LineChart>
        </ResponsiveContainer>
      )

    case 'bar':
      const groupedKeys = series ? Array.from(new Set(data.map((d: any) => d[series]))) : null
      return (
        <ResponsiveContainer width="100%" height={height}>
          <BarChart {...commonProps} barSize={groupedKeys ? 16 : 22}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey={xAxis} tick={axisStyle} axisLine={false} tickLine={false} />
            <YAxis tick={axisStyle} axisLine={false} tickLine={false} tickFormatter={fmt} />
            <Tooltip content={<CustomTooltip />} />
            {groupedKeys
              ? groupedKeys.map((k, i) => (
                  <Bar key={String(k)} dataKey={yAxis!} data={data.filter((d: any) => d[series!] === k)}
                    fill={COLORS[i % COLORS.length]} radius={[4, 4, 0, 0]} name={String(k)} />
                ))
              : <Bar dataKey={yAxis || 'value'} fill={COLORS[0]} radius={[4, 4, 0, 0]}>
                  {data.map((_: any, i: number) => (
                    <Cell key={i} fill={anom.has(i) ? ANOMALY_COLOR : COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
            }
            {groupedKeys && <Legend />}
          </BarChart>
        </ResponsiveContainer>
      )

    case 'pie':
    case 'donut': {
      const pieData = data.slice(0, 8).map((d: any) => ({
        name: d[xAxis || 'name'] || d[Object.keys(d)[0]],
        value: parseFloat(d[yAxis || 'value'] || d[Object.keys(d)[1]]) || 0
      }))
      const inner = chartType === 'donut' ? 70 : 0
      return (
        <ResponsiveContainer width="100%" height={height}>
          <PieChart>
            <Pie data={pieData} cx="50%" cy="50%" innerRadius={inner} outerRadius={110}
              dataKey="value" nameKey="name" label={({ name, percent }: any) => `${name} ${(percent * 100).toFixed(0)}%`}
              labelLine={false}>
              {pieData.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Pie>
            <Tooltip formatter={(v: any) => [fmt(v), '']} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      )
    }

    case 'table':
      const cols = data.length > 0 ? Object.keys(data[0]) : []
      return (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr>
                {cols.map(c => (
                  <th key={c} style={{
                    textAlign: 'left', padding: '10px 12px', borderBottom: '1px solid var(--border)',
                    color: 'var(--text-muted)', fontWeight: 600, fontSize: 12,
                    textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap'
                  }}>{c.replace(/_/g, ' ')}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.slice(0, 20).map((row: any, i: number) => (
                <tr key={i} style={{ background: anom.has(i) ? 'rgba(239,68,68,0.06)' : 'transparent' }}>
                  {cols.map(c => (
                    <td key={c} style={{
                      padding: '9px 12px', borderBottom: '1px solid var(--border)',
                      color: 'var(--text-primary)', whiteSpace: 'nowrap'
                    }}>
                      {anom.has(i) && c === (yAxis || cols[1]) && (
                        <AlertTriangle size={12} color="#ef4444" style={{ marginRight: 4, display: 'inline' }} />
                      )}
                      {fmt(row[c])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )

    default:
      return (
        <div style={{ padding: 20, color: 'var(--text-muted)', fontSize: 14 }}>
          Unsupported chart type: {chartType}
        </div>
      )
  }
}
