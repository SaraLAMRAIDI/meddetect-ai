import { createContext, useContext, useState, useEffect } from 'react'
import axios from 'axios'

const AppContext = createContext()
const API = 'http://localhost:8000'

export function AppProvider({ children }) {
  const [user, setUserState] = useState(null)
  const [token, setTokenState] = useState(null)
  const [result, setResult] = useState(null)
  const [selectedZone, setSelectedZone] = useState(null)
  const [zoneRisks, setZoneRisks] = useState({})
  const [darkMode, setDarkMode] = useState(true)
  const [loading, setLoading] = useState(true)

  // Au démarrage, vérifie si un token est sauvegardé
  useEffect(() => {
    const savedToken = localStorage.getItem('meddetect_token')
    if (savedToken) {
      axios.get(`${API}/auth/me`, {
        headers: { Authorization: `Bearer ${savedToken}` }
      }).then(r => {
        setUserState(r.data)
        setTokenState(savedToken)
        axios.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`
      }).catch(() => {
        localStorage.removeItem('meddetect_token')
      }).finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  const setUser = (userData, newToken) => {
    setUserState(userData)
    if (newToken) {
      setTokenState(newToken)
      localStorage.setItem('meddetect_token', newToken)
      axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`
    }
  }

  const logout = () => {
    setUserState(null)
    setTokenState(null)
    localStorage.removeItem('meddetect_token')
    delete axios.defaults.headers.common['Authorization']
  }

  return (
    <AppContext.Provider value={{
      user, setUser, logout, token,
      result, setResult,
      selectedZone, setSelectedZone,
      zoneRisks, setZoneRisks,
      darkMode, setDarkMode,
      loading
    }}>
      <div className={darkMode ? 'theme-dark' : 'theme-light'}>
        {children}
      </div>
    </AppContext.Provider>
  )
}

export const useApp = () => useContext(AppContext)