import { useState, useEffect, useCallback } from 'react'
import { MapPin, ShieldCheck, Flag, QrCode, Search, Filter, Grid, List, MoreVertical, ChevronLeft, ChevronRight, Plus, Edit2, X, Check, Eye, EyeOff } from 'lucide-react'
import StatsCard from '../../components/StatsCard'
import { getAdminLocations, getLocationStats, createLocation, updateLocation, deleteLocation, toggleVisibility, getBuildings, getCategories } from '../../services/api'
import './Locations.css'

const ITEMS_PER_PAGE = 10

export default function Locations() {
  const [locations, setLocations]   = useState([])
  const [stats, setStats]           = useState(null)
  const [buildings, setBuildings]   = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch]         = useState('')
  const [catFilter, setCatFilter]   = useState('')
  const [bldFilter, setBldFilter]   = useState('')
  const [page, setPage]             = useState(1)
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState(null)
  const [selected, setSelected]     = useState(null)

  // Modal
  const [showModal, setShowModal]   = useState(false)
  const [modalMode, setModalMode]   = useState('add')
  const [form, setForm]             = useState({ name: '', building_id: '', category_id: '', floor_number: 0, is_visible: true, location_type: '', area: '' })
  const [saving, setSaving]         = useState(false)
  const [modalError, setModalError] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const [lData, sData, bData, cData] = await Promise.all([
        getAdminLocations(), getLocationStats(), getBuildings(), getCategories()
      ])
      setLocations(lData)
      setStats(sData)
      setBuildings(bData)
      setCategories(cData)
      if (lData.length > 0 && !selected) setSelected(lData[0])
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }, []) // eslint-disable-line

  useEffect(() => { loadData() }, [loadData])

  const filtered = locations.filter(l => {
    const matchSearch = l.name.toLowerCase().includes(search.toLowerCase())
    const matchCat    = catFilter === '' || String(l.category_id) === catFilter
    const matchBld    = bldFilter === '' || String(l.building_id) === bldFilter
    return matchSearch && matchCat && matchBld
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE))
  const paginated  = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)

  const openAddModal = () => {
    setForm({ name: '', building_id: '', category_id: '', floor_number: 0, is_visible: true, location_type: '', area: '' })
    setModalError(''); setModalMode('add'); setShowModal(true)
  }

  const openEditModal = (l) => {
    setForm({
      name: l.name || '', building_id: l.building_id || '', category_id: l.category_id || '',
      floor_number: l.floor_number || 0, is_visible: l.is_visible !== false,
      location_type: l.location_type || '', area: l.area || '',
    })
    setModalError(''); setModalMode('edit'); setSelected(l); setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.name.trim() || !form.category_id) { setModalError('Name and Category are required'); return }
    setSaving(true); setModalError('')
    try {
      if (modalMode === 'add') await createLocation(form)
      else await updateLocation(selected.id, form)
      setShowModal(false); await loadData()
    } catch (e) { setModalError(e.message) }
    finally { setSaving(false) }
  }

  const handleDelete = async (l) => {
    if (!window.confirm(`Delete "${l.name}"?`)) return
    try { await deleteLocation(l.id); if (selected?.id === l.id) setSelected(null); await loadData() }
    catch (e) { alert(e.message) }
  }

  const handleToggleVisibility = async (l, e) => {
    e.stopPropagation()
    try {
      await toggleVisibility(l.id, !l.is_visible)
      setLocations(prev => prev.map(loc => loc.id === l.id ? { ...loc, is_visible: !l.is_visible } : loc))
      if (selected?.id === l.id) setSelected(prev => ({ ...prev, is_visible: !prev.is_visible }))
    } catch (e) { alert(e.message) }
  }

  return (
    <div className="page-layout">
      <div className="page-action-bar">
        <button className="btn btn-primary" id="add-location-btn" onClick={openAddModal}>
          <Plus size={15} /> Add Location
        </button>
      </div>

      {/* Stats */}
      <div className="stats-grid-4">
        <StatsCard label="Total Locations"  value={loading ? '...' : stats?.total_locations  ?? '--'} change="—" icon={MapPin} />
        <StatsCard label="Active Locations" value={loading ? '...' : stats?.active_locations ?? '--'} change="—" icon={ShieldCheck} />
        <StatsCard label="Hidden Locations" value={loading ? '...' : stats?.hidden_locations ?? '--'} change="—" icon={Flag} positive={false} />
        <StatsCard label="Total QR Codes"   value={loading ? '...' : stats?.total_qr_codes   ?? '--'} change="—" icon={QrCode} />
      </div>

      {error && <div style={{ color: 'var(--danger)', padding: '12px', background: '#fee', borderRadius: 8, marginBottom: 12 }}>⚠️ {error} — <button onClick={loadData} style={{ textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer' }}>Retry</button></div>}

      <div className="content-with-panel">
        <div className="card table-card">
          <div className="table-toolbar">
            <h2 className="card-title">All Locations</h2>
            <div className="toolbar-filters">
              <select className="select-sm" id="loc-building-filter" value={bldFilter} onChange={e => { setBldFilter(e.target.value); setPage(1) }}>
                <option value="">All Buildings</option>
                {buildings.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              <select className="select-sm" id="loc-category-filter" value={catFilter} onChange={e => { setCatFilter(e.target.value); setPage(1) }}>
                <option value="">All Categories</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <div className="search-box">
                <Search size={14} />
                <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} placeholder="Search locations..." id="loc-search" />
              </div>
              <button className="icon-btn"><Filter size={15} /></button>
              <button className="icon-btn"><Grid size={15} /></button>
            </div>
          </div>

          <table className="data-table">
            <thead>
              <tr>
                <th>#</th><th>Location Name</th><th>Building</th>
                <th>Category</th><th>Floor</th><th>Status</th>
                <th>Visible</th><th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>Loading locations...</td></tr>
              ) : paginated.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>No locations found</td></tr>
              ) : paginated.map((l, i) => (
                <tr key={l.id} style={{ cursor: 'pointer', background: selected?.id === l.id ? 'var(--bg-hover, rgba(26,122,63,0.06))' : '' }} onClick={() => setSelected(l)}>
                  <td className="text-muted">{(page - 1) * ITEMS_PER_PAGE + i + 1}</td>
                  <td>
                    <div className="cell-name">
                      <MapPin size={13} color="var(--primary)" />
                      <div>
                        <div className="cell-main">{l.name}</div>
                      </div>
                    </div>
                  </td>
                  <td>{l.building_name || <span style={{ color: 'var(--text-secondary)' }}>No building</span>}</td>
                  <td>
                    <span className="badge badge-academic" style={{ background: l.category_color + '22', color: l.category_color }}>
                      {l.category_name || '—'}
                    </span>
                  </td>
                  <td>Floor {l.floor_number}</td>
                  <td><span className={`status-dot ${l.is_visible ? 'active' : 'inactive'}`}>{l.is_visible ? 'Active' : 'Hidden'}</span></td>
                  <td>
                    <button className="icon-btn" title={l.is_visible ? 'Hide' : 'Show'} onClick={e => handleToggleVisibility(l, e)}>
                      {l.is_visible ? <Eye size={14} /> : <EyeOff size={14} />}
                    </button>
                  </td>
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

          <div className="table-pagination">
            <span className="pagination-info">Showing {Math.min(filtered.length, (page - 1) * ITEMS_PER_PAGE + 1)}–{Math.min(filtered.length, page * ITEMS_PER_PAGE)} of {filtered.length} locations</span>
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
        {selected && (
          <div className="detail-panel card">
            <div className="detail-image-wrap">
              <div className="detail-image-placeholder"><LocationDetailSVG /></div>
              <button className="detail-edit-btn" onClick={() => openEditModal(selected)}><Edit2 size={13} /> Edit</button>
            </div>
            <div className="detail-body">
              <div className="detail-header-row">
                <div>
                  <h3 className="detail-name">{selected.name}</h3>
                  <p className="detail-breadcrumb"><MapPin size={11} /> {selected.building_name || 'No Building'} • {selected.category_name || '—'}</p>
                </div>
                <span className={`status-dot ${selected.is_visible ? 'active' : 'inactive'}`}>{selected.is_visible ? 'Active' : 'Hidden'}</span>
              </div>
              <div className="detail-rows">
                {[
                  { label: 'Category',      value: selected.category_name || '—' },
                  { label: 'Floor',         value: `Floor ${selected.floor_number}` },
                  { label: 'Building',      value: selected.building_name || 'Outdoor / No Building' },
                  { label: 'Block Code',    value: selected.block_identifier || '—' },
                  { label: 'Area',          value: selected.area || '—' },
                  { label: 'Location Type', value: selected.location_type || '—' },
                  { label: 'Created At',    value: selected.created_at ? new Date(selected.created_at).toLocaleString() : '—' },
                  { label: 'Last Updated',  value: selected.updated_at ? new Date(selected.updated_at).toLocaleString() : '—' },
                ].map(r => (
                  <div key={r.label} className="detail-row">
                    <span className="detail-row-label">{r.label}</span>
                    <span className="detail-row-value">{r.value}</span>
                  </div>
                ))}
              </div>
              <button className="btn btn-primary w-full view-detail-btn" style={{ marginTop: 12 }} onClick={() => openEditModal(selected)}>
                Edit Location
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'var(--bg-card, #fff)', borderRadius: 14, padding: '28px 32px', width: '100%', maxWidth: 500, boxShadow: '0 20px 60px rgba(0,0,0,0.25)', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '1.1rem' }}>{modalMode === 'add' ? 'Add Location' : 'Edit Location'}</h3>
            {modalError && <div style={{ color: '#ef4444', marginBottom: 12, fontSize: '.88rem' }}>⚠️ {modalError}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                { label: 'Location Name *', key: 'name', type: 'text', placeholder: 'e.g. Kite Lab' },
                { label: 'Floor Number', key: 'floor_number', type: 'number', placeholder: '0' },
                { label: 'Area', key: 'area', type: 'text', placeholder: 'e.g. East Wing' },
                { label: 'Location Type', key: 'location_type', type: 'text', placeholder: 'e.g. Lab, Office, Entrance' },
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
                <label style={{ display: 'block', fontSize: '.8rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Category *</label>
                <select value={form.category_id} onChange={e => setForm(prev => ({ ...prev, category_id: e.target.value }))} style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: '.9rem' }}>
                  <option value="">— Select Category —</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '.8rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Building</label>
                <select value={form.building_id} onChange={e => setForm(prev => ({ ...prev, building_id: e.target.value }))} style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: '.9rem' }}>
                  <option value="">— No Building (Outdoor) —</option>
                  {buildings.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '.8rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Status</label>
                <select value={form.is_visible ? 'active' : 'inactive'} onChange={e => setForm(prev => ({ ...prev, is_visible: e.target.value === 'active' }))} style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: '.9rem' }}>
                  <option value="active">Active (Visible)</option>
                  <option value="inactive">Inactive (Hidden)</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 20, justifyContent: 'flex-end' }}>
              <button className="btn btn-outline" onClick={() => setShowModal(false)} disabled={saving}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : <><Check size={14} /> {modalMode === 'add' ? 'Add Location' : 'Save Changes'}</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function LocationDetailSVG() {
  return (
    <svg viewBox="0 0 280 160" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%' }}>
      <rect width="280" height="160" fill="#e8f5ee"/>
      <rect x="40" y="40" width="200" height="110" rx="4" fill="#81c784"/>
      <rect x="60" y="55" width="35" height="45" rx="2" fill="#fff" opacity="0.85"/>
      <rect x="115" y="55" width="35" height="45" rx="2" fill="#fff" opacity="0.85"/>
      <rect x="170" y="55" width="35" height="45" rx="2" fill="#fff" opacity="0.85"/>
      <rect x="105" y="105" width="70" height="45" rx="2" fill="#4caf50"/>
      <rect x="0" y="130" width="280" height="30" fill="#c8e6c9"/>
      <circle cx="30" cy="120" r="20" fill="#66bb6a"/>
      <circle cx="250" cy="115" r="16" fill="#81c784"/>
    </svg>
  )
}
