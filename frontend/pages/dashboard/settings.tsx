import { useState } from 'react'
import { Save, Key, Database, Bell, Palette, User, Check } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import { useTheme } from '../../hooks/useTheme'

export default function Settings() {
  const { theme, toggle } = useTheme()
  const [saved, setSaved] = useState(false)
  const [form, setForm] = useState({
    geminiKey: '',
    dbPath: './nexusbi.db',
    notifications: true,
    autoInsights: false,
    defaultDataset: '1',
  })

  const save = () => {
    // In production: POST to /api/settings
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }))

  const SECTIONS = [
    {
      icon: Key, label: 'API Keys',
      content: (
        <div>
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 13, fontWeight: 500, display: 'block', marginBottom: 6 }}>
              Gemini API Key
            </label>
            <input className="nexus-input" type="password" placeholder="AIza..." value={form.geminiKey}
              onChange={e => set('geminiKey', e.target.value)} style={{ fontFamily: 'var(--font-mono)' }} />
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
              Get your key from <a href="https://aistudio.google.com" target="_blank" style={{ color: 'var(--accent)' }}>Google AI Studio</a>. Set as env var: GEMINI_API_KEY
            </div>
          </div>
        </div>
      )
    },
    {
      icon: Database, label: 'Database',
      content: (
        <div>
          <label style={{ fontSize: 13, fontWeight: 500, display: 'block', marginBottom: 6 }}>Database Path (SQLite)</label>
          <input className="nexus-input" value={form.dbPath} onChange={e => set('dbPath', e.target.value)}
            style={{ fontFamily: 'var(--font-mono)' }} />
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
            Set DB_PATH env var to override. For PostgreSQL, update main.py to use asyncpg.
          </div>
        </div>
      )
    },
    {
      icon: Palette, label: 'Appearance',
      content: (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 500 }}>Theme</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Currently using {theme} mode</div>
          </div>
          <button onClick={toggle}
            style={{
              background: 'var(--bg-secondary)', border: '1px solid var(--border)',
              borderRadius: 8, padding: '7px 16px', cursor: 'pointer',
              fontSize: 13, fontFamily: 'var(--font-body)', color: 'var(--text-primary)'
            }}>
            Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode
          </button>
        </div>
      )
    },
    {
      icon: Bell, label: 'Notifications & Behavior',
      content: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[
            { key: 'notifications', label: 'Show anomaly notifications', desc: 'Alert when data spikes or drops detected' },
            { key: 'autoInsights', label: 'Auto-generate insights on load', desc: 'Run AI analysis when dashboard loads' },
          ].map(item => (
            <div key={item.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 500 }}>{item.label}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{item.desc}</div>
              </div>
              <div
                onClick={() => set(item.key, !(form as any)[item.key])}
                style={{
                  width: 44, height: 24, borderRadius: 12, cursor: 'pointer',
                  background: (form as any)[item.key] ? 'var(--accent)' : 'var(--border-strong)',
                  position: 'relative', transition: 'background 0.2s', flexShrink: 0
                }}
              >
                <div style={{
                  width: 18, height: 18, borderRadius: '50%', background: 'white',
                  position: 'absolute', top: 3,
                  left: (form as any)[item.key] ? 23 : 3,
                  transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                }} />
              </div>
            </div>
          ))}
        </div>
      )
    },
  ]

  return (
    <DashboardLayout activeId="settings" title="Settings">
      <div style={{ maxWidth: 640 }}>
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, margin: '0 0 6px' }}>Settings</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Configure your NexusBI instance.</p>
        </div>

        {SECTIONS.map(section => (
          <div key={section.label} className="nexus-card" style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
              <section.icon size={15} color="var(--accent)" />
              <span style={{ fontWeight: 600, fontSize: 14 }}>{section.label}</span>
            </div>
            {section.content}
          </div>
        ))}

        <button onClick={save} className="btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 24px' }}>
          {saved ? <Check size={15} /> : <Save size={15} />}
          {saved ? 'Saved!' : 'Save Settings'}
        </button>
      </div>
    </DashboardLayout>
  )
}
