import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { AuthProvider, useAuth } from '../hooks/useAuth'
import { Eye, EyeOff, BarChart3, Loader2, ArrowRight } from 'lucide-react'

function AuthForm() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirm: '',
    role: 'analyst', organization: '', remember: false
  })
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { login, signup, user } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (user) router.push('/dashboard')
  }, [user])

  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }))

  const validate = () => {
    if (!form.email.includes('@')) return 'Enter a valid email'
    if (form.password.length < 6) return 'Password must be at least 6 characters'
    if (mode === 'signup') {
      if (!form.name.trim()) return 'Name is required'
      if (form.password !== form.confirm) return 'Passwords do not match'
    }
    return ''
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const err = validate()
    if (err) { setError(err); return }
    setLoading(true); setError('')
    try {
      if (mode === 'signin') {
        await login(form.email, form.password)
      } else {
        await signup({ name: form.name, email: form.email, password: form.password, role: form.role, organization: form.organization })
      }
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  // Demo quick-fill
  const demoLogin = async () => {
    setLoading(true)
    try {
      await login('demo@nexusbi.io', 'demo1234')
    } catch {
      // Try signing up first
      try {
        await signup({ name: 'Demo User', email: 'demo@nexusbi.io', password: 'demo1234', role: 'analyst', organization: 'NexusBI Demo' })
      } catch {}
    } finally { setLoading(false) }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--bg-primary)' }}>
      {/* Left panel */}
      <div style={{
        flex: '0 0 420px', background: 'var(--sidebar-bg)', display: 'flex',
        flexDirection: 'column', justifyContent: 'space-between', padding: '48px 40px'
      }} className="hidden md:flex">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 48 }}>
            <div style={{
              width: 36, height: 36, background: 'var(--accent)',
              borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <BarChart3 size={20} color="white" />
            </div>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, color: '#fafaf9' }}>
              NexusBI
            </span>
          </div>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 36, fontWeight: 700, color: '#fafaf9', lineHeight: 1.15, margin: '0 0 16px' }}>
              Intelligence<br />from your data,<br />instantly.
            </h1>
            <p style={{ color: 'var(--sidebar-muted)', fontSize: 15, lineHeight: 1.6 }}>
              Ask questions in plain English. NexusBI generates SQL, picks the right charts, and surfaces insights — no technical skills required.
            </p>
          </div>
        </div>

        {/* Testimonial */}
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.07)', paddingTop: 24 }}>
          <p style={{ color: 'var(--sidebar-muted)', fontSize: 13, fontStyle: 'italic', marginBottom: 12 }}>
            "NexusBI replaced three separate BI tools. Our whole team now gets answers in seconds."
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: 'white' }}>
              AK
            </div>
            <div>
              <div style={{ color: '#d6d3d1', fontSize: 13, fontWeight: 500 }}>Alice Kim</div>
              <div style={{ color: 'var(--sidebar-muted)', fontSize: 12 }}>Head of Analytics, Meridian</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={{ width: '100%', maxWidth: 400 }}>
          {/* Mobile logo */}
          <div className="flex md:hidden" style={{ alignItems: 'center', gap: 8, marginBottom: 32 }}>
            <div style={{ width: 32, height: 32, background: 'var(--accent)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <BarChart3 size={16} color="white" />
            </div>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700 }}>NexusBI</span>
          </div>

          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, marginBottom: 6 }}>
            {mode === 'signin' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 28 }}>
            {mode === 'signin' ? 'Sign in to your NexusBI workspace' : 'Start turning data into insights'}
          </p>

          {/* Demo button */}
          <button
            onClick={demoLogin} disabled={loading}
            style={{
              width: '100%', padding: '10px', marginBottom: 20,
              background: 'var(--bg-secondary)', border: '1px solid var(--border)',
              borderRadius: 10, fontSize: 14, cursor: 'pointer', color: 'var(--text-primary)',
              fontFamily: 'var(--font-body)', display: 'flex', alignItems: 'center',
              justifyContent: 'center', gap: 8, transition: 'border-color 0.15s'
            }}
          >
            <BarChart3 size={16} color="var(--accent)" />
            Continue with Demo Account
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
            <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>or</span>
            <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          </div>

          <form onSubmit={submit}>
            {mode === 'signup' && (
              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 13, fontWeight: 500, display: 'block', marginBottom: 6 }}>Full name</label>
                <input className="nexus-input" placeholder="Alex Johnson" value={form.name} onChange={e => set('name', e.target.value)} />
              </div>
            )}

            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 13, fontWeight: 500, display: 'block', marginBottom: 6 }}>Email</label>
              <input className="nexus-input" type="email" placeholder="you@company.com" value={form.email} onChange={e => set('email', e.target.value)} />
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 13, fontWeight: 500, display: 'block', marginBottom: 6 }}>Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  className="nexus-input" type={showPw ? 'text' : 'password'}
                  placeholder="••••••••" value={form.password}
                  onChange={e => set('password', e.target.value)}
                  style={{ paddingRight: 40 }}
                />
                <button type="button" onClick={() => setShowPw(v => !v)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 0 }}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <>
                <div style={{ marginBottom: 14 }}>
                  <label style={{ fontSize: 13, fontWeight: 500, display: 'block', marginBottom: 6 }}>Confirm password</label>
                  <input className="nexus-input" type="password" placeholder="••••••••" value={form.confirm} onChange={e => set('confirm', e.target.value)} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
                  <div>
                    <label style={{ fontSize: 13, fontWeight: 500, display: 'block', marginBottom: 6 }}>Role</label>
                    <select className="nexus-input" value={form.role} onChange={e => set('role', e.target.value)}
                      style={{ background: 'var(--bg-card)' }}>
                      <option value="analyst">Analyst</option>
                      <option value="manager">Manager</option>
                      <option value="executive">Executive</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 13, fontWeight: 500, display: 'block', marginBottom: 6 }}>Organization</label>
                    <input className="nexus-input" placeholder="Acme Corp" value={form.organization} onChange={e => set('organization', e.target.value)} />
                  </div>
                </div>
              </>
            )}

            {mode === 'signin' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
                <input type="checkbox" id="remember" checked={form.remember} onChange={e => set('remember', e.target.checked)} style={{ accentColor: 'var(--accent)' }} />
                <label htmlFor="remember" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Remember me</label>
              </div>
            )}

            {error && (
              <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#ef4444', marginBottom: 16 }}>
                {error}
              </div>
            )}

            <button type="submit" className="btn-primary" disabled={loading}
              style={{ width: '100%', padding: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              {loading ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : null}
              {loading ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          <p style={{ fontSize: 13, color: 'var(--text-secondary)', textAlign: 'center', marginTop: 20 }}>
            {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
            <button onClick={() => { setMode(m => m === 'signin' ? 'signup' : 'signin'); setError('') }}
              style={{ background: 'none', border: 'none', color: 'var(--accent)', fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 13 }}>
              {mode === 'signin' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function AuthPage() {
  return (
    <AuthProvider>
      <AuthForm />
    </AuthProvider>
  )
}
