import { Line, Doughnut } from 'react-chartjs-2'
import {
  Chart as ChartJS, LineElement, PointElement, LinearScale,
  CategoryScale, Filler, Tooltip, Legend, ArcElement
} from 'chart.js'
import { QrCode, Route, MapPin, Flag, Clock, ShieldCheck, Download, ArrowRight, ChevronRight, BarChart2 } from 'lucide-react'
import StatsCard from '../../components/StatsCard'
import './Reports.css'

ChartJS.register(LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip, Legend, ArcElement)

const labels = ['21 May','26 May','31 May','5 Jun','10 Jun','15 Jun','21 Jun']
const activityData = {
  labels,
  datasets:[{
    data:[0,0,0,0,0,0,0],
    borderColor:'#1a7a3f', borderWidth:2.5, pointRadius:3,
    pointBackgroundColor:'#1a7a3f', tension:0.4, fill:true,
    backgroundColor:(ctx)=>{
      const g=ctx.chart.ctx.createLinearGradient(0,0,0,220)
      g.addColorStop(0,'rgba(26,122,63,0.2)')
      g.addColorStop(1,'rgba(26,122,63,0)')
      return g
    }
  }]
}
const activityOptions = {
  responsive:true, maintainAspectRatio:false,
  interaction:{ mode:'index', intersect:false },
  plugins:{
    legend:{display:false},
    tooltip:{
      backgroundColor:'rgba(17,24,39,0.9)',
      titleColor:'#fff', bodyColor:'#d1fae5',
      padding:10, cornerRadius:10, displayColors:false,
      callbacks:{ label: ctx => ` ${ctx.parsed.y.toLocaleString()} scans` }
    }
  },
  scales:{
    x:{
      grid:{display:false},
      ticks:{font:{size:10,family:'Inter'},color:'#9ca3af'},
      border:{display:false}
    },
    y:{
      grid:{color:'rgba(229,231,235,0.6)'},
      ticks:{font:{size:10,family:'Inter'},color:'#9ca3af',padding:8,callback:v=>v>=1000?(v/1000)+'K':v},
      beginAtZero:true,
      border:{display:false}
    }
  },
  animation:{
    duration:1600,
    easing:'easeInOutQuart'
  }
}

const sourceData = {
  labels:['QR Codes','Direct Links','NFC Tags','Web Search','Others'],
  datasets:[{
    data:[0,0,0,0,0],
    backgroundColor:['#1a7a3f','#3b82f6','#f59e0b','#8b5cf6','#9ca3af'],
    borderWidth:0,hoverOffset:6
  }]
}
const sourceOptions = {
  responsive:true, maintainAspectRatio:false, cutout:'72%',
  plugins:{
    legend:{display:false},
    tooltip:{
      backgroundColor:'rgba(17,24,39,0.9)',
      titleColor:'#fff', bodyColor:'#d1fae5',
      padding:10, cornerRadius:10,
      callbacks:{label:ctx=>` ${ctx.label}: ${ctx.parsed}%`}
    }
  },
  animation:{
    animateRotate:true, animateScale:true,
    duration:1400, easing:'easeInOutQuart'
  }
}

const topLocations = [
  {rank:1,name:'Central Library', area:'Central Library', scans:'--', change:'--'},
  {rank:2,name:'Main Auditorium', area:'Auditorium',      scans:'--', change:'--'},
  {rank:3,name:'Cafeteria',       area:'Cafeteria',       scans:'--', change:'--'},
  {rank:4,name:'Sports Complex',  area:'Sports Complex',  scans:'--', change:'--'},
  {rank:5,name:'Admin Block',     area:'Admin Block',     scans:'--', change:'--'},
]
const routeUsage = [
  {type:'Main Routes',     accessed:'--', change:'--', up:true},
  {type:'Student Routes',  accessed:'--', change:'--', up:true},
  {type:'Service Routes',  accessed:'--', change:'--',  up:false},
  {type:'Emergency Routes',accessed:'--',   change:'--',  up:true},
]
const userActivity = [
  {metric:'New Users',      count:'--',  change:'--', up:true},
  {metric:'Active Users',   count:'--', change:'--', up:true},
  {metric:'Inactive Users', count:'--',  change:'--',  up:false},
  {metric:'Total Users',    count:'--', change:'--', up:true},
]
const recentReports = [
  {title:'Scan Activity Report',      date:'21 Jun 2026, 10:30 AM'},
  {title:'Route Usage Report',        date:'21 Jun 2026, 09:15 AM'},
  {title:'Landmark Engagement Report',date:'20 Jun 2026, 04:45 PM'},
  {title:'Location Engagement Report',date:'20 Jun 2026, 03:20 PM'},
  {title:'System Performance Report', date:'19 Jun 2026, 11:10 AM'},
]
const quickReports = [
  {title:'Scan Activity Report',        sub:'View scan trends and statistics',     icon:BarChartSmIcon},
  {title:'Route Usage Report',          sub:'View route access and usage',          icon:RouteSmIcon},
  {title:'Landmark Engagement Report',  sub:'View landmark scans and popularity',   icon:FlagSmIcon},
  {title:'Location Engagement Report',  sub:'View popular locations and scans',     icon:PinSmIcon},
  {title:'System Performance Report',   sub:'View system uptime and performance',   icon:ShieldSmIcon},
]

