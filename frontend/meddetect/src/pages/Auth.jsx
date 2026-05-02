import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import axios from 'axios'

const API = 'http://localhost:8000'
const STEPS = ['Identité', 'Médical', 'Peau', 'Terminé']

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export default function Auth() {
  const { setUser } = useApp()
  const navigate = useNavigate()
  const [tab, setTab] = useState('login')
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({})
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [loadingBtn, setLoadingBtn] = useState(false)

  const update = (key, val) => {
    setForm(f => ({ ...f, [key]: val }))
    setErrors(e => ({ ...e, [key]: '' }))
    setApiError('')
  }

  const validateLogin = () => {
    const errs = {}
    if (!form.email) errs.email = 'Email requis'
    else if (!isValidEmail(form.email)) errs.email = 'Email invalide (ex: nom@domaine.com)'
    if (!form.password) errs.password = 'Mot de passe requis'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const validateStep0 = () => {
    const errs = {}
    if (!form.prenom?.trim()) errs.prenom = 'Prénom requis'
    if (!form.email) errs.email = 'Email requis'
    else if (!isValidEmail(form.email)) errs.email = 'Email invalide (ex: nom@domaine.com)'
    if (!form.password || form.password.length < 6) errs.password = 'Minimum 6 caractères'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleLogin = async () => {
    if (!validateLogin()) return
    setLoadingBtn(true)
    try {
      const resp = await axios.post(`${API}/auth/login`, {
        email: form.email.toLowerCase(),
        password: form.password
      })
      setUser(resp.data.user, resp.data.token)
      navigate('/dashboard')
    } catch (e) {
      setApiError(e.response?.data?.detail || 'Erreur de connexion')
    }
    setLoadingBtn(false)
  }

  const handleRegister = async () => {
    setLoadingBtn(true)
    try {
      const resp = await axios.post(`${API}/auth/register`, {
        email: form.email.toLowerCase(),
        password: form.password,
        name: `${form.prenom || ''} ${form.nom || ''}`.trim(),
        age: form.age ? parseInt(form.age) : null,
        gender: form.sexe || null,
        skin_type: form.peau_type || null,
        poids: form.poids ? parseFloat(form.poids) : null,
        taille: form.taille ? parseFloat(form.taille) : null,
        antecedents: Array.isArray(form.antecedents) ? form.antecedents.join(', ') : (form.antecedents || null),
        allergies: form.allergies || null,
        medicaments: form.medicaments || null,
        exposition_soleil: form.exposition || null
      })
      setUser(resp.data.user, resp.data.token)
      navigate('/dashboard')
    } catch (e) {
      setApiError(e.response?.data?.detail || 'Erreur lors de l\'inscription')
      setStep(0)
    }
    setLoadingBtn(false)
  }

  const inputStyle = (key) => ({
    borderColor: errors[key] ? '#ff4444' : undefined
  })

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(ellipse at center, rgba(83,74,183,0.2) 0%, #0a0a1a 70%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
    }}>
      <div className="glass-card" style={{ width: '100%', maxWidth: 520, padding: 40 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 64, height: 64,
            background: 'linear-gradient(135deg, #534AB7, #7F77DD)',
            borderRadius: 18, display: 'flex', alignItems: 'center',
            justifyContent: 'center', margin: '0 auto 16px',
            fontSize: 28, boxShadow: '0 0 30px rgba(83,74,183,0.5)'
          }}>🏥</div>
          <h2 style={{ fontSize: 24, fontWeight: 600 }}>MedDetect AI</h2>
          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13, marginTop: 4 }}>
            Votre assistant dermatologique
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 32 }}>
          {['login', 'register'].map(t => (
            <button key={t} onClick={() => { setTab(t); setErrors({}); setApiError(''); setStep(0) }} style={{
              flex: 1, padding: '12px', borderRadius: 12, border: 'none', cursor: 'pointer',
              background: tab === t ? 'linear-gradient(135deg, #534AB7, #7F77DD)' : 'rgba(255,255,255,0.05)',
              color: 'white', fontWeight: 500, fontSize: 14,
              boxShadow: tab === t ? '0 0 20px rgba(83,74,183,0.4)' : 'none'
            }}>
              {t === 'login' ? 'Connexion' : 'Inscription'}
            </button>
          ))}
        </div>

        {apiError && (
          <div style={{
            background: 'rgba(163,45,45,0.2)', border: '1px solid rgba(163,45,45,0.4)',
            borderRadius: 8, padding: '10px 14px', marginBottom: 16,
            fontSize: 13, color: '#ff6b6b'
          }}>
            {apiError}
          </div>
        )}

        {tab === 'login' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <input
                placeholder="Email (ex: nom@domaine.com)"
                style={inputStyle('email')}
                onChange={e => update('email', e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleLogin()}
              />
              {errors.email && <p style={{ color: '#ff4444', fontSize: 11, marginTop: 4 }}>{errors.email}</p>}
            </div>
            <div>
              <input
                placeholder="Mot de passe"
                type="password"
                style={inputStyle('password')}
                onChange={e => update('password', e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleLogin()}
              />
              {errors.password && <p style={{ color: '#ff4444', fontSize: 11, marginTop: 4 }}>{errors.password}</p>}
            </div>
            <button
              className="btn-primary"
              style={{ padding: 14, marginTop: 8, opacity: loadingBtn ? 0.7 : 1 }}
              onClick={handleLogin}
              disabled={loadingBtn}
            >
              {loadingBtn ? 'Connexion...' : 'Se connecter'}
            </button>
          </div>
        ) : (
          <div>
            {/* Progress bar */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                {STEPS.map((s, i) => (
                  <span key={s} style={{
                    fontSize: 11,
                    color: i <= step ? '#7F77DD' : 'rgba(255,255,255,0.3)',
                    fontWeight: i === step ? 600 : 400
                  }}>{s}</span>
                ))}
              </div>
              <div style={{ height: 4, background: 'rgba(255,255,255,0.1)', borderRadius: 2, overflow: 'hidden' }}>
                <div style={{
                  height: '100%', borderRadius: 2,
                  background: 'linear-gradient(90deg, #534AB7, #7F77DD)',
                  width: `${((step + 1) / STEPS.length) * 100}%`,
                  transition: 'width 0.4s ease'
                }} />
              </div>
            </div>

            {step === 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <input placeholder="Prénom *" style={inputStyle('prenom')} onChange={e => update('prenom', e.target.value)} />
                    {errors.prenom && <p style={{ color: '#ff4444', fontSize: 11, marginTop: 3 }}>{errors.prenom}</p>}
                  </div>
                  <input placeholder="Nom" onChange={e => update('nom', e.target.value)} />
                  <input placeholder="Age" type="number" onChange={e => update('age', e.target.value)} />
                  <select onChange={e => update('sexe', e.target.value)}>
                    <option value="">Sexe</option>
                    <option>Male</option>
                    <option>Female</option>
                  </select>
                  <input placeholder="Poids (kg)" type="number" onChange={e => update('poids', e.target.value)} />
                  <input placeholder="Taille (cm)" type="number" onChange={e => update('taille', e.target.value)} />
                </div>
                <div>
                  <input
                    placeholder="Email * (ex: nom@domaine.com)"
                    style={inputStyle('email')}
                    onChange={e => update('email', e.target.value)}
                  />
                  {errors.email && <p style={{ color: '#ff4444', fontSize: 11, marginTop: 3 }}>{errors.email}</p>}
                </div>
                <div>
                  <input
                    placeholder="Mot de passe * (min. 6 caractères)"
                    type="password"
                    style={inputStyle('password')}
                    onChange={e => update('password', e.target.value)}
                  />
                  {errors.password && <p style={{ color: '#ff4444', fontSize: 11, marginTop: 3 }}>{errors.password}</p>}
                </div>
              </div>
            )}

            {step === 1 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13 }}>Antécédents médicaux</p>
                {['Eczema', 'Psoriasis', 'Acne chronique', 'Allergies cutanées', 'Diabète', 'Hypertension', 'Aucun'].map(a => (
                  <label key={a} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 14 }}>
                    <input type="checkbox" style={{ width: 'auto' }}
                      onChange={e => {
                        const prev = form.antecedents || []
                        update('antecedents', e.target.checked ? [...prev, a] : prev.filter(x => x !== a))
                      }} />
                    <span style={{ color: 'rgba(255,255,255,0.8)' }}>{a}</span>
                  </label>
                ))}
                <textarea placeholder="Médicaments actuels..." rows={2} style={{ resize: 'none' }}
                  onChange={e => update('medicaments', e.target.value)} />
              </div>
            )}

            {step === 2 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13 }}>Informations cutanées</p>
                <select onChange={e => update('peau_type', e.target.value)}>
                  <option value="">Type de peau</option>
                  <option value="Normal">Normale</option>
                  <option value="Dry">Sèche</option>
                  <option value="Oily">Grasse</option>
                  <option value="Sensitive">Sensible</option>
                </select>
                <select onChange={e => update('exposition', e.target.value)}>
                  <option value="">Exposition au soleil</option>
                  <option value="Faible">Faible</option>
                  <option value="Modérée">Modérée</option>
                  <option value="Forte">Forte</option>
                </select>
                <textarea placeholder="Allergies connues..." rows={2} style={{ resize: 'none' }}
                  onChange={e => update('allergies', e.target.value)} />
              </div>
            )}

            {step === 3 && (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <div style={{ fontSize: 48, marginBottom: 16 }}>🎉</div>
                <h3 style={{ marginBottom: 8 }}>Profil prêt !</h3>
                <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14 }}>
                  Bienvenue {form.prenom} ! Vos données sont sauvegardées.
                </p>
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
              {step > 0 && step < 3 && (
                <button className="btn-secondary" style={{ flex: 1, padding: 12 }}
                  onClick={() => setStep(s => s - 1)}>Retour</button>
              )}
              {step === 0 && (
                <button className="btn-primary" style={{ flex: 1, padding: 12 }}
                  onClick={() => { if (validateStep0()) setStep(1) }}>Suivant</button>
              )}
              {step === 1 && (
                <button className="btn-primary" style={{ flex: 1, padding: 12 }}
                  onClick={() => setStep(2)}>Suivant</button>
              )}
              {step === 2 && (
                <button className="btn-primary" style={{ flex: 1, padding: 12 }}
                  onClick={() => setStep(3)}>Créer mon profil</button>
              )}
              {step === 3 && (
                <button className="btn-primary" style={{ flex: 1, padding: 14, opacity: loadingBtn ? 0.7 : 1 }}
                  onClick={handleRegister} disabled={loadingBtn}>
                  {loadingBtn ? 'Création...' : 'Accéder à l\'app'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}