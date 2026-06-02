import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  MapPin, Navigation, ArrowUp, CornerUpRight, CornerUpLeft,
  Clock, Footprints, Route, Menu, Check, X, AlertTriangle, Sun, Moon,
  Flag, RefreshCw, Loader2, ChevronDown, Milestone, CheckCircle2
} from 'lucide-react';
import './LiveNavigationPage.css';
import InteractiveCampusMap from '../../components/map/InteractiveCampusMap';
import { landmarks } from '../../components/CampusMap/campusData';
import { useCampusRoute } from '../../hooks/useCampusRoute';

/* ── Icon map for instruction step icons ── */
const ICON_MAP = {
  start:        MapPin,
  straight:     ArrowUp,
  walk:         ArrowUp,
  turn_right:   CornerUpRight,
  turn_left:    CornerUpLeft,
  slight_right: CornerUpRight,
  slight_left:  CornerUpLeft,
  sharp_right:  CornerUpRight,
  sharp_left:   CornerUpLeft,
  landmark:     Milestone,
  arrive:       Flag,
};

const COLOR_MAP = {
  start:        { color: '#22c55e', bg: 'rgba(34,197,94,0.18)' },
  straight:     { color: '#3b82f6', bg: 'rgba(59,130,246,0.18)' },
  walk:         { color: '#3b82f6', bg: 'rgba(59,130,246,0.18)' },
  turn_right:   { color: '#f97316', bg: 'rgba(249,115,22,0.18)' },
  turn_left:    { color: '#f97316', bg: 'rgba(249,115,22,0.18)' },
  slight_right: { color: '#f59e0b', bg: 'rgba(245,158,11,0.18)' },
  slight_left:  { color: '#f59e0b', bg: 'rgba(245,158,11,0.18)' },
  sharp_right:  { color: '#ef4444', bg: 'rgba(239,68,68,0.18)' },
  sharp_left:   { color: '#ef4444', bg: 'rgba(239,68,68,0.18)' },
  landmark:     { color: '#a855f7', bg: 'rgba(168,85,247,0.18)' },
  arrive:       { color: '#22c55e', bg: 'rgba(34,197,94,0.18)' },
};

