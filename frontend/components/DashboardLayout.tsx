import { useEffect, ReactNode } from 'react'
import { useRouter } from 'next/router'
import { AuthProvider, useAuth } from '../hooks/useAuth'
import Sidebar from './Sidebar'
import TopBar from './TopBar'

interface LayoutProps {
  children: ReactNode
  activeId: string
  title: string
}

function LayoutInner({ children, activeId, title }: LayoutProps) {
  const { user, logout, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && !user) router.push('/')
  }, [user, loading])

  const handleCommand = (action: string) => {
    if (action.startsWith('nav:')) {
      const id = action.replace('nav:', '')
      const paths: Record<string, string> = {
        dashboard: '/dashboard',
        chat: '/dashboard/chat',
        simulator: '/dashboard/simulator',
        datasources: '/dashboard/datasources',
        performance: '/dashboard/performance',
        audience: '/dashboard/audience',
        insights: '/dashboard/insights',
        settings: '/dashboard/settings',
        signlang: '/dashboard/signlang',
      }
      if (paths[id]) router.push(paths[id])
    }
  }

  if (loading || !user) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="skeleton" style={{ width: 120, height: 20 }} />
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar activeId={activeId} user={user} onLogout={logout} />
      <div style={{ marginLeft: 240, flex: 1, display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <TopBar title={title} onCommand={handleCommand} />
        <main style={{ flex: 1, padding: '24px', maxWidth: 1400 }}>
          {children}
        </main>
      </div>
    </div>
  )
}

export default function DashboardLayout(props: LayoutProps) {
  return (
    <AuthProvider>
      <LayoutInner {...props} />
    </AuthProvider>
  )
}
