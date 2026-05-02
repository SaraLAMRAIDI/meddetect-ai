import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import RiskRing from '../components/RiskRing'
import axios from 'axios'

const API = 'http://localhost:8000'

export default function Resultat() {
  const { result, setResult } = useApp()
  const navigate = useNavigate()

  if (!result) {
    return (
      <div style={{ paddingTop: 100, textAlign: 'center' }}>
        <p>Pas de résultat disponible</p>
        <button className="btn-primary" style={{ marginTop: 16 }}
          onClick={() => navigate('/analyse')}>
          Lancer une analyse
        </button>
      </div>
    )
  }

const handlePDF = async () => {
  try {
    const pdfData = {
      disease: result.disease,
      confidence: result.confidence,
      risk_level: result.risk_level,
      recommendations: result.recommendations || [],
      zone: result.zone || 'Non spécifiée',
      mode: 'analyse'
    }
    const resp = await axios.post(`${API}/generate_pdf`, pdfData, {
      responseType: 'blob',
      headers: { 'Content-Type': 'application/json' }
    })
    const url = URL.createObjectURL(new Blob([resp.data], { type: 'application/pdf' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'rapport_meddetect.pdf'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  } catch (e) {
    console.error('Erreur PDF:', e)
    alert('Erreur lors de la génération du PDF. Vérifiez que l\'API tourne.')
  }
}
  return (
    <div style={{ paddingTop: 80, minHeight: '100vh', padding: '80px 24px 24px' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>

        <div style={{ marginBottom: 32, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ fontSize: 28, fontWeight: 600 }}>Résultat de l'analyse</h1>
          <button className="btn-secondary" onClick={() => navigate('/analyse')}>
            Nouvelle analyse
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20, marginBottom: 20 }}>

          {/* Risk Ring */}
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <RiskRing
              confidence={result.confidence || 0}
              disease={result.disease || ''}
              riskLevel={result.risk_level || ''}
            />
          </div>

          {/* Recommandations */}
          <div className="glass-card">
            <h3 style={{ fontSize: 15, marginBottom: 16, color: '#7F77DD' }}>Recommandations</h3>
            {(result.recommendations || []).map((rec, i) => (
              <div key={i} style={{
                padding: '10px 14px', marginBottom: 8,
                background: 'rgba(83,74,183,0.1)',
                borderLeft: '3px solid #534AB7',
                borderRadius: '0 10px 10px 0',
                fontSize: 13, color: 'rgba(255,255,255,0.8)'
              }}>
                {rec}
              </div>
            ))}
          </div>

          {/* Top 3 */}
          <div className="glass-card">
            <h3 style={{ fontSize: 15, marginBottom: 16, color: '#7F77DD' }}>Autres diagnostics</h3>
            {(result.top3 || []).map((item, i) => (
              <div key={i} style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: 13 }}>
                  <span style={{ fontWeight: i === 0 ? 600 : 400 }}>{item.disease}</span>
                  <span style={{ color: '#7F77DD' }}>{item.confidence}%</span>
                </div>
                <div style={{ height: 6, background: 'rgba(255,255,255,0.08)', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{
                    height: '100%', borderRadius: 3,
                    background: i === 0
                      ? 'linear-gradient(90deg, #534AB7, #7F77DD)'
                      : 'rgba(127,119,221,0.4)',
                    width: `${item.confidence}%`,
                    transition: 'width 1s ease',
                    boxShadow: i === 0 ? '0 0 10px rgba(83,74,183,0.5)' : 'none'
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn-primary" style={{ flex: 1, padding: 14 }} onClick={handlePDF}>
            Générer rapport PDF
          </button>
          <button className="btn-secondary" style={{ flex: 1, padding: 14 }}
            onClick={() => {
              const text = `Diagnostic MedDetect AI: ${result.disease} (${result.confidence}% confiance, Risque ${result.risk_level})`
              navigator.clipboard.writeText(text)
              alert('Rapport copié !')
            }}>
            Partager le rapport
          </button>
          <button
            style={{
              flex: 1, padding: 14, background: 'rgba(29,158,117,0.2)',
              color: '#69db7c', border: '1px solid rgba(29,158,117,0.3)',
              borderRadius: 12, cursor: 'pointer', fontSize: 14
            }}
            onClick={() => navigate('/chatbot')}
          >
            Demander à l'IA
          </button>
        </div>
      </div>
    </div>
  )
}