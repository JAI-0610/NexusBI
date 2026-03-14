import { useState, useEffect } from 'react'
import { Sparkles, RefreshCw, Loader2, TrendingUp, AlertTriangle, Lightbulb } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import ChartRenderer from '../../components/ChartRenderer'

const AUTO_QUERIES = [
  { label: 'Revenue by Region', prompt: 'Show total revenue breakdown by region as a bar chart', icon: '🌍' },
  { label: 'Top Products', prompt: 'Show top 5 products by total revenue', icon: '📦' },
  { label: 'Monthly Trend', prompt: 'Show monthly revenue trend over the year as an area chart', icon: '📈' },
  { label: 'Category Mix', prompt: 'Show revenue distribution by category as a donut chart', icon: '🍩' },
]

export default function GeneratedInsights() {
  const [results, setResults] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(false)
  const [generated, setGenerated] = useState(false)

  const generate = async () => {
    setLoading(true)
    const newResults: Record<string, any> = {}

    for (const q of AUTO_QUERIES) {
      try {
        const res = await fetch('/api/query', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: q.prompt, dataset_id: 1, session_id: 'insights-auto' })
        })
        newResults[q.label] = await res.json()
      } catch {
        newResults[q.label] = { error: 'Failed to load' }
      }
    }

    setResults(newResults)
    setLoading(false)
    setGenerated(true)
  }

  return (
    <DashboardLayout activeId="insights" title="Generated Insights">
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, margin: '0 0 6px' }}>Generated Insights</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: 0 }}>
            Auto-generated analysis across your key business dimensions.
          </p>
        </div>
        <button onClick={generate} disabled={loading}
          className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {loading ? <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} /> : <Sparkles size={15} />}
          {loading ? 'Generating…' : generated ? 'Regenerate All' : 'Generate Insights'}
        </button>
      </div>

      {!generated && !loading && (
        <div className="nexus-card" style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          minHeight: 320, gap: 14, textAlign: 'center'
        }}>
          <div style={{ width: 64, height: 64, background: 'var(--accent-light)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Lightbulb size={28} color="var(--accent)" />
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 6 }}>Auto-generate insights from your data</div>
            <div style={{ fontSize: 14, color: 'var(--text-secondary)', maxWidth: 360 }}>
              NexusBI will run multiple AI-powered queries and surface key patterns, trends, and anomalies automatically.
            </div>
          </div>
          <button onClick={generate} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={15} /> Generate Now
          </button>
        </div>
      )}

      {loading && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {AUTO_QUERIES.map((q) => (
            <div key={q.label} className="nexus-card">
              <div className="skeleton" style={{ height: 18, width: '40%', marginBottom: 16 }} />
              <div className="skeleton" style={{ height: 220, width: '100%' }} />
              <div className="skeleton" style={{ height: 12, width: '80%', marginTop: 12 }} />
              <div className="skeleton" style={{ height: 12, width: '60%', marginTop: 6 }} />
            </div>
          ))}
        </div>
      )}

      {generated && !loading && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {AUTO_QUERIES.map((q) => {
            const r = results[q.label]
            if (!r) return null
            return (
              <div key={q.label} className="nexus-card" style={{ animation: 'slideUp 0.4s ease' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                  <span style={{ fontSize: 20 }}>{q.icon}</span>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>{r.title || q.label}</div>
                  {r.anomalies?.length > 0 && (
                    <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#ef4444' }}>
                      <AlertTriangle size={11} />
                      {r.anomalies.length} anomalies
                    </div>
                  )}
                </div>

                {r.error ? (
                  <div style={{ color: 'var(--text-muted)', fontSize: 13, padding: '20px 0', textAlign: 'center' }}>{r.error}</div>
                ) : (
                  <>
                    <ChartRenderer
                      chartType={r.chart_type}
                      data={r.data}
                      xAxis={r.x_axis}
                      yAxis={r.y_axis}
                      anomalies={r.anomalies}
                      height={200}
                    />
                    {r.insights?.length > 0 && (
                      <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                        {r.insights.slice(0, 2).map((ins: string, i: number) => (
                          <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
                            <Sparkles size={11} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
                            <span style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{ins}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )
          })}
        </div>
      )}
    </DashboardLayout>
  )
}
