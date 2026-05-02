import { useState } from 'react'
import { useApp } from '../context/AppContext'

const ZONES = [
  { id: 'head', label: 'Visage' },
  { id: 'neck', label: 'Cou' },
  { id: 'chest', label: 'Torse' },
  { id: 'left_arm', label: 'Bras G' },
  { id: 'right_arm', label: 'Bras D' },
  { id: 'left_hand', label: 'Main G' },
  { id: 'right_hand', label: 'Main D' },
  { id: 'left_leg', label: 'Jambe G' },
  { id: 'right_leg', label: 'Jambe D' },
  { id: 'left_foot', label: 'Pied G' },
  { id: 'right_foot', label: 'Pied D' },
]

const RISK_COLORS = {
  high: '#ff4444', medium: '#ff9900', low: '#00cc66', none: 'rgba(127,119,221,0.25)'
}

export default function BodyMap({ onZoneSelect, compact = false }) {
  const { selectedZone, setSelectedZone, zoneRisks, darkMode } = useApp()
  const [hovered, setHovered] = useState(null)
  const [scanMode, setScanMode] = useState(false)
  const [view, setView] = useState('front')

  const getColor = (id) => {
    const risk = zoneRisks[id]
    if (selectedZone === id) return 'rgba(83,74,183,0.7)'
    if (hovered === id) return 'rgba(127,119,221,0.5)'
    if (risk === 'high') return RISK_COLORS.high
    if (risk === 'medium') return RISK_COLORS.medium
    if (risk === 'low') return RISK_COLORS.low
    return RISK_COLORS.none
  }

  const stroke = (id) => selectedZone === id || hovered === id
    ? '#7F77DD' : 'rgba(255,255,255,0.15)'

  const handleClick = (id) => {
    const zone = ZONES.find(z => z.id === id)
    setSelectedZone(id)
    onZoneSelect && onZoneSelect(zone)
  }

  const props = (id) => ({
    fill: getColor(id),
    stroke: stroke(id),
    strokeWidth: selectedZone === id ? 2 : 1,
    style: { cursor: 'pointer', transition: 'all 0.2s' },
    onClick: () => handleClick(id),
    onMouseEnter: () => setHovered(id),
    onMouseLeave: () => setHovered(null),
  })

  const w = compact ? 100 : 180
  const h = compact ? 200 : 360
  const scale = compact ? 0.55 : 1

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
      {!compact && (
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => setView(v => v === 'front' ? 'back' : 'front')}
            style={{
              background: 'rgba(83,74,183,0.2)', color: '#7F77DD',
              border: '1px solid rgba(83,74,183,0.3)',
              padding: '5px 12px', borderRadius: 8, cursor: 'pointer', fontSize: 11
            }}>
            {view === 'front' ? 'Vue dos' : 'Vue avant'}
          </button>
          <button onClick={() => setScanMode(s => !s)}
            style={{
              background: scanMode ? 'rgba(83,74,183,0.4)' : 'rgba(83,74,183,0.15)',
              color: '#7F77DD',
              border: `1px solid ${scanMode ? '#7F77DD' : 'rgba(83,74,183,0.3)'}`,
              padding: '5px 12px', borderRadius: 8, cursor: 'pointer', fontSize: 11,
              boxShadow: scanMode ? '0 0 12px rgba(83,74,183,0.5)' : 'none'
            }}>
            {scanMode ? 'Scan ON' : 'Scan AI'}
          </button>
        </div>
      )}

      <svg width={w} height={h} viewBox="0 0 180 360" style={{ overflow: 'visible' }}>
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>

        {scanMode && (
          <rect x="0" y="0" width="180" height="5" fill="rgba(127,119,221,0.7)"
            style={{ animation: 'scan 2s linear infinite' }} />
        )}

        {/* Tête */}
        <ellipse cx="90" cy="30" rx="26" ry="28" {...props('head')} rx="26" ry="28" />

        {/* Oreilles */}
        <ellipse cx="62" cy="30" rx="7" ry="10" fill={getColor('head')} stroke={stroke('head')} strokeWidth="1" style={{ cursor: 'pointer' }} onClick={() => handleClick('head')} />
        <ellipse cx="118" cy="30" rx="7" ry="10" fill={getColor('head')} stroke={stroke('head')} strokeWidth="1" style={{ cursor: 'pointer' }} onClick={() => handleClick('head')} />

        {/* Cou */}
        <rect x="80" y="56" width="20" height="18" rx="6" {...props('neck')} />

        {/* Épaules */}
        <ellipse cx="56" cy="82" rx="18" ry="10" fill={getColor('chest')} stroke={stroke('chest')} strokeWidth="1" style={{ cursor: 'pointer' }} onClick={() => handleClick('chest')} />
        <ellipse cx="124" cy="82" rx="18" ry="10" fill={getColor('chest')} stroke={stroke('chest')} strokeWidth="1" style={{ cursor: 'pointer' }} onClick={() => handleClick('chest')} />

        {/* Torse */}
        <path d="M58 76 Q90 70 122 76 L126 148 Q90 155 54 148 Z" {...props('chest')} />

        {/* Abdomen */}
        <path d="M60 148 Q90 152 120 148 L118 178 Q90 184 62 178 Z" fill={getColor('chest')} stroke={stroke('chest')} strokeWidth="1" style={{ cursor: 'pointer' }} onClick={() => handleClick('chest')} />

        {/* Bras gauche (haut) */}
        <path d="M40 80 Q28 84 24 100 L22 136 Q26 142 36 140 L42 104 Q44 88 58 82 Z" {...props('left_arm')} />

        {/* Bras droit (haut) */}
        <path d="M140 80 Q152 84 156 100 L158 136 Q154 142 144 140 L138 104 Q136 88 122 82 Z" {...props('right_arm')} />

        {/* Avant-bras gauche */}
        <path d="M22 136 Q18 152 20 170 L28 172 Q32 154 36 140 Z" fill={getColor('left_arm')} stroke={stroke('left_arm')} strokeWidth="1" style={{ cursor: 'pointer' }} onClick={() => handleClick('left_arm')} />

        {/* Avant-bras droit */}
        <path d="M158 136 Q162 152 160 170 L152 172 Q148 154 144 140 Z" fill={getColor('right_arm')} stroke={stroke('right_arm')} strokeWidth="1" style={{ cursor: 'pointer' }} onClick={() => handleClick('right_arm')} />

        {/* Main gauche */}
        <ellipse cx="24" cy="178" rx="10" ry="13" {...props('left_hand')} />
        <rect x="16" y="188" width="6" height="8" rx="3" fill={getColor('left_hand')} stroke="none" />
        <rect x="22" y="190" width="6" height="9" rx="3" fill={getColor('left_hand')} stroke="none" />
        <rect x="28" y="188" width="6" height="8" rx="3" fill={getColor('left_hand')} stroke="none" />

        {/* Main droite */}
        <ellipse cx="156" cy="178" rx="10" ry="13" {...props('right_hand')} />
        <rect x="148" y="188" width="6" height="8" rx="3" fill={getColor('right_hand')} stroke="none" />
        <rect x="154" y="190" width="6" height="9" rx="3" fill={getColor('right_hand')} stroke="none" />
        <rect x="160" y="188" width="6" height="8" rx="3" fill={getColor('right_hand')} stroke="none" />

        {/* Hanche */}
        <path d="M62 176 Q90 182 118 176 L122 200 Q90 208 58 200 Z" fill={getColor('chest')} stroke={stroke('chest')} strokeWidth="1" style={{ cursor: 'pointer' }} onClick={() => handleClick('chest')} />

        {/* Jambe gauche */}
        <path d="M62 198 Q56 210 54 240 L58 290 Q66 296 72 290 L76 240 Q78 210 80 198 Z" {...props('left_leg')} />

        {/* Jambe droite */}
        <path d="M118 198 Q124 210 126 240 L122 290 Q114 296 108 290 L104 240 Q102 210 100 198 Z" {...props('right_leg')} />

        {/* Genou gauche */}
        <ellipse cx="65" cy="256" rx="10" ry="12" fill={getColor('left_leg')} stroke={stroke('left_leg')} strokeWidth="1" style={{ cursor: 'pointer' }} onClick={() => handleClick('left_leg')} />

        {/* Genou droit */}
        <ellipse cx="115" cy="256" rx="10" ry="12" fill={getColor('right_leg')} stroke={stroke('right_leg')} strokeWidth="1" style={{ cursor: 'pointer' }} onClick={() => handleClick('right_leg')} />

        {/* Mollet gauche */}
        <path d="M58 290 Q54 308 56 326 L64 328 Q68 310 72 290 Z" fill={getColor('left_leg')} stroke={stroke('left_leg')} strokeWidth="1" style={{ cursor: 'pointer' }} onClick={() => handleClick('left_leg')} />

        {/* Mollet droit */}
        <path d="M122 290 Q126 308 124 326 L116 328 Q112 310 108 290 Z" fill={getColor('right_leg')} stroke={stroke('right_leg')} strokeWidth="1" style={{ cursor: 'pointer' }} onClick={() => handleClick('right_leg')} />

        {/* Pied gauche */}
        <ellipse cx="60" cy="334" rx="14" ry="8" {...props('left_foot')} />
        <ellipse cx="48" cy="336" rx="6" ry="5" fill={getColor('left_foot')} stroke="none" />

        {/* Pied droit */}
        <ellipse cx="120" cy="334" rx="14" ry="8" {...props('right_foot')} />
        <ellipse cx="132" cy="336" rx="6" ry="5" fill={getColor('right_foot')} stroke="none" />

        {/* Labels zones survolées */}
        {ZONES.map(zone => {
          if (hovered !== zone.id && selectedZone !== zone.id) return null
          const positions = {
            head: [90, 30], neck: [90, 65], chest: [90, 110],
            left_arm: [32, 110], right_arm: [148, 110],
            left_hand: [24, 178], right_hand: [156, 178],
            left_leg: [66, 244], right_leg: [114, 244],
            left_foot: [60, 334], right_foot: [120, 334],
          }
          const [lx, ly] = positions[zone.id] || [90, 180]
          return (
            <text key={zone.id} x={lx} y={ly} textAnchor="middle" dominantBaseline="middle"
              fill="white" fontSize="8" fontWeight="700"
              style={{ pointerEvents: 'none', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.8))' }}>
              {zone.label}
            </text>
          )
        })}

        {/* Points glow zones à risque élevé */}
        {Object.entries(zoneRisks).filter(([, r]) => r === 'high').map(([id]) => {
          const positions = {
            head: [90, 30], chest: [90, 110], left_arm: [32, 110],
            right_arm: [148, 110], left_leg: [66, 244], right_leg: [114, 244]
          }
          const pos = positions[id]
          if (!pos) return null
          return (
            <circle key={id} cx={pos[0]} cy={pos[1]} r="6"
              fill="rgba(255,68,68,0.5)"
              style={{ animation: 'glow-pulse 1.5s ease-in-out infinite', filter: 'url(#glow)' }}
            />
          )
        })}
      </svg>

      {/* Tooltip */}
      {hovered && (
        <div style={{
          background: 'rgba(10,10,26,0.95)',
          border: '1px solid rgba(83,74,183,0.4)',
          borderRadius: 8, padding: '6px 12px',
          fontSize: 12, color: 'white', marginTop: -8
        }}>
          {ZONES.find(z => z.id === hovered)?.label} —{' '}
          {zoneRisks[hovered] ? `Risque ${zoneRisks[hovered]}` : 'Non analysé'}
        </div>
      )}

      {/* Boutons zones */}
      {!compact && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginTop: 6 }}>
          {ZONES.map(zone => (
            <button key={zone.id} onClick={() => handleClick(zone.id)} style={{
              background: selectedZone === zone.id ? 'rgba(83,74,183,0.4)' : 'rgba(255,255,255,0.05)',
              color: selectedZone === zone.id ? '#7F77DD' : darkMode ? 'rgba(255,255,255,0.6)' : '#222',
              border: `1px solid ${selectedZone === zone.id ? 'rgba(83,74,183,0.5)' : 'rgba(255,255,255,0.1)'}`,
              padding: '4px 10px', borderRadius: 16, cursor: 'pointer',
              fontSize: 10, transition: 'all 0.2s'
            }}>
              {zone.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}