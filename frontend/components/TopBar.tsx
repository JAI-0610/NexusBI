import { useState, useEffect, useRef } from 'react'
import { Search, Bell, Sun, Moon, Command, X } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'

interface TopBarProps {
  title: string
  onCommand?: (cmd: string) => void
}

const COMMANDS = [
  { label: 'Go to Dashboard', action: 'nav:dashboard' },
  { label: 'Go to Chat Interface', action: 'nav:chat' },
  { label: 'Go to Revenue Simulator', action: 'nav:simulator' },
  { label: 'Upload CSV Dataset', action: 'nav:datasources' },
  { label: 'Toggle theme', action: 'theme:toggle' },
  { label: 'Show Sales by Region', action: 'query:sales_by_region' },
  { label: 'Monthly Revenue Trend', action: 'query:monthly_revenue' },
  { label: 'Top Products', action: 'query:top_products' },
]

export default function TopBar({ title, onCommand }: TopBarProps) {
  const { theme, toggle } = useTheme()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [notifications] = useState(3)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setPaletteOpen(v => !v)
      }
      if (e.key === 'Escape') setPaletteOpen(false)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  useEffect(() => {
    if (paletteOpen) setTimeout(() => inputRef.current?.focus(), 50)
  }, [paletteOpen])

  const filtered = COMMANDS.filter(c => c.label.toLowerCase().includes(query.toLowerCase()))

  const runCommand = (action: string) => {
    setPaletteOpen(false)
    setQuery('')
    if (action === 'theme:toggle') toggle()
    else onCommand?.(action)
  }

  return (
    <>
      <header style={{
        position: 'sticky', top: 0, zIndex: 30,
        background: 'var(--bg-primary)', borderBottom: '1px solid var(--border)',
        padding: '0 24px', height: 58, display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', backdropFilter: 'blur(8px)',
        gap: 16
      }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 600 }}>{title}</div>

        {/* Search bar */}
        <button
          onClick={() => setPaletteOpen(true)}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: 'var(--bg-secondary)', border: '1px solid var(--border)',
            borderRadius: 8, padding: '7px 14px', cursor: 'pointer',
            color: 'var(--text-muted)', fontSize: 13, fontFamily: 'var(--font-body)',
            flex: 1, maxWidth: 320, transition: 'border-color 0.15s'
          }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)'}
        >
          <Search size={14} />
          <span style={{ flex: 1, textAlign: 'left' }}>Search or run command…</span>
          <span style={{
            fontSize: 11, background: 'var(--border)', padding: '2px 6px',
            borderRadius: 4, fontFamily: 'var(--font-mono)', display: 'flex', alignItems: 'center', gap: 2
          }}>
            <Command size={10} />K
          </span>
        </button>

        {/* Right actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {/* Notifications */}
          <button style={{
            position: 'relative', background: 'none', border: '1px solid var(--border)',
            borderRadius: 8, width: 36, height: 36, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'var(--text-secondary)', transition: 'background 0.15s'
          }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--bg-secondary)'}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'none'}
          >
            <Bell size={15} />
            {notifications > 0 && (
              <span style={{
                position: 'absolute', top: 6, right: 6, width: 6, height: 6,
                background: 'var(--accent)', borderRadius: '50%'
              }} />
            )}
          </button>

          {/* Theme toggle */}
          <button
            onClick={toggle}
            style={{
              background: 'none', border: '1px solid var(--border)',
              borderRadius: 8, width: 36, height: 36, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--text-secondary)', transition: 'background 0.15s'
            }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--bg-secondary)'}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'none'}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </header>

      {/* Command palette */}
      {paletteOpen && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 100,
          background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
          paddingTop: '15vh'
        }} onClick={() => setPaletteOpen(false)}>
          <div onClick={e => e.stopPropagation()} style={{
            width: '100%', maxWidth: 520,
            background: 'var(--bg-card)', borderRadius: 14,
            border: '1px solid var(--border-strong)',
            boxShadow: '0 24px 64px rgba(0,0,0,0.3)',
            overflow: 'hidden', animation: 'slideUp 0.2s ease'
          }}>
            {/* Input */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
              <Search size={16} color="var(--text-muted)" />
              <input
                ref={inputRef}
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search commands…"
                style={{
                  flex: 1, background: 'none', border: 'none', outline: 'none',
                  color: 'var(--text-primary)', fontSize: 15, fontFamily: 'var(--font-body)'
                }}
              />
              <button onClick={() => setPaletteOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 0 }}>
                <X size={16} />
              </button>
            </div>

            {/* Results */}
            <div style={{ maxHeight: 320, overflowY: 'auto', padding: 6 }}>
              {filtered.length === 0 && (
                <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>No commands found</div>
              )}
              {filtered.map((cmd, i) => (
                <button key={i} onClick={() => runCommand(cmd.action)}
                  style={{
                    width: '100%', textAlign: 'left', padding: '10px 12px',
                    background: 'none', border: 'none', cursor: 'pointer',
                    fontSize: 14, color: 'var(--text-primary)', fontFamily: 'var(--font-body)',
                    borderRadius: 8, display: 'flex', alignItems: 'center', gap: 10,
                    transition: 'background 0.1s'
                  }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--bg-secondary)'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'none'}
                >
                  <Command size={13} color="var(--text-muted)" />
                  {cmd.label}
                </button>
              ))}
            </div>

            <div style={{ padding: '8px 16px', borderTop: '1px solid var(--border)', fontSize: 11, color: 'var(--text-muted)', display: 'flex', gap: 16 }}>
              <span>↑↓ Navigate</span><span>↵ Select</span><span>Esc Close</span>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
