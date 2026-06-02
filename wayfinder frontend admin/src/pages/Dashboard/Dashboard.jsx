import { useState, useEffect } from 'react'
import { Line, Doughnut } from 'react-chartjs-2'
import {
  Chart as ChartJS, LineElement, PointElement, LinearScale,
  CategoryScale, Filler, Tooltip, Legend, ArcElement
} from 'chart.js'
import {
  QrCode, Route, Building2, Flag, ShieldCheck,
  Monitor, Smartphone, CheckCircle2,
  TrendingUp, MapPin, Plus, Zap, Activity
} from 'lucide-react'
import StatsCard from '../../components/StatsCard'
import { getDashboardStats } from '../../services/api'
import './Dashboard.css'

ChartJS.register(LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip, Legend, ArcElement)

const scanLabels = ['15 May', '16 May', '17 May', '18 May', '19 May', '20 May', '21 May']
const scanData   = [0, 0, 0, 0, 0, 0, 0]

const makeLineData = () => ({
  labels: scanLabels,
  datasets: [{
    label: 'Scans',
    data: scanData,
    borderColor: '#1a7a3f',
    borderWidth: 3,
    pointRadius: 4,
    pointBackgroundColor: '#fff',
    pointBorderColor: '#1a7a3f',
    pointBorderWidth: 2.5,
    pointHoverRadius: 7,
    pointHoverBackgroundColor: '#1a7a3f',
    pointHoverBorderColor: '#fff',
    pointHoverBorderWidth: 2,
    tension: 0.45,
    fill: true,
    backgroundColor: (ctx) => {
      const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, 220)
      g.addColorStop(0, 'rgba(26,122,63,0.28)')
      g.addColorStop(0.6, 'rgba(26,122,63,0.08)')
      g.addColorStop(1, 'rgba(26,122,63,0)')
      return g
    }
  }]
})

const lineOptions = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: 'rgba(17,24,39,0.9)',
      titleColor: '#fff',
      bodyColor: '#d1fae5',
      padding: 10,
      cornerRadius: 10,
      displayColors: false,
      callbacks: {
        label: ctx => ` ${ctx.parsed.y.toLocaleString()} scans`
      }
    }
  },
  scales: {
    x: {
      grid: { display: false },
      ticks: { font: { size: 11, family: 'Inter' }, color: '#9ca3af' },
      border: { display: false }
    },
    y: {
      grid: { color: 'rgba(229,231,235,0.7)', drawBorder: false },
      ticks: {
        font: { size: 11, family: 'Inter' },
        color: '#9ca3af',
        padding: 8,
        callback: v => v >= 1000 ? (v / 1000) + 'K' : v
      },
      beginAtZero: true,
      max: 5500,
      border: { display: false }
    }
  },
  animation: {
    duration: 1600,
    easing: 'easeInOutQuart',
    onProgress(anim) {
      // line draws in left-to-right
    }
  },
  transitions: {
    active: { animation: { duration: 300 } }
  }
}

const donutColors = ['#1a7a3f', '#3b82f6', '#f59e0b', '#ef4444', '#a78bfa']
const donutData = {
  labels: ['Building Entrances', 'Corridors', 'Departments', 'Staircases', 'Other Locations'],
  datasets: [{
    data: [0, 0, 0, 0, 0],
    backgroundColor: donutColors,
    hoverBackgroundColor: donutColors.map(c => c + 'dd'),
    borderWidth: 3,
    borderColor: '#fff',
    hoverOffset: 10,
    hoverBorderWidth: 3,
  }]
}

const donutOptions = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '74%',
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: 'rgba(17,24,39,0.9)',
      titleColor: '#fff',
      bodyColor: '#d1fae5',
      padding: 10,
      cornerRadius: 10,
      displayColors: true,
      callbacks: {
        label: ctx => ` ${ctx.label}: ${ctx.parsed}%`
      }
    }
  },
  animation: {
    animateRotate: true,
    animateScale: true,
    duration: 1400,
    easing: 'easeInOutQuart',
  }
}

// Removed mock recentScans and topRoutes

