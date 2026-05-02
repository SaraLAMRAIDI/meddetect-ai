import { useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'

export default function Landing() {
  const navigate = useNavigate()
  const [visible, setVisible] = useState(false)
  const [count, setCount] = useState({ analyses: 0, accuracy: 0, diseases: 0 })

  useEffect(() => {
    setTimeout(() => setVisible(true), 100)
    const timer = setTimeout(() => {
      let a = 0, b = 0, c = 0
      const interval = setInterval(() => {
        a = Math.min(a + 27, 1284)
        b = Math.min(b + 2, 94)
        c = Math.min(c + 1, 18)
        setCount({ analyses: a, accuracy: b, diseases: c })
        if (a >= 1284 && b >= 94 && c >= 18) clearInterval(interval)
      }, 30)
    }, 800)
    return () => clearTimeout(timer)
  }, [])

  const particles = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 4 + 2,
    delay: Math.random() * 3
  }))

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(ellipse at 20% 50%, rgba(83,74,183,0.3) 0%, transparent 50%), radial-gradient(ellipse at 80% 20%, rgba(127,119,221,0.2) 0%, transparent 50%), #0a0a1a',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      position: 'relative', overflow: 'hidden'
    }}>
      {particles.map(p => (
        <div key={p.id} style={{
          position: 'absolute', left: `${p.x}%`, top: `${p.y}%`,
          width: p.size, height: p.size,
          borderRadius: '50%', background: 'rgba(127,119,221,0.6)',
          animation: `float ${3 + p.delay}s ease-in-out infinite`,
          animationDelay: `${p.delay}s`
        }} />
      ))}

      <div style={{
        textAlign: 'center', padding: '40px 20px', maxWidth: 700,
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(40px)',
        transition: 'all 1s ease'
      }}>
        <div style={{
          width: 100, height: 100,
          background: 'linear-gradient(135deg, rgba(83,74,183,0.3), rgba(127,119,221,0.2))',
          border: '1px solid rgba(127,119,221,0.4)',
          borderRadius: 28, display: 'flex', alignItems: 'center',
          justifyContent: 'center', margin: '0 auto 32px',
          fontSize: 48, animation: 'float 3s ease-in-out infinite',
          boxShadow: '0 0 40px rgba(83,74,183,0.4)'
        }}>🏥</div>

        <h1 style={{
          fontSize: 56, fontWeight: 700, marginBottom: 16,
          background: 'linear-gradient(135deg, #ffffff, #7F77DD)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
        }}>
          MedDetect AI
        </h1>

        <p style={{ fontSize: 18, color: 'rgba(255,255,255,0.6)', marginBottom: 48, lineHeight: 1.6 }}>
          Détection intelligente de maladies dermatologiques par intelligence artificielle
        </p>

        <div style={{ display: 'flex', gap: 16, justifyContent: 'center', marginBottom: 64 }}>
          <button className="btn-primary" style={{ fontSize: 16, padding: '16px 40px' }}
            onClick={() => navigate('/auth')}>
            Commencer maintenant
          </button>
          <button className="btn-secondary" style={{ fontSize: 16, padding: '16px 40px' }}>
            En savoir plus
          </button>
        </div>

        <div style={{ display: 'flex', gap: 48, justifyContent: 'center' }}>
          {[
            { value: count.analyses.toLocaleString(), label: 'Analyses effectuées' },
            { value: `${count.accuracy}%`, label: 'Accuracy CNN' },
            { value: count.diseases, label: 'Maladies détectables' }
          ].map(stat => (
            <div key={stat.label} style={{ animation: 'countup 0.5s ease-out' }}>
              <div style={{
                fontSize: 36, fontWeight: 700,
                background: 'linear-gradient(135deg, #7F77DD, #ffffff)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
              }}>{stat.value}</div>
              <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', marginTop: 4 }}>{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}