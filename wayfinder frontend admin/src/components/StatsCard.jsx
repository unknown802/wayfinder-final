import { useEffect, useRef, useState } from 'react'
import MiniChart from './MiniChart'
import './StatsCard.css'

const defaultSparkData = [10, 18, 14, 22, 19, 28, 24, 30, 26, 35]
const downSparkData   = [35, 30, 26, 24, 28, 22, 19, 14, 18, 14]

function useCountUp(target, duration = 1400) {
  const [count, setCount] = useState(0)
  const frameRef = useRef(null)

  useEffect(() => {
    const raw = String(target).replace(/[^0-9.]/g, '')
    const end = parseFloat(raw)
    if (isNaN(end)) { setCount(target); return }

    const suffix = String(target).replace(/[0-9.,]/g, '')
    const prefix = ''
    let start = 0
    const step = end / (duration / 16)
    const update = () => {
      start = Math.min(start + step, end)
      if (end >= 1000) {
        setCount(Math.floor(start).toLocaleString() + suffix)
      } else if (String(target).includes('.')) {
        setCount(start.toFixed(1) + suffix)
      } else {
        setCount(Math.floor(start) + suffix)
      }
      if (start < end) frameRef.current = requestAnimationFrame(update)
    }
    frameRef.current = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frameRef.current)
  }, [target, duration])

  return count
}

export default function StatsCard({ label, value, change, changeLabel, icon: Icon, positive = true }) {
  const isPositive = positive !== false && !String(change).startsWith('-')
  const sparkData = isPositive ? defaultSparkData : downSparkData
  const animated = useCountUp(value)

  return (
    <div className="stats-card">
      <div className="stats-card-top">
        <div className="stats-card-label">{label}</div>
        {Icon && (
          <div className="stats-card-icon">
            <Icon size={18} strokeWidth={1.5} />
          </div>
        )}
      </div>
      <div className="stats-card-value">{animated || value}</div>
      <div className="stats-card-bottom">
        <span className={`stats-change ${isPositive ? 'up' : 'down'}`}>
          {isPositive ? '↑' : '↓'} {change}
        </span>
        <span className="stats-change-label">{changeLabel}</span>
        <div style={{ marginLeft: 'auto' }}>
          <MiniChart data={sparkData} positive={isPositive} />
        </div>
      </div>
    </div>
  )
}
