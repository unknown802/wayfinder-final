import React, { useState, useEffect, useRef } from 'react';
import './RouteTesting.css';
import campusMapImg from '../../assets/campus_map.jpg';

const API_BASE = 'http://localhost:5000';
const MAP_W = 855;
const MAP_H = 1079;

export default function RouteTesting() {
  const [locations, setLocations] = useState([]);
  const [graph, setGraph] = useState({ nodes: [], edges: [] });
  
  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');
  
  const [routeResult, setRouteResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Pan & Zoom
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const isPanning = useRef(false);
  const lastPan = useRef({ x: 0, y: 0 });
  const mapRef = useRef(null);

  useEffect(() => {
    // Load locations for dropdowns
    fetch(`${API_BASE}/locations`)
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          // Filter to only those that might have nodes, or just all locations
          setLocations(d.data.sort((a, b) => a.name.localeCompare(b.name)));
        }
      });

    // Load graph for base rendering
    fetch(`${API_BASE}/api/navigation/graph`)
      .then(r => r.json())
      .then(d => setGraph(d));
  }, []);

  const handleFindRoute = async () => {
    if (!source || !destination) {
      setError("Please select both source and destination.");
      return;
    }
    if (source === destination) {
      setError("Source and destination cannot be the same.");
      return;
    }

    setLoading(true);
    setError('');
    setRouteResult(null);

    try {
      const resp = await fetch(`${API_BASE}/api/navigation/route?source=${encodeURIComponent(source)}&destination=${encodeURIComponent(destination)}`);
      const data = await resp.json();

      if (data.success) {
        setRouteResult(data);
        
        // Auto-pan/zoom to fit the route roughly
        if (data.path && data.path.length > 0) {
          const xs = data.path.map(n => n.x);
          const ys = data.path.map(n => n.y);
          const minX = Math.min(...xs);
          const maxX = Math.max(...xs);
          const minY = Math.min(...ys);
          const maxY = Math.max(...ys);
          
          const centerX = (minX + maxX) / 2;
          const centerY = (minY + maxY) / 2;
          
          setPan({
            x: (mapRef.current.clientWidth / 2) - centerX,
            y: (mapRef.current.clientHeight / 2) - centerY
          });
          setZoom(1.2);
        }
      } else {
        setError(data.message || "Route calculation failed.");
      }
    } catch (err) {
      setError("Network error or server unreachable.");
    } finally {
      setLoading(false);
    }
  };

  // ── Pan/Zoom Handlers ───────────────────────────────────────
  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    isPanning.current = true;
    lastPan.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const onPointerMove = (e) => {
    if (isPanning.current) {
      setPan({ x: e.clientX - lastPan.current.x, y: e.clientY - lastPan.current.y });
    }
  };

  const onPointerUp = () => { isPanning.current = false; };

  const onWheel = (e) => {
    e.preventDefault();
    setZoom(z => Math.min(4, Math.max(0.3, z - e.deltaY * 0.001)));
  };

  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  return (
    <div className="rt-root">
      {/* Navbar */}
      <header className="rt-navbar">
        <div className="rt-brand">
          <div className="rt-brand-dot"></div>
          WayFinder Route Testing
        </div>
      </header>

      <div className="rt-body">
        {/* Sidebar Controls */}
        <aside className="rt-sidebar">
          <div className="rt-section">
            <h3 className="rt-section-title">Query Parameters</h3>
            
            <div className="rt-field">
              <label>Source Location</label>
              <select value={source} onChange={(e) => setSource(e.target.value)}>
                <option value="">-- Select Source --</option>
                {locations.map(loc => (
                  <option key={loc.id} value={loc.name}>{loc.name}</option>
                ))}
              </select>
            </div>

            <div className="rt-field">
              <label>Destination Location</label>
              <select value={destination} onChange={(e) => setDestination(e.target.value)}>
                <option value="">-- Select Destination --</option>
                {locations.map(loc => (
                  <option key={loc.id} value={loc.name}>{loc.name}</option>
                ))}
              </select>
            </div>

            <button 
              className={`rt-btn ${loading ? 'rt-btn-loading' : ''}`} 
              onClick={handleFindRoute}
              disabled={loading}
            >
              {loading ? 'Calculating...' : 'Find Route'}
            </button>

            {error && <div className="rt-error">{error}</div>}
          </div>

          {/* Debug Panel */}
          {routeResult && (
            <div className="rt-section">
              <h3 className="rt-section-title">Route Debug Panel</h3>
              
              <div className="rt-stats-grid">
                <div className="rt-stat-box">
                  <div className="rt-stat-val">{routeResult.distance}</div>
                  <div className="rt-stat-lbl">Distance (px)</div>
                </div>
                <div className="rt-stat-box">
                  <div className="rt-stat-val">{routeResult.nodeCount}</div>
                  <div className="rt-stat-lbl">Nodes</div>
                </div>
                <div className="rt-stat-box">
                  <div className="rt-stat-val">{routeResult.edgeCount}</div>
                  <div className="rt-stat-lbl">Edges</div>
                </div>
                <div className="rt-stat-box">
                  <div className="rt-stat-val">{routeResult.turnCount}</div>
                  <div className="rt-stat-lbl">Turns</div>
                </div>
              </div>

              <div className="rt-path-list">
                <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.75rem', color: '#94a3b8' }}>Path Sequence</h4>
                {routeResult.path.map((n, idx) => (
                  <div key={idx} className="rt-path-item">
                    <span className="rt-path-idx">{idx + 1}.</span> {n.name}
                  </div>
                ))}
              </div>

              <div className="rt-json-view">
                <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.75rem', color: '#94a3b8' }}>Raw JSON Response</h4>
                <pre>{JSON.stringify(routeResult, null, 2)}</pre>
              </div>
            </div>
          )}
        </aside>

        {/* Map Workspace */}
        <div className="rt-map-area" ref={mapRef}>
          <div className="rt-map-frame" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
            <div className="rt-map-inner" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}>
              
              <img src={campusMapImg} alt="Map" className="rt-campus-img" />

              <svg className="rt-svg-overlay" viewBox={`0 0 ${MAP_W} ${MAP_H}`}>
                
                {/* 1. Base Graph Edges (Blue, faint) */}
                {graph.edges.map(edge => (
                  <line
                    key={edge.id}
                    x1={edge.from_x} y1={edge.from_y} x2={edge.to_x} y2={edge.to_y}
                    stroke="rgba(59, 130, 246, 0.4)"
                    strokeWidth="2"
                  />
                ))}

                {/* 2. Base Graph Nodes (Red, faint) */}
                {graph.nodes.map(node => (
                  <circle
                    key={node.id}
                    cx={node.x} cy={node.y} r={3}
                    fill="rgba(239, 68, 68, 0.5)"
                  />
                ))}

                {/* 3. Calculated Route Polyline (Red/Orange, thick) */}
                {routeResult && routeResult.path && (
                  <>
                    <polyline
                      points={routeResult.path.map(n => `${n.x},${n.y}`).join(' ')}
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ filter: 'drop-shadow(0 2px 4px rgba(239,68,68,0.5))' }}
                    />
                    
                    {/* Draw large circles for nodes on path */}
                    {routeResult.path.map((n, idx) => {
                      const isSource = idx === 0;
                      const isDest = idx === routeResult.path.length - 1;
                      let fill = '#ef4444'; // Red for intermediate
                      let r = 5;
                      
                      if (isSource) { fill = '#10b981'; r = 8; } // Green
                      if (isDest) { fill = '#f59e0b'; r = 8; } // Orange
                      
                      return (
                        <circle
                          key={`path-node-${idx}`}
                          cx={n.x} cy={n.y} r={r}
                          fill={fill}
                          stroke="#fff"
                          strokeWidth="2"
                        />
                      );
                    })}
                  </>
                )}
              </svg>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
