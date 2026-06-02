import React, { useCallback, useEffect, useRef, useState } from 'react';
import './GraphDebug.css';
import campusMapImg from '../../assets/campus_map.jpg';

// ── Constants ────────────────────────────────────────────────────────────────
const API_BASE   = 'http://localhost:5000';
const MAP_W      = 855;
const MAP_H      = 1079;

// ── Road accuracy analysis (static expert assessment of the 22-node prototype)
const ROAD_ACCURACY_REPORT = [
  {
    type: 'crossing',
    title: 'N_M_KGISL → N_EP_Garden edge crosses open ground',
    body: 'The 220px diagonal edge jumps across the central campus lawn. It should route north along M-Spine then east along the cross-road near the KiteAcad junction.'
  },
  {
    type: 'crossing',
    title: 'N_M_KiteAcad → N_EP_Nursing edge is unrealistic',
    body: '248px diagonal cuts through the interior campus courtyard, passing over the Vehicle Shed area. This edge needs an intermediate waypoint on the actual road.'
  },
  {
    type: 'crossing',
    title: 'N_M_IT → N_E_FacCross diagonal may cross KGISL building',
    body: 'The 173px diagonal from (430,645) to (550,520) passes close to the KGISL building footprint. Verify against the campus map — may need a right-angle detour via N_M_Facilities.'
  },
  {
    type: 'missing',
    title: 'No node at the IT Tower 2 / South-East gate junction',
    body: 'The EP-Spine south terminus (N_EP_Bottom) is at y=960 but the IT Tower 2 Parking and the actual south-east gate are closer to y=1020. A junction node is needed here.'
  },
  {
    type: 'missing',
    title: 'No node covering the Canteen / Ground upper-north road fork',
    body: 'N_M_Top at (430,240) covers a wide area. The Canteen (560,240) and Ground (313,222) are 120px apart with no dedicated junction nodes between them and the top of campus.'
  },
  {
    type: 'missing',
    title: 'Open Auditorium path not connected to the west boundary road',
    body: 'N_W_Auditorium (217,505) is a dead-end. The actual road continues south to the ladies hostel area and north past the KGISL parking. Both stubs are missing.'
  },
  {
    type: 'suggested',
    title: 'Add intermediate node on N_M_KGISL ↔ N_EP_Garden cross-road',
    body: 'Insert node at approx (550,797) on the actual east-west road to break the diagonal and provide a legal right-angle route from M-Spine to EP-Spine.'
  },
  {
    type: 'suggested',
    title: 'Add node at the Pump Room / Kite Lab road fork (~480,665)',
    body: 'A T-junction exists here where the road from the Pump Room meets the M-Spine. Adding this node allows accurate routing from the eastern buildings to Kite Cafeteria.'
  },
];

