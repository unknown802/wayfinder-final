import { useState, useEffect, useCallback } from 'react'
import { QrCode, ShieldCheck, ScanLine, BarChart2, Search, Filter, MoreVertical, ChevronLeft, ChevronRight, Plus, Edit2, MapPin, Download, X, Check } from 'lucide-react'
import StatsCard from '../../components/StatsCard'
import QRCodeLib from 'qrcode'
import { getQRCodes, getQRCodeStats, createQRCode, updateQRCode, deleteQRCode, getAdminLocations } from '../../services/api'
import './QRCodes.css'

const ITEMS_PER_PAGE = 10

export default function QRCodes() {
  const [qrCodes, setQrCodes]         = useState([])
  const [stats, setStats]             = useState(null)
  const [locations, setLocations]     = useState([])
  const [search, setSearch]           = useState('')
  const [catFilter, setCatFilter]     = useState('')
  const [page, setPage]               = useState(1)
  const [loading, setLoading]         = useState(true)
  const [error, setError]             = useState(null)
  const [selectedQR, setSelectedQR]   = useState(null)

  // Modal state
  const [showModal, setShowModal]     = useState(false)
  const [modalMode, setModalMode]     = useState('add') // 'add' | 'edit'
  const [form, setForm]               = useState({ name: '', location_id: '', qr_data: '', category: 'entrance', status: 'active' })
  const [saving, setSaving]           = useState(false)
  const [modalError, setModalError]   = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [qData, sData, lData] = await Promise.all([getQRCodes(), getQRCodeStats(), getAdminLocations()])
      setQrCodes(qData)
      setStats(sData)
      setLocations(lData)
      if (qData.length > 0 && !selectedQR) setSelectedQR(qData[0])
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, []) // eslint-disable-line

  useEffect(() => { loadData() }, [loadData])

  // Filter
  const filtered = qrCodes.filter(q => {
    const matchSearch = q.name.toLowerCase().includes(search.toLowerCase())
    const matchCat    = catFilter === '' || (q.category || '').toLowerCase() === catFilter.toLowerCase()
    return matchSearch && matchCat
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE))
  const paginated  = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)

  // Open add modal
  const openAddModal = () => {
    setForm({ name: '', location_id: '', qr_data: '', category: 'entrance', status: 'active' })
    setModalError('')
    setModalMode('add')
    setShowModal(true)
  }

  // Open edit modal
  const openEditModal = (q) => {
    setForm({
      name: q.name || '',
      location_id: q.location_id || '', qr_data: q.qr_data || '',
      category: q.category || 'entrance', status: q.status || 'active',
    })
    setModalError('')
    setModalMode('edit')
    setSelectedQR(q)
    setShowModal(true)
  }

  // Save
  const handleSave = async () => {
    if (!form.name.trim() || !form.location_id) { setModalError('Name and Location are required'); return }
    setSaving(true)
    setModalError('')
    try {
      const payload = { ...form }
      if (!payload.qr_data) {
        payload.qr_data = `http://localhost:5174/source?loc=WAYFINDER_LOC_${payload.location_id}`
      }

      if (modalMode === 'add') {
        await createQRCode(payload)
      } else {
        await updateQRCode(selectedQR.id, payload)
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
  const handleDelete = async (q) => {
    if (!window.confirm(`Delete "${q.name}"? This cannot be undone.`)) return
    try {
      await deleteQRCode(q.id)
      if (selectedQR?.id === q.id) setSelectedQR(null)
      await loadData()
    } catch (e) {
      alert(e.message)
    }
  }

  const handleDownload = async (qr) => {
    try {
      let data = qr.qr_data || `WAYFINDER_LOC_${qr.location_id}`;
      if (!data.startsWith('http')) {
        data = `http://localhost:5174/source?loc=${data}`;
      }
      const dataUrl = await QRCodeLib.toDataURL(data, { width: 800, margin: 2 });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `wayfinder-qr-${(qr.name || 'code').replace(/\s+/g, '-').toLowerCase()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Failed to generate QR for download', err);
      alert('Failed to generate QR code image.');
    }
  }

  const catOptions = [...new Set(qrCodes.map(q => q.category).filter(Boolean))]

  return (
    <div className="page-layout">
      <div className="page-action-bar">
        <button className="btn btn-primary" id="generate-qr-btn" onClick={openAddModal}>
          <Plus size={15} /> Generate QR Code
        </button>
      </div>

      <div className="stats-grid-4">
        <StatsCard label="Total QR Codes"    value={loading ? '...' : stats?.total_qr_codes  ?? '--'} change="—" icon={QrCode} />
        <StatsCard label="Active QR Codes"   value={loading ? '...' : stats?.active_qr_codes ?? '--'} change="—" icon={ShieldCheck} />
        <StatsCard label="Inactive QR Codes" value={loading ? '...' : stats?.inactive_qr_codes ?? '--'} change="—" icon={ScanLine} positive={false} />
        <StatsCard label="Total Scans"       value={loading ? '...' : stats?.total_scans     ?? '--'} change="—" icon={BarChart2} />
      </div>

      {error && <div style={{ color: 'var(--danger)', padding: '12px', background: '#fee', borderRadius: 8, marginBottom: 12 }}>⚠️ {error} — <button onClick={loadData} style={{ textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer' }}>Retry</button></div>}

      <div className="content-with-panel">
        <div className="card table-card">
          <div className="table-toolbar">
            <h2 className="card-title">All QR Codes</h2>
            <div className="toolbar-filters">
              <select className="select-sm" id="qr-category-filter" value={catFilter} onChange={e => { setCatFilter(e.target.value); setPage(1) }}>
                <option value="">All Categories</option>
                {catOptions.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <div className="search-box">
                <Search size={14} />
                <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} placeholder="Search QR codes..." id="qr-search" />
              </div>
            </div>
          </div>

          <table className="data-table">
            <thead>
              <tr>
                <th>#</th><th>QR Code Name</th><th>Location</th>
                <th>Category</th><th>Scans</th><th>Status</th><th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>Loading QR codes...</td></tr>
              ) : paginated.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>No QR codes found</td></tr>
              ) : paginated.map((q, i) => (
                <tr key={q.id} style={{ cursor: 'pointer', background: selectedQR?.id === q.id ? 'var(--bg-hover, rgba(26,122,63,0.06))' : '' }} onClick={() => setSelectedQR(q)}>
                  <td className="text-muted">{(page - 1) * ITEMS_PER_PAGE + i + 1}</td>
                  <td>
                    <div className="cell-name">
                      <div className="qr-thumb-lg"><QrCode size={14} /></div>
                      <div>
                        <div className="cell-main">{q.name}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="cell-main">{q.location_name || '—'}</div>
                    <div className="cell-sub">{q.building_name || '—'}</div>
                  </td>
                  <td><span className={`badge badge-\${q.category || 'default'}`}>{q.category?.charAt(0).toUpperCase()+q.category?.slice(1) || '—'}</span></td>
                  <td className="font-semibold">{q.scans || '--'}</td>
                  <td><span className={`status-dot \${q.status}`}>{q.status?.charAt(0).toUpperCase()+q.status?.slice(1)}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="icon-btn" title="Edit" onClick={e => { e.stopPropagation(); openEditModal(q) }}><Edit2 size={14} /></button>
                      <button className="icon-btn" title="Delete" style={{ color: 'var(--danger, #ef4444)' }} onClick={e => { e.stopPropagation(); handleDelete(q) }}><X size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="table-pagination">
            <span className="pagination-info">Showing {Math.min(filtered.length, (page - 1) * ITEMS_PER_PAGE + 1)}–{Math.min(filtered.length, page * ITEMS_PER_PAGE)} of {filtered.length} QR codes</span>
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
        {selectedQR && (
        <div className="detail-panel card">
          <div className="qr-preview-box">
            <QRCodeSVG />
          </div>
          <div className="detail-body">
            <div className="detail-header-row">
              <div>
                <h3 className="detail-name">{selectedQR.name}</h3>
                <p className="detail-breadcrumb"><MapPin size={11} /> {selectedQR.location_name || 'Unknown Location'}</p>
              </div>
              <span className={`status-dot \${selectedQR.status}`}>{selectedQR.status}</span>
            </div>
            <div className="detail-rows">
              {[
                { label:'QR Code ID',    value: selectedQR.id.substring(0,8) + '...' },
                { label:'Category',      value: selectedQR.category },
                { label:'Created At',    value: new Date(selectedQR.created_at).toLocaleDateString() },
                { label:'Total Scans',   value: selectedQR.scans || '--' },
              ].map(r=>(
                <div key={r.label} className="detail-row">
                  <span className="detail-row-label">{r.label}</span>
                  <span className="detail-row-value">{r.value}</span>
                </div>
              ))}
              <div className="detail-row detail-desc-row">
                <span className="detail-row-label">QR Data (URL/Text)</span>
                <span className="detail-desc" style={{ wordBreak: 'break-all' }}>
                  {(selectedQR.qr_data && selectedQR.qr_data.startsWith('http')) ? selectedQR.qr_data : `http://localhost:5174/source?loc=${selectedQR.qr_data || `WAYFINDER_LOC_${selectedQR.location_id}`}`}
                </span>
              </div>
            </div>
            <button className="btn btn-primary w-full view-detail-btn" onClick={() => openEditModal(selectedQR)}>
              Edit QR Code <Edit2 size={14} />
            </button>
            <button className="btn btn-outline w-full" style={{marginTop:8}} onClick={() => handleDownload(selectedQR)}>
              <Download size={14} /> Download QR Image
            </button>
          </div>
        </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'var(--bg-card, #fff)', borderRadius: 14, padding: '28px 32px', width: '100%', maxWidth: 480, boxShadow: '0 20px 60px rgba(0,0,0,0.25)' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '1.1rem' }}>{modalMode === 'add' ? 'Generate QR Code' : 'Edit QR Code'}</h3>
            {modalError && <div style={{ color: '#ef4444', marginBottom: 12, fontSize: '.88rem' }}>⚠️ {modalError}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '.8rem', color: 'var(--text-secondary)', marginBottom: 4 }}>QR Code Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Main Entrance QR"
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: '.9rem', boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '.8rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Location *</label>
                <select value={form.location_id} onChange={e => setForm(prev => ({ ...prev, location_id: e.target.value }))} style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: '.9rem' }}>
                  <option value="">— Select Location —</option>
                  {locations.map(l => <option key={l.id} value={l.id}>{l.name} ({l.building_name})</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '.8rem', color: 'var(--text-secondary)', marginBottom: 4 }}>QR Data (Optional)</label>
                <input
                  type="text"
                  value={form.qr_data}
                  onChange={e => setForm(prev => ({ ...prev, qr_data: e.target.value }))}
                  placeholder="Leave empty to auto-generate from Location ID"
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: '.9rem', boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '.8rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Category</label>
                <input
                  type="text"
                  value={form.category}
                  onChange={e => setForm(prev => ({ ...prev, category: e.target.value }))}
                  placeholder="e.g. entrance"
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
                {saving ? 'Saving...' : <><Check size={14} /> {modalMode === 'add' ? 'Generate QR' : 'Save Changes'}</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function QRCodeSVG() {
  return (
    <div style={{background:'#fff',padding:'16px',display:'flex',alignItems:'center',justifyContent:'center',borderRadius:'8px 8px 0 0',borderBottom:'1px solid var(--border)'}}>
      <svg viewBox="0 0 100 100" width="140" height="140" style={{imageRendering:'pixelated'}}>
        {/* QR code pattern simulation */}
        {[
          [0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0],
          [0,1],[6,1],[0,2],[2,2],[3,2],[4,2],[6,2],
          [0,3],[2,3],[4,3],[6,3],[0,4],[2,4],[3,4],[4,4],[6,4],
          [0,5],[6,5],[0,6],[1,6],[2,6],[3,6],[4,6],[5,6],[6,6],
          [8,0],[10,0],[8,2],[9,2],[8,4],[10,4],[11,4],
          [0,8],[1,8],[3,8],[5,8],[0,9],[2,9],[4,9],[6,9],
          [8,8],[9,8],[10,8],[8,9],[10,9],[9,10],[11,10],
          [0,10],[2,10],[4,10],[5,10],[6,10],
          [8,6],[9,6],[11,6],[8,7],[10,7],[11,7],
        ].map(([c,r],i)=>(
          <rect key={i} x={c*8+4} y={r*8+4} width="7" height="7" fill="#1a1a2e" rx="0.5"/>
        ))}
        {/* Finder patterns */}
        <rect x="4" y="4" width="50" height="50" rx="2" fill="none" stroke="#1a1a2e" strokeWidth="2.5"/>
        <rect x="10" y="10" width="38" height="38" rx="1" fill="none" stroke="#1a1a2e" strokeWidth="2"/>
        <rect x="16" y="16" width="26" height="26" fill="#1a1a2e" rx="1"/>
        <rect x="22" y="22" width="14" height="14" fill="#fff" rx="1"/>

        <rect x="60" y="4" width="36" height="36" rx="2" fill="none" stroke="#1a1a2e" strokeWidth="2.5"/>
        <rect x="66" y="10" width="24" height="24" fill="#1a1a2e" rx="1"/>
        <rect x="72" y="16" width="12" height="12" fill="#fff" rx="1"/>

        <rect x="4" y="60" width="36" height="36" rx="2" fill="none" stroke="#1a1a2e" strokeWidth="2.5"/>
        <rect x="10" y="66" width="24" height="24" fill="#1a1a2e" rx="1"/>
        <rect x="16" y="72" width="12" height="12" fill="#fff" rx="1"/>
      </svg>
    </div>
  )
}
