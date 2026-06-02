import { useEffect, useRef } from 'react'
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS, LineElement, PointElement,
  LinearScale, CategoryScale, Filler, Tooltip
} from 'chart.js'

ChartJS.register(LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip)

export default function MiniChart({ data, color = '#1a7a3f', positive = true }) {
  const lineColor = positive ? color : '#ef4444'
  const fillStart = positive ? 'rgba(26,122,63,0.25)' : 'rgba(239,68,68,0.25)'

  const chartData = {
    labels: data.map((_, i) => i),
    datasets: [{
      data,
      borderColor: lineColor,
      borderWidth: 2.5,
      pointRadius: 0,
      pointHoverRadius: 4,
      pointHoverBackgroundColor: lineColor,
      tension: 0.45,
      fill: true,
      backgroundColor: (ctx) => {
        const canvas = ctx.chart.ctx
        const gradient = canvas.createLinearGradient(0, 0, 0, 44)
        gradient.addColorStop(0, fillStart)
        gradient.addColorStop(1, 'rgba(255,255,255,0)')
        return gradient
      }
    }]
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { enabled: false } },
    scales: { x: { display: false }, y: { display: false } },
    animation: {
      duration: 1200,
      easing: 'easeInOutQuart',
    },
    elements: {
      line: { borderCapStyle: 'round', borderJoinStyle: 'round' }
    }
  }

  return (
    <div style={{ width: 96, height: 44 }}>
      <Line data={chartData} options={options} />
    </div>
  )
}
