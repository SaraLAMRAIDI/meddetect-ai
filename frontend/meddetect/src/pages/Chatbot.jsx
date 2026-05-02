import { useState, useRef, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import axios from 'axios'

const API = 'http://localhost:8000'

export default function Chatbot() {
  const { result, user } = useApp()
  const [messages, setMessages] = useState([{
    role: 'assistant',
    content: result
      ? `Bonjour ${user?.name || ''}! J'ai analysé votre diagnostic : **${result.disease}** (${result.confidence}% confiance, risque ${result.risk_level}). Comment puis-je vous aider ?`
      : `Bonjour ${user?.name || ''}! Je suis votre assistant dermatologique IA. Posez-moi vos questions sur votre peau.`
  }])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [mode, setMode] = useState('patient')
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async () => {
    if (!input.trim()) return
    const userMsg = { role: 'user', content: input }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const context = result
        ? `Contexte patient: diagnostic ${result.disease}, confiance ${result.confidence}%, risque ${result.risk_level}. Mode: ${mode}.`
        : `Mode: ${mode}.`

      const resp = await axios.post(`${API}/chat`, {
        message: input,
        context,
        mode,
        history: messages.slice(-6)
      })

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: resp.data.response || 'Désolé, je ne peux pas répondre maintenant.'
      }])
    } catch {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: mode === 'patient'
          ? `Pour votre question sur "${input}", je vous recommande de consulter un dermatologue. N'oubliez pas de surveiller l'évolution de vos symptômes.`
          : `Analyse clinique : concernant "${input}", les données disponibles indiquent une évaluation dermatologique approfondie recommandée.`
      }])
    }
    setLoading(false)
  }

  const suggestions = result ? [
    `Qu'est-ce que ${result.disease} ?`,
    'Comment traiter cette maladie ?',
    'Quand consulter un médecin ?',
    'Est-ce contagieux ?'
  ] : [
    'Quels sont les symptômes de l\'eczema ?',
    'Comment protéger ma peau du soleil ?',
    'Qu\'est-ce que le mélanome ?'
  ]

  return (
    <div style={{ paddingTop: 80, minHeight: '100vh', padding: '80px 24px 24px', display: 'flex', flexDirection: 'column' }}>
      <div style={{ maxWidth: 800, margin: '0 auto', width: '100%', flex: 1, display: 'flex', flexDirection: 'column' }}>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h1 style={{ fontSize: 24, fontWeight: 600 }}>Assistant Dermatologique IA</h1>
          <div style={{ display: 'flex', gap: 8 }}>
            {['patient', 'medecin'].map(m => (
              <button
                key={m}
                onClick={() => setMode(m)}
                style={{
                  padding: '8px 16px',
                  borderRadius: 10,
                  cursor: 'pointer',
                  background: mode === m ? 'rgba(83,74,183,0.4)' : 'var(--card-bg)',
                  color: mode === m ? '#7F77DD' : 'var(--text3)',
                  border: `1px solid ${mode === m ? 'rgba(83,74,183,0.5)' : 'var(--border)'}`,
                  fontSize: 12,
                  fontWeight: 500,
                  transition: 'all 0.2s'
                }}
              >
                Mode {m === 'patient' ? 'Patient' : 'Médecin'}
              </button>
            ))}
          </div>
        </div>

        {/* Messages */}
        <div className="glass-card" style={{
          flex: 1,
          minHeight: 400,
          maxHeight: 500,
          overflow: 'auto',
          padding: 20,
          marginBottom: 16
        }}>
          {messages.map((msg, i) => (
            <div key={i} style={{
              display: 'flex',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
              marginBottom: 16
            }}>
              {msg.role === 'assistant' && (
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #534AB7, #7F77DD)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 14,
                  marginRight: 10,
                  flexShrink: 0
                }}>🏥</div>
              )}
              <div style={{
                maxWidth: '70%',
                padding: '12px 16px',
                borderRadius: 16,
                background: msg.role === 'user'
                  ? 'linear-gradient(135deg, #534AB7, #7F77DD)'
                  : 'var(--card-bg)',
                border: msg.role === 'assistant' ? '1px solid var(--border)' : 'none',
                fontSize: 14,
                lineHeight: 1.6,
                color: 'var(--text)',
                borderBottomRightRadius: msg.role === 'user' ? 4 : 16,
                borderBottomLeftRadius: msg.role === 'assistant' ? 4 : 16,
              }}>
                {msg.content}
              </div>
            </div>
          ))}

          {loading && (
            <div style={{ display: 'flex', gap: 4, padding: '12px 16px' }}>
              {[0, 1, 2].map(i => (
                <div key={i} style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: '#7F77DD',
                  animation: `float 0.6s ease-in-out infinite`,
                  animationDelay: `${i * 0.2}s`
                }} />
              ))}
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Suggestions */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          {suggestions.map(s => (
            <button
              key={s}
              onClick={() => setInput(s)}
              style={{
                background: 'rgba(83,74,183,0.1)',
                color: '#7F77DD',
                border: '1px solid rgba(83,74,183,0.2)',
                padding: '6px 12px',
                borderRadius: 20,
                cursor: 'pointer',
                fontSize: 12,
                transition: 'all 0.2s'
              }}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Input */}
        <div style={{ display: 'flex', gap: 10 }}>
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && send()}
            placeholder="Posez votre question..."
            style={{ flex: 1, color: 'var(--text)' }}
          />
          <button
            className="btn-primary"
            onClick={send}
            disabled={loading || !input.trim()}
            style={{ padding: '12px 24px', flexShrink: 0 }}
          >
            Envoyer
          </button>
        </div>
      </div>
    </div>
  )
}