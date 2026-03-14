// Content Performance page
import DashboardLayout from '../../components/DashboardLayout'
import ChartRenderer from '../../components/ChartRenderer'
import KpiCard from '../../components/KpiCard'
import { useState, useEffect } from 'react'
import { Activity } from 'lucide-react'

export default function Performance() {
  const [result, setResult] = useState<any>(null)
  const [result2, setResult2] = useState<any>(null)

  useEffect(() => {
    const run = async (prompt: string, setter: any) => {
      try {
        const res = await fetch('/api/query', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, dataset_id: 1, session_id: 'perf' })
        })
        setter(await res.json())
      } catch {}
    }
    run('Show monthly revenue trend over the year', setResult)
    run('Show revenue by product as a bar chart', setResult2)
  }, [])

  return (
    <DashboardLayout activeId="performance" title="Content Performance">
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, margin: '0 0 6px' }}>Content Performance</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Track how your products and categories perform over time.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 20 }}>
        <KpiCard label="Total Units Sold" value={12430} change={8.2} />
        <KpiCard label="Avg Order Value" value={4280} prefix="$" change={-2.1} />
        <KpiCard label="Active Products" value={5} change={0} />
        <KpiCard label="Regions" value={5} change={0} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="nexus-card">
          <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 14 }}>
            {result?.title || 'Monthly Revenue Trend'}
          </div>
          {result?.data ? (
            <ChartRenderer chartType="area" data={result.data} xAxis={result.x_axis} yAxis={result.y_axis} height={260} />
          ) : <div className="skeleton" style={{ height: 260 }} />}
        </div>
        <div className="nexus-card">
          <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 14 }}>
            {result2?.title || 'Revenue by Product'}
          </div>
          {result2?.data ? (
            <ChartRenderer chartType="bar" data={result2.data} xAxis={result2.x_axis} yAxis={result2.y_axis} height={260} />
          ) : <div className="skeleton" style={{ height: 260 }} />}
        </div>
      </div>
    </DashboardLayout>
  )
}
