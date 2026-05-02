import { useEffect, useState } from 'react'
import axios from 'axios'

const API = 'http://localhost:8000'
const MONTHS = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre']

export default function Calendrier() {
  const [history, setHistory] = useState([])
  const [selected, setSelected] = useState(null)
  const [month, setMonth] = useState(new Date().getMonth())
  const [year, setYear] = useState(new Date().getFullYear())

  useEffect(() => {
    axios.get(`${API}/history?limit=100`).then(r => setHistory(r.data)).catch(() => {})
  }, [])

  const byDate = {}
  history.forEach(h => {
    const d = h.created_at?.split('T')[0] || h.created_at?.split(' ')[0]
    if (!byDate[d]) byDate[d] = []
    byDate[d].push(h)
  })

  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstDay = new Date(year, month, 1).getDay()

  const getRiskColor = (analyses) => {
    if (!analyses) return 'transparent'
    if (analyses.some(a => a.risk_level === 'Élevé')) return 'rgba(163,45,45,0.6)'
    if (analyses.some(a => a.risk_level === 'Moyen')) return 'rgba(186,117,23,0.6)'
    return 'rgba(29,158,117,0.6)'
  }

  return (
    <div style={{ paddingTop: 80, minHeight: '100vh', padding: '80px 24px 24px' }}>
      <div style={{ maxWidth: 1000, margin: '0 auto' }}>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
          <h1 style={{ fontSize: 28, fontWeight: 600 }}>Calendrier de suivi</h1>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button className="btn-secondary" style={{ padding: '8px 14px' }}
              onClick={() => { if (month === 0) { setMonth(11); setYear(y => y - 1) } else setMonth(m => m - 1) }}>
              ‹
            </button>
            <span style={{ fontSize: 16, fontWeight: 500, minWidth: 140, textAlign: 'center' }}>
              {MONTHS[month]} {year}
            </span>
            <button className="btn-secondary" style={{ padding: '8px 14px' }}
              onClick={() => { if (month === 11) { setMonth(0); setYear(y => y + 1) } else setMonth(m => m + 1) }}>
              ›
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 20 }}>
          <div className="glass-card">

            {/* Header jours */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginBottom: 8 }}>
              {['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'].map(d => (
                <div key={d} style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', padding: '8px 0' }}>
                  {d}
                </div>
              ))}
            </div>

            {/* Grille jours */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
                const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                const analyses = byDate[dateStr]
                const isToday = dateStr === new Date().toISOString().split('T')[0]
                const isSelected = selected === dateStr

                return (
                  <div
                    key={day}
                    onClick={() => setSelected(analyses ? dateStr : null)}
                    style={{
                      aspectRatio: '1',
                      borderRadius: 10,
                      display: 'flex', flexDirection: 'column',
                      alignItems: 'center', justifyContent: 'center',
                      cursor: analyses ? 'pointer' : 'default',
                      background: isSelected
                        ? 'rgba(83,74,183,0.5)'
                        : analyses ? getRiskColor(analyses) : 'var(--glass)',
                      border: `1px solid ${isToday ? '#7F77DD' : isSelected ? 'rgba(83,74,183,0.8)' : 'var(--card-border)'}`,
                      transition: 'all 0.2s',
                      boxShadow: isToday ? '0 0 15px rgba(83,74,183,0.3)' : 'none'
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: isToday ? 600 : 400, color: 'var(--text)' }}>
                      {day}
                    </span>
                    {analyses && (
                      <div style={{
                        width: 5, height: 5, borderRadius: '50%',
                        background: 'var(--text)', marginTop: 2, opacity: 0.8
                      }} />
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Detail jour sélectionné */}
          <div className="glass-card">
            <h3 style={{ fontSize: 15, marginBottom: 16, color: '#7F77DD' }}>
              {selected ? `Analyses du ${selected}` : 'Sélectionnez un jour'}
            </h3>

            {selected && byDate[selected] ? (
              byDate[selected].map((a, i) => (
                <div key={i} style={{
                  padding: '12px', marginBottom: 10,
                  background: 'var(--glass)',
                  borderRadius: 10, border: '1px solid var(--card-border)'
                }}>
                  <div style={{ fontWeight: 500, marginBottom: 4, color: 'var(--text)' }}>
                    {a.disease}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
                    {a.zone || 'Zone non spécifiée'} · {a.confidence}%
                  </div>
                  <span className={`badge-${a.risk_level === 'Élevé' ? 'high' : a.risk_level === 'Moyen' ? 'med' : 'low'}`}>
                    {a.risk_level}
                  </span>
                </div>
              ))
            ) : (
              <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                Aucune analyse ce jour
              </p>
            )}

            {/* Légende */}
            <div style={{ marginTop: 24 }}>
              <h4 style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>Légende</h4>
              {[
                { color: 'rgba(163,45,45,0.6)', label: 'Risque élevé' },
                { color: 'rgba(186,117,23,0.6)', label: 'Risque moyen' },
                { color: 'rgba(29,158,117,0.6)', label: 'Risque faible' },
              ].map(item => (
                <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <div style={{ width: 12, height: 12, borderRadius: 3, background: item.color }} />
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}