// ── Graph expansion roadmap ───────────────────────────────────────────────────
const EXPANSION_ROADMAP = [
  {
    category: 'missing',
    items: [
      'Junction: IT Tower 2 south gate (~650,1020)',
      'Junction: Health Science east entrance (~700,310)',
      'Junction: Canteen road fork (~560,260)',
      'Junction: Ground north-west corner (~315,240)',
      'Junction: West boundary road, north of KGISL Parking (~217,440)',
      'Junction: West boundary road, south of KGISL Parking (~217,570)',
      'Junction: Ladies Hostel road fork (~290,830)',
      'Junction: Nursing College east road fork (~720,540)',
    ]
  },
  {
    category: 'turns',
    items: [
      'Right-angle turn: M-Spine north → Canteen east-road: (430,260) + (560,260)',
      'Right-angle turn: EP-Spine → Nursing College path: (650,540) + (720,540)',
      'Right-angle turn: M-Spine → Open Auditorium via road: (430,505) + (315,505) + (217,505)',
      'Right-angle turn: M-Spine south → IT Tower 2: (430,1020) + (540,1020) + (650,1020)',
    ]
  },
  {
    category: 'intersections',
    items: [
      'Five-way intersection near KGISL main gate area (currently merged into N_M_KGISL)',
      'T-junction at Pump Room path meeting M-Spine (~430,655)',
      'T-junction at GSS service road meeting EP-Spine (~650,510)',
      'T-junction at Boys Hostel north entry (~370,470)',
      'T-junction at Facilities Building west approach (~500,460)',
    ]
  },
  {
    category: 'entry',
    items: [
      'Entry node: Main Entrance Gate barrier (exact gate position, ~430,940)',
      'Entry node: South-east gate (EP-Spine south, ~650,1010)',
      'Entry node: West campus pedestrian gate (~217,640)',
      'Entry node: Health Science block north entrance (~645,280)',
      'Entry node: Nursing Hostel gate (~525,310)',
    ]
  },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
function calcDegree(nodeId, edges) {
  return edges.filter(e => e.from_id === nodeId || e.to_id === nodeId).length;
}

// ── Toggle component ─────────────────────────────────────────────────────────
function Toggle({ on, onToggle, label }) {
  return (
    <div className="gd-toggle-row">
      <span className="gd-toggle-label">{label}</span>
      <button
        className={`gd-toggle${on ? ' on' : ''}`}
        onClick={onToggle}
        aria-label={label}
        title={on ? 'Click to hide' : 'Click to show'}
      >
        <span className="gd-toggle-thumb" />
      </button>
    </div>
  );
}

// ── Icon helpers (inline SVG to avoid import overhead) ───────────────────────
const IconNetwork   = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="5" r="3"/><circle cx="5" cy="19" r="3"/><circle cx="19" cy="19" r="3"/><line x1="12" y1="8" x2="5" y2="16"/><line x1="12" y1="8" x2="19" y2="16"/></svg>;
const IconLayers    = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12,2 2,7 12,12 22,7 12,2"/><polyline points="2,17 12,22 22,17"/><polyline points="2,12 12,17 22,12"/></svg>;
const IconCheck     = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20,6 9,17 4,12"/></svg>;
const IconAlert     = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
const IconMap       = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="1,6 1,22 8,18 16,22 23,18 23,2 16,6 8,2 1,6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>;
const IconRoute     = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 000-7h-11a3.5 3.5 0 010-7H15"/><circle cx="18" cy="5" r="3"/></svg>;
const IconZoomIn    = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>;
const IconZoomOut   = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/></svg>;
const IconReset     = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1,4 1,10 7,10"/><path d="M3.51 15a9 9 0 102.13-9.36L1 10"/></svg>;

// ═════════════════════════════════════════════════════════════════════════════
// Main component
// ═════════════════════════════════════════════════════════════════════════════
export default function GraphDebug() {
  // ── State ────────────────────────────────────────────────────────────────
  const [graph,      setGraph]      = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(null);

  // Visibility toggles
  const [showNodes,  setShowNodes]  = useState(true);
  const [showEdges,  setShowEdges]  = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showEdgeDist, setShowEdgeDist] = useState(false);

  // Pan/zoom
  const [zoom,       setZoom]       = useState(1);
  const [pan,        setPan]        = useState({ x: 0, y: 0 });
  const isPanning = useRef(false);
  const lastPan   = useRef({ x: 0, y: 0 });
  const mapRef    = useRef(null);

  // Interaction
  const [tooltip,    setTooltip]    = useState(null);  // { x, y, content }
  const [selected,   setSelected]   = useState(null);  // node object

  // Cursor position (in SVG map coordinates)
  const [cursor,     setCursor]     = useState(null);

  // ── Fetch graph ───────────────────────────────────────────────────────────
  useEffect(() => {
    setLoading(true);
    fetch(`${API_BASE}/api/navigation/graph`)
      .then(r => {
        if (!r.ok) throw new Error(`Server ${r.status}`);
        return r.json();
      })
      .then(data => { setGraph(data); setLoading(false); })
      .catch(err  => { setError(err.message); setLoading(false); });
  }, []);

  // ── Coordinate mapping (SVG viewBox → rendered image pixels) ─────────────
  // The campus map image is rendered at its natural size (up to 855×1079).
  // SVG overlay is placed at 100% of the image. Coordinates are in viewBox units.
  const svgToPercent = useCallback((val, dim) => `${(val / dim) * 100}%`, []);

  // ── Pan handlers ──────────────────────────────────────────────────────────
  const onPointerDown = useCallback(e => {
    if (e.button !== 0) return;
    isPanning.current = true;
    lastPan.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  }, [pan]);

  const onPointerMove = useCallback(e => {
    if (!isPanning.current) return;
    setPan({ x: e.clientX - lastPan.current.x, y: e.clientY - lastPan.current.y });
  }, []);

  const onPointerUp = useCallback(() => { isPanning.current = false; }, []);

  const onWheel = useCallback(e => {
    e.preventDefault();
    setZoom(z => Math.min(4, Math.max(0.3, z - e.deltaY * 0.001)));
  }, []);

  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [onWheel]);

  // Track cursor in SVG space
  const onMouseMoveSVG = useCallback(e => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const svgX = Math.round((e.clientX - rect.left) / rect.width  * MAP_W);
    const svgY = Math.round((e.clientY - rect.top)  / rect.height * MAP_H);
    setCursor({ x: svgX, y: svgY });
  }, []);

  // ── Zoom controls ─────────────────────────────────────────────────────────
  const zoomIn    = () => setZoom(z => Math.min(4,   z + 0.25));
  const zoomOut   = () => setZoom(z => Math.max(0.3, z - 0.25));
  const resetView = () => { setZoom(1); setPan({ x: 0, y: 0 }); setSelected(null); };

  // ── Validation data ───────────────────────────────────────────────────────
  const validation = graph?.validation ?? {};
  const isolatedCount  = validation.isolated_nodes?.length ?? 0;
  const missingCount   = validation.missing_coords?.length ?? 0;
  const brokenCount    = validation.broken_edges?.length   ?? 0;

  const selectedDegree = selected && graph
    ? calcDegree(selected.id, graph.edges)
    : null;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="gd-root">

      {/* ── Tooltip ────────────────────────────────────────────────────── */}
      {tooltip && (
        <div
          className="gd-tooltip"
          style={{ left: tooltip.x + 14, top: tooltip.y - 10 }}
        >
          {tooltip.content}
        </div>
      )}

      {/* ── Navbar ─────────────────────────────────────────────────────── */}
      <header className="gd-navbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className="gd-brand">
            <div className="gd-brand-dot" />
            WayFinder
          </div>
          <span className="gd-navbar-badge">Graph Debug · Phase 2.5</span>
        </div>

        <div className="gd-navbar-meta">
          {graph && (
            <>
              <div className="gd-stat-chip">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>
                Nodes <span>{graph.stats.total_nodes}</span>
              </div>
              <div className="gd-stat-chip">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12,5 19,12 12,19"/></svg>
                Edges <span>{graph.stats.total_edges}</span>
              </div>
              {isolatedCount > 0 && (
                <div className="gd-stat-chip" style={{ color: '#f59e0b' }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                  Isolated <span>{isolatedCount}</span>
                </div>
              )}
            </>
          )}
          <span style={{ color: 'var(--gd-ink-faint)', fontSize: '0.72rem' }}>
            SVG viewBox 0 0 {MAP_W} {MAP_H}
          </span>
        </div>
      </header>

      {/* ── Body ───────────────────────────────────────────────────────── */}
      <div className="gd-body">

        {/* ── Left sidebar ─────────────────────────────────────────────── */}
        <aside className="gd-sidebar">

          {/* Controls */}
          <div className="gd-section">
            <div className="gd-section-title"><IconLayers /> Display Controls</div>
            <Toggle on={showEdges}    onToggle={() => setShowEdges(v=>!v)}    label="Show Edges" />
            <Toggle on={showNodes}    onToggle={() => setShowNodes(v=>!v)}    label="Show Nodes" />
            <Toggle on={showLabels}   onToggle={() => setShowLabels(v=>!v)}   label="Node Labels" />
            <Toggle on={showEdgeDist} onToggle={() => setShowEdgeDist(v=>!v)} label="Edge Distances" />
          </div>

          {/* Zoom */}
          <div className="gd-section">
            <div className="gd-section-title"><IconZoomIn /> View Controls</div>
            <div className="gd-zoom-row">
              <button className="gd-btn" onClick={zoomIn}><IconZoomIn />  Zoom +</button>
              <button className="gd-btn" onClick={zoomOut}><IconZoomOut /> Zoom −</button>
              <button className="gd-btn gd-btn-danger" onClick={resetView}><IconReset /> Reset</button>
            </div>
            <div style={{ marginTop: '0.6rem', fontSize: '0.72rem', color: 'var(--gd-ink-muted)' }}>
              Zoom: <strong style={{ fontFamily: 'var(--gd-mono)', color: 'var(--gd-ink)' }}>{(zoom * 100).toFixed(0)}%</strong>
              <span style={{ marginLeft: '0.75rem' }}>Scroll wheel to zoom · Drag to pan</span>
            </div>
          </div>

          {/* Legend */}
          <div className="gd-section">
            <div className="gd-section-title"><IconMap /> Legend</div>
            <div className="gd-legend">
              <div className="gd-legend-item">
                <div className="gd-legend-dot" style={{ background: '#ef4444', boxShadow: '0 0 5px #ef4444' }} />
                Navigation node
              </div>
              <div className="gd-legend-item">
                <div className="gd-legend-dot" style={{ background: '#f59e0b', boxShadow: '0 0 5px #f59e0b' }} />
                Selected node
              </div>
              <div className="gd-legend-item">
                <div className="gd-legend-line" style={{ background: '#3b82f6', boxShadow: '0 0 4px #3b82f6' }} />
                Walkable edge
              </div>
              <div className="gd-legend-item">
                <div className="gd-legend-dot" style={{ background: '#a855f7' }} />
                Isolated node (⚠)
              </div>
            </div>
          </div>

          {/* Selected node info */}
          {selected && (
            <div className="gd-section">
              <div className="gd-section-title"><IconNetwork /> Selected Node</div>
              <div className="gd-node-info">
                <div className="gd-node-info-name">{selected.name}</div>
                <div className="gd-node-info-coords">x={selected.x}, y={selected.y}</div>
                <div className="gd-node-info-degree">Degree (edges): {selectedDegree}</div>
                <div className="gd-node-info-coords" style={{ marginTop: '0.3rem', wordBreak: 'break-all' }}>
                  id: {selected.id}
                </div>
              </div>
            </div>
          )}

          {/* Validation */}
          <div className="gd-section">
            <div className="gd-section-title"><IconAlert /> Graph Validation</div>
            {graph ? (
              <>
                <div className="gd-val-stat">
                  <span className="gd-val-key">Total Nodes</span>
                  <span className="gd-val-num ok">{graph.stats.total_nodes}</span>
                </div>
                <div className="gd-val-stat">
                  <span className="gd-val-key">Total Edges</span>
                  <span className="gd-val-num ok">{graph.stats.total_edges}</span>
                </div>
                <div className="gd-val-stat">
                  <span className="gd-val-key">Isolated Nodes</span>
                  <span className={`gd-val-num ${isolatedCount === 0 ? 'ok' : 'error'}`}>{isolatedCount}</span>
                </div>
                <div className="gd-val-stat">
                  <span className="gd-val-key">Missing Coords</span>
                  <span className={`gd-val-num ${missingCount === 0 ? 'ok' : 'error'}`}>{missingCount}</span>
                </div>
                <div className="gd-val-stat">
                  <span className="gd-val-key">Broken Edges</span>
                  <span className={`gd-val-num ${brokenCount === 0 ? 'ok' : 'error'}`}>{brokenCount}</span>
                </div>

                <div className="gd-warning-list" style={{ marginTop: '0.75rem' }}>
                  {isolatedCount === 0 && missingCount === 0 && brokenCount === 0 ? (
                    <div className="gd-warning-item ok">
                      <IconCheck /> All graph integrity checks passed
                    </div>
                  ) : null}
                  {isolatedCount > 0 && (
                    <div className="gd-warning-item error">
                      <IconAlert />
                      <span>
                        {isolatedCount} isolated node{isolatedCount > 1 ? 's' : ''}:{' '}
                        {validation.isolated_nodes.map(n => n.name).join(', ')}
                      </span>
                    </div>
                  )}
                  {missingCount > 0 && (
                    <div className="gd-warning-item warn">
                      <IconAlert />
                      <span>{missingCount} node{missingCount > 1 ? 's' : ''} with missing coordinates</span>
                    </div>
                  )}
                  {brokenCount > 0 && (
                    <div className="gd-warning-item error">
                      <IconAlert />
                      <span>{brokenCount} edge{brokenCount > 1 ? 's' : ''} reference non-existent nodes</span>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div style={{ color: 'var(--gd-ink-muted)', fontSize: '0.8rem' }}>
                {loading ? 'Loading…' : 'No data'}
              </div>
            )}
          </div>

          {/* Road accuracy analysis */}
          <div className="gd-section">
            <div className="gd-section-title"><IconRoute /> Road Accuracy Analysis</div>
            {ROAD_ACCURACY_REPORT.map((item, i) => (
              <div key={i} className="gd-analysis-item">
                <div className="gd-analysis-header">
                  <span className={`gd-roadmap-tag ${item.type}`}>{item.type}</span>
                  {item.title}
                </div>
                <div className="gd-analysis-body">{item.body}</div>
              </div>
            ))}
          </div>

          {/* Graph expansion roadmap */}
          <div className="gd-section">
            <div className="gd-section-title"><IconMap /> Expansion Roadmap (Target: 60–100 nodes)</div>
            {EXPANSION_ROADMAP.map((group, gi) => (
              <div key={gi} style={{ marginBottom: '0.65rem' }}>
                <div style={{
                  fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase',
                  letterSpacing: '0.07em', color: 'var(--gd-ink-muted)',
                  marginBottom: '0.35rem', marginTop: gi > 0 ? '0.65rem' : 0
                }}>
                  {{
                    missing:       '🔴 Missing Junctions',
                    turns:         '🔵 Missing Turns',
                    intersections: '🟡 Road Intersections',
                    entry:         '🟢 Entry Nodes',
                  }[group.category]}
                </div>
                {group.items.map((item, ii) => (
                  <div key={ii} className="gd-roadmap-item">
                    <div className="gd-roadmap-text">{item}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>

        </aside>

        {/* ── Map canvas ───────────────────────────────────────────────── */}
        <div className="gd-map-area" ref={mapRef}>
          {loading && (
            <div className="gd-center">
              <div className="gd-spinner" />
              <div className="gd-load-text">Loading navigation graph from database…</div>
            </div>
          )}

          {error && (
            <div className="gd-center">
              <div style={{ color: '#ef4444', fontSize: '1rem', fontWeight: 700 }}>Failed to load graph</div>
              <div style={{ color: 'var(--gd-ink-muted)', fontSize: '0.82rem', textAlign: 'center' }}>
                {error}<br />
                <span style={{ fontSize: '0.72rem' }}>Is the backend running on port 5000?</span>
              </div>
              <button
                className="gd-btn"
                style={{ marginTop: '0.5rem' }}
                onClick={() => { setLoading(true); setError(null);
                  fetch(`${API_BASE}/api/navigation/graph`)
                    .then(r => r.json()).then(d => { setGraph(d); setLoading(false); })
                    .catch(e => { setError(e.message); setLoading(false); });
                }}
              >
                Retry
              </button>
            </div>
          )}

          {!loading && !error && graph && (
            <div
              className="gd-map-frame"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            >
              {/* DEBUG OVERLAY - FORCES VISIBILITY */}
              <div style={{
                position: 'absolute', top: 50, left: 50,
                background: 'red', color: 'white', padding: 20, zIndex: 99999, fontSize: 30, fontWeight: 'bold'
              }}>
                MAP FRAME IS RENDERING (Pan: {pan.x}, {pan.y}) (Zoom: {zoom})
              </div>

              <div
                className="gd-map-inner"
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  width: MAP_W,
                  height: MAP_H,
                  marginTop: -MAP_H / 2,
                  marginLeft: -MAP_W / 2,
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transition: isPanning.current ? 'none' : 'transform 0.08s ease-out',
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  boxShadow: '0 0 0 2px rgba(255,255,255,0.2)'
                }}
              >
                {/* Campus map image */}
                <img
                  src={campusMapImg}
                  alt="KGiSL Campus Map"
                  className="gd-campus-img"
                  draggable={false}
                  style={{ width: MAP_W, height: MAP_H, display: 'block' }}
                />

                {/* SVG graph overlay */}
                <svg
                  className={`gd-svg-overlay${showNodes || showEdges ? ' interactive' : ''}`}
                  viewBox={`0 0 ${MAP_W} ${MAP_H}`}
                  width={MAP_W}
                  height={MAP_H}
                  onMouseMove={onMouseMoveSVG}
                  onMouseLeave={() => setCursor(null)}
                  onClick={e => { if (e.target === e.currentTarget) setSelected(null); }}
                >
                  {/* ── Edges ──────────────────────────────────────── */}
                  {showEdges && graph.edges.map(edge => {
                    const isIsolatedFrom = validation.isolated_nodes?.some(n => n.id === edge.from_id);
                    const isIsolatedTo   = validation.isolated_nodes?.some(n => n.id === edge.to_id);
                    const isHighlighted  = selected && (edge.from_id === selected.id || edge.to_id === selected.id);
                    const midX = (edge.from_x + edge.to_x) / 2;
                    const midY = (edge.from_y + edge.to_y) / 2;

                    return (
                      <g key={edge.id}>
                        <line
                          className="gd-edge-line"
                          x1={edge.from_x} y1={edge.from_y}
                          x2={edge.to_x}   y2={edge.to_y}
                          stroke={isHighlighted ? '#f59e0b' : (isIsolatedFrom || isIsolatedTo ? '#a855f7' : '#3b82f6')}
                          strokeWidth={isHighlighted ? 3 : 2}
                          strokeOpacity={isHighlighted ? 1 : 0.7}
                          onMouseEnter={e => setTooltip({
                            x: e.clientX, y: e.clientY,
                            content: (
                              <div>
                                <div className="gd-tooltip-name">Edge</div>
                                <div className="gd-tooltip-coord">
                                  {edge.from_name} → {edge.to_name}
                                </div>
                                <div className="gd-tooltip-meta">
                                  dist: {Number(edge.distance).toFixed(1)}px
                                  {' ≈ '}{(Number(edge.distance) * 0.55).toFixed(0)}m
                                </div>
                              </div>
                            )
                          })}
                          onMouseLeave={() => setTooltip(null)}
                        />
                        {/* Edge distance label */}
                        {showEdgeDist && (
                          <text
                            x={midX} y={midY - 4}
                            fill="#3b82f6"
                            fontSize="9"
                            textAnchor="middle"
                            style={{ pointerEvents: 'none', fontFamily: 'var(--gd-mono)', fontWeight: 600 }}
                          >
                            {Number(edge.distance).toFixed(0)}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* ── Nodes ──────────────────────────────────────── */}
                  {showNodes && graph.nodes.map(node => {
                    const isIsolated   = validation.isolated_nodes?.some(n => n.id === node.id);
                    const isSelected   = selected?.id === node.id;
                    const degree       = calcDegree(node.id, graph.edges);

                    return (
                      <g key={node.id}>
                        {/* Glow ring for selected/isolated */}
                        {(isSelected || isIsolated) && (
                          <circle
                            cx={node.x} cy={node.y} r={14}
                            fill={isSelected ? 'rgba(245,158,11,0.2)' : 'rgba(168,85,247,0.2)'}
                            stroke={isSelected ? '#f59e0b' : '#a855f7'}
                            strokeWidth={1}
                          />
                        )}

                        {/* Main node circle */}
                        <circle
                          className="gd-node-circle"
                          cx={node.x}
                          cy={node.y}
                          r={isSelected ? 8 : 6}
                          fill={isSelected ? '#f59e0b' : isIsolated ? '#a855f7' : '#ef4444'}
                          stroke={isSelected ? '#fff' : 'rgba(255,255,255,0.5)'}
                          strokeWidth={isSelected ? 2 : 1}
                          style={{ filter: `drop-shadow(0 0 ${isSelected ? 6 : 3}px ${isSelected ? '#f59e0b' : isIsolated ? '#a855f7' : '#ef4444'})` }}
                          onClick={e => { e.stopPropagation(); setSelected(isSelected ? null : node); }}
                          onMouseEnter={e => setTooltip({
                            x: e.clientX, y: e.clientY,
                            content: (
                              <div>
                                <div className="gd-tooltip-name">{node.name}</div>
                                <div className="gd-tooltip-coord">x={node.x}, y={node.y}</div>
                                <div className="gd-tooltip-meta">
                                  Degree: {degree} edge{degree !== 1 ? 's' : ''}
                                  {isIsolated ? ' ⚠ ISOLATED' : ''}
                                </div>
                              </div>
                            )
                          })}
                          onMouseLeave={() => setTooltip(null)}
                        />

                        {/* Node label */}
                        {showLabels && (
                          <text
                            x={node.x + 9}
                            y={node.y + 4}
                            fill={isSelected ? '#f59e0b' : '#e8f1fb'}
                            fontSize="10"
                            fontWeight={isSelected ? '700' : '500'}
                            style={{ pointerEvents: 'none', fontFamily: 'var(--gd-mono)', textShadow: '0 1px 3px #000, 0 0 6px #000' }}
                          >
                            {node.name}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          )}

          {/* Coordinates bar */}
          {cursor && (
            <div className="gd-coords-bar">
              SVG cursor: x={cursor.x}, y={cursor.y}
            </div>
          )}

          {/* Zoom indicator */}
          <div className="gd-zoom-indicator">
            {(zoom * 100).toFixed(0)}%
          </div>
        </div>
      </div>
    </div>
  );
}
