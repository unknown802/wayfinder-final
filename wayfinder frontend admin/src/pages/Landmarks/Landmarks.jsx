import { useState, useEffect, useCallback } from 'react'
import { Flag, ShieldCheck, MapPin, QrCode, Eye, Search, Filter, Grid, List, MoreVertical, ChevronLeft, ChevronRight, Plus, Edit2, Calendar, Hash, BarChart2, X, Check } from 'lucide-react'
import StatsCard from '../../components/StatsCard'
import { getLandmarks, getLandmarkStats, createLandmark, updateLandmark, deleteLandmark, getBuildings } from '../../services/api'
import './Landmarks.css'

const ITEMS_PER_PAGE = 10

export default function Landmarks() {
  const [landmarks, setLandmarks]     = useState([])
  const [stats, setStats]             = useState(null)
  const [buildings, setBuildings]     = useState([])
  const [search, setSearch]           = useState('')
  const [catFilter, setCatFilter]     = useState('')
  const [page, setPage]               = useState(1)
  const [loading, setLoading]         = useState(true)
  const [error, setError]             = useState(null)
  const [selectedLandmark, setSelectedLandmark] = useState(null)

  // Modal state
  const [showModal, setShowModal]     = useState(false)
  const [modalMode, setModalMode]     = useState('add') // 'add' | 'edit'
  const [form, setForm]               = useState({ name: '', building_id: '', category: '', status: 'active' })
  const [saving, setSaving]           = useState(false)
  const [modalError, setModalError]   = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [lData, sData, bData] = await Promise.all([getLandmarks(), getLandmarkStats(), getBuildings()])
      setLandmarks(lData)
      setStats(sData)
      setBuildings(bData)
      if (lData.length > 0 && !selectedLandmark) setSelectedLandmark(lData[0])
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, []) // eslint-disable-line

  useEffect(() => { loadData() }, [loadData])

  // Filter
  const filtered = landmarks.filter(l => {
    const matchSearch = l.name.toLowerCase().includes(search.toLowerCase())
    const matchCat    = catFilter === '' || (l.category || '').toLowerCase() === catFilter.toLowerCase()
    return matchSearch && matchCat
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE))
  const paginated  = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)

  // Open add modal
  const openAddModal = () => {
    setForm({ name: '', building_id: '', category: '', status: 'active' })
    setModalError('')
    setModalMode('add')
    setShowModal(true)
  }

  // Open edit modal
  const openEditModal = (l) => {
    setForm({
      name: l.name || '',
      building_id: l.building_id || '', category: l.category || '',
      status: l.status || 'active',
    })
    setModalError('')
    setModalMode('edit')
    setSelectedLandmark(l)
    setShowModal(true)
  }

  // Save
  const handleSave = async () => {
    if (!form.name.trim()) { setModalError('Landmark name is required'); return }
    setSaving(true)
    setModalError('')
    try {
      if (modalMode === 'add') {
        await createLandmark(form)
      } else {
        await updateLandmark(selectedLandmark.id, form)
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
  const handleDelete = async (l) => {
    if (!window.confirm(`Delete "${l.name}"? This cannot be undone.`)) return
    try {
      await deleteLandmark(l.id)
      if (selectedLandmark?.id === l.id) setSelectedLandmark(null)
      await loadData()
    } catch (e) {
      alert(e.message)
    }
  }

  const catOptions = [...new Set(landmarks.map(l => l.category).filter(Boolean))]

  return (
    <div className="page-layout">
      {/* Top action */}
      <div className="page-action-bar">
        <button className="btn btn-primary" id="add-landmark-btn" onClick={openAddModal}>
          <Plus size={15} /> Add Landmark
        </button>
      </div>

      {/* Stats */}
      <div className="stats-grid-4">
        <StatsCard label="Total Landmarks"  value={loading ? '...' : stats?.total_landmarks  ?? '--'} change="—" icon={Flag} />
        <StatsCard label="Active Landmarks" value={loading ? '...' : stats?.active_landmarks ?? '--'} change="—" icon={ShieldCheck} />
        <StatsCard label="Total Scans"      value={loading ? '...' : stats?.total_scans      ?? '--'} change="—" icon={Eye} />
        <StatsCard label="QR Codes Linked"  value={loading ? '...' : stats?.qr_codes_linked  ?? '--'} change="—" icon={QrCode} />
      </div>

      {error && <div style={{ color: 'var(--danger)', padding: '12px', background: '#fee', borderRadius: 8, marginBottom: 12 }}>⚠️ {error} — <button onClick={loadData} style={{ textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer' }}>Retry</button></div>}

      {/* Content grid */}
      <div className="content-with-panel">
        <div className="card table-card">
          {/* Filters */}
          <div className="table-toolbar">
            <h2 className="card-title">All Landmarks</h2>
            <div className="toolbar-filters">
              <select className="select-sm" id="landmark-building-filter"><option>All Buildings</option></select>
              <select className="select-sm" id="landmark-category-filter" value={catFilter} onChange={e => { setCatFilter(e.target.value); setPage(1) }}>
                <option value="">All Categories</option>
                {catOptions.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <select className="select-sm" id="landmark-status-filter"><option>All Status</option><option>Active</option><option>Inactive</option></select>
              <div className="search-box">
                <Search size={14} />
                <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} placeholder="Search landmarks..." id="landmark-search" />
              </div>
              <button className="icon-btn"><Filter size={15} /></button>
            </div>
          </div>

          {/* Table */}
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th><th>Landmark Name</th><th>Building</th>
                <th>Category</th><th>Status</th><th>Scans</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>Loading landmarks...</td></tr>
              ) : paginated.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>No landmarks found</td></tr>
              ) : paginated.map((l, i) => (
                <tr key={l.id} style={{ cursor: 'pointer', background: selectedLandmark?.id === l.id ? 'var(--bg-hover, rgba(26,122,63,0.06))' : '' }} onClick={() => setSelectedLandmark(l)}>
                  <td className="text-muted">{(page - 1) * ITEMS_PER_PAGE + i + 1}</td>
                  <td>
                    <div className="cell-name">
                      <div className="landmark-thumb">
                        <Flag size={14} />
                      </div>
                      <div>
                        <div className="cell-main">{l.name}</div>
                      </div>
                    </div>
                  </td>
                  <td>{l.building_name || '—'}</td>
                  <td><span className={`badge badge-\${l.category || 'default'}`}>{l.category?.charAt(0).toUpperCase() + l.category?.slice(1) || '—'}</span></td>
                  <td><span className={`status-dot \${l.status}`}>{l.status?.charAt(0).toUpperCase() + l.status?.slice(1)}</span></td>
                  <td className="font-semibold">{l.scans || '--'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="icon-btn" title="Edit" onClick={e => { e.stopPropagation(); openEditModal(l) }}><Edit2 size={14} /></button>
                      <button className="icon-btn" title="Delete" style={{ color: 'var(--danger, #ef4444)' }} onClick={e => { e.stopPropagation(); handleDelete(l) }}><X size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination */}
          <div className="table-pagination">
            <span className="pagination-info">Showing {Math.min(filtered.length, (page - 1) * ITEMS_PER_PAGE + 1)}–{Math.min(filtered.length, page * ITEMS_PER_PAGE)} of {filtered.length} landmarks</span>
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
        {selectedLandmark && (
        <div className="detail-panel card">
          <div className="detail-image-wrap">
            <div className="detail-image-placeholder">
              <LandmarkDetailSVG />
            </div>
            <button className="detail-edit-btn" onClick={() => openEditModal(selectedLandmark)}><Edit2 size={13} /> Edit</button>
          </div>

          <div className="detail-body">
            <div className="detail-header-row">
              <div>
                <h3 className="detail-name">{selectedLandmark.name}</h3>
                <p className="detail-breadcrumb">
                  <MapPin size={11} /> {selectedLandmark.building_name || 'No Building'} • {selectedLandmark.category || 'Uncategorized'}
                </p>
              </div>
              <span className={`status-dot \${selectedLandmark.status}`}>{selectedLandmark.status}</span>
            </div>

            {/* 2x2 stat grid */}
            <div className="landmark-detail-stats">
              <div className="landmark-stat-box">
                <div className="stat-icon"><Hash size={14} /></div>
                <div>
                  <div className="stat-label">Landmark ID</div>
                  <div className="stat-val" style={{ fontSize: '10px' }}>{selectedLandmark.id.substring(0,8)}...</div>
                </div>
              </div>
              <div className="landmark-stat-box">
                <div className="stat-icon"><BarChart2 size={14} /></div>
                <div>
                  <div className="stat-label">Total Scans</div>
                  <div className="stat-val">{selectedLandmark.scans || '--'}</div>
                </div>
              </div>
            </div>

            <div className="detail-rows">
              {[
                { label: 'Created At',   value: new Date(selectedLandmark.created_at).toLocaleDateString() },
              ].map(r => (
                <div key={r.label} className="detail-row">
                  <span className="detail-row-label">{r.label}</span>
                  <span className="detail-row-value">{r.value}</span>
                </div>
              ))}
            </div>

            {/* Mini map */}
            <div className="mini-map">
              <LandmarkMapSVG />
            </div>
          </div>
        </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'var(--bg-card, #fff)', borderRadius: 14, padding: '28px 32px', width: '100%', maxWidth: 480, boxShadow: '0 20px 60px rgba(0,0,0,0.25)' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '1.1rem' }}>{modalMode === 'add' ? 'Add Landmark' : 'Edit Landmark'}</h3>
            {modalError && <div style={{ color: '#ef4444', marginBottom: 12, fontSize: '.88rem' }}>⚠️ {modalError}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '.8rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Landmark Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Clock Tower"
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: '.9rem', boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '.8rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Building</label>
                <select value={form.building_id} onChange={e => setForm(prev => ({ ...prev, building_id: e.target.value }))} style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: '.9rem' }}>
                  <option value="">— Select Building —</option>
                  {buildings.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '.8rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Category</label>
                <input
                  type="text"
                  value={form.category}
                  onChange={e => setForm(prev => ({ ...prev, category: e.target.value }))}
                  placeholder="e.g. monument"
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: '.9rem', boxSizing: 'border-box' }}
                />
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
                {saving ? 'Saving...' : <><Check size={14} /> {modalMode === 'add' ? 'Add Landmark' : 'Save Changes'}</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function LandmarkDetailSVG() {
  return (
    <svg viewBox="0 0 280 160" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%' }}>
      <rect width="280" height="160" fill="#e8f5ee" />
      {/* Gate pillars */}
      <rect x="90" y="35" width="20" height="95" rx="3" fill="#81c784" />
      <rect x="170" y="35" width="20" height="95" rx="3" fill="#81c784" />
      {/* Gate arch */}
      <path d="M90 35 Q140 5 190 35" stroke="#4caf50" strokeWidth="4" fill="none" />
      {/* Gate top */}
      <rect x="85" y="30" width="110" height="8" rx="2" fill="#4caf50" />
      {/* Fence bars */}
      <rect x="115" y="55" width="4" height="60" fill="#a5d6a7" />
      <rect x="130" y="55" width="4" height="60" fill="#a5d6a7" />
      <rect x="145" y="55" width="4" height="60" fill="#a5d6a7" />
      <rect x="160" y="55" width="4" height="60" fill="#a5d6a7" />
      {/* Ground */}
      <rect x="0" y="130" width="280" height="30" fill="#c8e6c9" />
      {/* Trees */}
      <circle cx="40" cy="110" r="18" fill="#66bb6a" />
      <circle cx="240" cy="105" r="15" fill="#81c784" />
      {/* Flag */}
      <rect x="135" y="12" width="3" height="22" fill="#1a7a3f" />
      <path d="M138 12 L155 18 L138 24 Z" fill="#1a7a3f" />
    </svg>
  )
}

function LandmarkMapSVG() {
  return (
    <svg viewBox="0 0 220 110" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%' }}>
      <rect width="220" height="110" rx="8" fill="#f0faf4" />
      {/* Buildings */}
      <rect x="15" y="25" width="50" height="30" rx="3" fill="#c8e6c9" stroke="#a5d6a7" />
      <rect x="85" y="15" width="45" height="40" rx="3" fill="#c8e6c9" stroke="#a5d6a7" />
      <rect x="155" y="35" width="50" height="35" rx="3" fill="#c8e6c9" stroke="#a5d6a7" />
      {/* Path */}
      <path d="M40 55 Q75 70 107 55 Q140 40 180 70" stroke="#1a7a3f" strokeWidth="2" strokeDasharray="5 3" fill="none" />
      {/* Landmark pin */}
      <path d="M40 55 L40 45 Q40 38 47 38 L47 38 Q40 38 40 45 Z" fill="#1a7a3f" />
      <circle cx="40" cy="50" r="6" fill="#1a7a3f" />
      <circle cx="40" cy="50" r="3" fill="#fff" />
      {/* Flag marker */}
      <circle cx="180" cy="70" r="6" fill="#1a7a3f" />
      <circle cx="180" cy="70" r="3" fill="#fff" />
    </svg>
  )
}
