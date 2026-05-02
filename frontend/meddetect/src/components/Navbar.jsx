import { useNavigate, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useState } from 'react'

export default function Navbar() {
  const { user, logout, darkMode, setDarkMode } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [hovered, setHovered] = useState(null)

  const links = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/analyse', label: 'Analyse' },
    { path: '/historique', label: 'Historique' },
    { path: '/calendrier', label: 'Calendrier' },
    { path: '/chatbot', label: 'AI Chat' },
    { path: '/profil', label: 'Profil' },
  ]

  const navBg = darkMode ? 'rgba(10,10,26,0.85)' : 'rgba(248,247,255,0.95)'
  const textColor = darkMode ? 'white' : '#1a1a35'
  const mutedColor = darkMode ? '#a0a0c0' : '#888'

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000,
      background: navBg, backdropFilter: 'blur(20px)',
      borderBottom: `1px solid ${darkMode ? 'rgba(255,255,255,0.08)' : 'rgba(83,74,183,0.15)'}`,
      padding: '0 24px', display: 'flex', alignItems: 'center',
      justifyContent: 'space-between', height: 64
    }}>
      <div onClick={() => navigate('/dashboard')}
        style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
        <div style={{
          width: 36, height: 36,
          background: 'linear-gradient(135deg, #534AB7, #7F77DD)',
          borderRadius: 10, display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontSize: 18,
          boxShadow: '0 0 20px rgba(83,74,183,0.5)'
        }}>🏥</div>
        <span style={{ fontWeight: 600, fontSize: 16, color: textColor }}>MedDetect AI</span>
      </div>

      <div style={{ display: 'flex', gap: 4 }}>
        {links.map(link => (
          <button key={link.path}
            onClick={() => navigate(link.path)}
            onMouseEnter={() => setHovered(link.path)}
            onMouseLeave={() => setHovered(null)}
            style={{
              background: location.pathname === link.path ? 'rgba(83,74,183,0.25)' :
                hovered === link.path ? 'rgba(83,74,183,0.1)' : 'transparent',
              color: location.pathname === link.path ? '#7F77DD' : mutedColor,
              border: location.pathname === link.path ? '1px solid rgba(83,74,183,0.4)' : '1px solid transparent',
              padding: '8px 16px', borderRadius: 10, cursor: 'pointer',
              fontSize: 13, fontWeight: 500, transition: 'all 0.2s'
            }}>
            {link.label}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <button onClick={() => setDarkMode(d => !d)} style={{
          background: 'rgba(83,74,183,0.15)',
          border: '1px solid rgba(83,74,183,0.2)',
          borderRadius: 20, padding: '6px 14px', cursor: 'pointer',
          fontSize: 13, color: darkMode ? 'white' : '#534AB7'
        }}>
          {darkMode ? '☀️ Clair' : '🌙 Sombre'}
        </button>

        <div style={{
          width: 36, height: 36,
          background: 'linear-gradient(135deg, #534AB7, #7F77DD)',
          borderRadius: '50%', display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontWeight: 600, fontSize: 14,
          color: 'white', cursor: 'pointer',
          boxShadow: '0 0 15px rgba(83,74,183,0.4)'
        }} onClick={() => navigate('/profil')}>
          {user?.name?.[0]?.toUpperCase() || 'U'}
        </div>

        <button onClick={() => { logout(); navigate('/') }} style={{
          background: 'rgba(163,45,45,0.2)', color: '#ff6b6b',
          border: '1px solid rgba(163,45,45,0.3)',
          padding: '6px 14px', borderRadius: 8, cursor: 'pointer', fontSize: 12
        }}>
          Déconnexion
        </button>
      </div>
    </nav>
  )
}