import { useState, useRef, useEffect } from 'react'
import { Hand, Camera, CameraOff, Zap, Info, AlertCircle } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import { useRouter } from 'next/router'

// Simulated gesture → query mapping
// Replace processFrame() with a real ML model (e.g. MediaPipe Hands + TF.js classifier)
const GESTURE_MAP: Record<string, string> = {
  'open_palm': 'Show me total revenue',
  'fist': 'Show top products by revenue',
  'pointing_up': 'Show monthly revenue trend',
  'peace': 'Compare regions',
  'thumbs_up': 'Show best performing sales rep',
}

export default function SignLanguageMode() {
  const [cameraOn, setCameraOn] = useState(false)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [detectedGesture, setDetectedGesture] = useState<string | null>(null)
  const [query, setQuery] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [permission, setPermission] = useState<'unknown' | 'granted' | 'denied'>('unknown')
  const [processing, setProcessing] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const intervalRef = useRef<any>(null)
  const router = useRouter()

  const startCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } })
      setStream(s)
      setPermission('granted')
      setCameraOn(true)
      setError('')
      if (videoRef.current) {
        videoRef.current.srcObject = s
        videoRef.current.play()
      }
      // Start simulated gesture detection loop
      // In production: replace with actual frame processing + ML model
      startGestureDetection()
    } catch (e: any) {
      setError(e.name === 'NotAllowedError' ? 'Camera permission denied. Please allow camera access.' : 'Could not access camera: ' + e.message)
      setPermission('denied')
    }
  }

  const stopCamera = () => {
    stream?.getTracks().forEach(t => t.stop())
    setStream(null)
    setCameraOn(false)
    clearInterval(intervalRef.current)
    setDetectedGesture(null)
  }

  /**
   * processFrame() — STUB
   * In production: capture videoRef.current into a canvas, run it through
   * MediaPipe Hands or a TensorFlow.js gesture classifier, and return a gesture label.
   * Currently simulates random gesture detection for demo purposes.
   */
  const processFrame = (): string | null => {
    // Simulated detection — replace with real model inference
    const gestures = Object.keys(GESTURE_MAP)
    if (Math.random() > 0.7) {
      return gestures[Math.floor(Math.random() * gestures.length)]
    }
    return null
  }

  const startGestureDetection = () => {
    intervalRef.current = setInterval(() => {
      if (!videoRef.current) return
      setProcessing(true)
      // Simulate async model inference
      setTimeout(() => {
        const gesture = processFrame()
        if (gesture) {
          setDetectedGesture(gesture)
          const q = GESTURE_MAP[gesture]
          setQuery(q)
        }
        setProcessing(false)
      }, 200)
    }, 2000)
  }

  const sendToChat = () => {
    if (query) {
      router.push({ pathname: '/dashboard/chat', query: { prompt: query } })
    }
  }

  useEffect(() => { return () => { stopCamera(); clearInterval(intervalRef.current) } }, [])

  const GESTURE_ICONS: Record<string, string> = {
    'open_palm': '✋', 'fist': '✊', 'pointing_up': '☝️', 'peace': '✌️', 'thumbs_up': '👍'
  }

  return (
    <DashboardLayout activeId="signlang" title="Sign Language Mode">
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, margin: 0 }}>Sign Language Mode</h2>
          <span style={{ background: 'rgba(245,158,11,0.1)', color: '#f59e0b', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 99, padding: '3px 10px', fontSize: 11, fontWeight: 600 }}>
            PROTOTYPE
          </span>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: 0 }}>
          Use hand gestures via your camera to generate queries. Currently uses simulated gesture detection — plug in a real ML model to extend.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20 }}>

        {/* Camera view */}
        <div className="nexus-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <Camera size={16} color="var(--accent)" />
            <span style={{ fontWeight: 600, fontSize: 15 }}>Camera Feed</span>
            {cameraOn && (
              <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#22c55e' }}>
                <div className="pulse-dot" />
                Live • Gesture detection active
              </div>
            )}
            {processing && (
              <div style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-muted)' }}>
                Analyzing frame…
              </div>
            )}
          </div>

          {/* Video */}
          <div style={{
            background: 'var(--bg-secondary)', borderRadius: 12, overflow: 'hidden',
            aspectRatio: '4/3', position: 'relative', marginBottom: 16,
            border: '2px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            {cameraOn ? (
              <>
                <video ref={videoRef} autoPlay muted playsInline
                  style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />
                {/* Overlay for hand tracking area */}
                <div style={{
                  position: 'absolute', inset: '15%',
                  border: '2px dashed rgba(65,88,245,0.4)', borderRadius: 16,
                  pointerEvents: 'none'
                }} />
                <div style={{
                  position: 'absolute', bottom: 12, left: 12,
                  background: 'rgba(0,0,0,0.7)', borderRadius: 8, padding: '6px 12px',
                  fontSize: 12, color: 'white'
                }}>
                  Position hands in the dashed area
                </div>
                {detectedGesture && (
                  <div style={{
                    position: 'absolute', top: 12, right: 12,
                    background: 'rgba(65,88,245,0.9)', borderRadius: 8, padding: '6px 12px',
                    fontSize: 13, color: 'white', fontWeight: 500,
                    display: 'flex', alignItems: 'center', gap: 6
                  }}>
                    <Zap size={12} />
                    {GESTURE_ICONS[detectedGesture]} {detectedGesture.replace(/_/g, ' ')}
                  </div>
                )}
              </>
            ) : (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>
                <Hand size={48} style={{ marginBottom: 12, opacity: 0.3 }} />
                <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 6 }}>Camera not active</div>
                <div style={{ fontSize: 13 }}>Click the button below to start gesture detection</div>
              </div>
            )}
          </div>

          {error && (
            <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#ef4444', marginBottom: 12, display: 'flex', gap: 8 }}>
              <AlertCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
              {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: 14, flexDirection: 'column' }}>
            <button
              onClick={cameraOn ? stopCamera : startCamera}
              style={{
                width: '100%', height: 80, borderRadius: 16, cursor: 'pointer',
                background: cameraOn ? 'rgba(239,68,68,0.1)' : 'var(--accent)',
                border: `3px solid ${cameraOn ? '#ef4444' : 'var(--accent)'}`,
                color: cameraOn ? '#ef4444' : 'white',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8,
                transition: 'all 0.2s', boxShadow: cameraOn ? 'none' : '0 10px 25px rgba(65,88,245,0.3)'
              }}
            >
              {cameraOn ? (
                <>
                  <CameraOff size={32} />
                  <span style={{ fontSize: 16, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Stop Camera</span>
                </>
              ) : (
                <>
                  <Camera size={32} />
                  <span style={{ fontSize: 16, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Start Camera</span>
                </>
              )}
            </button>

            {query && (
              <button onClick={sendToChat} 
                style={{ 
                  width: '100%', height: 80, borderRadius: 16, cursor: 'pointer',
                  background: '#10b981', border: 'none', color: 'white',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8,
                  boxShadow: '0 10px 25px rgba(16,185,129,0.3)', transition: 'all 0.2s', animation: 'fadeIn 0.3s ease'
                }}>
                <Zap size={32} />
                <span style={{ fontSize: 16, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Send to Chat</span>
              </button>
            )}
          </div>
        </div>

        {/* Gesture guide + detected */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Detected gesture */}
          {detectedGesture && (
            <div className="nexus-card" style={{ background: 'var(--accent-light)', border: '1px solid rgba(65,88,245,0.3)' }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-text)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                Detected Gesture
              </div>
              <div style={{ fontSize: 28, marginBottom: 8 }}>{GESTURE_ICONS[detectedGesture]}</div>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>
                {detectedGesture.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>→ "{query}"</div>
            </div>
          )}

          {/* Gesture guide */}
          <div className="nexus-card">
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12 }}>
              Gesture Reference
            </div>
            {Object.entries(GESTURE_MAP).map(([gesture, q]) => (
              <div key={gesture} style={{
                display: 'flex', alignItems: 'flex-start', gap: 10,
                padding: '8px 0', borderBottom: '1px solid var(--border)'
              }}>
                <span style={{ fontSize: 20, flexShrink: 0 }}>{GESTURE_ICONS[gesture]}</span>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, textTransform: 'capitalize' }}>
                    {gesture.replace(/_/g, ' ')}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{q}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Dev note */}
          <div className="nexus-card" style={{ background: 'rgba(245,158,11,0.05)', border: '1px solid rgba(245,158,11,0.2)' }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <Info size={14} color="#f59e0b" style={{ flexShrink: 0, marginTop: 1 }} />
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                <strong>Developer note:</strong> Replace <code style={{ fontFamily: 'var(--font-mono)', background: 'var(--bg-secondary)', padding: '1px 4px', borderRadius: 4 }}>processFrame()</code> in <code style={{ fontFamily: 'var(--font-mono)', background: 'var(--bg-secondary)', padding: '1px 4px', borderRadius: 4 }}>signlang.tsx</code> with MediaPipe Hands + TF.js classifier for real gesture recognition.
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