/* ── Step-level Checkpoint Sheet ─────────────────────────────── */
function CheckpointSheet({ step, stepIdx, total, theme, onYes, onNo, onShowAllSteps }) {
  const Icon   = ICON_MAP[step?.icon] || ArrowUp;
  const colors = COLOR_MAP[step?.icon] || { color: '#64748b', bg: 'rgba(100,116,139,0.18)' };
  const isLast = stepIdx === total - 1;

  // Drag-to-dismiss (swipe down = show all steps)
  const y = useMotionValue(0);
  const opacity = useTransform(y, [0, 120], [1, 0]);

  const handleDragEnd = (_, info) => {
    if (info.offset.y > 80) onShowAllSteps();
  };

  return (
    <motion.div
      style={{
        position: 'fixed', inset: 0, zIndex: 300,
        background: 'rgba(0,0,0,0.55)',
        backdropFilter: 'blur(6px)',
        display: 'flex', alignItems: 'flex-end',
      }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
    >
      <motion.div
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.4 }}
        onDragEnd={handleDragEnd}
        style={{
          y,
          opacity,
          width: '100%',
          background: theme === 'dark' ? '#0d1b2a' : '#f8fafc',
          borderTop: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
          borderRadius: '1.5rem 1.5rem 0 0',
          padding: '0 1.25rem 2rem',
          touchAction: 'none',
        }}
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 340, damping: 32 }}
        onClick={e => e.stopPropagation()}
      >
        {/* Pull handle */}
        <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '0.75rem', paddingBottom: '0.5rem' }}>
          <div style={{
            width: '2.8rem', height: '0.28rem',
            background: theme === 'dark' ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.14)',
            borderRadius: 99,
          }} />
        </div>

        {/* Swipe hint */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '.35rem',
          fontSize: '.65rem', fontWeight: 700, color: '#64748b',
          textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: '1.1rem',
        }}>
          <ChevronDown size={12} /> Swipe down for all steps
        </div>

        {/* Step progress dots */}
        <div style={{
          display: 'flex', justifyContent: 'center', gap: '.3rem', marginBottom: '1.25rem',
        }}>
          {Array.from({ length: total }).map((_, i) => (
            <motion.div
              key={i}
              animate={{ scale: i === stepIdx ? 1.35 : 1 }}
              style={{
                width: i === stepIdx ? '.55rem' : '.38rem',
                height: i === stepIdx ? '.55rem' : '.38rem',
                borderRadius: 99,
                background: i < stepIdx
                  ? '#22c55e'
                  : i === stepIdx
                  ? '#3b82f6'
                  : theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)',
                transition: 'all .25s',
              }}
            />
          ))}
        </div>

        {/* Step count label */}
        <div style={{
          textAlign: 'center', fontSize: '.7rem', fontWeight: 800,
          color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '.06em',
          marginBottom: '.6rem',
        }}>
          Step {stepIdx + 1} of {total}
        </div>

        {/* Icon + title */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '.9rem', marginBottom: '1.1rem',
        }}>
          <div style={{
            width: '3.2rem', height: '3.2rem', borderRadius: '1rem', flexShrink: 0,
            background: colors.bg, color: colors.color,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: `0 4px 16px ${colors.bg}`,
          }}>
            <Icon size={22} />
          </div>
          <div>
            <div style={{
              fontSize: '1.05rem', fontWeight: 800,
              color: theme === 'dark' ? '#f0f6ff' : '#0f172a',
              lineHeight: 1.25,
            }}>
              {step?.text || 'Next Step'}
            </div>
            <div style={{ fontSize: '.75rem', color: '#64748b', marginTop: '.2rem' }}>
              {isLast ? '🏁 Final destination' : 'Checkpoint — are you here?'}
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '.65rem' }}>
          <motion.button
            onClick={onYes}
            whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.97 }}
            style={{
              width: '100%', height: '3.2rem', borderRadius: '1rem', border: 'none',
              background: 'linear-gradient(135deg, #16a34a, #22c55e)',
              color: '#fff', fontWeight: 800, fontSize: '.95rem',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '.5rem',
              cursor: 'pointer',
              boxShadow: '0 4px 20px rgba(22,163,74,0.4)',
            }}
          >
            <CheckCircle2 size={18} />
            {isLast ? "Yes — I've Arrived!" : "Yes, I'm here — Continue"}
          </motion.button>

          {!isLast && (
            <motion.button
              onClick={onNo}
              whileTap={{ scale: 0.97 }}
              style={{
                width: '100%', height: '3rem', borderRadius: '1rem',
                border: `1px solid ${theme === 'dark' ? 'rgba(239,68,68,0.3)' : 'rgba(239,68,68,0.25)'}`,
                background: theme === 'dark' ? 'rgba(239,68,68,0.08)' : 'rgba(239,68,68,0.05)',
                color: '#f87171', fontWeight: 700, fontSize: '.88rem',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '.5rem',
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={15} />
              Not yet — Go back to previous step
            </motion.button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ── All Steps Drawer (swipe-down view) ────────────────────────── */
function AllStepsDrawer({ instructions, currentIdx, theme, onClose }) {
  return (
    <motion.div
      style={{
        position: 'fixed', inset: 0, zIndex: 400,
        background: 'rgba(0,0,0,0.7)',
        backdropFilter: 'blur(8px)',
        display: 'flex', flexDirection: 'column',
        justifyContent: 'flex-end',
      }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        style={{
          width: '100%', maxHeight: '82dvh',
          background: theme === 'dark' ? '#0d1b2a' : '#f8fafc',
          borderRadius: '1.5rem 1.5rem 0 0',
          padding: '0 1.25rem 2.5rem',
          overflowY: 'auto',
        }}
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 320, damping: 30 }}
        onClick={e => e.stopPropagation()}
      >
        {/* Handle */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '.85rem 0 .5rem' }}>
          <div style={{
            width: '2.8rem', height: '0.28rem',
            background: theme === 'dark' ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.14)',
            borderRadius: 99,
          }} />
        </div>

        {/* Title */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          marginBottom: '1.1rem',
        }}>
          <div>
            <div style={{
              fontWeight: 800, fontSize: '1rem',
              color: theme === 'dark' ? '#f0f6ff' : '#0f172a',
            }}>All Navigation Steps</div>
            <div style={{ fontSize: '.72rem', color: '#64748b' }}>
              Step {currentIdx + 1} of {instructions.length} in progress
            </div>
          </div>
          <button onClick={onClose} style={{
            width: '2rem', height: '2rem', borderRadius: '50%', border: 'none',
            background: theme === 'dark' ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)',
            color: '#64748b', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <X size={14} />
          </button>
        </div>

        {/* Steps list */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {instructions.map((inst, idx) => {
            const Icon   = ICON_MAP[inst.icon] || ArrowUp;
            const colors = COLOR_MAP[inst.icon] || { color: '#64748b', bg: 'rgba(100,116,139,0.18)' };
            const isDone   = idx < currentIdx;
            const isActive = idx === currentIdx;
            const isLast   = idx === instructions.length - 1;

            return (
              <div key={inst.step} style={{ display: 'flex', gap: '.75rem' }}>
                {/* Timeline */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <div style={{
                    width: '2rem', height: '2rem', borderRadius: '50%', flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: isDone ? '#22c55e' : isActive ? colors.bg : (theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'),
                    color: isDone ? '#fff' : isActive ? colors.color : '#64748b',
                    border: isActive ? `2px solid ${colors.color}` : '2px solid transparent',
                    boxShadow: isActive ? `0 0 0 3px ${colors.bg}` : 'none',
                    transition: 'all .25s',
                  }}>
                    {isDone ? <Check size={11} strokeWidth={3} /> : <Icon size={12} />}
                  </div>
                  {!isLast && (
                    <div style={{
                      width: '2px', flexGrow: 1, minHeight: '1.2rem',
                      background: isDone ? 'rgba(34,197,94,0.4)' : (theme === 'dark' ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'),
                      margin: '.2rem 0',
                    }} />
                  )}
                </div>

                {/* Content */}
                <div style={{
                  flex: 1, paddingBottom: '1rem', paddingTop: '.1rem',
                  opacity: isDone ? 0.45 : 1,
                }}>
                  <div style={{
                    fontSize: '.85rem', fontWeight: isActive ? 700 : 600,
                    color: isActive
                      ? (theme === 'dark' ? '#f0f6ff' : '#0f172a')
                      : (theme === 'dark' ? '#94a3b8' : '#475569'),
                    lineHeight: 1.35,
                  }}>
                    {inst.text}
                  </div>
                  {isActive && (
                    <div style={{
                      fontSize: '.7rem', fontWeight: 700, color: colors.color,
                      marginTop: '.2rem',
                    }}>
                      ← You are here
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Close button */}
        <motion.button
          onClick={onClose}
          whileTap={{ scale: 0.97 }}
          style={{
            width: '100%', height: '3rem', borderRadius: '1rem', border: 'none', marginTop: '.5rem',
            background: 'linear-gradient(135deg, #16a34a, #22c55e)',
            color: '#fff', fontWeight: 800, fontSize: '.9rem', cursor: 'pointer',
          }}
        >
          Continue Navigation
        </motion.button>
      </motion.div>
    </motion.div>
  );
}

/* ── Main Component ───────────────────────────────────────────── */
export default function LiveNavigationPage() {
  const navigate = useNavigate();

  const [theme,           setTheme]           = useState('light');
  const [showAbortConfirm,setShowAbortConfirm]= useState(false);
  const [elapsed,         setElapsed]         = useState(0);
  const [isPaused,        setIsPaused]        = useState(false);

  // Checkpoint system
  const [currentStepIdx,  setCurrentStepIdx]  = useState(0);  // which instruction we're on
  const [showCheckpoint,  setShowCheckpoint]  = useState(false);
  const [showAllSteps,    setShowAllSteps]    = useState(false);

  const [source,      setSource]      = useState(null);
  const [destination, setDestination] = useState(null);

  const timerRef = useRef(null);

  // Load source + destination from localStorage
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('wayfinder-theme');
      if (savedTheme) setTheme(savedTheme);

      const srcId   = localStorage.getItem('wayfinder-source-id');
      const destId  = localStorage.getItem('wayfinder-destination-id');
      const srcName = localStorage.getItem('wayfinder-source');
      const destName= localStorage.getItem('wayfinder-destination');
      const srcX    = parseInt(localStorage.getItem('wayfinder-source-x'), 10);
      const srcY    = parseInt(localStorage.getItem('wayfinder-source-y'), 10);
      const destX   = parseInt(localStorage.getItem('wayfinder-destination-x'), 10);
      const destY   = parseInt(localStorage.getItem('wayfinder-destination-y'), 10);

      const findLandmark = (id, name) =>
        landmarks.find(l => l.id === id) || landmarks.find(l => l.name === name) || null;

      if (srcId && srcName) {
        const s = findLandmark(srcId, srcName);
        if (s) setSource(s);
        else if (!isNaN(srcX) && !isNaN(srcY)) setSource({ id: srcId, name: srcName, position: [srcX, srcY] });
      }
      if (destId && destName) {
        const d = findLandmark(destId, destName);
        if (d) setDestination(d);
        else if (!isNaN(destX) && !isNaN(destY)) setDestination({ id: destId, name: destName, position: [destX, destY] });
      }
    } catch (e) {
      console.error('Failed to read nav locations', e);
    }
  }, []);

  // Fetch route
  const { routeData, isLoading, error } = useCampusRoute(source, destination);

  // Build instruction array from routeData
  const instructions = useMemo(() => {
    if (routeData?.success && routeData.instructions?.length > 0) {
      return routeData.instructions;
    }
    if (isLoading) return [{ step: 1, type: 'walk', icon: 'straight', text: 'Computing route…' }];
    if (error)     return [{ step: 1, type: 'walk', icon: 'arrive',   text: error }];
    return [{ step: 1, type: 'walk', icon: 'straight', text: 'Waiting for route data…' }];
  }, [routeData, isLoading, error]);

  // Auto-show first checkpoint when route loads
  useEffect(() => {
    if (instructions.length > 0 && !isLoading && !error) {
      setCurrentStepIdx(0);
      setShowCheckpoint(true);
      setIsPaused(true);
    }
  }, [routeData]); // only re-trigger when routeData changes

  // Sync body dark class
  useEffect(() => {
    document.body.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Elapsed timer
  useEffect(() => {
    timerRef.current = setInterval(() => {
      if (!isPaused && !showAbortConfirm) setElapsed(t => t + 1);
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [isPaused, showAbortConfirm]);

  const fmtTime = s => `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;

  const totalDistance = routeData?.distance ?? 0;
  const etaMinutes    = routeData?.estimated_time_min
    ? Math.max(1, Math.round(routeData.estimated_time_min * (instructions.length - currentStepIdx) / instructions.length))
    : Math.max(1, Math.ceil((instructions.length - currentStepIdx) * 0.4));

  // progress = fraction of steps completed
  const progress = instructions.length > 1
    ? Math.round((currentStepIdx / (instructions.length - 1)) * 100)
    : (currentStepIdx > 0 ? 100 : 0);

  // ── Checkpoint handlers ──────────────────────────────────────
  const handleYes = useCallback(() => {
    const nextIdx = currentStepIdx + 1;
    if (nextIdx >= instructions.length) {
      // Last step confirmed → navigate to arrived
      navigate('/reached');
    } else {
      setCurrentStepIdx(nextIdx);
      // Keep checkpoint open for next step
    }
  }, [currentStepIdx, instructions.length, navigate]);

  const handleNo = useCallback(() => {
    // Go back one step (minimum 0)
    const prevIdx = Math.max(0, currentStepIdx - 1);
    setCurrentStepIdx(prevIdx);
    // Stay on checkpoint showing the previous step
  }, [currentStepIdx]);

  const handleShowAllSteps = useCallback(() => {
    setShowCheckpoint(false);
    setShowAllSteps(true);
  }, []);

  const handleCloseAllSteps = useCallback(() => {
    setShowAllSteps(false);
    setShowCheckpoint(true);
  }, []);

  const currentStep = instructions[currentStepIdx];

  return (
    <div className="lnp-root" data-theme={theme}>
      <div className="lnp-glow-orb lnp-glow-orb-1" />
      <div className="lnp-glow-orb lnp-glow-orb-2" />

      {/* ── Navbar ── */}
      <header className="lnp-nav">
        <div className="lnp-brand">
          <div className="lnp-brand-icon"><MapPin size={14} /></div>
          <div>
            <strong>WayFinder</strong>
            <span>KGiSL Campus Navigator</span>
          </div>
        </div>
        <div className="lnp-nav-right">
          <div className="lnp-live-badge"><span className="lnp-live-dot" />LIVE</div>
          <button
            className={`lnp-icon-btn lnp-theme-toggle${theme === 'light' ? ' is-light' : ''}`}
            onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
          <button className="lnp-icon-btn" aria-label="Menu"><Menu size={14} /></button>
        </div>
      </header>

      {/* ── Scrollable body ── */}
      <main className="lnp-shell">

        {/* Progress bar */}
        <motion.div className="lnp-progress-bar-wrap"
          initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .45 }}>
          <Route size={14} style={{ color: '#16a34a', flexShrink: 0 }} />
          <div className="lnp-progress-track">
            <div className="lnp-progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <span className="lnp-progress-pct">{progress}%</span>
        </motion.div>

        {/* ETA row */}
        <motion.div className="lnp-eta-row"
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .45, delay: .08 }}>
          <div className="lnp-eta-card">
            <div className="lnp-eta-icon" style={{ background: 'rgba(22,163,74,.15)', color: '#16a34a' }}><Clock size={15} /></div>
            <span className="lnp-eta-label">ETA</span>
            <span className="lnp-eta-value" style={{ color: '#16a34a' }}>{etaMinutes} min</span>
          </div>
          <div className="lnp-eta-card">
            <div className="lnp-eta-icon" style={{ background: 'rgba(59,130,246,.15)', color: '#3b82f6' }}><Footprints size={15} /></div>
            <span className="lnp-eta-label">Distance</span>
            <span className="lnp-eta-value" style={{ color: '#3b82f6' }}>{totalDistance} m</span>
          </div>
          <div className="lnp-eta-card">
            <div className="lnp-eta-icon" style={{ background: 'rgba(168,85,247,.15)', color: '#9333ea' }}><Clock size={15} /></div>
            <span className="lnp-eta-label">Elapsed</span>
            <span className="lnp-eta-value" style={{ color: '#9333ea' }}>{fmtTime(elapsed)}</span>
          </div>
        </motion.div>

        {/* Step progress strip */}
        <motion.div className="lnp-cp-strip"
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .4, delay: .1 }}>
          <Flag size={12} style={{ flexShrink: 0 }} />
          <span className="lnp-cp-label">Steps</span>
          <div className="lnp-cp-dots">
            {instructions.map((_, i) => (
              <motion.div key={i}
                className={`lnp-cp-dot${i < currentStepIdx ? ' done' : ''}${i === currentStepIdx ? ' active' : ''}`}
                animate={i < currentStepIdx ? { scale: [1, 1.3, 1] } : {}}
                transition={{ duration: .4 }}
              />
            ))}
          </div>
          <span className="lnp-cp-count">{currentStepIdx}/{instructions.length - 1}</span>
        </motion.div>

        {/* Map */}
        <motion.div initial={{ opacity: 0, scale: .96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .5, delay: .12 }}>
          <InteractiveCampusMap
            theme={theme}
            progress={progress}
            source={source}
            destination={destination}
            routeData={routeData}
          />
        </motion.div>

        {/* Current step instruction card */}
        <AnimatePresence mode="wait">
          {currentStep && (
            <motion.div
              key={currentStepIdx}
              className="lnp-instruction-card"
              initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }} transition={{ duration: .35, ease: [.22, 1, .36, 1] }}
              style={{ cursor: 'pointer' }}
              onClick={() => { setShowCheckpoint(true); setIsPaused(true); }}
            >
              {(() => {
                const Icon   = ICON_MAP[currentStep.icon] || ArrowUp;
                const colors = COLOR_MAP[currentStep.icon] || { color: '#64748b', bg: 'rgba(100,116,139,0.18)' };
                return (
                  <>
                    <div className="lnp-instruction-icon" style={{ background: colors.bg, color: colors.color, boxShadow: `0 4px 16px ${colors.bg}` }}>
                      <Icon size={20} />
                    </div>
                    <div className="lnp-instruction-text">
                      <div className="lnp-instruction-step">Step {currentStepIdx + 1} of {instructions.length}</div>
                      <div className="lnp-instruction-main">{currentStep.text}</div>
                      <div className="lnp-instruction-dist" style={{ color: '#4ade80', marginTop: '.25rem' }}>
                        Tap to confirm checkpoint
                      </div>
                    </div>
                  </>
                );
              })()}
            </motion.div>
          )}
        </AnimatePresence>

        {/* "View all steps" link */}
        <motion.button
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .3 }}
          onClick={() => { setShowAllSteps(true); setShowCheckpoint(false); }}
          style={{
            background: 'none', border: 'none', cursor: 'pointer', padding: '.4rem 0',
            display: 'flex', alignItems: 'center', gap: '.4rem', alignSelf: 'center',
            fontSize: '.78rem', fontWeight: 700, color: '#64748b',
          }}
        >
          <ChevronDown size={14} /> View all {instructions.length} steps
        </motion.button>

      </main>

      {/* ── Bottom panel ── */}
      <div className="lnp-bottom-panel">
        <div className="lnp-bottom-info">
          <Flag size={12} />
          <span>{source?.name || 'Source'} → {destination?.name || 'Destination'}</span>
        </div>
        <motion.button className="lnp-btn-abort"
          onClick={() => setShowAbortConfirm(true)} whileTap={{ scale: .96 }}>
          <X size={15} /> Abort Navigation
        </motion.button>
      </div>

      {/* ── Per-step Checkpoint Sheet ── */}
      <AnimatePresence>
        {showCheckpoint && currentStep && (
          <CheckpointSheet
            key={`cp-${currentStepIdx}`}
            step={currentStep}
            stepIdx={currentStepIdx}
            total={instructions.length}
            theme={theme}
            onYes={handleYes}
            onNo={handleNo}
            onShowAllSteps={handleShowAllSteps}
          />
        )}
      </AnimatePresence>

      {/* ── All Steps Drawer ── */}
      <AnimatePresence>
        {showAllSteps && (
          <AllStepsDrawer
            instructions={instructions}
            currentIdx={currentStepIdx}
            theme={theme}
            onClose={handleCloseAllSteps}
          />
        )}
      </AnimatePresence>

      {/* ── Abort confirm ── */}
      <AnimatePresence>
        {showAbortConfirm && (
          <motion.div
            style={{
              position: 'fixed', inset: 0, zIndex: 500, background: 'rgba(0,0,0,.6)',
              backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'flex-end',
            }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setShowAbortConfirm(false)}
          >
            <motion.div
              style={{
                width: '100%',
                background: theme === 'dark' ? '#0d1b2a' : '#f8fafc',
                borderTop: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'}`,
                borderRadius: '1.5rem 1.5rem 0 0', padding: '1.5rem 1.25rem 2rem',
              }}
              initial={{ y: 120 }} animate={{ y: 0 }} exit={{ y: 120 }}
              transition={{ type: 'spring', stiffness: 300, damping: 28 }}
              onClick={e => e.stopPropagation()}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '.7rem', marginBottom: '1rem' }}>
                <div style={{
                  width: '2.4rem', height: '2.4rem', borderRadius: '50%',
                  background: 'rgba(239,68,68,.15)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <AlertTriangle size={18} color="#f87171" />
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1rem', color: theme === 'dark' ? '#f0f6ff' : '#0f172a' }}>
                    Abort Navigation?
                  </div>
                  <div style={{ fontSize: '.78rem', color: '#64748b' }}>Your progress will be lost</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '.75rem' }}>
                <button onClick={() => setShowAbortConfirm(false)} style={{
                  flex: 1, height: '3rem', borderRadius: '.8rem',
                  border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.1)'}`,
                  background: 'transparent', color: '#94a3b8', fontWeight: 700, cursor: 'pointer',
                }}>Continue</button>
                <button onClick={() => navigate('/')} style={{
                  flex: 1, height: '3rem', borderRadius: '.8rem', border: 'none',
                  background: 'rgba(239,68,68,.18)', color: '#f87171', fontWeight: 700, cursor: 'pointer',
                }}>Yes, Abort</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
