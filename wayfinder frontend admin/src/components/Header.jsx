import { useLocation } from 'react-router-dom'
import { Bell, Sun, Search, ChevronDown, Menu } from 'lucide-react'
import './Header.css'

const pageMeta = {
  '/':          { title: 'Dashboard',  subtitle: 'Overview of campus navigation system',      icon: '⊞' },
  '/locations': { title: 'Locations',  subtitle: 'Manage all campus locations and their information', icon: '📍' },
  '/routes':    { title: 'Routes',     subtitle: 'Manage all campus routes and their information',    icon: '🔀' },
  '/qr-codes':  { title: 'QR Codes',   subtitle: 'Manage all campus QR codes and their information',  icon: '⊞' },
  '/reports':   { title: 'Reports',    subtitle: 'Track performance, analyze usage and generate insights', icon: '📊' },
  '/buildings': { title: 'Buildings',  subtitle: 'Manage all campus buildings',                icon: '🏢' },
  '/landmarks': { title: 'Landmarks',  subtitle: 'Manage all campus landmarks',                icon: '🚩' },
  '/settings':  { title: 'Settings',   subtitle: 'System configuration and preferences',       icon: '⚙' },
}

export default function Header({ onMenuToggle }) {
  const { pathname } = useLocation()
  const meta = pageMeta[pathname] || pageMeta['/']

  const searchPlaceholder = {
    '/':          'Search anything...',
    '/locations': 'Search locations...',
    '/routes':    'Search routes...',
    '/qr-codes':  'Search QR codes...',
    '/reports':   'Search reports...',
  }[pathname] || 'Search...'

  return (
    <header className="header">
      <div className="header-left">
        <button className="header-menu-btn" onClick={onMenuToggle} id="sidebar-toggle">
          <Menu size={20} />
        </button>
        <div className="header-title-block">
          <h1 className="header-title">{meta.title}</h1>
          <p className="header-subtitle">{meta.subtitle}</p>
        </div>
      </div>

      <div className="header-center">
        <div className="header-search">
          <Search size={15} className="header-search-icon" />
          <input
            type="text"
            placeholder={searchPlaceholder}
            className="header-search-input"
            id="global-search"
          />
          <span className="header-search-shortcut">⌘K</span>
        </div>
      </div>

      <div className="header-right">
        <button className="header-icon-btn" id="theme-toggle" title="Toggle theme">
          <Sun size={18} />
        </button>
        <button className="header-icon-btn notif-btn" id="notifications-btn" title="Notifications">
          <Bell size={18} />
          <span className="notif-badge">3</span>
        </button>
        <div className="header-admin">
          <div className="admin-avatar">A</div>
          <div className="admin-info">
            <span className="admin-name">Admin</span>
            <span className="admin-role">Super Admin</span>
          </div>
          <ChevronDown size={14} color="var(--text-secondary)" />
        </div>
      </div>
    </header>
  )
}