import { useState, useEffect } from 'react'
import { getDashboardStats } from '../../services/api'

export default function Reports() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getDashboardStats().then(data => {
      setStats(data)
      setLoading(false)
    }).catch(err => {
      console.error(err)
      setLoading(false)
    })
  }, [])
  return (
    <div className="page-layout">
      {/* Header bar */}
      <div className="reports-top-bar">
        <div className="toolbar-filters">
          <button className="btn btn-outline date-btn">📅 21 May 2026 – 21 Jun 2026 ▾</button>
          <select className="select-sm"><option>All Buildings</option></select>
          <select className="select-sm"><option>All Route Types</option></select>
          <select className="select-sm"><option>All Status</option></select>
        </div>
        <button className="btn btn-primary" id="export-report-btn"><Download size={15}/> Export Report</button>
      </div>

      <div className="stats-grid-6">
        <StatsCard label="Total Scans"               value={loading ? '...' : stats?.total_qr_scans ?? '--'} change="--" changeLabel="from last month" icon={QrCode} />
        <StatsCard label="Total Routes"              value={loading ? '...' : stats?.total_routes ?? '--'}  change="--" changeLabel="from last month" icon={Route} />
        <StatsCard label="Total Landmarks"           value={loading ? '...' : stats?.total_landmarks ?? '--'}  change="--" changeLabel="from last month" icon={MapPin} />
        <StatsCard label="Total QR Codes"            value={loading ? '...' : stats?.total_qr_codes ?? '--'}    change="--" changeLabel="from last month" icon={Flag} />
        <StatsCard label="Avg. Scan Duration"        value="--" change="--" changeLabel="from last month" icon={Clock} positive={false} />
        <StatsCard label="System Uptime"             value="--"  change="--"  changeLabel="from last month" icon={ShieldCheck} />
      </div>

      {/* Filter bar */}
      <div className="reports-filter-bar">
        <div className="toolbar-filters">
          <button className="btn btn-outline date-btn">📅 21 May 2026 – 21 Jun 2026 ▾</button>
          <select className="select-sm"><option>All Buildings</option></select>
          <select className="select-sm"><option>All Route Types</option></select>
          <select className="select-sm"><option>All Status</option></select>
        </div>
        <button className="btn btn-outline"><Download size={14}/> Export Report</button>
      </div>

      {/* Main content: charts + quick reports side */}
      <div className="reports-main-row">
        <div className="reports-charts-col">
          {/* Charts row */}
          <div className="reports-charts-row">
            <div className="card chart-card-lg">
              <div className="card-header">
                <span className="card-title">Scan Activity Over Time</span>
                <select className="select-sm"><option>Daily</option><option>Weekly</option><option>Monthly</option></select>
              </div>
              <div style={{height:220, padding:'0 16px 16px'}}>
                <Line data={activityData} options={activityOptions}/>
              </div>
            </div>

            <div className="card chart-card-sm">
              <div className="card-header">
                <span className="card-title">Scans by Source</span>
              </div>
              <div className="donut-wrapper-report">
                <div style={{height:170,position:'relative'}}>
                  <Doughnut data={sourceData} options={sourceOptions}/>
                  <div className="donut-center">
                    <span className="donut-value">--</span>
                    <span className="donut-label">Total Scans</span>
                  </div>
                </div>
                <div className="donut-legend">
                  {sourceData.labels.map((l,i)=>(
                    <div key={l} className="donut-legend-item">
                      <span className="donut-dot" style={{background:sourceData.datasets[0].backgroundColor[i]}}/>
                      <span className="legend-label">{l}</span>
                      <span className="legend-pct">{sourceData.datasets[0].data[i]}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom grid - tables */}
          <div className="reports-bottom-grid">
            {/* Top Locations */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">📍 Top Locations by Scans</span>
              </div>
              <table className="mini-table">
                <thead><tr><th>#</th><th>Location</th><th>Building / Area</th><th>Scans</th><th>Change</th></tr></thead>
                <tbody>
                  {topLocations.map(r=>(
                    <tr key={r.rank}>
                      <td className="text-muted">{r.rank}</td>
                      <td className="font-semibold">{r.name}</td>
                      <td className="text-muted">{r.area}</td>
                      <td className="font-semibold">{r.scans}</td>
                      <td className="change-up">{r.change}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="card-footer"><a href="#" className="view-all-link">View All Locations <ArrowRightIcon size={12}/></a></div>
            </div>

            {/* Route Usage */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">🔀 Route Usage Overview</span>
              </div>
              <table className="mini-table">
                <thead><tr><th>Route Type</th><th>Routes Accessed</th><th>Change</th></tr></thead>
                <tbody>
                  {routeUsage.map(r=>(
                    <tr key={r.type}>
                      <td className="font-semibold">{r.type}</td>
                      <td>{r.accessed}</td>
                      <td className={r.up?'change-up':'change-down'}>{r.change}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="card-footer"><a href="#" className="view-all-link">View All Routes <ArrowRightIcon size={12}/></a></div>
            </div>

            {/* User Activity */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">👤 User Activity Overview</span>
              </div>
              <table className="mini-table">
                <thead><tr><th>Metric</th><th>Count</th><th>Change</th></tr></thead>
                <tbody>
                  {userActivity.map(r=>(
                    <tr key={r.metric}>
                      <td className="font-semibold">{r.metric}</td>
                      <td>{r.count}</td>
                      <td className={r.up?'change-up':'change-down'}>{r.change}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="card-footer"><a href="#" className="view-all-link">View All Activity <ArrowRightIcon size={12}/></a></div>
            </div>
          </div>
        </div>

        {/* Right sidebar - Quick Reports & Recent Reports */}
        <div className="reports-right-col">
          {/* Quick Reports */}
          <div className="card">
            <div className="card-header"><span className="card-title">Quick Reports</span></div>
            <div className="quick-reports-list">
              {quickReports.map(r=>(
                <a key={r.title} href="#" className="quick-report-item">
                  <div className="qr-icon-box"><r.icon/></div>
                  <div className="qr-info">
                    <span className="qr-title">{r.title}</span>
                    <span className="qr-sub">{r.sub}</span>
                  </div>
                  <ChevronRight size={14} color="var(--text-muted)"/>
                </a>
              ))}
            </div>
          </div>

          {/* Recent Reports */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Recent Reports</span>
              <a href="#" className="view-all-link">View All</a>
            </div>
            <div className="recent-reports-list">
              {recentReports.map(r=>(
                <div key={r.title} className="recent-report-item">
                  <div className="qr-icon-box"><BarChartSmIcon/></div>
                  <div className="qr-info">
                    <span className="qr-title">{r.title}</span>
                    <span className="qr-sub">{r.date}</span>
                  </div>
                  <button className="icon-btn"><Download size={14}/></button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="dashboard-footer">
        <span>ⓘ</span>
        <span>All reports are generated based on the selected date range and filters. Data is updated every 15 minutes.</span>
      </div>
    </div>
  )
}

function ArrowRightIcon({ size=12 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
}
function BarChartSmIcon() { return <BarChart2 size={14} color="var(--primary)"/> }
function RouteSmIcon()    { return <Route size={14} color="var(--primary)"/> }
function FlagSmIcon()     { return <Flag size={14} color="var(--primary)"/> }
function PinSmIcon()      { return <MapPin size={14} color="var(--primary)"/> }
function ShieldSmIcon()   { return <ShieldCheck size={14} color="var(--primary)"/> }
