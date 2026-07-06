import React from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', glyph: '01' },
  { to: '/students', label: 'Students', glyph: '02' },
  { to: '/fee-records', label: 'Fee Records', glyph: '03' },
  { to: '/templates', label: 'Templates', glyph: '04' },
  { to: '/reminders', label: 'Reminder Schedule', glyph: '05' },
  { to: '/logs', label: 'Delivery Log', glyph: '06' },
]

export default function AppLayout() {
  const { user, logout, isAdmin } = useAuth()

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-mark">FR</span>
          <div>
            <div className="brand-title">Fee Reminder</div>
            <div className="brand-sub">Service Console</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}
            >
              <span className="nav-glyph">{item.glyph}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="user-avatar">{(user?.full_name || user?.username || '?').charAt(0).toUpperCase()}</div>
            <div>
              <div className="user-name">{user?.full_name || user?.username}</div>
              <div className="user-role">{isAdmin ? 'Administrator' : 'Staff'}</div>
            </div>
          </div>
          <button className="btn-ghost btn-sm" onClick={logout}>Sign out</button>
        </div>
      </aside>

      <main className="main-area">
        <Outlet />
      </main>
    </div>
  )
}
