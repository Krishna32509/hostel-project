// src/components/Layout.jsx
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import {
  LayoutDashboard, Users, DoorOpen, GitBranch,
  MessageSquareWarning, UserCog, LogOut, Building2
} from 'lucide-react'

const NAV = [
  { to: '/dashboard',   icon: LayoutDashboard,       label: 'Dashboard' },
  { to: '/students',    icon: Users,                  label: 'Students' },
  { to: '/rooms',       icon: DoorOpen,               label: 'Rooms' },
  { to: '/allocations', icon: GitBranch,              label: 'Allocations' },
  { to: '/complaints',  icon: MessageSquareWarning,   label: 'Complaints' },
  { to: '/staff',       icon: UserCog,                label: 'Staff' },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>

      {/* ── Sidebar ─────────────────────────── */}
      <aside style={{
        width: 240, background: 'var(--navy)', display: 'flex',
        flexDirection: 'column', position: 'fixed', top: 0, left: 0,
        height: '100vh', zIndex: 100, borderRight: '1px solid var(--navy-border)'
      }}>
        {/* Logo */}
        <div style={{ padding: '28px 24px 20px', borderBottom: '1px solid var(--navy-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 36, height: 36, background: 'var(--accent)',
              borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <Building2 size={20} color="#fff" />
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15, color: '#fff', lineHeight: 1.2 }}>
                HMS
              </div>
              <div style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.45)', letterSpacing: '0.05em' }}>
                THAPAR INSTITUTE
              </div>
            </div>
          </div>
        </div>

        {/* Nav links */}
        <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 2 }}>
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 12px', borderRadius: 8,
              textDecoration: 'none', fontSize: 14, fontWeight: 500,
              transition: 'all .15s',
              background: isActive ? 'rgba(232,100,26,0.15)' : 'transparent',
              color: isActive ? 'var(--accent)' : 'rgba(255,255,255,0.6)',
              borderLeft: isActive ? '3px solid var(--accent)' : '3px solid transparent',
            })}>
              <Icon size={17} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User + logout */}
        <div style={{ padding: '16px 12px', borderTop: '1px solid var(--navy-border)' }}>
          <div style={{ padding: '10px 12px', marginBottom: 4 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: '#fff' }}>{user?.name}</div>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {user?.role}
            </div>
          </div>
          <button onClick={handleLogout} className="btn btn-ghost" style={{
            width: '100%', justifyContent: 'center', color: 'rgba(255,255,255,0.5)',
            borderColor: 'var(--navy-border)', fontSize: 13
          }}>
            <LogOut size={15} /> Logout
          </button>
        </div>
      </aside>

      {/* ── Main content ────────────────────── */}
      <main style={{ marginLeft: 240, flex: 1, padding: '32px 36px', minHeight: '100vh' }}>
        <Outlet />
      </main>
    </div>
  )
}
