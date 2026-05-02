import { useEffect, useState } from 'react' 
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import BodyMap from '../components/BodyMap'

const API = 'http://localhost:8000'
const RISK_COLORS = { 'Faible': '#1D9E75', 'Moyen': '#BA7517', 'Élevé': '#A32D2D' }

function CountUp({ target, suffix = '' }) {
  const [val, setVal] = useState(0)
  useEffect(() => {
    let curr = 0
    const step = Math.max(1, Math.floor(target / 40))
    const interval = setInterval(() => {
      curr = Math.min(curr + step, target)
      setVal(curr)
      if (curr >= target) clearInterval(interval)
    }, 30)
    return () => clearInterval(interval)
  }, [target])
  return <>{val.toLocaleString()}{suffix}</>
}

export default function Dashboard() {
  const { setSelectedZone } = useApp()
  const navigate = useNavigate()
  const [stats, setStats] = useState({})
  const [history, setHistory] = useState([])
  const [darkZones, setDarkZones] = useState([])

  useEffect(() => {
    axios.get(`${API}/stats`).then(r => setStats(r.data)).catch(() => {})
    axios.get(`${API}/history?limit=50`).then(r => {
      setHistory(r.data)
      const zones = {}
      r.data.forEach(h => {
        if (h.zone) zones[h.zone] = (zones[h.zone] || 0) + 1
      })
      const sorted = Object.entries(zones).sort((a, b) => b[1] - a[1])
      setDarkZones(sorted.slice(0, 3).map(([z]) => z))
    }).catch(() => {})
  }, [])

  const riskData = Object.entries(stats.risks || {}).map(([name, value]) => ({ name, value }))
  const diseaseData = Object.entries(stats.diseases || {}).map(([name, value]) => ({ name, value }))
  const lineData = [...history].reverse().map((h, i) => ({
    id: i, confidence: h.confidence, risk: h.risk_level
  }))

  const kpis = [
    { label: 'Analyses totales', value: stats.total || 0, color: '#534AB7', suffix: '' },
    { label: 'Confiance moyenne', value: Math.round(stats.avg_confidence || 0), color: '#1D9E75', suffix: '%' },
    { label: 'Risques élevés', value: (stats.risks || {})['Élevé'] || 0, color: '#A32D2D', suffix: '' },
    { label: 'Maladies détectées', value: Object.keys(stats.diseases || {}).length, color: '#BA7517', suffix: '' },
  ]

  return (
    <div style={{ paddingTop: 80, minHeight: '100vh', padding: '80px 24px 24px' }}>
      <div style={{ maxWidth: 1300, margin: '0 auto' }}>

        <div style={{ marginBottom: 32, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 600, marginBottom: 4 }}>Dashboard</h1>
            <p style={{ color: 'var(--text3)', fontSize: 14 }}>Vue globale de vos analyses</p>
          </div>
          <button className="btn-primary" onClick={() => navigate('/analyse')}>
            Nouvelle analyse
          </button>
        </div>

        {/* KPI Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
          {kpis.map(kpi => (
            <div key={kpi.label} className="glass-card" style={{
              borderLeft: `3px solid ${kpi.color}`,
              padding: 20
            }}>
              <div style={{ fontSize: 32, fontWeight: 700, color: kpi.color }}>
                <CountUp target={kpi.value} suffix={kpi.suffix} />
              </div>
              <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 4 }}>
                {kpi.label}
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
          
          <div className="glass-card">
            <h3 style={{ fontSize: 15, marginBottom: 20, color: '#7F77DD' }}>Evolution du score</h3>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={lineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="id" hide />
                <YAxis domain={[0, 100]} tick={{ fill: 'var(--text3)', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 10 }}
                  labelStyle={{ color: 'var(--text)' }}
                />
                <Line type="monotone" dataKey="confidence" stroke="#7F77DD" strokeWidth={2}
                  dot={{ fill: '#534AB7', strokeWidth: 0, r: 4 }}
                  activeDot={{ r: 6, fill: '#7F77DD' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="glass-card">
            <h3 style={{ fontSize: 15, marginBottom: 20, color: '#7F77DD' }}>Répartition des risques</h3>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={riskData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  dataKey="value"
                  paddingAngle={4}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={{ stroke: 'var(--text3)' }}
                >
                  {riskData.map((entry, i) => (
                    <Cell key={i} fill={RISK_COLORS[entry.name] || '#888'} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 }}>
          
          <div className="glass-card">
            <h3 style={{ fontSize: 15, marginBottom: 20, color: '#7F77DD' }}>Maladies les plus détectées</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={diseaseData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fill: 'var(--text3)', fontSize: 10 }} />
                <YAxis tick={{ fill: 'var(--text3)', fontSize: 11 }} />
                <Tooltip contentStyle={{ background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 10 }} />
                <Bar dataKey="value" fill="#534AB7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h3 style={{ fontSize: 15, marginBottom: 12, color: '#7F77DD', alignSelf: 'flex-start' }}>
              Zones analysées
            </h3>
            <BodyMap compact onZoneSelect={z => {
              setSelectedZone(z.id)
              navigate('/analyse')
            }} />
            {darkZones.length > 0 && (
              <div style={{ marginTop: 12, width: '100%' }}>
                <p style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 6 }}>
                  Zones les plus analysées :
                </p>
                {darkZones.map(z => (
                  <div key={z} style={{
                    fontSize: 12,
                    color: '#ff6b6b',
                    padding: '4px 8px',
                    background: 'rgba(163,45,45,0.15)',
                    borderRadius: 6,
                    marginBottom: 4,
                    border: '1px solid rgba(163,45,45,0.2)'
                  }}>
                    {z}
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  )
}