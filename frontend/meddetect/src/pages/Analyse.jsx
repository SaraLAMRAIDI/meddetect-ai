import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDropzone } from 'react-dropzone'
import axios from 'axios'
import { useApp } from '../context/AppContext'
import BodyMap from '../components/BodyMap'

const API = 'http://localhost:8000'

const SYMPTOMS = [
  { key: 'Itching', label: 'Démangeaison' },
  { key: 'Redness', label: 'Rougeur' },
  { key: 'Rash', label: 'Éruption cutanée' },
  { key: 'Pain', label: 'Douleur' },
  { key: 'Scaling', label: 'Desquamation' },
  { key: 'Pus', label: 'Pus / Suppuration' },
  { key: 'Fever', label: 'Fièvre' },
  { key: 'Dry_Skin', label: 'Peau sèche' },
  { key: 'Swelling', label: 'Gonflement' },
  { key: 'Blisters', label: 'Cloques / Vésicules' },
  { key: 'Burning', label: 'Sensation de brûlure' },
  { key: 'Hair_Loss', label: 'Chute de cheveux' },
  { key: 'Pigment_Change', label: 'Changement de pigmentation' },
  { key: 'Nail_Change', label: 'Changement des ongles' },
]

const LOADING_STEPS = [
  'Traitement des données...',
  'Analyse IA...',
  'Calcul du risque...',
  'Génération du rapport...'
]