const systemServices = [
  { name: 'QR Scanning Service', desc: 'QR detection and validation', icon: QrCode },
  { name: 'Route Engine',        desc: 'Pathfinding and routing',     icon: Route },
  { name: 'Map Service',         desc: 'Map rendering and tiles',     icon: MapPin },
  { name: 'Database',            desc: 'Data storage and retrieval',  icon: Activity },
  { name: 'API Service',         desc: 'REST API endpoints',          icon: Zap },
]

const quickActions = [
  { label: 'Add New Building',  sub: 'Register a new building',       icon: Building2, to: '/buildings' },
  { label: 'Generate QR Code',  sub: 'Create QR for a location',      icon: QrCode,    to: '/qr-codes' },
  { label: 'Add New Route',     sub: 'Create a new navigation route', icon: Route,     to: '/routes' },
  { label: 'Add Landmark',      sub: 'Add a new landmark',            icon: Flag,      to: '/landmarks' },
]

export default function Dashboard() {
  const [chartRange, setChartRange] = useState('Last 7 Days')
  const [lineData, setLineData] = useState(makeLineData)
  const [stats, setStats] = useState(null)
  const [statsLoading, setStatsLoading] = useState(true)

  useEffect(() => {
    getDashboardStats()
      .then(data => { setStats(data); setStatsLoading(false) })
      .catch(() => setStatsLoading(false))
  }, [])

  const handleRangeChange = (e) => {
    setChartRange(e.target.value)
    // Animate chart update with new data
    setLineData({
      ...makeLineData(),
      datasets: [{
        ...makeLineData().datasets[0],
        data: scanData.map(v => Math.round(v * (0.7 + Math.random() * 0.6)))
      }]
    })
  }

  return (
    <div className="dashboard">
      {/* Stats Row */}
      <div className="stats-grid-5">
        <StatsCard label="Total QR Scans"     value={statsLoading ? '...' : (stats?.total_qr_scans != null ? stats.total_qr_scans.toLocaleString() : '--')}    change="—" icon={QrCode} />
        <StatsCard label="Total Buildings"    value={statsLoading ? '...' : stats?.total_buildings    ?? '—'}  change="—" icon={Building2} />
        <StatsCard label="Total Locations"    value={statsLoading ? '...' : stats?.total_locations    ?? '—'}  change="—" icon={Flag} />
        <StatsCard label="Active Locations"   value={statsLoading ? '...' : stats?.active_locations   ?? '—'}  change="—" icon={Monitor} />
        <StatsCard label="System Uptime"      value={statsLoading ? '...' : stats?.system_uptime_pct  ?? '99.9%'} change="—" icon={ShieldCheck} />
      </div>

      {/* Main Grid */}
      <div className="dashboard-main-grid">
        {/* Left col */}
        <div className="dashboard-left">
          {/* QR Scans Chart */}
          <div className="card chart-card">
            <div className="card-header">
              <div className="chart-title-group">
                <span className="card-title">QR Scans Overview</span>
                <span className="chart-subtitle">Total scans across all locations</span>
              </div>
              <select className="select-sm" value={chartRange} onChange={handleRangeChange}>
                <option>Last 7 Days</option>
                <option>Last 30 Days</option>
                <option>Last 3 Months</option>
              </select>
            </div>
            <div className="chart-area">
              <Line key={chartRange} data={lineData} options={lineOptions} />
            </div>
          </div>

          {/* Recent Scans */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Recent Scans</span>
              <span className="live-badge"><span className="live-dot" />Live</span>
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th><th>Location</th><th>Scanned At</th><th>Source Type</th><th>Device</th>
                </tr>
              </thead>
              <tbody>
                {(stats?.recent_scans || []).map((s, i) => (
                  <tr key={s.id} className="anim-row" style={{ animationDelay: `${i * 0.07}s` }}>
                    <td className="text-muted">{s.id.substring(0,8)}</td>
                    <td>
                      <div className="cell-with-icon">
                        <div className="qr-thumb"><QrCode size={12} /></div>
                        {s.location}
                      </div>
                    </td>
                    <td className="text-muted">{new Date(s.time).toLocaleString()}</td>
                    <td>{s.type}</td>
                    <td className="device-cell">
                      {s.device === 'Android'
                        ? <><Smartphone size={13} /> Android</>
                        : <><Monitor size={13} /> iOS</>}
                    </td>
                  </tr>
                ))}
                {(!stats?.recent_scans || stats.recent_scans.length === 0) && (
                  <tr><td colSpan="5" style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>No recent scans found</td></tr>
                )}
              </tbody>
            </table>
            <div className="card-footer">
              <a href="#" className="view-all-link">View All Scans <ArrowSvg /></a>
            </div>
          </div>
        </div>

        {/* Center col */}
        <div className="dashboard-center">
          {/* Donut */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Scans by Source Type</span>
            </div>
            <div className="donut-wrapper">
              <div className="donut-chart">
                <Doughnut data={donutData} options={donutOptions} />
                <div className="donut-center">
                  <span className="donut-value">--</span>
                  <span className="donut-label">Total Scans</span>
                </div>
              </div>
              <div className="donut-legend">
                {donutData.labels.map((l, i) => (
                  <div key={l} className="donut-legend-item" style={{ animationDelay: `${0.8 + i * 0.1}s` }}>
                    <span className="donut-dot" style={{ background: donutColors[i] }} />
                    <span className="legend-label">{l}</span>
                    <span className="legend-pct">{donutData.datasets[0].data[i]}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* System Status */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">System Status</span>
              <span className="all-good-badge">All Good</span>
            </div>
            <div className="system-status-list">
              {systemServices.map((s, i) => (
                <div key={s.name} className="system-status-item" style={{ animationDelay: `${i * 0.08}s` }}>
                  <div className="system-icon"><s.icon size={14} /></div>
                  <div className="system-info">
                    <span className="system-name">{s.name}</span>
                    <span className="system-desc">{s.desc}</span>
                  </div>
                  <span className="operational-badge">
                    <span className="op-pulse" />Operational
                  </span>
                </div>
              ))}
            </div>
            <div className="card-footer">
              <a href="#" className="view-all-link">View System Status <ArrowSvg /></a>
            </div>
          </div>
        </div>

        {/* Right col */}
        <div className="dashboard-right">
          {/* Top Routes */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Top Popular Routes</span>
            </div>
            <div className="top-routes-list">
              {(stats?.top_routes || []).map((r, i) => (
                <div key={r.rank} className="top-route-item" style={{ animationDelay: `${i * 0.08}s` }}>
                  <span className={`route-rank rank-${r.rank}`}>{r.rank}</span>
                  <div className="route-body">
                    <span className="route-name">{r.from} → {r.to}</span>
                    <div className="route-bar-wrap">
                      <div className="route-bar" style={{ '--pct': r.pct + '%' }} />
                    </div>
                  </div>
                  <span className="route-scans">{r.scans != null ? r.scans.toLocaleString() : '--'} <span className="text-muted">scans</span></span>
                </div>
              ))}
              {(!stats?.top_routes || stats.top_routes.length === 0) && (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>No routes found</div>
              )}
            </div>
            <div className="card-footer">
              <a href="#" className="view-all-link">View All Routes <ArrowSvg /></a>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Quick Actions</span>
            </div>
            <div className="quick-actions-list">
              {quickActions.map((a, i) => (
                <a key={a.label} href={a.to} className="quick-action-item" style={{ animationDelay: `${i * 0.07}s` }}>
                  <div className="qa-icon"><a.icon size={15} /></div>
                  <div className="qa-info">
                    <span className="qa-label">{a.label}</span>
                    <span className="qa-sub">{a.sub}</span>
                  </div>
                  <span className="qa-arrow"><ArrowSvg /></span>
                </a>
              ))}
            </div>
            <div className="card-footer">
              <a href="#" className="view-all-link">View All Actions <ArrowSvg /></a>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="dashboard-footer">
        <CheckCircle2 size={13} color="var(--success)" />
        <span>Dashboard data is updated every 15 minutes.</span>
        <span style={{ marginLeft: 'auto' }}>Last updated: --</span>
        <button className="refresh-btn" title="Refresh">↻</button>
      </div>
    </div>
  )
}

function ArrowSvg() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M12 5l7 7-7 7"/>
    </svg>
  )
}
