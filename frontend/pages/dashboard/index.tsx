import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/router'
import {
  Send, Mic, MicOff, Loader2, Sparkles, TrendingUp,
  DollarSign, Users, Package, AlertTriangle, ChevronRight,
  BarChart2, RefreshCw, Zap
} from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import ChartRenderer from '../../components/ChartRenderer'
import KpiCard from '../../components/KpiCard'

const SUGGESTED = [
  'Show monthly revenue trend',
  'Top 5 products by revenue',
  'Revenue breakdown by region',
  'Compare sales reps performance',
  'Show profit margin by category',
]

interface ChatMsg {
  role: 'user' | 'assistant'
  content: string
  data?: any
  timestamp: Date
}

export default function Dashboard() {
  const [datasetId] = useState(1)
  const [kpis, setKpis] = useState<any>(null)
  const [timeseries, setTimeseries] = useState<any[]>([])
  const [queryResult, setQueryResult] = useState<any>(null)
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      content: "Hello! I'm NexusBI. Ask me anything about your data in plain English — I'll generate the right SQL, pick the best chart, and surface key insights.",
      timestamp: new Date()
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [kpiLoading, setKpiLoading] = useState(true)
  const [listening, setListening] = useState(false)
  const [sessionId] = useState(() => `session-${Date.now()}`)
  const [voiceSupported, setVoiceSupported] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<any>(null)

  useEffect(() => {
    fetchKpis()
    fetchTimeseries()
    // Auto-run initial query
    setTimeout(() => runQuery('Show monthly revenue trend'), 800)
    // Check voice support
    setVoiceSupported('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)
  }, [])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const fetchKpis = async () => {
    setKpiLoading(true)
    try {
      const res = await fetch(`/api/kpis/${datasetId}`)
      const data = await res.json()
      setKpis(data)
    } catch {}
    setKpiLoading(false)
  }

  const fetchTimeseries = async () => {
    try {
      const res = await fetch(`/api/timeseries/${datasetId}?metric=revenue`)
      const data = await res.json()
      setTimeseries(data.data || [])
    } catch {}
  }

  const runQuery = async (prompt: string) => {
    if (!prompt.trim() || loading) return
    setLoading(true)
    setInput('')

    // Add user message
    const userMsg: ChatMsg = { role: 'user', content: prompt, timestamp: new Date() }
    setMessages(prev => [...prev, userMsg])

    try {
      const history = messages.slice(-6).map(m => ({ role: m.role, content: m.content }))
      const res = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, dataset_id: datasetId, session_id: sessionId, history })
      })
      const data = await res.json()

      if (data.error) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: data.error,
          timestamp: new Date()
        }])
      } else {
        setQueryResult(data)
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: `Here's what I found: **${data.title}**`,
          data,
          timestamp: new Date()
        }])
      }
    } catch (e) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Sorry, I encountered an error connecting to the backend. Make sure the FastAPI server is running on port 8000.',
        timestamp: new Date()
      }])
    }
    setLoading(false)
  }

  const startVoice = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) return

    const recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = false
    recognition.lang = 'en-US'
    recognitionRef.current = recognition

    recognition.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript
      setInput(transcript)
      setListening(false)
    }
    recognition.onerror = () => setListening(false)
    recognition.onend = () => setListening(false)

    recognition.start()
    setListening(true)
  }

  const stopVoice = () => {
    recognitionRef.current?.stop()
    setListening(false)
  }

  const kpiCards = kpis?.kpis || []

  const kpiIcons = [
    <DollarSign size={15} />,
    <TrendingUp size={15} />,
    <Package size={15} />,
    <Users size={15} />,
  ]

  return (
    <DashboardLayout activeId="dashboard" title="Analytics Overview">
      {/* Hero section */}
      <div style={{
        background: 'linear-gradient(135deg, var(--accent) 0%, #8b5cf6 100%)',
        borderRadius: 16, padding: '28px 32px', marginBottom: 24,
        position: 'relative', overflow: 'hidden'
      }}>
        <div style={{ position: 'absolute', top: -30, right: -30, width: 160, height: 160, background: 'rgba(255,255,255,0.05)', borderRadius: '50%' }} />
        <div style={{ position: 'absolute', bottom: -20, right: 80, width: 80, height: 80, background: 'rgba(255,255,255,0.05)', borderRadius: '50%' }} />
        <div style={{ position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Sparkles size={16} color="rgba(255,255,255,0.8)" />
            <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.8)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Data Intelligence Assistant
            </span>
          </div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: 'white', margin: '0 0 6px' }}>
            Good Evening  ! What would you like to explore?
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: 14, margin: '0 0 20px' }}>
            Ask any question about your data in plain English. NexusBI handles the SQL, charts, and insights.
          </p>

          {/* Quick query chips */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {SUGGESTED.slice(0, 3).map(q => (
              <button key={q} onClick={() => runQuery(q)}
                style={{
                  background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)',
                  borderRadius: 99, padding: '6px 14px', color: 'white',
                  fontSize: 12, fontWeight: 500, cursor: 'pointer',
                  fontFamily: 'var(--font-body)', display: 'flex', alignItems: 'center', gap: 6,
                  transition: 'background 0.15s'
                }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.2)'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.12)'}
              >
                <Zap size={11} />
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 24 }}>
        {kpiLoading
          ? [0, 1, 2, 3].map(i => <KpiCard key={i} label="Loading" value={0} loading />)
          : kpiCards.map((k: any, i: number) => (
              <KpiCard
                key={i}
                label={k.label}
                value={k.value || 0}
                change={+(Math.random() * 20 - 5).toFixed(1)}
                prefix={k.label.toLowerCase().includes('revenue') || k.label.toLowerCase().includes('profit') ? '$' : ''}
                icon={kpiIcons[i]}
              />
            ))
        }
      </div>

      {/* Main grid: Chart left, Chat right */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 20, marginBottom: 20 }}>

        {/* Chart panel */}
        <div className="nexus-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 2 }}>
                {queryResult?.title || 'Revenue Over Time'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {queryResult ? `${queryResult.row_count} records • ${queryResult.chart_type} chart` : 'Monthly aggregated data'}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={fetchTimeseries}
                style={{ background: 'none', border: '1px solid var(--border)', borderRadius: 7, padding: '5px 8px', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <RefreshCw size={13} />
              </button>
            </div>
          </div>

          {queryResult ? (
            <ChartRenderer
              chartType={queryResult.chart_type}
              data={queryResult.data}
              xAxis={queryResult.x_axis}
              yAxis={queryResult.y_axis}
              series={queryResult.series}
              anomalies={queryResult.anomalies}
              height={280}
            />
          ) : (
            timeseries.length > 0
              ? <ChartRenderer chartType="area" data={timeseries} xAxis="month" yAxis="value" height={280} />
              : <div className="skeleton" style={{ height: 280 }} />
          )}

          {/* Anomalies */}
          {queryResult?.anomalies?.length > 0 && (
            <div style={{
              marginTop: 14, padding: '10px 14px',
              background: 'rgba(239,68,68,0.06)', borderRadius: 8,
              border: '1px solid rgba(239,68,68,0.15)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <AlertTriangle size={13} color="#ef4444" />
                <span style={{ fontSize: 12, fontWeight: 600, color: '#ef4444' }}>Detected Anomalies</span>
              </div>
              {queryResult.anomalies.slice(0, 3).map((a: any, i: number) => (
                <div key={i} style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 3 }}>
                  • {a.label}: {a.type === 'spike' ? '↑ Spike' : '↓ Drop'} (z={a.z_score})
                </div>
              ))}
            </div>
          )}

          {/* Insights */}
          {queryResult?.insights?.length > 0 && (
            <div style={{ marginTop: 14, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                AI Insights
              </div>
              {queryResult.insights.map((ins: string, i: number) => (
                <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                  <Sparkles size={12} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{ins}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Chat panel */}
        <div className="nexus-card" style={{ display: 'flex', flexDirection: 'column', height: 480, padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className="pulse-dot" />
            <span style={{ fontWeight: 600, fontSize: 14 }}>AI Chat</span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 'auto' }}>Sales Data 2024</span>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {messages.map((msg, i) => (
              <div key={i} style={{
                display: 'flex', flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                gap: 8, animation: 'fadeIn 0.3s ease'
              }}>
                {msg.role === 'assistant' && (
                  <div style={{
                    width: 28, height: 28, background: 'var(--accent)', borderRadius: '50%',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                  }}>
                    <Sparkles size={13} color="white" />
                  </div>
                )}
                <div style={{
                  maxWidth: '85%',
                  background: msg.role === 'user' ? 'var(--accent)' : 'var(--bg-secondary)',
                  color: msg.role === 'user' ? 'white' : 'var(--text-primary)',
                  borderRadius: msg.role === 'user' ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
                  padding: '8px 12px', fontSize: 13, lineHeight: 1.5
                }}>
                  {msg.content}
                  {msg.data && (
                    <div style={{ marginTop: 8, paddingTop: 8, borderTop: `1px solid ${msg.role === 'user' ? 'rgba(255,255,255,0.2)' : 'var(--border)'}` }}>
                      <div style={{ fontSize: 11, opacity: 0.75, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <BarChart2 size={10} />
                        {msg.data.row_count} rows • {msg.data.chart_type}
                      </div>
                    </div>
                  )}
                  <div style={{ fontSize: 10, opacity: 0.5, marginTop: 4 }}>
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}

            {loading && (
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ width: 28, height: 28, background: 'var(--accent)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Loader2 size={13} color="white" style={{ animation: 'spin 1s linear infinite' }} />
                </div>
                <div style={{ background: 'var(--bg-secondary)', borderRadius: '12px 12px 12px 4px', padding: '8px 12px' }}>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {[0, 1, 2].map(i => (
                      <div key={i} className="pulse-dot" style={{ animationDelay: `${i * 0.2}s`, width: 6, height: 6, background: 'var(--text-muted)' }} />
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Suggested follow-ups */}
          <div style={{ padding: '6px 12px', display: 'flex', gap: 6, overflowX: 'auto', borderTop: '1px solid var(--border)' }}>
            {SUGGESTED.slice(2).map(q => (
              <button key={q} className="chip" onClick={() => runQuery(q)} style={{ flexShrink: 0 }}>
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <div style={{ padding: '10px 12px', borderTop: '1px solid var(--border)', display: 'flex', gap: 8 }}>
            <input
              className="nexus-input"
              placeholder="Ask about your data…"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && runQuery(input)}
              style={{ fontSize: 13, padding: '8px 12px', flex: 1 }}
            />
            {voiceSupported && (
              <button
                onClick={listening ? stopVoice : startVoice}
                style={{
                  background: listening ? 'rgba(239,68,68,0.1)' : 'var(--bg-secondary)',
                  border: `1px solid ${listening ? 'rgba(239,68,68,0.3)' : 'var(--border)'}`,
                  borderRadius: 8, width: 36, height: 36, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: listening ? '#ef4444' : 'var(--text-muted)', flexShrink: 0,
                  animation: listening ? 'pulse 1.5s infinite' : 'none'
                }}
                title={listening ? 'Stop listening' : 'Voice input'}
              >
                {listening ? <MicOff size={15} /> : <Mic size={15} />}
              </button>
            )}
            <button onClick={() => runQuery(input)} disabled={loading || !input.trim()}
              className="btn-primary"
              style={{ padding: '8px 14px', flexShrink: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
              {loading ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Send size={14} />}
            </button>
          </div>
        </div>
      </div>

      {/* Second row: SQL display */}
      {queryResult?.sql && (
        <div className="nexus-card" style={{ animation: 'fadeIn 0.4s ease' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <div style={{
              background: 'var(--accent-light)', color: 'var(--accent-text)',
              borderRadius: 6, padding: '3px 8px', fontSize: 11, fontWeight: 600,
              fontFamily: 'var(--font-mono)'
            }}>SQL</div>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Generated by Gemini • executed safely</span>
          </div>
          <pre style={{
            fontFamily: 'var(--font-mono)', fontSize: 12.5, background: 'var(--bg-secondary)',
            borderRadius: 8, padding: '12px 16px', overflowX: 'auto', margin: 0,
            color: 'var(--text-secondary)', lineHeight: 1.6, border: '1px solid var(--border)'
          }}>
            {queryResult.sql}
          </pre>
        </div>
      )}
    </DashboardLayout>
  )
}
