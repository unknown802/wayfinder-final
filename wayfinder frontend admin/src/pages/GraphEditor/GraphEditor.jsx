import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import './GraphEditor.css';
import campusMapImg from '../../assets/campus_map.jpg';

const API_BASE = 'http://localhost:5000';
const MAP_W = 855;
const MAP_H = 1079;

export default function GraphEditor() {
  const [graph, setGraph] = useState({ nodes: [], edges: [] });
  const [loading, setLoading] = useState(true);
  
  // Editor State — modes: select, add_node, add_edge, delete, cleanup
  const [mode, setMode] = useState('select');
  const [selectedNode, setSelectedNode] = useState(null);
  const [selectedEdge, setSelectedEdge] = useState(null);
  const [hoveredEdge, setHoveredEdge] = useState(null);
  const [edgeSourceNode, setEdgeSourceNode] = useState(null);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [toast, setToast] = useState(null);

  // Pan & Zoom
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const isPanning = useRef(false);
  const lastPan = useRef({ x: 0, y: 0 });
  const mapRef = useRef(null);
  
  // Node Dragging — use ref so event handlers always see current value
  const [draggingNode, _setDraggingNode] = useState(null);
  const draggingNodeRef = useRef(null);
  const setDraggingNode = (node) => { draggingNodeRef.current = node; _setDraggingNode(node); };

  // Mouse Cursor
  const [cursor, setCursor] = useState(null);

  // ── Toast helper ──────────────────────────────────────────────
  const showToast = (msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  // ── Fetch ─────────────────────────────────────────────────────
  const fetchGraph = () => {
    fetch(`${API_BASE}/api/navigation/graph`)
      .then(r => r.json())
      .then(d => { setGraph(d); setLoading(false); })
      .catch(e => console.error("Error loading graph:", e));
  };

  useEffect(() => { fetchGraph(); }, []);

  // ── Diagnostics (computed) ────────────────────────────────────
  const diagnostics = useMemo(() => {
    const nodes = graph.nodes || [];
    const edges = graph.edges || [];
    if (!nodes.length) return null;

    const nodeEdgeCount = {};
    nodes.forEach(n => { nodeEdgeCount[n.id] = 0; });
    edges.forEach(e => {
      if (nodeEdgeCount[e.from_id] !== undefined) nodeEdgeCount[e.from_id]++;
      if (nodeEdgeCount[e.to_id] !== undefined) nodeEdgeCount[e.to_id]++;
    });

    const isolatedNodes = nodes.filter(n => nodeEdgeCount[n.id] === 0);
    const deadEndNodes = nodes.filter(n => nodeEdgeCount[n.id] === 1);

    const edgesWithLength = edges.map(e => {
      const dx = (e.to_x || 0) - (e.from_x || 0);
      const dy = (e.to_y || 0) - (e.from_y || 0);
      return { ...e, pixelLength: Math.sqrt(dx * dx + dy * dy) };
    });

    const longestEdges = [...edgesWithLength].sort((a, b) => b.pixelLength - a.pixelLength).slice(0, 10);

    // Diagonal detection: edges at roughly 45 degrees and long
    const diagonalEdges = edgesWithLength.filter(e => {
      const dx = Math.abs((e.to_x || 0) - (e.from_x || 0));
      const dy = Math.abs((e.to_y || 0) - (e.from_y || 0));
      if (dx < 20 || dy < 20) return false; // Skip short or axis-aligned
      const ratio = Math.min(dx, dy) / Math.max(dx, dy);
      return ratio > 0.3 && e.pixelLength > 80;
    });

    return { isolatedNodes, deadEndNodes, longestEdges, diagonalEdges };
  }, [graph]);

  // ── Helper: convert client coords to SVG map coords ───────────
  const clientToSvg = useCallback((clientX, clientY) => {
    const inner = document.querySelector('.ge-map-inner');
    if (!inner) return null;
    const rect = inner.getBoundingClientRect();
    const svgX = Math.round((clientX - rect.left) / rect.width * MAP_W);
    const svgY = Math.round((clientY - rect.top) / rect.height * MAP_H);
    return { x: svgX, y: svgY };
  }, []);

  // ── Pan/Zoom ──────────────────────────────────────────────────
  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    if (e.target.tagName === 'circle' || e.target.tagName === 'line') return;
    if (mode === 'select' || mode === 'cleanup') {
      isPanning.current = true;
      lastPan.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
    }
  };

  const onPointerMove = (e) => {
    const pos = clientToSvg(e.clientX, e.clientY);
    if (pos) setCursor(pos);

    if (isPanning.current) {
      setPan({ x: e.clientX - lastPan.current.x, y: e.clientY - lastPan.current.y });
      return;
    }

    if (draggingNodeRef.current && pos) {
      const dn = draggingNodeRef.current;
      setGraph(prev => ({
        ...prev,
        nodes: prev.nodes.map(n => n.id === dn.id ? { ...n, x: pos.x, y: pos.y } : n),
        edges: prev.edges.map(ed => {
          let updated = { ...ed };
          if (ed.from_id === dn.id) { updated.from_x = pos.x; updated.from_y = pos.y; }
          if (ed.to_id === dn.id) { updated.to_x = pos.x; updated.to_y = pos.y; }
          return updated;
        })
      }));
    }
  };

  const onPointerUp = async (e) => {
    isPanning.current = false;
    if (draggingNodeRef.current) {
      const dn = draggingNodeRef.current;
      const pos = clientToSvg(e.clientX, e.clientY);
      setDraggingNode(null);
      if (pos) {
        try {
          const resp = await fetch(`${API_BASE}/api/navigation/nodes/${dn.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ x: pos.x, y: pos.y })
          });
          if (!resp.ok) {
            alert(`Failed to save node position (${resp.status}).`);
            fetchGraph();
          } else {
            showToast(`Saved ${dn.name} → (${pos.x}, ${pos.y})`, 'success');
          }
        } catch (err) {
          alert('Network error saving node.');
          fetchGraph();
        }
      }
    }
  };

  const onWheel = useCallback((e) => {
    e.preventDefault();
    setZoom(z => Math.min(4, Math.max(0.3, z - e.deltaY * 0.001)));
  }, []);

  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [onWheel]);

  // ── Edge validation ───────────────────────────────────────────
  const validateEdge = (fromId, toId) => {
    if (fromId === toId) return 'Cannot create self-connection.';
    const edges = graph.edges || [];
    const exists = edges.some(e =>
      (e.from_id === fromId && e.to_id === toId) ||
      (e.from_id === toId && e.to_id === fromId)
    );
    if (exists) return 'Edge already exists (or reverse direction).';
    return null;
  };

  // ── Interactions ──────────────────────────────────────────────
  const handleMapClick = () => {
    if (mode === 'add_node' && cursor) {
      const name = window.prompt("Enter new node name (e.g. N_M_Spine_1):");
      if (name) {
        fetch(`${API_BASE}/api/navigation/nodes`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, x: cursor.x, y: cursor.y })
        }).then(r => r.json()).then(d => {
          if (d.success) showToast(`Created node "${name}"`, 'success');
          else showToast(d.message || 'Failed to create node', 'error');
          fetchGraph();
        });
      }
      setMode('select');
    }
  };

  const handleNodeClick = (e, node) => {
    e.stopPropagation();
    if (mode === 'select' || mode === 'cleanup') {
      setSelectedNode(node);
      setSelectedEdge(null);
    } else if (mode === 'delete') {
      if (window.confirm(`Delete node "${node.name}" and all its edges?`)) {
        fetch(`${API_BASE}/api/navigation/nodes/${node.id}`, { method: 'DELETE' })
          .then(() => { showToast(`Deleted node "${node.name}"`, 'success'); fetchGraph(); });
      }
    } else if (mode === 'add_edge') {
      if (!edgeSourceNode) {
        setEdgeSourceNode(node);
        showToast(`Source: ${node.name} — now click target node`, 'info');
      } else {
        const err = validateEdge(edgeSourceNode.id, node.id);
        if (err) {
          showToast(err, 'error');
          setEdgeSourceNode(null);
          return;
        }
        fetch(`${API_BASE}/api/navigation/edges`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ from_id: edgeSourceNode.id, to_id: node.id })
        }).then(r => r.json()).then(d => {
          if (d.success) showToast(`Edge: ${edgeSourceNode.name} → ${node.name}`, 'success');
          else showToast(d.message || 'Failed', 'error');
          setEdgeSourceNode(null);
          fetchGraph();
        });
      }
    }
  };

  const handleEdgeClick = (e, edge) => {
    e.stopPropagation();
    if (mode === 'select') {
      setSelectedEdge(edge);
      setSelectedNode(null);
    } else if (mode === 'delete' || mode === 'cleanup') {
      if (window.confirm(`Delete edge ${edge.from_name} → ${edge.to_name}?`)) {
        fetch(`${API_BASE}/api/navigation/edges/${edge.id}`, { method: 'DELETE' })
          .then(() => { showToast(`Deleted edge`, 'success'); setSelectedEdge(null); fetchGraph(); });
      }
    }
  };

  const deleteSelectedEdge = () => {
    if (!selectedEdge) return;
    if (window.confirm(`Delete edge ${selectedEdge.from_name} → ${selectedEdge.to_name}?`)) {
      fetch(`${API_BASE}/api/navigation/edges/${selectedEdge.id}`, { method: 'DELETE' })
        .then(() => { showToast('Edge deleted', 'success'); setSelectedEdge(null); fetchGraph(); });
    }
  };

  // ── Mode switch helper ────────────────────────────────────────
  const switchMode = (newMode) => {
    setMode(newMode);
    setEdgeSourceNode(null);
    setSelectedNode(null);
    setSelectedEdge(null);
  };

  // ── Edge color logic ──────────────────────────────────────────
  const getEdgeColor = (edge) => {
    if (selectedEdge?.id === edge.id) return '#ef4444'; // red for selected
    if (hoveredEdge?.id === edge.id) return '#f59e0b'; // orange for hovered
    if (mode === 'cleanup') return '#6366f1'; // indigo in cleanup mode
    return '#3b82f6'; // default blue
  };

  const getEdgeWidth = (edge) => {
    if (selectedEdge?.id === edge.id) return 5;
    if (hoveredEdge?.id === edge.id) return 4;
    return 2;
  };

  return (
    <div className="ge-root">
      {/* ── Toast ─────────────────────────────────────────────── */}
      {toast && (
        <div className={`ge-toast ge-toast-${toast.type}`}>
          {toast.type === 'success' && '✅ '}
          {toast.type === 'error' && '❌ '}
          {toast.type === 'info' && 'ℹ️ '}
          {toast.msg}
        </div>
      )}

      {/* ── Navbar ──────────────────────────────────────────────── */}
      <header className="ge-navbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className="ge-brand">
            <div className={`ge-brand-dot ${mode === 'cleanup' ? 'ge-brand-dot-red' : ''}`} />
            WayFinder Graph Editor
            {mode === 'cleanup' && <span style={{ color: '#ef4444', fontSize: '0.72rem', marginLeft: '0.5rem' }}>🔴 CLEANUP MODE</span>}
          </div>
        </div>
        <div className="ge-navbar-meta">
          <span>Nodes: {graph.nodes.length}</span>
          <span>Edges: {graph.edges.length}</span>
          {cursor && <span style={{ fontFamily: 'JetBrains Mono, monospace' }}>({cursor.x}, {cursor.y})</span>}
        </div>
      </header>

      {/* ── Body ────────────────────────────────────────────────── */}
      <div className="ge-body">
        
        {/* ── Sidebar ───────────────────────────────────────────── */}
        <aside className="ge-sidebar">
          {/* ── Editor Mode ───────────────────────── */}
          <div className="ge-section">
            <div className="ge-section-title">⚡ Editor Mode</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <button className={`ge-btn ${mode === 'select' ? 'ge-btn-primary' : ''}`} onClick={() => switchMode('select')}>🖱 Pointer / Drag</button>
              <button className={`ge-btn ${mode === 'add_node' ? 'ge-btn-primary' : ''}`} onClick={() => switchMode('add_node')}>📍 Add Node</button>
              <button className={`ge-btn ${mode === 'add_edge' ? 'ge-btn-primary' : ''}`} onClick={() => switchMode('add_edge')}>🔗 Add Edge</button>
              <button className={`ge-btn ${mode === 'delete' ? 'ge-btn-primary' : 'ge-btn-danger'}`} onClick={() => switchMode('delete')}>🗑 Delete Mode</button>
            </div>
          </div>

          {/* ── Road Cleanup Mode ─────────────────── */}
          <div className="ge-section">
            <div className="ge-section-title">🛣 Road Cleanup</div>
            <button
              className={`ge-btn ge-btn-full ${mode === 'cleanup' ? 'ge-btn-cleanup-active' : 'ge-btn-cleanup'}`}
              onClick={() => switchMode(mode === 'cleanup' ? 'select' : 'cleanup')}
            >
              {mode === 'cleanup' ? '✅ Exit Cleanup Mode' : '🔴 Enter Cleanup Mode'}
            </button>
            {mode === 'cleanup' && (
              <div className="ge-mode-notice" style={{ color: '#ef4444', borderColor: 'rgba(239,68,68,0.3)', marginTop: '0.5rem' }}>
                Click edges that cut across buildings, gardens, or parking to delete them. Then add proper road nodes and edges.
              </div>
            )}
          </div>

          {/* ── Mode Instructions ─────────────────── */}
          <div className="ge-section">
            {mode === 'add_node' && <div className="ge-mode-notice">📍 Click anywhere on the map to place a new node.</div>}
            {mode === 'add_edge' && (
              <div className="ge-mode-notice">
                {edgeSourceNode
                  ? <><strong>Source:</strong> {edgeSourceNode.name}<br/>Now click the target node.<br/><button className="ge-btn ge-btn-sm" onClick={() => setEdgeSourceNode(null)}>Cancel</button></>
                  : '🔗 Click the first node (source).'}
              </div>
            )}
            {mode === 'delete' && <div className="ge-mode-notice" style={{color:'#ef4444', borderColor:'rgba(239,68,68,0.3)'}}>🗑 Click any node or edge to delete.</div>}
            {mode === 'select' && <div className="ge-mode-notice" style={{color:'#10b981', borderColor:'rgba(16,185,129,0.3)'}}>🖱 Drag nodes to reposition. Click edges to select.</div>}
          </div>

          {/* ── Selected Node Panel ───────────────── */}
          {selectedNode && (
            <div className="ge-section">
              <div className="ge-info-panel">
                <div className="ge-info-title">📍 Selected Node</div>
                <div className="ge-info-text"><strong>Name:</strong> {selectedNode.name}</div>
                <div className="ge-info-text"><strong>Position:</strong> ({selectedNode.x}, {selectedNode.y})</div>
                <div className="ge-info-text ge-info-id"><strong>ID:</strong> {selectedNode.id}</div>
              </div>
            </div>
          )}

          {/* ── Selected Edge Panel ───────────────── */}
          {selectedEdge && (
            <div className="ge-section">
              <div className="ge-info-panel ge-info-edge">
                <div className="ge-info-title">🔗 Selected Edge</div>
                <div className="ge-info-text"><strong>From:</strong> {selectedEdge.from_name}</div>
                <div className="ge-info-text"><strong>To:</strong> {selectedEdge.to_name}</div>
                <div className="ge-info-text"><strong>Distance:</strong> {Number(selectedEdge.distance).toFixed(1)} px</div>
                <div className="ge-info-text ge-info-id"><strong>ID:</strong> {selectedEdge.id}</div>
                <button className="ge-btn ge-btn-danger ge-btn-full" style={{ marginTop: '0.6rem' }} onClick={deleteSelectedEdge}>
                  🗑 Delete This Edge
                </button>
              </div>
            </div>
          )}

          {/* ── Diagnostics Panel ─────────────────── */}
          <div className="ge-section">
            <div className="ge-section-title" style={{ cursor: 'pointer' }} onClick={() => setShowDiagnostics(!showDiagnostics)}>
              📊 Road Diagnostics {showDiagnostics ? '▾' : '▸'}
            </div>
            {showDiagnostics && diagnostics && (
              <div className="ge-diagnostics">
                {/* Isolated Nodes */}
                <div className="ge-diag-group">
                  <div className="ge-diag-label">
                    {diagnostics.isolatedNodes.length === 0 ? '✅' : '⚠️'} Isolated Nodes ({diagnostics.isolatedNodes.length})
                  </div>
                  {diagnostics.isolatedNodes.map(n => (
                    <div key={n.id} className="ge-diag-item" onClick={() => { setSelectedNode(n); setSelectedEdge(null); }}>
                      {n.name}
                    </div>
                  ))}
                </div>

                {/* Dead-end Nodes */}
                <div className="ge-diag-group">
                  <div className="ge-diag-label">
                    {diagnostics.deadEndNodes.length === 0 ? '✅' : 'ℹ️'} Dead-End Nodes ({diagnostics.deadEndNodes.length})
                  </div>
                  {diagnostics.deadEndNodes.map(n => (
                    <div key={n.id} className="ge-diag-item" onClick={() => { setSelectedNode(n); setSelectedEdge(null); }}>
                      {n.name}
                    </div>
                  ))}
                </div>

                {/* Longest Edges */}
                <div className="ge-diag-group">
                  <div className="ge-diag-label">📏 Longest Edges (top 10)</div>
                  {diagnostics.longestEdges.map(e => (
                    <div key={e.id} className="ge-diag-item ge-diag-item-edge" onClick={() => { setSelectedEdge(e); setSelectedNode(null); }}>
                      {e.from_name} → {e.to_name} <span className="ge-diag-val">{e.pixelLength.toFixed(0)}px</span>
                    </div>
                  ))}
                </div>

                {/* Potential Diagonals */}
                <div className="ge-diag-group">
                  <div className="ge-diag-label">
                    {diagnostics.diagonalEdges.length === 0 ? '✅' : '🔴'} Potential Diagonals ({diagnostics.diagonalEdges.length})
                  </div>
                  {diagnostics.diagonalEdges.map(e => (
                    <div key={e.id} className="ge-diag-item ge-diag-item-edge" onClick={() => { setSelectedEdge(e); setSelectedNode(null); }}>
                      {e.from_name} → {e.to_name} <span className="ge-diag-val">{e.pixelLength.toFixed(0)}px</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

        </aside>

        {/* ── Map Workspace ─────────────────────────────────────── */}
        <div className="ge-map-area" ref={mapRef}>
          <div className="ge-map-frame" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onClick={handleMapClick}>
            <div className="ge-map-inner" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transition: isPanning.current ? 'none' : 'transform 0.08s ease-out' }}>
              
              <img src={campusMapImg} alt="Map" className="ge-campus-img" />

              <svg 
                className="ge-svg-overlay" 
                viewBox={`0 0 ${MAP_W} ${MAP_H}`}
              >
                {/* ── Edges ──────────────── */}
                {graph.edges.map(edge => (
                  <line
                    key={edge.id}
                    className="ge-edge-line"
                    x1={edge.from_x} y1={edge.from_y} x2={edge.to_x} y2={edge.to_y}
                    stroke={getEdgeColor(edge)}
                    strokeWidth={getEdgeWidth(edge)}
                    onMouseEnter={() => setHoveredEdge(edge)}
                    onMouseLeave={() => setHoveredEdge(null)}
                    onClick={(e) => handleEdgeClick(e, edge)}
                  />
                ))}

                {/* Active drawing edge in 'add_edge' mode */}
                {mode === 'add_edge' && edgeSourceNode && cursor && (
                  <line x1={edgeSourceNode.x} y1={edgeSourceNode.y} x2={cursor.x} y2={cursor.y} stroke="#f59e0b" strokeWidth="2" strokeDasharray="6 3" pointerEvents="none" />
                )}

                {/* ── Nodes ──────────────── */}
                {graph.nodes.map(node => {
                  const isSelected = selectedNode?.id === node.id || edgeSourceNode?.id === node.id;
                  return (
                    <g key={node.id}>
                      <circle
                        className="ge-node-circle"
                        cx={node.x} cy={node.y} r={isSelected ? 8 : 6}
                        fill={isSelected ? '#f59e0b' : '#ef4444'}
                        stroke="#fff" strokeWidth={isSelected ? 2 : 1}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          if (mode === 'select' || mode === 'cleanup') setDraggingNode(node);
                        }}
                        onClick={(e) => handleNodeClick(e, node)}
                      />
                      <text
                        x={node.x + 9} y={node.y + 4}
                        fill={isSelected ? '#f59e0b' : '#e8f1fb'}
                        fontSize="10"
                        style={{ pointerEvents: 'none', fontFamily: "'JetBrains Mono', monospace", textShadow: '0 1px 3px #000' }}
                      >
                        {node.name}
                      </text>
                    </g>
                  );
                })}
              </svg>

            </div>
          </div>

          {cursor && <div className="ge-coords-bar">X: {cursor.x} | Y: {cursor.y}</div>}
          <div className="ge-zoom-indicator">{(zoom * 100).toFixed(0)}%</div>
        </div>

      </div>
    </div>
  );
}
