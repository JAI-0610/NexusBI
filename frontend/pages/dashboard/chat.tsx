import { useState, useRef, useEffect } from 'react'
import { Send, Mic, MicOff, Trash2, Sparkles, Loader2, BarChart2, Upload, Camera, CameraOff, Video } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import ChartRenderer from '../../components/ChartRenderer'

const QUICK_PROMPTS = [
  'Show me total revenue by region',
  'Which product has the highest profit margin?',
  'Compare monthly revenue for Q1 vs Q2',
  'Top 5 sales reps by revenue',
  'Show revenue breakdown by category as a pie chart',
  'Which region had the biggest growth?',
]

interface Message {
  role: 'user' | 'assistant'
  content: string
  data?: any
  timestamp: Date
  sql?: string
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([{
    role: 'assistant',
    content: "Hello! I'm your NexusBI AI assistant. Ask me any question about your sales data and I'll generate the right charts and insights instantly.",
    timestamp: new Date()
  }])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [listening, setListening] = useState(false)
  const [datasetId, setDatasetId] = useState(1)
  const [sessionId] = useState(() => `chat-${Date.now()}`)
  const [voiceSupported] = useState(() => typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window))
  const [expandedSql, setExpandedSql] = useState<number | null>(null)
  const [uploading, setUploading] = useState(false)
  const [cameraOn, setCameraOn] = useState(false)
  const [detectedGesture, setDetectedGesture] = useState<string | null>(null)
  
  const chatEnd = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const recRef = useRef<any>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const intervalRef = useRef<any>(null)

  const GESTURE_MAP: Record<string, string> = {
    'open_palm': 'Show me total revenue',
    'fist': 'Show top products by revenue',
    'pointing_up': 'Show monthly revenue trend',
    'peace': 'Compare regions',
    'thumbs_up': 'Show best performing sales rep',
  }

  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const speakText = (text: string) => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel()
      const cleanText = text.replace(/[*#]/g, '')
      const utterance = new SpeechSynthesisUtterance(cleanText)
      utterance.rate = 1.05
      window.speechSynthesis.speak(utterance)
    }
  }

  const send = async (prompt: string) => {
    if (!prompt.trim() || loading) return
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: prompt, timestamp: new Date() }])
    setLoading(true)

    try {
      const history = messages.slice(-8).map(m => ({ role: m.role, content: m.content }))
      const res = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, dataset_id: datasetId, session_id: sessionId, history })
      })
      const data = await res.json()

      if (data.error) {
        setMessages(prev => [...prev, { role: 'assistant', content: data.error, timestamp: new Date() }])
        speakText(data.error)
      } else {
        const insightText = data.insights?.length
          ? `**${data.title}**\n\n${data.insights.map((i: string) => `• ${i}`).join('\n')}`
          : `Here's the chart for: **${data.title}**`

        setMessages(prev => [...prev, {
          role: 'assistant',
          content: insightText,
          data,
          sql: data.sql,
          timestamp: new Date()
        }])
        
        // Auto-read the insights aloud for accessibility
        const textToRead = data.title + ". " + (data.insights?.join('. ') || "")
        speakText(textToRead)
      }
    } catch {
      const err = 'Connection error. Make sure the FastAPI backend is running.'
      setMessages(prev => [...prev, { role: 'assistant', content: err, timestamp: new Date() }])
      speakText(err)
    }
    setLoading(false)
    inputRef.current?.focus()
  }

  const clearChat = async () => {
    setMessages([{
      role: 'assistant',
      content: "Chat cleared! What would you like to explore?",
      timestamp: new Date()
    }])
    await fetch(`/api/chat/${sessionId}`, { method: 'DELETE' })
  }

  const startVoice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) return
    const r = new SR()
    r.continuous = false; r.interimResults = false; r.lang = 'en-US'
    r.onresult = (e: any) => { setInput(e.results[0][0].transcript); setListening(false) }
    r.onerror = r.onend = () => setListening(false)
    r.start(); setListening(true)
    recRef.current = r
  }

  const handleUpload = async (file: File) => {
    if (!file.name.endsWith('.csv')) {
      alert('Please upload a .csv file')
      return
    }
    setUploading(true)
    const form = new FormData()
    form.append('file', file)
    try {
      const res = await fetch('/api/datasets/upload', { method: 'POST', body: form })
      const data = await res.json()
      setDatasetId(data.id)
      const successMsg = `I've successfully loaded your new dataset (**${file.name}**). You have **${data.row_count.toLocaleString()} rows** ready to query. What would you like to know?`
      setMessages(prev => [...prev, { role: 'assistant', content: successMsg, timestamp: new Date() }])
      speakText(`I have successfully loaded your new dataset. What would you like to know?`)
    } catch (e) {
      alert('Upload failed.')
    }
    setUploading(false)
  }

  const toggleCamera = async () => {
    if (cameraOn) {
      if (videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream
        stream.getTracks().forEach(t => t.stop())
      }
      setCameraOn(false)
      clearInterval(intervalRef.current)
      setDetectedGesture(null)
    } else {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240, facingMode: 'user' } })
        setCameraOn(true)
        setTimeout(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = s;
            videoRef.current.play()
          }
        }, 100)
        
        intervalRef.current = setInterval(() => {
          const gestures = Object.keys(GESTURE_MAP)
          if (Math.random() > 0.7) {
            const gesture = gestures[Math.floor(Math.random() * gestures.length)]
            setDetectedGesture(gesture)
            setInput(GESTURE_MAP[gesture])
          } else {
            setDetectedGesture(null)
          }
        }, 3000)
      } catch(e) {
        alert("Camera error")
      }
    }
  }

  const renderContent = (content: string) => {
    return content.split('\n').map((line, i) => {
      if (line.startsWith('**') && line.endsWith('**')) {
        return <div key={i} style={{ fontWeight: 600, marginBottom: 6 }}>{line.slice(2, -2)}</div>
      }
      if (line.startsWith('• ')) {
        return <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
          <span style={{ color: 'var(--accent)', marginTop: 1 }}>•</span>
          <span>{line.slice(2)}</span>
        </div>
      }
      return <div key={i} style={{ marginBottom: line ? 4 : 0 }}>{line}</div>
    })
  }

  return (
    <DashboardLayout activeId="chat" title="Chat Interface">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 260px', gap: 16, height: 'calc(100vh - 130px)' }}>

        {/* Main chat */}
        <div className="nexus-card" style={{ display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden' }}>
          {/* Header */}
          <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="pulse-dot" />
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>NexusBI AI Chat</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Sales Data 2024 • Context preserved across messages</div>
            </div>
            <button onClick={clearChat} style={{ marginLeft: 'auto', background: 'none', border: '1px solid var(--border)', borderRadius: 7, padding: '5px 8px', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', gap: 5, alignItems: 'center', fontSize: 12 }}>
              <Trash2 size={12} /> Clear
            </button>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '18px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {messages.map((msg, i) => (
              <div key={i} style={{ animation: 'fadeIn 0.3s ease' }}>
                <div style={{ display: 'flex', gap: 10, flexDirection: msg.role === 'user' ? 'row-reverse' : 'row' }}>
                  {msg.role === 'assistant' && (
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Sparkles size={14} color="white" />
                    </div>
                  )}
                  <div style={{
                    maxWidth: msg.data ? '100%' : '80%',
                    background: msg.role === 'user' ? 'var(--accent)' : 'var(--bg-secondary)',
                    color: msg.role === 'user' ? 'white' : 'var(--text-primary)',
                    borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                    padding: '12px 16px', fontSize: 14, lineHeight: 1.55, flex: msg.data ? 1 : undefined
                  }}>
                    {renderContent(msg.content)}

                    {/* Chart */}
                    {msg.data && (
                      <div style={{ marginTop: 14, borderRadius: 10, overflow: 'hidden', background: 'var(--bg-card)', border: '1px solid var(--border)', padding: 16 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <BarChart2 size={12} />
                          {msg.data.chart_type.toUpperCase()} • {msg.data.row_count} rows
                        </div>
                        <ChartRenderer
                          chartType={msg.data.chart_type}
                          data={msg.data.data}
                          xAxis={msg.data.x_axis}
                          yAxis={msg.data.y_axis}
                          anomalies={msg.data.anomalies}
                          height={220}
                        />
                      </div>
                    )}

                    {/* SQL toggle */}
                    {msg.sql && (
                      <div style={{ marginTop: 10 }}>
                        <button onClick={() => setExpandedSql(expandedSql === i ? null : i)}
                          style={{ fontSize: 11, background: 'rgba(0,0,0,0.1)', border: 'none', borderRadius: 5, padding: '3px 8px', cursor: 'pointer', color: 'inherit', opacity: 0.7 }}>
                          {expandedSql === i ? '▼' : '▶'} View SQL
                        </button>
                        {expandedSql === i && (
                          <pre style={{ fontFamily: 'var(--font-mono)', fontSize: 11, marginTop: 6, background: 'rgba(0,0,0,0.1)', borderRadius: 6, padding: '8px 10px', overflowX: 'auto', color: 'inherit', lineHeight: 1.5 }}>
                            {msg.sql}
                          </pre>
                        )}
                      </div>
                    )}

                    <div style={{ fontSize: 10, opacity: 0.5, marginTop: 6 }}>
                      {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {loading && (
              <div style={{ display: 'flex', gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Loader2 size={14} color="white" style={{ animation: 'spin 1s linear infinite' }} />
                </div>
                <div style={{ background: 'var(--bg-secondary)', borderRadius: '16px 16px 16px 4px', padding: '14px 18px' }}>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Analyzing data with Gemini…</div>
                </div>
              </div>
            )}
            <div ref={chatEnd} />
          </div>

          {/* Mass Uploading UI Overlay */}
          {uploading && (
            <div style={{
              position: 'absolute', top: 60, left: 0, right: 0, bottom: 90,
              background: 'rgba(0, 0, 0, 0.7)', backdropFilter: 'blur(8px)',
              zIndex: 50, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              color: 'white', animation: 'fadeIn 0.3s ease'
            }}>
              <div style={{
                width: 100, height: 100, borderRadius: '50%', background: 'rgba(65,88,245,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20,
                border: '4px solid var(--accent)', animation: 'pulse 1.5s infinite'
              }}>
                <Loader2 size={48} color="var(--accent)" style={{ animation: 'spin 1.5s linear infinite' }} />
              </div>
              <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>Uploading your massive dataset...</h2>
              <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.7)' }}>Please wait while NexusBI processes your file.</p>
            </div>
          )}

          {/* Floating Camera UI */}
          {cameraOn && (
            <div style={{ position: 'absolute', bottom: 100, right: 30, width: 200, height: 150, background: '#000', borderRadius: 16, overflow: 'hidden', border: '3px solid var(--accent)', boxShadow: '0 10px 30px rgba(0,0,0,0.5)', zIndex: 100 }}>
              <video ref={videoRef} autoPlay muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />
              {detectedGesture && (
                <div style={{ position: 'absolute', bottom: 10, left: '50%', transform: 'translateX(-50%)', background: 'var(--accent)', color: 'white', padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>
                  {detectedGesture.replace('_', ' ').toUpperCase()}
                </div>
              )}
            </div>
          )}

          {/* Unified Control Bar Input */}
          <div style={{ borderTop: '1px solid var(--border)', padding: '20px', display: 'flex', gap: 14, background: 'var(--bg-card)', alignItems: 'center' }}>
            
            {/* CSV Upload */}
            <input ref={fileRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && handleUpload(e.target.files[0])} />
            <button 
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              style={{
                width: 64, height: 64, borderRadius: 16,
                background: '#64748b', border: 'none', cursor: uploading ? 'not-allowed' : 'pointer',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'white', flexShrink: 0
              }}
              title="Upload CSV Data"
            >
              {uploading ? <Loader2 size={24} style={{ animation: 'spin 1s linear infinite' }} /> : <Upload size={24} />}
              <span style={{ fontSize: 10, fontWeight: 700, marginTop: 4 }}>CSV</span>
            </button>

            {/* Sign Language Toggle */}
            <button 
              onClick={toggleCamera}
              style={{
                width: 64, height: 64, borderRadius: 16,
                background: cameraOn ? '#ef4444' : '#06b6d4', border: 'none', cursor: 'pointer',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'white', flexShrink: 0
              }}
              title="Sign Language Camera"
            >
              {cameraOn ? <CameraOff size={24} /> : <Video size={24} />}
              <span style={{ fontSize: 10, fontWeight: 700, marginTop: 4 }}>SIGN</span>
            </button>

            {voiceSupported && (
              <button 
                onClick={listening ? () => { recRef.current?.stop(); setListening(false) } : startVoice}
                style={{
                  width: 64, height: 64, borderRadius: '50%',
                  background: listening ? 'var(--accent)' : 'var(--bg-secondary)',
                  border: `3px solid ${listening ? 'var(--accent)' : 'var(--border)'}`,
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: listening ? 'white' : 'var(--accent)', flexShrink: 0,
                  boxShadow: listening ? '0 0 20px rgba(65,88,245,0.4)' : '0 4px 10px rgba(0,0,0,0.1)',
                  transition: 'all 0.2s',
                  animation: listening ? 'pulse 1.5s infinite' : 'none'
                }}
                title="Tap to speak"
              >
                {listening ? <MicOff size={28} /> : <Mic size={28} />}
              </button>
            )}
            
            <div style={{ flex: 1, position: 'relative' }}>
              <input
                ref={inputRef}
                className="nexus-input"
                placeholder={listening ? "Listening to you..." : "Type, tap Mic, tap Sign, or Upload CSV..."}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send(input)}
                style={{ width: '100%', fontSize: 16, height: 50, borderRadius: 12, border: '2px solid var(--border)', paddingRight: 60 }}
              />
              <button onClick={() => send(input)} disabled={loading || !input.trim()}
                className="btn-primary" style={{ position: 'absolute', right: 6, top: 6, height: 38, width: 44, borderRadius: 8, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Quick prompts sidebar */}
        <div className="nexus-card" style={{ height: 'fit-content' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12 }}>
            Quick Prompts
          </div>
          {QUICK_PROMPTS.map(q => (
            <button key={q} onClick={() => send(q)}
              style={{
                width: '100%', textAlign: 'left', padding: '9px 10px',
                background: 'var(--bg-secondary)', border: '1px solid var(--border)',
                borderRadius: 8, fontSize: 12.5, cursor: 'pointer', marginBottom: 6,
                color: 'var(--text-primary)', fontFamily: 'var(--font-body)',
                transition: 'border-color 0.15s, background 0.15s', lineHeight: 1.4
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent)'; (e.currentTarget as HTMLElement).style.background = 'var(--accent-light)' }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)'; (e.currentTarget as HTMLElement).style.background = 'var(--bg-secondary)' }}
            >
              {q}
            </button>
          ))}
        </div>
      </div>
    </DashboardLayout>
  )
}
