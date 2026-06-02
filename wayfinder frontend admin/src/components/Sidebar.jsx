import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Building2, MapPin, QrCode,
  Route, Flag, BarChart2, Settings, Headphones, Network, MessageSquare
} from 'lucide-react'
import './Sidebar.css'

const navItems = [
  { to: '/',          label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/buildings', label: 'Buildings', icon: Building2 },
  { to: '/locations', label: 'Locations', icon: MapPin },
  { to: '/qr-codes',  label: 'QR Codes',  icon: QrCode },
  { to: '/routes',    label: 'Routes',    icon: Route },
  { to: '/graph-editor', label: 'Graph Editor', icon: Network },
  { to: '/route-testing', label: 'Route Testing', icon: Route },
  { to: '/landmarks', label: 'Landmarks', icon: Flag },
  { to: '/feedback',  label: 'Feedback',  icon: MessageSquare },
  { to: '/reports',   label: 'Reports',   icon: BarChart2 },
  { to: '/settings',  label: 'Settings',  icon: Settings },
]

export default function Sidebar() {
  return (
    <aside className="sidebar">
      {/* ── Logo ── */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          {/* Circular location-pin logo matching screenshot */}
          <svg width="38" height="38" viewBox="0 0 38 38" fill="none">
            <circle cx="19" cy="19" r="19" fill="#1a7a3f"/>
            {/* Pin body */}
            <path
              d="M19 8C15.13 8 12 11.13 12 15c0 5.25 7 15 7 15s7-9.75 7-15c0-3.87-3.13-7-7-7z"
              fill="#fff"
            />
            {/* Pin inner circle */}
            <circle cx="19" cy="15" r="2.8" fill="#1a7a3f"/>
          </svg>
        </div>
        <div className="sidebar-logo-text">
          <span className="sidebar-logo-title">Smart Campus</span>
          <span className="sidebar-logo-sub">WayFinder</span>
        </div>
      </div>

      {/* ── Nav ── */}
      <nav className="sidebar-nav">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <Icon size={17} strokeWidth={2} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* ── Campus Illustration — real PNG ── */}
      <div className="sidebar-illustration">
        <img
          src="/campus-illustration.png"
          alt="Smart Campus Illustration"
          className="campus-img"
        />
      </div>

      {/* ── Footer ── */}
      <div className="sidebar-footer">
        <div className="sidebar-footer-icon">
          <Headphones size={15} />
        </div>
        <div className="sidebar-footer-text">
          <span className="sidebar-footer-title">Need Help?</span>
          <a href="#" className="sidebar-footer-link">
            Contact Support
            <span className="sidebar-footer-arrows">&raquo;</span>
          </a>
        </div>
      </div>
    </aside>
  )
}
