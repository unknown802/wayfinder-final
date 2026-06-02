import React, { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Menu,
  Clock,
  Compass,
  Building2,
  ArrowUpDown,
  ArrowUp,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  Milestone,
  Edit2,
  Navigation,
  Check,
  Sun,
  Moon,
  Loader2,
  AlertTriangle
} from 'lucide-react';
import './RoutePreviewPage.css';
import InteractiveCampusMap from '../../components/map/InteractiveCampusMap';
import { landmarks } from '../../components/CampusMap/campusData';
import { useCampusRoute } from '../../hooks/useCampusRoute';

/* ── Animation variants ─────────────────────────────── */
const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.42, delay: i * 0.055, ease: [0.22, 1, 0.36, 1] },
  }),
};

/* ── Progress Steps Component ───────────────────────── */
function ProgressSteps() {
  const steps = ['Source', 'Destination', 'Preview', 'Navigate', 'Arrived'];

  return (
    <motion.div className="rp-progress" variants={fadeUp} custom={0} initial="hidden" animate="visible">
      {steps.map((step, index) => (
        <React.Fragment key={step}>
          <div className={`rp-step ${index < 2 ? 'is-completed' : ''} ${index === 2 ? 'is-active' : ''}`}>
            <span className="rp-step-badge">
              {index < 2 ? <Check size={10} strokeWidth={3} /> : index + 1}
            </span>
            <p className="rp-step-label">{step}</p>
          </div>
          {index < steps.length - 1 && (
            <div className={`rp-step-line ${index < 2 ? 'is-done' : ''}`} />
          )}
        </React.Fragment>
      ))}
    </motion.div>
  );
}

