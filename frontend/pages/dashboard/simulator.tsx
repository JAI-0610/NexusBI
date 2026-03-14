import { useState } from 'react'
import { TrendingUp, DollarSign, Users, Loader2, Sliders } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import ChartRenderer from '../../components/ChartRenderer'
import KpiCard from '../../components/KpiCard'

const SLIDERS = [
  { key: 'marketing_spend', label: 'Marketing Spend', min: 0, max: 500000, step: 10000, prefix: '$', fmt: (v: number) => `$${(v/1000).toFixed(0)}K` },
  { key: 'price_change_pct', label: 'Price Change', min: -30, max: 50, step: 1, suffix: '%', fmt: (v: number) => `${v > 0 ? '+' : ''}${v}%` },
  { key: 'churn_rate', label: 'Churn Rate', min: 1, max: 30, step: 0.5, suffix: '%', fmt: (v: number) => `${v}%` },
  { key: 'growth_rate', label: 'Monthly Growth', min: -5, max: 30, step: 0.5, suffix: '%', fmt: (v: number) => `${v}%` },
  { key: 'months', label: 'Forecast Months', min: 3, max: 24, step: 1, suffix: 'mo', fmt: (v: number) => `${v}mo` },
]

export default function RevenueSimulator() {
  const [params, setParams] = useState({
    base_revenue: 1000000,
    marketing_spend: 100000,
    price_change_pct: 0,
    churn_rate: 5,
    growth_rate: 10,
    months: 12,
  })
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const run = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/simulator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params)
      })
      setResult(await res.json())
    } catch {}
    setLoading(false)
  }

  const set = (k: string, v: number) => setParams(p => ({ ...p, [k]: v }))

  return (
    <DashboardLayout activeId="simulator" title="Revenue Simulator">
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, margin: '0 0 6px' }}>Revenue Simulator</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: 0 }}>
          Adjust levers to model projected outcomes. Changes compute in real-time.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 20 }}>
        {/* Controls */}
        <div className="nexus-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
            <Sliders size={16} color="var(--accent)" />
            <span style={{ fontWeight: 600, fontSize: 15 }}>Adjust Parameters</span>
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>
              Base Annual Revenue
            </label>
            <input className="nexus-input"
              type="number" value={params.base_revenue}
              onChange={e => set('base_revenue', Number(e.target.value))}
              style={{ fontFamily: 'var(--font-mono)' }}
            />
          </div>

          {SLIDERS.map(s => (
            <div key={s.key} style={{ marginBottom: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  {s.label}
                </label>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>
                  {s.fmt((params as any)[s.key])}
                </span>
              </div>
              <input
                type="range" min={s.min} max={s.max} step={s.step}
                value={(params as any)[s.key]}
                onChange={e => set(s.key, Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent)' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                <span>{s.fmt(s.min)}</span>
                <span>{s.fmt(s.max)}</span>
              </div>
            </div>
          ))}

          <button className="btn-primary" onClick={run} disabled={loading}
            style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            {loading ? <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} /> : <TrendingUp size={15} />}
            {loading ? 'Computing…' : 'Run Simulation'}
          </button>
        </div>

        {/* Results */}
        <div>
          {result ? (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 20 }}>
                <KpiCard label="Total Revenue" value={result.total_revenue} prefix="$" icon={<DollarSign size={15} />} />
                <KpiCard label="Total Profit" value={result.total_profit} prefix="$" icon={<TrendingUp size={15} />} />
                <KpiCard label="Peak Month" value={`Month ${result.peak_month}`} icon={<Users size={15} />} />
              </div>

              <div className="nexus-card">
                <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>Revenue Projection</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>
                  {params.months}-month forecast based on current parameters
                </div>
                <ChartRenderer
                  chartType="area"
                  data={result.projections}
                  xAxis="month"
                  yAxis="revenue"
                  height={280}
                />
              </div>

              <div className="nexus-card" style={{ marginTop: 16 }}>
                <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 14 }}>Monthly Breakdown</div>
                <ChartRenderer
                  chartType="table"
                  data={result.projections}
                  height={300}
                />
              </div>
            </>
          ) : (
            <div className="nexus-card" style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              height: 400, color: 'var(--text-muted)', gap: 12
            }}>
              <TrendingUp size={36} style={{ opacity: 0.3 }} />
              <div style={{ fontSize: 15, fontWeight: 500 }}>Configure parameters and run simulation</div>
              <div style={{ fontSize: 13 }}>Results will appear here with projections and charts</div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
