import { useState } from 'react'
import { useApp } from '../context/AppContext'
import axios from 'axios'

const API = 'http://localhost:8000'

function parseAntecedents(val) {
  if (!val) return []
  if (Array.isArray(val)) return val
  if (typeof val === 'string') return val.split(',').map(s => s.trim()).filter(Boolean)
  return []
}

export default function Profil() {
  const { user, setUser } = useApp()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({
    name: user?.name || '',
    age: user?.age || '',
    gender: user?.gender || '',
    skin_type: user?.skin_type || '',
    poids: user?.poids || '',
    taille: user?.taille || '',
    allergies: user?.allergies || '',
    medicaments: user?.medicaments || '',
    exposition_soleil: user?.exposition_soleil || '',
  })
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')

  const antecedents = parseAntecedents(user?.antecedents)

  const healthScore = Math.min(100,
    (user?.age ? 20 : 0) +
    (user?.skin_type ? 20 : 0) +
    (antecedents.length > 0 ? 20 : 0) +
    (user?.allergies ? 20 : 0) +
    (user?.medicaments ? 20 : 0)
  )

  const save = async () => {
    setSaving(true)
    try {
      await axios.put(`${API}/auth/update`, {
        name: form.name,
        age: form.age ? parseInt(form.age) : null,
        gender: form.gender,
        skin_type: form.skin_type,
        poids: form.poids ? parseFloat(form.poids) : null,
        taille: form.taille ? parseFloat(form.taille) : null,
        allergies: form.allergies,
        medicaments: form.medicaments,
        exposition_soleil: form.exposition_soleil,
      })
      setUser({ ...user, ...form })
      setEditing(false)
      setSaveMsg('Profil mis à jour !')
      setTimeout(() => setSaveMsg(''), 3000)
    } catch (e) {
      setSaveMsg('Erreur lors de la sauvegarde')
    }
    setSaving(false)
  }

  const infoRows = [
    ['Age', user?.age ? `${user.age} ans` : '—'],
    ['Sexe', user?.gender || '—'],
    ['Type de peau', user?.skin_type || '—'],
    ['Poids', user?.poids ? `${user.poids} kg` : '—'],
    ['Taille', user?.taille ? `${user.taille} cm` : '—'],
    ['Exposition soleil', user?.exposition_soleil || '—'],
  ]

  return (
    <div style={{ paddingTop: 80, minHeight: '100vh', padding: '80px 24px 24px' }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>

        <h1 style={{ fontSize: 28, fontWeight: 600, marginBottom: 32 }}>Mon profil médical</h1>

        {saveMsg && (
          <div style={{
            background: saveMsg.includes('Erreur') ? 'rgba(163,45,45,0.2)' : 'rgba(29,158,117,0.2)',
            border: `1px solid ${saveMsg.includes('Erreur') ? 'rgba(163,45,45,0.4)' : 'rgba(29,158,117,0.4)'}`,
            borderRadius: 8, padding: '10px 16px', marginBottom: 16,
            fontSize: 13, color: saveMsg.includes('Erreur') ? '#ff6b6b' : '#69db7c'
          }}>
            {saveMsg}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 20 }}>

          {/* Colonne gauche */}
          <div>
            <div className="glass-card" style={{ textAlign: 'center', padding: 32 }}>
              <div style={{
                width: 90, height: 90,
                background: 'linear-gradient(135deg, #534AB7, #7F77DD)',
                borderRadius: '50%', display: 'flex', alignItems: 'center',
                justifyContent: 'center', margin: '0 auto 16px',
                fontSize: 36, fontWeight: 700, color: 'white',
                boxShadow: '0 0 30px rgba(83,74,183,0.5)'
              }}>
                {user?.name?.[0]?.toUpperCase() || '?'}
              </div>
              <h2 style={{ fontSize: 18, marginBottom: 4 }}>{user?.name || 'Utilisateur'}</h2>
              <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13 }}>{user?.email}</p>

              <div style={{ marginTop: 20 }}>
                <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginBottom: 6 }}>
                  Score profil médical
                </p>
                <div style={{ fontSize: 32, fontWeight: 700, color: '#7F77DD' }}>{healthScore}%</div>
                <div style={{ height: 5, background: 'rgba(255,255,255,0.08)', borderRadius: 3, marginTop: 8, overflow: 'hidden' }}>
                  <div style={{
                    height: '100%', borderRadius: 3,
                    background: 'linear-gradient(90deg, #534AB7, #7F77DD)',
                    width: `${healthScore}%`, transition: 'width 1s ease'
                  }} />
                </div>
              </div>
            </div>

            <div className="glass-card" style={{ padding: 18 }}>
              <h3 style={{ fontSize: 13, marginBottom: 12, color: '#7F77DD' }}>Informations</h3>
              {infoRows.map(([k, v]) => (
                <div key={k} style={{
                  display: 'flex', justifyContent: 'space-between',
                  padding: '7px 0', borderBottom: '1px solid rgba(255,255,255,0.06)',
                  fontSize: 13
                }}>
                  <span style={{ color: 'rgba(255,255,255,0.5)' }}>{k}</span>
                  <span>{v}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Colonne droite */}
          <div>
            <div className="glass-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h3 style={{ fontSize: 15 }}>Profil médical complet</h3>
                <div style={{ display: 'flex', gap: 8 }}>
                  {editing && (
                    <button className="btn-secondary" style={{ padding: '7px 16px', fontSize: 13 }}
                      onClick={() => setEditing(false)}>
                      Annuler
                    </button>
                  )}
                  <button
                    className={editing ? 'btn-primary' : 'btn-secondary'}
                    style={{ padding: '7px 16px', fontSize: 13, opacity: saving ? 0.7 : 1 }}
                    onClick={() => editing ? save() : setEditing(true)}
                    disabled={saving}
                  >
                    {saving ? 'Sauvegarde...' : editing ? 'Sauvegarder' : 'Modifier'}
                  </button>
                </div>
              </div>

              {/* Nom */}
              <div style={{ marginBottom: 18 }}>
                <h4 style={{ fontSize: 12, color: '#7F77DD', marginBottom: 8 }}>Nom complet</h4>
                {editing
                  ? <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                  : <p style={{ fontSize: 14 }}>{user?.name || '—'}</p>
                }
              </div>

              {/* Infos de base en édition */}
              {editing && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 18 }}>
                  <div>
                    <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', display: 'block', marginBottom: 4 }}>Age</label>
                    <input type="number" value={form.age} onChange={e => setForm(f => ({ ...f, age: e.target.value }))} />
                  </div>
                  <div>
                    <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', display: 'block', marginBottom: 4 }}>Sexe</label>
                    <select value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value }))}>
                      <option value="">Sélectionner</option>
                      <option value="Male">Homme</option>
                      <option value="Female">Femme</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', display: 'block', marginBottom: 4 }}>Type de peau</label>
                    <select value={form.skin_type} onChange={e => setForm(f => ({ ...f, skin_type: e.target.value }))}>
                      <option value="">Sélectionner</option>
                      <option value="Normal">Normale</option>
                      <option value="Dry">Sèche</option>
                      <option value="Oily">Grasse</option>
                      <option value="Sensitive">Sensible</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', display: 'block', marginBottom: 4 }}>Exposition soleil</label>
                    <select value={form.exposition_soleil} onChange={e => setForm(f => ({ ...f, exposition_soleil: e.target.value }))}>
                      <option value="">Sélectionner</option>
                      <option value="Faible">Faible</option>
                      <option value="Modérée">Modérée</option>
                      <option value="Forte">Forte</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', display: 'block', marginBottom: 4 }}>Poids (kg)</label>
                    <input type="number" value={form.poids} onChange={e => setForm(f => ({ ...f, poids: e.target.value }))} />
                  </div>
                  <div>
                    <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', display: 'block', marginBottom: 4 }}>Taille (cm)</label>
                    <input type="number" value={form.taille} onChange={e => setForm(f => ({ ...f, taille: e.target.value }))} />
                  </div>
                </div>
              )}

              {/* Antécédents */}
              <div style={{ marginBottom: 18 }}>
                <h4 style={{ fontSize: 12, color: '#7F77DD', marginBottom: 8 }}>Antécédents médicaux</h4>
                {antecedents.length > 0 ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                    {antecedents.map(a => (
                      <span key={a} style={{
                        background: 'rgba(83,74,183,0.2)', color: '#CECBF6',
                        border: '1px solid rgba(83,74,183,0.3)',
                        padding: '4px 12px', borderRadius: 20, fontSize: 12
                      }}>{a}</span>
                    ))}
                  </div>
                ) : (
                  <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 13 }}>Aucun antécédent renseigné</p>
                )}
              </div>

              {/* Allergies */}
              <div style={{ marginBottom: 18 }}>
                <h4 style={{ fontSize: 12, color: '#7F77DD', marginBottom: 8 }}>Allergies</h4>
                {editing
                  ? <textarea value={form.allergies} rows={2} style={{ resize: 'none' }}
                    onChange={e => setForm(f => ({ ...f, allergies: e.target.value }))} />
                  : <p style={{ fontSize: 14, color: user?.allergies ? 'inherit' : 'rgba(255,255,255,0.3)' }}>
                    {user?.allergies || 'Aucune allergie renseignée'}
                  </p>
                }
              </div>

              {/* Médicaments */}
              <div>
                <h4 style={{ fontSize: 12, color: '#7F77DD', marginBottom: 8 }}>Médicaments actuels</h4>
                {editing
                  ? <textarea value={form.medicaments} rows={2} style={{ resize: 'none' }}
                    onChange={e => setForm(f => ({ ...f, medicaments: e.target.value }))} />
                  : <p style={{ fontSize: 14, color: user?.medicaments ? 'inherit' : 'rgba(255,255,255,0.3)' }}>
                    {user?.medicaments || 'Aucun médicament renseigné'}
                  </p>
                }
              </div>
            </div>

            {/* Timeline */}
            <div className="glass-card">
              <h3 style={{ fontSize: 15, marginBottom: 16 }}>Timeline médicale</h3>
              {[
                { date: 'Inscription', event: 'Compte créé', color: '#1D9E75' },
                { date: 'Profil', event: 'Informations médicales renseignées', color: '#534AB7' },
              ].map((item, i) => (
                <div key={i} style={{ display: 'flex', gap: 14, marginBottom: 14 }}>
                  <div style={{
                    width: 10, height: 10, borderRadius: '50%',
                    background: item.color, marginTop: 4, flexShrink: 0,
                    boxShadow: `0 0 8px ${item.color}`
                  }} />
                  <div>
                    <p style={{ fontSize: 13, marginBottom: 2 }}>{item.event}</p>
                    <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>{item.date}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}