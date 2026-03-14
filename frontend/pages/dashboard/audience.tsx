import { useState, useEffect } from 'react'
import DashboardLayout from '../../components/DashboardLayout'
import ChartRenderer from '../../components/ChartRenderer'
import KpiCard from '../../components/KpiCard'

export default function Audience() {
  const [regionData, setRegionData] = useState<any>(null)
  const [repData, setRepData] = useState<any>(null)

  useEffect(() => {
    const run = async (prompt: string, setter: any) => {
      try {
        const res = await fetch('/api/query', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, dataset_id: 1, session_id: 'audience' })
        })
        setter(await res.json())
      } catch {}
    }
    run('Show revenue by region as a donut chart', setRegionData)
    run('Show total revenue by sales rep as a bar chart', setRepData)
  }, [])

  return (
    <DashboardLayout activeId="audience" title="Audience & Geo">
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, margin: '0 0 6px' }}>Audience & Geography</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Understand where your revenue and customers come from.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 }}>
        <KpiCard label="Top Region" value="North" change={14.2} />
        <KpiCard label="Regions Active" value={5} />
        <KpiCard label="Sales Reps" value={5} change={0} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="nexus-card">
          <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 14 }}>
            {regionData?.title || 'Revenue by Region'}
          </div>
          {regionData?.data ? (
            <ChartRenderer chartType="donut" data={regionData.data} xAxis={regionData.x_axis} yAxis={regionData.y_axis} height={280} />
          ) : <div className="skeleton" style={{ height: 280 }} />}
          {regionData?.insights?.length > 0 && (
            <div style={{ marginTop: 12, fontSize: 13, color: 'var(--text-secondary)' }}>
              {regionData.insights[0]}
            </div>
          )}
        </div>
        <div className="nexus-card">
          <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 14 }}>
            {repData?.title || 'Sales Rep Performance'}
          </div>
          {repData?.data ? (
            <ChartRenderer chartType="bar" data={repData.data} xAxis={repData.x_axis} yAxis={repData.y_axis} height={280} />
          ) : <div className="skeleton" style={{ height: 280 }} />}
        </div>
      </div>
    </DashboardLayout>
  )
}
