import { TrendingUp, TrendingDown } from 'lucide-react'
import { ReactNode } from 'react'

interface KpiCardProps {
  label: string
  value: number | string
  change?: number
  prefix?: string
  suffix?: string
  icon?: ReactNode
  loading?: boolean
}

const fmt = (v: number | string) => {
  if (typeof v !== 'number') return v
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`
  if (v >= 1_000) return `${(v / 1_000).toFixed(1)}K`
  return v.toFixed(v % 1 !== 0 ? 2 : 0)
}

export default function KpiCard({ label, value, change, prefix = '', suffix = '', icon, loading }: KpiCardProps) {
  const isUp = (change || 0) >= 0

  if (loading) {
    return (
      <div className="nexus-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="skeleton" style={{ height: 14, width: '60%' }} />
        <div className="skeleton" style={{ height: 28, width: '80%' }} />
        <div className="skeleton" style={{ height: 12, width: '40%' }} />
      </div>
    )
  }

  return (
    <div className="nexus-card" style={{ transition: 'transform 0.15s, box-shadow 0.15s', cursor: 'default' }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'
        ;(e.currentTarget as HTMLElement).style.boxShadow = '0 8px 24px rgba(0,0,0,0.1)'
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'
        ;(e.currentTarget as HTMLElement).style.boxShadow = 'none'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
          {label}
        </div>
        {icon && (
          <div style={{
            width: 32, height: 32, background: 'var(--accent-light)', borderRadius: 8,
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)'
          }}>
            {icon}
          </div>
        )}
      </div>

      <div style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 8 }}>
        {prefix}{fmt(value)}{suffix}
      </div>

      {change !== undefined && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: isUp ? '#22c55e' : '#ef4444' }}>
          {isUp ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
          <span style={{ fontWeight: 500 }}>{isUp ? '+' : ''}{change.toFixed(1)}%</span>
          <span style={{ color: 'var(--text-muted)' }}>vs last period</span>
        </div>
      )}
    </div>
  )
}
