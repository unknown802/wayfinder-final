import { useState, useEffect, useCallback } from 'react'
import { Route, ShieldCheck, XCircle, Search, Filter, MoreVertical, ChevronLeft, ChevronRight, Plus, Edit2, MapPin, X, Check } from 'lucide-react'
import StatsCard from '../../components/StatsCard'
import { getNavigationRoutes, getRouteStats, createRoute, updateRoute, deleteRoute, getAdminLocations } from '../../services/api'
import './RoutesPage.css'

const ITEMS_PER_PAGE = 10

export default function RoutesPage() {
  const [routes, setRoutes]           = useState([])
  const [stats, setStats]             = useState(null)
  const [locations, setLocations]     = useState([])
  const [search, setSearch]           = useState('')
  const [page, setPage]               = useState(1)
  const [loading, setLoading]         = useState(true)
  const [error, setError]             = useState(null)
  const [selectedRoute, setSelectedRoute] = useState(null)

  // Modal state
  const [showModal, setShowModal]     = useState(false)
  const [modalMode, setModalMode]     = useState('add') // 'add' | 'edit'
  const [form, setForm]               = useState({ name: '', from_location_id: '', to_location_id: '', status: 'active' })
  const [saving, setSaving]           = useState(false)
  const [modalError, setModalError]   = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [rData, sData, lData] = await Promise.all([getNavigationRoutes(), getRouteStats(), getAdminLocations()])
      setRoutes(rData)
      setStats(sData)
      setLocations(lData)
      if (rData.length > 0 && !selectedRoute) setSelectedRoute(rData[0])
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, []) // eslint-disable-line

  useEffect(() => { loadData() }, [loadData])

  // Filter
  const filtered = routes.filter(r => {
    return r.name.toLowerCase().includes(search.toLowerCase())
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE))
  const paginated  = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)

  // Open add modal
  const openAddModal = () => {
    setForm({ name: '', from_location_id: '', to_location_id: '', status: 'active' })
    setModalError('')
    setModalMode('add')
    setShowModal(true)
  }

  // Open edit modal
  const openEditModal = (r) => {
    setForm({
      name: r.name || '', 
      from_location_id: r.from_location_id || '', to_location_id: r.to_location_id || '',
      status: r.status || 'active',
    })
    setModalError('')
    setModalMode('edit')
    setSelectedRoute(r)
    setShowModal(true)
  }

  const handleLocationChange = (field, value) => {
    setForm(prev => {
      const next = { ...prev, [field]: value }
      const fromId = field === 'from_location_id' ? value : prev.from_location_id
      const toId = field === 'to_location_id' ? value : prev.to_location_id
      const fromLoc = locations.find(l => String(l.id) === String(fromId))
      const toLoc = locations.find(l => String(l.id) === String(toId))
      
      const prevFromLoc = locations.find(l => String(l.id) === String(prev.from_location_id))
      const prevToLoc = locations.find(l => String(l.id) === String(prev.to_location_id))
      
      const oldAutoName = (prevFromLoc && prevToLoc) ? `${prevFromLoc.name} to ${prevToLoc.name}` : ''
      const newAutoName = (fromLoc && toLoc) ? `${fromLoc.name} to ${toLoc.name}` : ''
      
      if (!prev.name || prev.name === oldAutoName) {
         if (newAutoName) {
            next.name = newAutoName
         } else {
            next.name = ''
         }
      }
      return next
    })
  }

  // Save
  const handleSave = async () => {
    if (!form.name.trim() || !form.from_location_id || !form.to_location_id) { setModalError('Name, From Location, and To Location are required'); return }
    setSaving(true)
    setModalError('')
    try {
      if (modalMode === 'add') {
        await createRoute(form)
      } else {
        await updateRoute(selectedRoute.id, form)
      }
      setShowModal(false)
      await loadData()
    } catch (e) {
      setModalError(e.message)
    } finally {
      setSaving(false)
    }
  }

  // Delete
  const handleDelete = async (r) => {
    if (!window.confirm(`Delete "${r.name}"? This cannot be undone.`)) return
    try {
      await deleteRoute(r.id)
      if (selectedRoute?.id === r.id) setSelectedRoute(null)
      await loadData()
    } catch (e) {
      alert(e.message)
    }
  }



  return (
    <div className="page-layout">
      <div className="page-action-bar">
        <button className="btn btn-primary" id="add-route-btn" onClick={openAddModal}>
          <Plus size={15} /> Add Route
        </button>
      </div>

      <div className="stats-grid-3">
        <StatsCard label="Total Routes"    value={loading ? '...' : stats?.total_routes  ?? '--'} change="—" icon={Route} />
        <StatsCard label="Active Routes"   value={loading ? '...' : stats?.active_routes ?? '--'} change="—" icon={ShieldCheck} />
        <StatsCard label="Inactive Routes" value={loading ? '...' : stats?.inactive_routes ?? '--'} change="—" icon={XCircle} positive={false} />
      </div>

      {error && <div style={{ color: 'var(--danger)', padding: '12px', background: '#fee', borderRadius: 8, marginBottom: 12 }}>⚠️ {error} — <button onClick={loadData} style={{ textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer' }}>Retry</button></div>}

      <div className="content-with-panel">
        <div className="card table-card">
          <div className="table-toolbar">
            <h2 className="card-title">All Routes</h2>
            <div className="toolbar-filters">
              <div className="search-box">
                <Search size={14} />
                <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} placeholder="Search routes..." id="route-search" />
              </div>
            </div>
          </div>

          <table className="data-table">
            <thead>
              <tr>
                <th>#</th><th>Route Name</th><th>From</th><th>To</th>
                <th>Status</th><th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>Loading routes...</td></tr>
              ) : paginated.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>No routes found</td></tr>
              ) : paginated.map((r, i) => (
                <tr key={r.id} style={{ cursor: 'pointer', background: selectedRoute?.id === r.id ? 'var(--bg-hover, rgba(26,122,63,0.06))' : '' }} onClick={() => setSelectedRoute(r)}>
                  <td className="text-muted">{(page - 1) * ITEMS_PER_PAGE + i + 1}</td>
                  <td>
                    <div className="cell-name">
                      <RouteIcon positive={r.status==='active'} />
                      <div>
                        <div className="cell-main">{r.name}</div>
                      </div>
                    </div>
                  </td>
                  <td>{r.from_name || '—'}</td>
                  <td>{r.to_name || '—'}</td>
                  <td><span className={`status-dot \${r.status}`}>{r.status?.charAt(0).toUpperCase()+r.status?.slice(1)}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="icon-btn" title="Edit" onClick={e => { e.stopPropagation(); openEditModal(r) }}><Edit2 size={14} /></button>
                      <button className="icon-btn" title="Delete" style={{ color: 'var(--danger, #ef4444)' }} onClick={e => { e.stopPropagation(); handleDelete(r) }}><X size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="table-pagination">
            <span className="pagination-info">Showing {Math.min(filtered.length, (page - 1) * ITEMS_PER_PAGE + 1)}–{Math.min(filtered.length, page * ITEMS_PER_PAGE)} of {filtered.length} routes</span>
            <div className="pagination-controls">
              <button className="pag-btn" onClick={() => setPage(p => Math.max(1, p - 1))}><ChevronLeft size={14} /></button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map(n => (
                <button key={n} className={`pag-btn \${page === n ? 'active' : ''}`} onClick={() => setPage(n)}>{n}</button>
              ))}
              <button className="pag-btn" onClick={() => setPage(p => Math.min(totalPages, p + 1))}><ChevronRight size={14} /></button>
            </div>
          </div>
        </div>

        {/* Detail Panel */}
        {selectedRoute && (
        <div className="detail-panel card">
          <div className="detail-image-wrap">
            <RouteMapSVG />
            <button className="detail-edit-btn" onClick={() => openEditModal(selectedRoute)}><Edit2 size={13} /> Edit</button>
          </div>
          <div className="detail-body">
            <div className="detail-header-row">
              <div>
                <h3 className="detail-name">{selectedRoute.name}</h3>
                <p className="detail-breadcrumb">
                  <MapPin size={11} /> {selectedRoute.from_name} → {selectedRoute.to_name}
                </p>
              </div>
              <span className={`status-dot \${selectedRoute.status}`}>{selectedRoute.status}</span>
            </div>
            <div className="detail-rows">
              {[
                { label: 'Route ID',     value: selectedRoute.id.substring(0,8) + '...' },
                { label: 'Created At',   value: new Date(selectedRoute.created_at).toLocaleDateString() },
              ].map(r => (
                <div key={r.label} className="detail-row">
                  <span className="detail-row-label">{r.label}</span>
                  <span className="detail-row-value">{r.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'var(--bg-card, #fff)', borderRadius: 14, padding: '28px 32px', width: '100%', maxWidth: 480, boxShadow: '0 20px 60px rgba(0,0,0,0.25)' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '1.1rem' }}>{modalMode === 'add' ? 'Add Route' : 'Edit Route'}</h3>
            {modalError && <div style={{ color: '#ef4444', marginBottom: 12, fontSize: '.88rem' }}>⚠️ {modalError}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '.8rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Route Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Library to CSE Block"
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: '.9rem', boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '.8rem', color: 'var(--text-secondary)', marginBottom: 4 }}>From Location *</label>
                <select value={form.from_location_id} onChange={e => handleLocationChange('from_location_id', e.target.value)} style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: '.9rem' }}>
                  <option value="">— Select From Location —</option>
                  {locations.map(l => <option key={l.id} value={l.id}>{l.name} ({l.building_name})</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '.8rem', color: 'var(--text-secondary)', marginBottom: 4 }}>To Location *</label>
                <select value={form.to_location_id} onChange={e => handleLocationChange('to_location_id', e.target.value)} style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: '.9rem' }}>
                  <option value="">— Select To Location —</option>
                  {locations.map(l => <option key={l.id} value={l.id}>{l.name} ({l.building_name})</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '.8rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Status</label>
                <select value={form.status} onChange={e => setForm(prev => ({ ...prev, status: e.target.value }))} style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: '.9rem' }}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 20, justifyContent: 'flex-end' }}>
              <button className="btn btn-outline" onClick={() => setShowModal(false)} disabled={saving}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : <><Check size={14} /> {modalMode === 'add' ? 'Add Route' : 'Save Changes'}</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function RouteIcon({ positive }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={positive?'#1a7a3f':'#ef4444'} strokeWidth="2">
      <path d="M3 17L9 11L13 15L21 7"/><polyline points="15 7 21 7 21 13"/>
    </svg>
  )
}

function RouteMapSVG() {
  return (
    <svg viewBox="0 0 220 130" fill="none" style={{width:'100%',borderRadius:'8px 8px 0 0'}}>
      <rect width="220" height="130" fill="#e8f5ee"/>
      <rect x="15" y="20" width="55" height="35" rx="3" fill="#c8e6c9" stroke="#a5d6a7"/>
      <rect x="150" y="40" width="55" height="40" rx="3" fill="#c8e6c9" stroke="#a5d6a7"/>
      <path d="M70 37 C100 20 130 55 150 60" stroke="#1a7a3f" strokeWidth="3" strokeLinecap="round" fill="none"/>
      <circle cx="70" cy="37" r="7" fill="#1a7a3f"/>
      <circle cx="150" cy="60" r="7" fill="#1a7a3f"/>
      <circle cx="70" cy="37" r="3" fill="#fff"/>
      <circle cx="150" cy="60" r="3" fill="#fff"/>
      <text x="20" y="65" fontSize="8" fill="#555">From</text>
      <text x="152" y="90" fontSize="8" fill="#555">To</text>
    </svg>
  )
}
