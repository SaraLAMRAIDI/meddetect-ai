import { useEffect, useState } from 'react'
import axios from 'axios'

const API = 'http://localhost:8000'

export default function Historique() {
  const [history, setHistory] = useState([])
  const [filtered, setFiltered] = useState([])
  const [search, setSearch] = useState('')
  const [filterRisk, setFilterRisk] = useState('Tous')

  useEffect(() => {
    axios.get(`${API}/history?limit=100`).then(r => {
      setHistory(r.data)
      setFiltered(r.data)
    }).catch(() => {})
  }, [])

  useEffect(() => {
    let result = history
    if (search) result = result.filter(h =>
      h.disease?.toLowerCase().includes(search.toLowerCase()) ||
      h.zone?.toLowerCase().includes(search.toLowerCase())
    )
    if (filterRisk !== 'Tous') result = result.filter(h => h.risk_level === filterRisk)
    setFiltered(result)
  }, [search, filterRisk, history])

  const exportCSV = () => {
    const headers = ['Maladie', 'Confiance', 'Risque', 'Zone', 'Date']
    const rows = filtered.map(h => [h.disease, h.confidence, h.risk_level, h.zone, h.created_at])
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'historique_meddetect.csv'
    a.click()
  }

  return (
    <div style={{ paddingTop: 80, minHeight: '100vh', padding: '80px 24px 24px' }}>
      <div style={{ maxWidth: 1000, margin: '0 auto' }}>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
          <h1 style={{ fontSize: 28, fontWeight: 600 }}>Historique des analyses</h1>
          <button className="btn-secondary" onClick={exportCSV} style={{ padding: '10px 20px' }}>
            Exporter CSV
          </button>
        </div>

        {/* Filtres */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
          <input
            placeholder="Rechercher maladie, zone..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ flex: 1, minWidth: 200 }}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            {['Tous', 'Faible', 'Moyen', 'Élevé'].map(r => (
              <button
                key={r}
                onClick={() => setFilterRisk(r)}
                style={{
                  padding: '10px 16px', borderRadius: 10, cursor: 'pointer',
                  border: `1px solid ${filterRisk === r ? 'rgba(83,74,183,0.5)' : 'rgba(255,255,255,0.1)'}`,
                  background: filterRisk === r ? 'rgba(83,74,183,0.3)' : 'rgba(255,255,255,0.03)',
                  color: filterRisk === r ? '#7F77DD' : 'var(--text-muted)', // ✅ corrigé
                  fontSize: 13, transition: 'all 0.2s'
                }}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Timeline */}
        <div style={{ position: 'relative', paddingLeft: 30 }}>
          <div style={{
            position: 'absolute', left: 10, top: 0, bottom: 0,
            width: 2, background: 'rgba(83,74,183,0.3)'
          }} />

          {filtered.length === 0 ? (
            <div className="glass-card" style={{ textAlign: 'center', padding: 40 }}>
              <p style={{ color: 'var(--text-muted)' }}>Aucune analyse trouvée</p> {/* ✅ corrigé */}
            </div>
          ) : filtered.map((item, i) => (
            <div key={item.id || i} style={{
              position: 'relative', marginBottom: 16,
              animation: 'countup 0.3s ease-out', animationDelay: `${i * 0.05}s`
            }}>
              <div style={{
                position: 'absolute', left: -25, top: 20,
                width: 12, height: 12, borderRadius: '50%',
                background: item.risk_level === 'Élevé' ? '#ff4444'
                  : item.risk_level === 'Moyen' ? '#ff9900' : '#00cc66',
                boxShadow: `0 0 10px ${item.risk_level === 'Élevé' ? '#ff4444' : item.risk_level === 'Moyen' ? '#ff9900' : '#00cc66'}`
              }} />

              <div className="glass-card" style={{ padding: '16px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: 15, marginBottom: 4 }}>{item.disease}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}> {/* ✅ corrigé */}
                      {item.zone || 'Zone non spécifiée'} · {item.mode || 'symptoms'} · {item.confidence}% confiance
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: 16 }}>
                    <span className={`badge-${item.risk_level === 'Élevé' ? 'high' : item.risk_level === 'Moyen' ? 'med' : 'low'}`}>
                      {item.risk_level}
                    </span>
                    <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 6 }}> {/* ✅ corrigé */}
                      {item.created_at?.toString().slice(0, 16)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  )
}