export default function RoutePreviewPage() {
  const navigate = useNavigate();
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('wayfinder-theme') || 'light';
  });
  const [source, setSource] = useState(null);
  const [destination, setDestination] = useState(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.body.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('wayfinder-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.body.style.overflow = 'auto';

    const srcId    = localStorage.getItem('wayfinder-source-id');
    const destId   = localStorage.getItem('wayfinder-destination-id');
    const srcName  = localStorage.getItem('wayfinder-source');
    const destName = localStorage.getItem('wayfinder-destination');
    let srcX  = parseInt(localStorage.getItem('wayfinder-source-x'), 10);
    let srcY  = parseInt(localStorage.getItem('wayfinder-source-y'), 10);
    let destX = parseInt(localStorage.getItem('wayfinder-destination-x'), 10);
    let destY = parseInt(localStorage.getItem('wayfinder-destination-y'), 10);

    const findLandmark = (id, name) =>
      landmarks.find(l => l.id === id) || landmarks.find(l => l.name === name) || null;

    if (srcId && srcName) {
      const staticSrc = findLandmark(srcId, srcName);
      if (staticSrc) {
        // Always prefer the full static entry (has entryNode, correct position, etc.)
        setSource(staticSrc);
      } else if (!isNaN(srcX) && !isNaN(srcY)) {
        setSource({ id: srcId, name: srcName, position: [srcX, srcY] });
      }
    }

    if (destId && destName) {
      const staticDest = findLandmark(destId, destName);
      if (staticDest) {
        setDestination(staticDest);
      } else if (!isNaN(destX) && !isNaN(destY)) {
        setDestination({ id: destId, name: destName, position: [destX, destY] });
      }
    }

    return () => { document.body.style.overflow = ''; };
  }, []);

  // ── Fetch route from Vision API ──────────────────────────────────────────
  const { routeData, isLoading, error } = useCampusRoute(source, destination);

  // ── Derived metrics from A* response ────────────────────────────────────
  const routeDistance  = routeData?.total_distance_m ?? 0;
  const estimatedTimeVal = routeData?.estimated_time_min ?? 0;
  const turnCount      = routeData?.turnCount ?? 0;
  const nodeCount      = routeData?.nodeCount ?? 0;

  const floorsToCross = useMemo(() => {
    if (destination?.name.toLowerCase().includes('lab') || destination?.name.toLowerCase().includes('kite')) {
      return 2;
    }
    if (destination?.name.toLowerCase().includes('hostel') || destination?.name.toLowerCase().includes('college')) {
      return 1;
    }
    return 0;
  }, [destination]);

  // No turn-by-turn steps from A* yet — reserved for future phase

  return (
    <div className="rp-root">
      {/* ── Navbar ── */}
      <header className="rp-nav">
        <div style={{ display: 'flex', alignItems: 'center', gap: '.55rem' }}>
          <motion.button
            className="rp-back-arrow"
            onClick={() => navigate('/destination')}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            aria-label="Go back"
          >
            <ArrowLeft size={16} />
          </motion.button>
          <div className="rp-brand">
            <div className="rp-brand-icon"><MapPin size={18} /></div>
            <div>
              <strong>WayFinder</strong>
              <span>KGiSL Campus Navigator</span>
            </div>
          </div>
        </div>

        <div className="rp-nav-actions" style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="rp-icon-btn" type="button" onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')} aria-label="Toggle theme">
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button className="rp-icon-btn" type="button" aria-label="Open menu">
            <Menu size={15} />
          </button>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="rp-shell">
        <ProgressSteps />

        {/* Title */}
        <motion.div className="rp-title-block" variants={fadeUp} custom={1} initial="hidden" animate="visible">
          <h1>Route Preview</h1>
          <p>Review your route before starting navigation</p>
        </motion.div>

        {/* From / To Cards */}
        <motion.div className="rp-locations" variants={fadeUp} custom={2} initial="hidden" animate="visible">
          <div className="rp-loc-card">
            <div className="rp-loc-icon source"><MapPin size={18} /></div>
            <div className="rp-loc-info">
              <span className="rp-loc-label">From</span>
              <span className="rp-loc-name">{source ? source.name : 'Main Entrance Gate'}</span>
              <span className="rp-loc-meta">KGiSL Campus</span>
            </div>
          </div>
          <div className="rp-loc-divider">
            <span className="rp-divider-dots">······</span>
            <ArrowRight size={16} />
          </div>
          <div className="rp-loc-card">
            <div className="rp-loc-icon dest"><MapPin size={18} /></div>
            <div className="rp-loc-info">
              <span className="rp-loc-label">To</span>
              <span className="rp-loc-name">{destination ? destination.name : 'Destination'}</span>
              <span className="rp-loc-meta">KGiSL Campus</span>
            </div>
          </div>
        </motion.div>

        {/* Loading State */}
        {isLoading && (
          <motion.div
            className="rp-loading-card"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              gap: '0.8rem', padding: '1.5rem',
              background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)',
              borderRadius: '1.25rem',
            }}
          >
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
              <Loader2 size={22} style={{ color: '#3b82f6' }} />
            </motion.div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '.95rem' }}>Computing route…</div>
              <div style={{ fontSize: '.78rem', color: '#64748b' }}>Path analysis & instruction generation</div>
            </div>
          </motion.div>
        )}

        {/* Error State */}
        {error && !isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.7rem', padding: '1.2rem',
              background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
              borderRadius: '1rem', color: '#f87171', fontSize: '.85rem', fontWeight: 600,
            }}
          >
            <AlertTriangle size={18} />
            <span>{error}</span>
          </motion.div>
        )}

        {/* Metrics */}
        {routeData && routeData.success && (
          <motion.div className="rp-metrics" variants={fadeUp} custom={3} initial="hidden" animate="visible">
            <div className="rp-metric">
              <div className="rp-metric-icon" style={{ color: '#22c55e', background: '#dcfce7' }}><Clock size={16} /></div>
              <span className="rp-metric-label">Est. Time</span>
              <span className="rp-metric-val">{estimatedTimeVal} min</span>
            </div>
            <div className="rp-metric">
              <div className="rp-metric-icon" style={{ color: '#3b82f6', background: '#dbeafe' }}><Compass size={16} /></div>
              <span className="rp-metric-label">Distance</span>
              <span className="rp-metric-val">~{routeDistance} m</span>
            </div>
            <div className="rp-metric">
              <div className="rp-metric-icon" style={{ color: '#a855f7', background: '#f3e8ff' }}><Building2 size={16} /></div>
              <span className="rp-metric-label">Waypoints</span>
              <span className="rp-metric-val">{nodeCount}</span>
            </div>
            <div className="rp-metric">
              <div className="rp-metric-icon" style={{ color: '#f97316', background: '#ffedd5' }}><ArrowUpDown size={16} /></div>
              <span className="rp-metric-label">Turns</span>
              <span className="rp-metric-val">{turnCount}</span>
            </div>
          </motion.div>
        )}

        {/* Route Map Section */}
        <motion.div className="rp-section" variants={fadeUp} custom={4} initial="hidden" animate="visible">
          <div className="rp-section-header">
            <h3>Route Map (2D View)</h3>
          </div>
          <div className="rp-map-container" style={{ padding: 0, overflow: 'hidden', borderRadius: '1.25rem', border: 'none' }}>
            <InteractiveCampusMap
              theme={theme}
              progress={0}
              showFullRoute={true}
              source={source}
              destination={destination}
              routeData={routeData}
            />
          </div>
        </motion.div>

        {/* Route Details — Navigation Instructions */}
        {routeData && routeData.success && routeData.instructions && routeData.instructions.length > 0 && (
          <motion.div className="rp-section" variants={fadeUp} custom={5} initial="hidden" animate="visible">
            <div className="rp-section-header">
              <h3>Navigation Instructions</h3>
              <span style={{ fontSize: '.7rem', color: '#64748b', fontWeight: 600 }}>
                {routeData.instructions.length} steps
              </span>
            </div>
            <div style={{
              display: 'flex', flexDirection: 'column', gap: 0,
              background: 'var(--rp-card-bg, #fff)',
              borderRadius: '1.25rem',
              border: '1px solid var(--rp-border, rgba(0,0,0,0.06))',
              overflow: 'hidden',
            }}>
              {routeData.instructions.map((inst, idx) => {
                const IconMap = {
                  start: MapPin,
                  straight: ArrowUp,
                  slight_left: CornerUpLeft,
                  slight_right: CornerUpRight,
                  turn_left: CornerUpLeft,
                  turn_right: CornerUpRight,
                  sharp_left: CornerUpLeft,
                  sharp_right: CornerUpRight,
                  landmark: Milestone,
                  arrive: Flag,
                };
                const ColorMap = {
                  start: { color: '#22c55e', bg: '#dcfce7' },
                  straight: { color: '#3b82f6', bg: '#dbeafe' },
                  slight_left: { color: '#f59e0b', bg: '#fef3c7' },
                  slight_right: { color: '#f59e0b', bg: '#fef3c7' },
                  turn_left: { color: '#f97316', bg: '#ffedd5' },
                  turn_right: { color: '#f97316', bg: '#ffedd5' },
                  sharp_left: { color: '#ef4444', bg: '#fee2e2' },
                  sharp_right: { color: '#ef4444', bg: '#fee2e2' },
                  landmark: { color: '#a855f7', bg: '#f3e8ff' },
                  arrive: { color: '#22c55e', bg: '#dcfce7' },
                };
                const Icon = IconMap[inst.icon] || ArrowUp;
                const colors = ColorMap[inst.icon] || { color: '#64748b', bg: '#f1f5f9' };
                const isLast = idx === routeData.instructions.length - 1;

                return (
                  <div key={inst.step} style={{
                    display: 'flex', alignItems: 'flex-start', gap: '0.85rem',
                    padding: '0.9rem 1.1rem',
                    borderBottom: isLast ? 'none' : '1px solid var(--rp-border, rgba(0,0,0,0.06))',
                    position: 'relative',
                  }}>
                    {/* Timeline connector line */}
                    {!isLast && (
                      <div style={{
                        position: 'absolute', left: '2.05rem', top: '2.6rem',
                        width: '2px', height: 'calc(100% - 1.7rem)',
                        background: 'var(--rp-border, rgba(0,0,0,0.1))',
                      }} />
                    )}
                    {/* Icon */}
                    <div style={{
                      width: 32, height: 32, borderRadius: '0.6rem',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: colors.bg, color: colors.color, flexShrink: 0,
                      position: 'relative', zIndex: 1,
                    }}>
                      <Icon size={16} />
                    </div>
                    {/* Text */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{
                        fontSize: '.85rem', fontWeight: 600, lineHeight: 1.4,
                        color: 'var(--rp-text, #1e293b)',
                      }}>
                        {inst.text}
                      </div>
                    </div>
                    {/* Step number badge */}
                    <span style={{
                      fontSize: '.65rem', fontWeight: 700, color: '#94a3b8',
                      background: 'var(--rp-badge-bg, #f1f5f9)',
                      borderRadius: '0.4rem', padding: '2px 6px', flexShrink: 0,
                      alignSelf: 'center',
                    }}>
                      {inst.step}
                    </span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}


        {/* Bottom Actions */}
        <motion.div className="rp-actions" variants={fadeUp} custom={7} initial="hidden" animate="visible">
          <button className="rp-btn-outline" onClick={() => navigate(-1)}>
            <Edit2 size={16} />
            Change Route
          </button>
          <button className="rp-btn-primary" onClick={() => navigate('/navigate')} disabled={isLoading || !!error}>
            <Navigation size={16} />
            Start Navigation
          </button>
        </motion.div>
      </main>
    </div>
  );
}
