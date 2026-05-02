import { useEffect, useState } from 'react'

export default function RiskRing({ confidence = 0, disease = '', riskLevel = '' }) {
  const [animated, setAnimated] = useState(0)

  useEffect(() => {
    let current = 0
    const interval = setInterval(() => {
      current = Math.min(current + 2, confidence)
      setAnimated(current)
      if (current >= confidence) clearInterval(interval)
    }, 20)
    return () => clearInterval(interval)
  }, [confidence])

  const radius = 60
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (animated / 100) * circumference

  const color = riskLevel === 'Élevé' ? '#ff4444'
    : riskLevel === 'Moyen' ? '#ff9900' : '#00cc66'

  const glow = riskLevel === 'Élevé' ? 'rgba(255,68,68,0.4)'
    : riskLevel === 'Moyen' ? 'rgba(255,153,0,0.4)' : 'rgba(0,204,102,0.4)'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
      <div style={{ position: 'relative', width: 160, height: 160 }}>
        <svg width="160" height="160" viewBox="0 0 160 160">
          <circle cx="80" cy="80" r={radius}
            fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="12" />
          <circle cx="80" cy="80" r={radius}
            fill="none" stroke={color} strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 80 80)"
            style={{
              transition: 'stroke-dashoffset 0.1s linear',
              filter: `drop-shadow(0 0 10px ${glow})`
            }}
          />
        </svg>
        <div style={{
          position: 'absolute', top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center'
        }}>
          <div style={{
            fontSize: 32, fontWeight: 700, color,
            textShadow: `0 0 20px ${glow}`
          }}>{animated}%</div>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)' }}>confiance</div>
        </div>
      </div>

      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 24, fontWeight: 600, marginBottom: 8 }}>{disease}</div>
        <span className={`badge-${riskLevel === 'Élevé' ? 'high' : riskLevel === 'Moyen' ? 'med' : 'low'}`}>
          Risque {riskLevel}
        </span>
      </div>
    </div>
  )
}