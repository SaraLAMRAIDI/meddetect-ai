import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppProvider, useApp } from './context/AppContext'
import Navbar from './components/Navbar'
import Landing from './pages/Landing'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import Analyse from './pages/Analyse'
import Resultat from './pages/Resultat'
import Profil from './pages/Profil'
import Calendrier from './pages/Calendrier'
import Historique from './pages/Historique'
import Chatbot from './pages/Chatbot'
import './index.css'

function AppRoutes() {
  const { user, loading } = useApp()

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center',
        justifyContent: 'center', background: '#0a0a1a'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 16, animation: 'float 1s ease-in-out infinite' }}>🏥</div>
          <p style={{ color: '#7F77DD' }}>Chargement...</p>
        </div>
      </div>
    )
  }

  return (
    <>
      {user && <Navbar />}
      <Routes>
        <Route path="/" element={user ? <Navigate to="/dashboard" /> : <Landing />} />
        <Route path="/auth" element={user ? <Navigate to="/dashboard" /> : <Auth />} />
        <Route path="/dashboard" element={user ? <Dashboard /> : <Navigate to="/auth" />} />
        <Route path="/analyse" element={user ? <Analyse /> : <Navigate to="/auth" />} />
        <Route path="/resultat" element={user ? <Resultat /> : <Navigate to="/auth" />} />
        <Route path="/profil" element={user ? <Profil /> : <Navigate to="/auth" />} />
        <Route path="/calendrier" element={user ? <Calendrier /> : <Navigate to="/auth" />} />
        <Route path="/historique" element={user ? <Historique /> : <Navigate to="/auth" />} />
        <Route path="/chatbot" element={user ? <Chatbot /> : <Navigate to="/auth" />} />
      </Routes>
    </>
  )
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProvider>
  )
}