export default function Analyse() {
  const { user, setResult } = useApp()
  const navigate = useNavigate()

  const [mode, setMode] = useState('symptoms')
  const [selectedSymptoms, setSelectedSymptoms] = useState([])
  const [customSymptom, setCustomSymptom] = useState('')
  const [uploadedFile, setUploadedFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [loadingStep, setLoadingStep] = useState(0)
  const [zoneName, setZoneName] = useState('Face')
  const [durationDays, setDurationDays] = useState(7)
  const [severity, setSeverity] = useState('Moderate')
  const [familyHistory, setFamilyHistory] = useState('No')
  const [error, setError] = useState('')

  const onDrop = useCallback(files => {
    const file = files[0]
    if (file) {
      setUploadedFile(file)
      setPreview(URL.createObjectURL(file))
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'image/*': [] }, maxFiles: 1
  })

  const toggleSymptom = (key) => {
    setSelectedSymptoms(prev =>
      prev.includes(key) ? prev.filter(x => x !== key) : [...prev, key]
    )
  }
   // Ajoute cet état en plus des autres
  const [customSymptoms, setCustomSymptoms] = useState([]) // symptômes libres ajoutés

  const addCustomSymptom = () => {
    const trimmed = customSymptom.trim()
    if (!trimmed) return

     // Essayer de matcher avec un symptôme existant
    const matched = SYMPTOMS.find(s =>
      s.label.toLowerCase().includes(trimmed.toLowerCase()) ||
      trimmed.toLowerCase().includes(s.key.toLowerCase().replace('_', ' '))
    )

    if (matched) {
      // Si match trouvé → ajouter aux symptômes sélectionnés classiques
        if (!selectedSymptoms.includes(matched.key)) {
           setSelectedSymptoms(prev => [...prev, matched.key])
        }
    } else {
    // Sinon → ajouter à la liste des symptômes libres
      if (!customSymptoms.includes(trimmed)) {
         setCustomSymptoms(prev => [...prev, trimmed])
      }
   }
   setCustomSymptom('')
 }

  const removeCustomSymptom = (s) => {
    setCustomSymptoms(prev => prev.filter(x => x !== s))
  }

  const handleAnalyse = async () => {
    if (mode === 'symptoms' && selectedSymptoms.length === 0 && !customSymptom.trim()) {
      setError('Sélectionnez au moins un symptôme')
      return
    }
    if (mode === 'image' && !uploadedFile) {
      setError('Veuillez uploader une photo')
      return
    }
    setError('')
    setLoading(true)

    // Animation loading
    for (let i = 0; i < LOADING_STEPS.length; i++) {
      setLoadingStep(i)
      await new Promise(r => setTimeout(r, 600))
    }

    try {
      let result
      if (mode === 'symptoms' || mode === 'combined') {
        const payload = {
          symptoms: selectedSymptoms,
          custom_symptom: customSymptoms.join(', ') || null,
          zone: zoneName,
          age: user?.age || 30,
          gender: user?.gender || 'Female',
          skin_type: user?.skin_type || 'Normal',
          duration_days: durationDays,
          severity: severity,
          family_history: familyHistory,
          user_id: user?.email || 'anonymous'
        }
        const resp = await axios.post(`${API}/predict_symptoms`, payload)
        // On conserve la requête pour pouvoir demander l'explication SHAP (page Résultat)
        result = { ...resp.data, _request: payload }
      }

      if (mode === 'image' && uploadedFile) {
        const formData = new FormData()
        formData.append('file', uploadedFile)
        const resp = await axios.post(`${API}/predict_image?zone=${zoneName}`, formData)
        result = resp.data
      }

      if (result) {
        setResult(result)
        navigate('/resultat')
      }
    } catch (e) {
      setError('Erreur API — vérifiez que le serveur tourne sur le port 8000')
      console.error(e)
    }
    setLoading(false)
  }

  // Filtrer les symptômes non encore sélectionnés
  const availableSymptoms = SYMPTOMS.filter(s => !selectedSymptoms.includes(s.key))

  return (
    <div style={{ paddingTop: 80, minHeight: '100vh', padding: '80px 24px 24px' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>

        <div style={{ marginBottom: 32 }}>
          <h1 style={{ fontSize: 28, fontWeight: 600, marginBottom: 8 }}>Analyse Dermatologique</h1>
          <p style={{ color: 'rgba(255,255,255,0.5)' }}>
            Sélectionnez la zone du corps, choisissez votre mode d'analyse
          </p>
        </div>

        {/* Loading overlay */}
        {loading && (
          <div style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            background: 'rgba(10,10,26,0.97)',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: 20
          }}>
            <div style={{ fontSize: 56, animation: 'float 1s ease-in-out infinite' }}>🔬</div>
            <h2 style={{ fontSize: 22, color: 'white' }}>Analyse en cours...</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
              {LOADING_STEPS.map((step, i) => (
                <div key={step} style={{
                  display: 'flex', alignItems: 'center', gap: 12, fontSize: 14,
                  color: i <= loadingStep ? '#7F77DD' : 'rgba(255,255,255,0.3)',
                  transition: 'color 0.3s'
                }}>
                  <span style={{ fontSize: 16, width: 20, textAlign: 'center' }}>
                    {i < loadingStep ? '✓' : i === loadingStep ? '⟳' : '○'}
                  </span>
                  {step}
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 20 }}>

          {/* Body Map */}
          <div className="glass-card" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 14, marginBottom: 16, color: 'rgba(255,255,255,0.6)' }}>Zone du corps</h3>
            <BodyMap onZoneSelect={z => setZoneName(z.label)} />
            {zoneName && (
              <div style={{
                marginTop: 12, padding: '8px 12px',
                background: 'rgba(83,74,183,0.2)', borderRadius: 8,
                fontSize: 12, color: '#7F77DD',
                border: '1px solid rgba(83,74,183,0.3)'
              }}>
                Zone sélectionnée : <strong>{zoneName}</strong>
              </div>
            )}
          </div>

          {/* Main */}
          <div>
            {/* Mode selector */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
              {[
                { key: 'symptoms', label: 'Symptômes', icon: '📋' },
                { key: 'image', label: 'Photo (CNN)', icon: '📷' },
                { key: 'combined', label: 'Combiné', icon: '🔬' }
              ].map(m => (
                <button key={m.key} onClick={() => { setMode(m.key); setError('') }} style={{
                  flex: 1, padding: '12px 16px',
                  background: mode === m.key
                    ? 'linear-gradient(135deg, rgba(83,74,183,0.4), rgba(127,119,221,0.3))'
                    : 'rgba(255,255,255,0.03)',
                  border: `1px solid ${mode === m.key ? 'rgba(83,74,183,0.5)' : 'rgba(255,255,255,0.08)'}`,
                  borderRadius: 12, cursor: 'pointer', color: 'white',
                  fontSize: 13, fontWeight: mode === m.key ? 600 : 400,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  transition: 'all 0.2s',
                  boxShadow: mode === m.key ? '0 0 20px rgba(83,74,183,0.2)' : 'none'
                }}>
                  <span>{m.icon}</span> {m.label}
                </button>
              ))}
            </div>

            {/* Symptômes */}
            {(mode === 'symptoms' || mode === 'combined') && (
              <div className="glass-card" style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <h3 style={{ fontSize: 15 }}>Sélectionnez vos symptômes</h3>
                  {selectedSymptoms.length > 0 && (
                    <span style={{
                      fontSize: 12, color: '#7F77DD',
                      background: 'rgba(83,74,183,0.2)',
                      padding: '3px 10px', borderRadius: 20
                    }}>
                      {selectedSymptoms.length} sélectionné(s)
                    </span>
                  )}
                </div>

                {/* Symptômes sélectionnés */}
                {selectedSymptoms.length > 0 && (
                  <div style={{ marginBottom: 14 }}>
                    <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginBottom: 8 }}>
                      Sélectionnés :
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {selectedSymptoms.map(key => {
                        const s = SYMPTOMS.find(x => x.key === key)
                        return (
                          <span key={key} onClick={() => toggleSymptom(key)} style={{
                            display: 'inline-flex', alignItems: 'center', gap: 6,
                            padding: '5px 12px', borderRadius: 20, fontSize: 12,
                            background: 'rgba(83,74,183,0.35)',
                            border: '1px solid rgba(83,74,183,0.6)',
                            color: '#CECBF6', cursor: 'pointer'
                          }}>
                            ✓ {s?.label || key}
                            <span style={{ opacity: 0.6, fontSize: 10 }}>✕</span>
                          </span>
                        )
                      })}
                    </div>
                  </div>
                )}
                {/* Symptômes libres ajoutés */}
                {customSymptoms.length > 0 && (
                  <div style={{ marginBottom: 10 }}>
                    <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginBottom: 6 }}>
                        Symptômes personnalisés :
                    </p>
                   <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {customSymptoms.map(s => (
                        <span key={s} onClick={() => removeCustomSymptom(s)} style={{
                          display: 'inline-flex', alignItems: 'center', gap: 6,
                          padding: '5px 12px', borderRadius: 20, fontSize: 12,
                          background: 'rgba(29,158,117,0.2)',
                          border: '1px solid rgba(29,158,117,0.4)',
                          color: '#9FE1CB', cursor: 'pointer'
                         }}>
                           ✓ {s} <span style={{ opacity: 0.6, fontSize: 10 }}>✕</span>
                           </span>
                        ))}
                    </div>
                 </div>
                )} 
                
                {/* Liste disponible */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
                  {availableSymptoms.map(s => (
                    <span key={s.key} onClick={() => toggleSymptom(s.key)} className="symptom-chip">
                      {s.label}
                    </span>
                  ))}
                </div>

                {/* Champ symptôme libre */}
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 14 }}>
                  <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', marginBottom: 8 }}>
                    Ajouter un symptôme personnalisé :
                  </p>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      placeholder="Ex: démangeaison, rougeur, brûlure..."
                      value={customSymptom}
                      onChange={e => setCustomSymptom(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && addCustomSymptom()}
                      style={{ flex: 1 }}
                    />
                    <button
                      onClick={addCustomSymptom}
                      style={{
                        background: 'rgba(83,74,183,0.3)',
                        border: '1px solid rgba(83,74,183,0.4)',
                        borderRadius: 10, padding: '0 16px',
                        color: '#7F77DD', cursor: 'pointer', fontSize: 13,
                        whiteSpace: 'nowrap'
                      }}>
                      + Ajouter
                    </button>
                  </div>
                  <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginTop: 6 }}>
                    Appuyez sur Entrée ou cliquez Ajouter — le symptôme sera analysé
                  </p>
                </div>
              </div>
            )}

            {/* Upload image */}
            {(mode === 'image' || mode === 'combined') && (
              <div className="glass-card" style={{ marginBottom: 16 }}>
                <h3 style={{ fontSize: 15, marginBottom: 12 }}>Photo de la zone : {zoneName}</h3>
                <div style={{
                  fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 14,
                  background: 'rgba(83,74,183,0.1)', padding: '8px 12px',
                  borderRadius: 8, border: '1px solid rgba(83,74,183,0.2)'
                }}>
                  Distance 15–30 cm · Bonne lumière naturelle · Lésion centrée · Pas de filtre
                </div>

                <div {...getRootProps()} style={{
                  border: `2px dashed ${isDragActive ? '#7F77DD' : 'rgba(255,255,255,0.1)'}`,
                  borderRadius: 16, padding: preview ? 12 : 32,
                  textAlign: 'center', cursor: 'pointer',
                  background: isDragActive ? 'rgba(83,74,183,0.1)' : 'rgba(255,255,255,0.02)',
                  transition: 'all 0.3s'
                }}>
                  <input {...getInputProps()} />
                  {preview ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <img src={preview} alt="preview" style={{
                        height: 120, width: 120, borderRadius: 10,
                        objectFit: 'cover', border: '2px solid rgba(83,74,183,0.4)'
                      }} />
                      <div style={{ textAlign: 'left' }}>
                        <p style={{ fontSize: 13, color: '#7F77DD', fontWeight: 500 }}>Photo chargée ✓</p>
                        <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 4 }}>
                          Cliquez pour changer
                        </p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div style={{ fontSize: 36, marginBottom: 10 }}>📷</div>
                      <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14 }}>
                        {isDragActive ? 'Déposez ici...' : 'Glissez une photo ou cliquez pour sélectionner'}
                      </p>
                      <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12, marginTop: 6 }}>
                        JPG, PNG — max 10 MB
                      </p>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Infos complémentaires */}
            {(mode === 'symptoms' || mode === 'combined') && (
              <div className="glass-card" style={{ marginBottom: 16 }}>
                <h3 style={{ fontSize: 14, marginBottom: 14 }}>Informations complémentaires</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', display: 'block', marginBottom: 5 }}>
                      Durée (jours)
                    </label>
                    <input type="number" value={durationDays} min="1" max="365"
                      onChange={e => setDurationDays(parseInt(e.target.value) || 1)} />
                  </div>
                  <div>
                    <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', display: 'block', marginBottom: 5 }}>
                      Sévérité
                    </label>
                    <select value={severity} onChange={e => setSeverity(e.target.value)}>
                      <option value="Mild">Légère</option>
                      <option value="Moderate">Modérée</option>
                      <option value="Severe">Sévère</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', display: 'block', marginBottom: 5 }}>
                      Antécédents familiaux
                    </label>
                    <select value={familyHistory} onChange={e => setFamilyHistory(e.target.value)}>
                      <option value="No">Non</option>
                      <option value="Yes">Oui</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Message d'erreur */}
            {error && (
              <div style={{
                background: 'rgba(163,45,45,0.2)', border: '1px solid rgba(163,45,45,0.4)',
                borderRadius: 10, padding: '10px 14px', marginBottom: 14,
                fontSize: 13, color: '#ff6b6b'
              }}>
                {error}
              </div>
            )}

            {/* Bouton analyser */}
            <button
              className="btn-primary"
              style={{ width: '100%', padding: 16, fontSize: 15 }}
              onClick={handleAnalyse}
              disabled={loading}
            >
              {loading ? 'Analyse en cours...' : 'Analyser avec l\'IA'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}