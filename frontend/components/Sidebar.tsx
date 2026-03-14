import { useRouter } from 'next/router'
import {
  LayoutDashboard, Activity, Globe, TrendingUp, MessageSquare,
  Lightbulb, Hand, Database, Settings, LogOut, BarChart3, ChevronRight
} from 'lucide-react'

const NAV_SECTIONS = [
  {
    label: 'Analytics',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard', color: '#3b82f6' },
      { id: 'performance', label: 'Content Performance', icon: Activity, path: '/dashboard/performance', color: '#10b981' },
      { id: 'audience', label: 'Audience & Geo', icon: Globe, path: '/dashboard/audience', color: '#eab308' },
      { id: 'simulator', label: 'Revenue Simulator', icon: TrendingUp, path: '/dashboard/simulator', color: '#8b5cf6' },
    ]
  },
  {
    label: 'AI Tools',
    items: [
      { id: 'chat', label: 'Chat Interface', icon: MessageSquare, path: '/dashboard/chat', color: '#ef4444' },
      { id: 'insights', label: 'Generated Insights', icon: Lightbulb, path: '/dashboard/insights', color: '#f97316' },
      { id: 'signlang', label: 'Sign Language Mode', icon: Hand, path: '/dashboard/signlang', color: '#06b6d4' },
    ]
  },
  {
    label: 'Configuration',
    items: [
      { id: 'datasources', label: 'Data Sources (CSV)', icon: Database, path: '/dashboard/datasources', color: '#94a3b8' },
      { id: 'settings', label: 'Settings', icon: Settings, path: '/dashboard/settings', color: '#94a3b8' },
    ]
  }
]

interface SidebarProps {
  activeId: string
  user: { name: string; email: string; role: string } | null
  onLogout: () => void
}

export default function Sidebar({ activeId, user, onLogout }: SidebarProps) {
  const router = useRouter()

  const navigate = (path: string, id: string) => {
    router.push(path)
  }

  return (
    <aside style={{
      width: 240, background: 'var(--sidebar-bg)', display: 'flex', flexDirection: 'column',
      height: '100vh', position: 'fixed', left: 0, top: 0, zIndex: 40,
      borderRight: '1px solid rgba(255,255,255,0.05)'
    }}>
      {/* Logo */}
      <div style={{ padding: '20px 16px 16px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 34, height: 34, background: 'var(--accent)', borderRadius: 9,
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
          }}>
            <BarChart3 size={18} color="white" />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17, color: '#fafaf9' }}>NexusBI</div>
            <div style={{ fontSize: 10, color: 'var(--sidebar-muted)', fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Intelligence Platform</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, overflowY: 'auto', padding: '12px 8px' }}>
        {NAV_SECTIONS.map(section => (
          <div key={section.label} style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--sidebar-muted)', padding: '0 8px 6px' }}>
              {section.label}
            </div>
            {section.items.map(item => {
              const active = activeId === item.id
              const Icon = item.icon
              return (
                <button
                  key={item.id}
                  onClick={() => navigate(item.path, item.id)}
                  onKeyDown={(e) => e.key === 'Enter' && navigate(item.path, item.id)}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: 14,
                    padding: '8px 10px', borderRadius: 12, border: 'none', cursor: 'pointer',
                    background: active ? 'var(--sidebar-active)' : 'transparent',
                    color: active ? 'white' : 'var(--sidebar-text)',
                    fontSize: 14, fontWeight: active ? 600 : 500,
                    fontFamily: 'var(--font-body)', textAlign: 'left',
                    transition: 'all 0.2s', marginBottom: 4
                  }}
                  onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.background = 'var(--sidebar-hover)' }}
                  onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.background = 'transparent' }}
                >
                  <div style={{
                    minWidth: 32, height: 32, borderRadius: 8,
                    background: active ? item.color : `${item.color}25`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: active ? 'white' : item.color,
                    transition: 'all 0.2s'
                  }}>
                    <Icon size={18} style={{ flexShrink: 0 }} />
                  </div>
                  <span style={{ flex: 1, opacity: active ? 1 : 0.8 }}>{item.label}</span>
                  {active && <ChevronRight size={14} style={{ opacity: 0.5, color: 'white' }} />}
                </button>
              )
            })}
          </div>
        ))}
      </nav>

      {/* User footer */}
      <div style={{ padding: '12px 8px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        <button
          onClick={onLogout}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: 10,
            padding: '8px 10px', borderRadius: 8, border: 'none', cursor: 'pointer',
            background: 'transparent', color: 'var(--sidebar-muted)',
            fontSize: 13, fontFamily: 'var(--font-body)', transition: 'color 0.15s, background 0.15s'
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.08)'; (e.currentTarget as HTMLElement).style.color = '#f87171' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--sidebar-muted)' }}
        >
          <LogOut size={14} />
          Sign out
        </button>
        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px' }}>
            <div style={{
              width: 30, height: 30, borderRadius: '50%', background: 'var(--accent)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12, fontWeight: 700, color: 'white', flexShrink: 0
            }}>
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--sidebar-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.name}
              </div>
              <div style={{ fontSize: 11, color: 'var(--sidebar-muted)', textTransform: 'capitalize' }}>{user.role}</div>
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}
