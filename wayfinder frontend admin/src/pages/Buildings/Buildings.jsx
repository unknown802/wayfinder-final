import { useState, useEffect, useCallback } from 'react'
import { Building2, ShieldCheck, Layers, DoorOpen, Search, Filter, List, MoreVertical, ChevronLeft, ChevronRight, Plus, Edit2, Calendar, Hash, X, Check } from 'lucide-react'
import StatsCard from '../../components/StatsCard'
import { getBuildings, getBuildingStats, createBuilding, updateBuilding, deleteBuilding, getCategories } from '../../services/api'
import './Buildings.css'

const ITEMS_PER_PAGE = 10

export default function Buildings() {
  const [buildings, setBuildings]     = useState([])
  const [stats, setStats]             = useState(null)
  const [categories, setCategories]   = useState([])
  const [search, setSearch]           = useState('')
  const [catFilter, setCatFilter]     = useState('')
  const [page, setPage]               = useState(1)
  const [loading, setLoading]         = useState(true)
  const [error, setError]             = useState(null)
  const [selectedBuilding, setSelectedBuilding] = useState(null)

  // Modal state
  const [showModal, setShowModal]     = useState(false)
  const [modalMode, setModalMode]     = useState('add') // 'add' | 'edit'
  const [form, setForm]               = useState({ name: '', block_identifier: '', total_floors: 1, total_rooms: 0, category_id: '', year_built: '', status: 'active' })
  const [saving, setSaving]           = useState(false)
  const [modalError, setModalError]   = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [bData, sData, cData] = await Promise.all([getBuildings(), getBuildingStats(), getCategories()])
      setBuildings(bData)
      setStats(sData)
      setCategories(cData)
      if (bData.length > 0 && !selectedBuilding) setSelectedBuilding(bData[0])
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, []) // eslint-disable-line

  useEffect(() => { loadData() }, [loadData])

  // Filter
  const filtered = buildings.filter(b => {
    const matchSearch = b.name.toLowerCase().includes(search.toLowerCase())
    const matchCat    = catFilter === '' || (b.category_name || '').toLowerCase() === catFilter.toLowerCase()
    return matchSearch && matchCat
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE))
  const paginated  = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)

  // Open add modal
  const openAddModal = () => {
    setForm({ name: '', block_identifier: '', total_floors: 1, total_rooms: 0, category_id: '', year_built: '', status: 'active' })
    setModalError('')
    setModalMode('add')
    setShowModal(true)
  }

  // Open edit modal
  const openEditModal = (b) => {
    setForm({
      name: b.name || '', block_identifier: b.block_identifier || '',
      total_floors: b.total_floors || 1, total_rooms: b.total_rooms || 0,
      category_id: b.category_id || '',
      year_built: b.year_built || '', status: b.status || 'active',
    })
    setModalError('')
    setModalMode('edit')
    setSelectedBuilding(b)
    setShowModal(true)
  }

  // Save
  const handleSave = async () => {
    if (!form.name.trim()) { setModalError('Building name is required'); return }
    setSaving(true)
    setModalError('')
    try {
      if (modalMode === 'add') {
        await createBuilding(form)
      } else {
        await updateBuilding(selectedBuilding.id, form)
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
  const handleDelete = async (b) => {
    if (!window.confirm(`Delete "${b.name}"? This cannot be undone.`)) return
    try {
      await deleteBuilding(b.id)
      if (selectedBuilding?.id === b.id) setSelectedBuilding(null)
      await loadData()
    } catch (e) {
      alert(e.message)
    }
  }

  const catOptions = [...new Set(buildings.map(b => b.category_name).filter(Boolean))]

  return (
    <div className="page-layout">
      {/* Top action */}
      <div className="page-action-bar">
        <button className="btn btn-primary" id="add-building-btn" onClick={openAddModal}>
          <Plus size={15} /> Add Building
        </button>
      </div>

      {/* Stats */}
      <div className="stats-grid-4">
        <StatsCard label="Total Buildings"  value={loading ? '...' : stats?.total_buildings  ?? '--'} change="—" icon={Building2} />
        <StatsCard label="Active Buildings" value={loading ? '...' : stats?.active_buildings ?? '--'} change="—" icon={ShieldCheck} />
        <StatsCard label="Total Floors"     value={loading ? '...' : stats?.total_floors     ?? '--'} change="—" icon={Layers} />
        <StatsCard label="Total Rooms"      value={loading ? '...' : stats?.total_rooms      ?? '--'} change="—" icon={DoorOpen} />
      </div>

      {error && <div style={{ color: 'var(--danger)', padding: '12px', background: '#fee', borderRadius: 8, marginBottom: 12 }}>⚠️ {error} — <button onClick={loadData} style={{ textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer' }}>Retry</button></div>}

      {/* Content grid */}
      <div className="content-with-panel">
        <div className="card table-card">
          {/* Filters */}
          <div className="table-toolbar">
            <h2 className="card-title">All Buildings</h2>
            <div className="toolbar-filters">
              <select className="select-sm" id="building-category-filter" value={catFilter} onChange={e => { setCatFilter(e.target.value); setPage(1) }}>
                <option value="">All Categories</option>
                {catOptions.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <div className="search-box">
                <Search size={14} />
                <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} placeholder="Search building..." id="building-search" />
              </div>
              <button className="icon-btn"><Filter size={15} /></button>
              <button className="icon-btn"><List size={15} /></button>
            </div>
          </div>

          {/* Table */}
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th><th>Building Name</th><th>Category</th>
                <th>Floors</th><th>Rooms</th><th>Status</th>
                <th>Locations</th><th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>Loading buildings...</td></tr>
              ) : paginated.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>No buildings found</td></tr>
              ) : paginated.map((b, i) => (
                <tr key={b.id} style={{ cursor: 'pointer', background: selectedBuilding?.id === b.id ? 'var(--bg-hover, rgba(26,122,63,0.06))' : '' }} onClick={() => setSelectedBuilding(b)}>
                  <td className="text-muted">{(page - 1) * ITEMS_PER_PAGE + i + 1}</td>
                  <td>
                    <div className="cell-name">
                      <div className="building-thumb"><BuildingThumbSVG /></div>
                      <div>
                        <div className="cell-main">{b.name}</div>
                        <div className="cell-sub">{b.block_identifier || 'No code'}</div>
                      </div>
                    </div>
                  </td>
                  <td><span className="badge badge-academic">{b.category_name || '—'}</span></td>
                  <td><span className="badge badge-entrance">{b.total_floors} Floor{b.total_floors !== 1 ? 's' : ''}</span></td>
                  <td>{b.total_rooms ?? '--'} Rooms</td>
                  <td><span className={`status-dot ${b.status}`}>{b.status?.charAt(0).toUpperCase() + b.status?.slice(1)}</span></td>
                  <td>{b.location_count ?? '--'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="icon-btn" title="Edit" onClick={e => { e.stopPropagation(); openEditModal(b) }}><Edit2 size={14} /></button>
                      <button className="icon-btn" title="Delete" style={{ color: 'var(--danger, #ef4444)' }} onClick={e => { e.stopPropagation(); handleDelete(b) }}><X size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination */}
          <div className="table-pagination">
            <span className="pagination-info">Showing {Math.min(filtered.length, (page - 1) * ITEMS_PER_PAGE + 1)}–{Math.min(filtered.length, page * ITEMS_PER_PAGE)} of {filtered.length} buildings</span>
            <div className="pagination-controls">
              <button className="pag-btn" onClick={() => setPage(p => Math.max(1, p - 1))}><ChevronLeft size={14} /></button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map(n => (
                <button key={n} className={`pag-btn ${page === n ? 'active' : ''}`} onClick={() => setPage(n)}>{n}</button>
              ))}
              <button className="pag-btn" onClick={() => setPage(p => Math.min(totalPages, p + 1))}><ChevronRight size={14} /></button>
            </div>
          </div>
        </div>

        {/* Detail Panel */}
        {selectedBuilding && (
          <div className="detail-panel card">
            <div className="detail-image-wrap">
              <div className="detail-image-placeholder"><BuildingDetailSVG /></div>
              <button className="detail-edit-btn" onClick={() => openEditModal(selectedBuilding)}><Edit2 size={13} /> Edit</button>
            </div>
            <div className="detail-body">
              <div className="detail-header-row">
                <div>
                  <h3 className="detail-name">{selectedBuilding.name}</h3>
                  <p className="detail-breadcrumb">{selectedBuilding.category_name || 'No category'}</p>
                </div>
                <span className="status-dot active">{selectedBuilding.status}</span>
              </div>
              <div className="building-detail-stats">
                <div className="building-stat-box"><div className="stat-icon"><Layers size={14} /></div><div><div className="stat-label">Total Floors</div><div className="stat-val">{selectedBuilding.total_floors}</div></div></div>
                <div className="building-stat-box"><div className="stat-icon"><DoorOpen size={14} /></div><div><div className="stat-label">Total Rooms</div><div className="stat-val">{selectedBuilding.total_rooms ?? '--'}</div></div></div>
                <div className="building-stat-box"><div className="stat-icon"><Hash size={14} /></div><div><div className="stat-label">Block Code</div><div className="stat-val">{selectedBuilding.block_identifier || '—'}</div></div></div>
                <div className="building-stat-box"><div className="stat-icon"><Calendar size={14} /></div><div><div className="stat-label">Year Built</div><div className="stat-val">{selectedBuilding.year_built || '—'}</div></div></div>
              </div>
              <div className="detail-rows">
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'var(--bg-card, #fff)', borderRadius: 14, padding: '28px 32px', width: '100%', maxWidth: 480, boxShadow: '0 20px 60px rgba(0,0,0,0.25)' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '1.1rem' }}>{modalMode === 'add' ? 'Add Building' : 'Edit Building'}</h3>
            {modalError && <div style={{ color: '#ef4444', marginBottom: 12, fontSize: '.88rem' }}>⚠️ {modalError}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                { label: 'Building Name *', key: 'name', type: 'text', placeholder: 'e.g. Kite Academic Block' },
                { label: 'Block Code', key: 'block_identifier', type: 'text', placeholder: 'e.g. KITE' },
                { label: 'Total Floors', key: 'total_floors', type: 'number', placeholder: '1' },
                { label: 'Total Rooms', key: 'total_rooms', type: 'number', placeholder: '0' },
                { label: 'Year Built', key: 'year_built', type: 'text', placeholder: 'e.g. 2015' },
              ].map(f => (
                <div key={f.key}>
                  <label style={{ display: 'block', fontSize: '.8rem', color: 'var(--text-secondary)', marginBottom: 4 }}>{f.label}</label>
                  <input
                    type={f.type}
                    value={form[f.key]}
                    onChange={e => setForm(prev => ({ ...prev, [f.key]: f.type === 'number' ? parseInt(e.target.value) || 0 : e.target.value }))}
                    placeholder={f.placeholder}
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: '.9rem', boxSizing: 'border-box' }}
                  />
                </div>
              ))}
              <div>
                <label style={{ display: 'block', fontSize: '.8rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Category</label>
                <select value={form.category_id} onChange={e => setForm(prev => ({ ...prev, category_id: e.target.value }))} style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: '.9rem' }}>
                  <option value="">— Select Category —</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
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
                {saving ? 'Saving...' : <><Check size={14} /> {modalMode === 'add' ? 'Add Building' : 'Save Changes'}</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function BuildingThumbSVG() {
  return (
    <svg viewBox="0 0 32 32" fill="none">
      <rect x="4" y="8" width="24" height="20" rx="2" fill="#81c784" />
      <rect x="8" y="12" width="6" height="6" rx="1" fill="#fff" opacity="0.85" />
      <rect x="18" y="12" width="6" height="6" rx="1" fill="#fff" opacity="0.85" />
      <rect x="12" y="22" width="8" height="6" rx="1" fill="#4caf50" />
    </svg>
  )
}

function BuildingDetailSVG() {
  return (
    <svg viewBox="0 0 280 160" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%' }}>
      <rect width="280" height="160" fill="#e8f5ee" />
      <rect x="40" y="30" width="200" height="120" rx="4" fill="#81c784" />
      <rect x="55" y="45" width="30" height="35" rx="2" fill="#fff" opacity="0.85" />
      <rect x="95" y="45" width="30" height="35" rx="2" fill="#fff" opacity="0.85" />
      <rect x="135" y="45" width="30" height="35" rx="2" fill="#fff" opacity="0.85" />
      <rect x="175" y="45" width="30" height="35" rx="2" fill="#fff" opacity="0.85" />
      <rect x="55" y="90" width="30" height="35" rx="2" fill="#fff" opacity="0.7" />
      <rect x="95" y="90" width="30" height="35" rx="2" fill="#fff" opacity="0.7" />
      <rect x="135" y="90" width="30" height="35" rx="2" fill="#fff" opacity="0.7" />
      <rect x="175" y="90" width="30" height="35" rx="2" fill="#fff" opacity="0.7" />
      <rect x="115" y="110" width="50" height="40" rx="2" fill="#4caf50" />
      <rect x="0" y="140" width="280" height="20" fill="#c8e6c9" />
    </svg>
  )
}
