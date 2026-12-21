import React, { useState, useRef, useEffect } from 'react';
import './Chatbot.css';

const Chatbot = () => {
  const [messages, setMessages] = useState([
    {
      type: 'bot',
      text: 'Bonjour ! Je suis votre assistant médical IA. Comment puis-je vous aider ? 😊',
      timestamp: new Date().toISOString()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    const userMessage = inputMessage.trim();
    
    // Ajouter le message utilisateur
    setMessages(prev => [...prev, {
      type: 'user',
      text: userMessage,
      timestamp: new Date().toISOString()
    }]);
    
    setInputMessage('');
    setIsLoading(true);

    try {
      // Appel API
      const response = await fetch('http://localhost:8000/chatbot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMessage,
          user_id: 'demo_user'
        })
      });

      const data = await response.json();

      // Ajouter la réponse du bot
      setMessages(prev => [...prev, {
        type: 'bot',
        text: data.response,
        timestamp: data.timestamp
      }]);
    } catch (error) {
      console.error('Erreur:', error);
      setMessages(prev => [...prev, {
        type: 'bot',
        text: 'Désolé, je rencontre un problème technique. Veuillez réessayer.',
        timestamp: new Date().toISOString()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const quickActions = [
    { icon: '🔍', text: 'Analyser mes symptômes' },
    { icon: '💊', text: 'Traitements' },
    { icon: '🆘', text: 'Quand consulter ?' },
    { icon: 'ℹ️', text: 'Aide' }
  ];

  const handleQuickAction = (action) => {
    setInputMessage(action);
  };

  return (
    <div className="chatbot-container">
      {/* Header */}
      <div className="chatbot-header">
        <div className="chatbot-avatar">
          <span>🤖</span>
        </div>
        <div className="chatbot-header-info">
          <h2>Assistant Médical IA</h2>
          <p className="online-status">🟢 En ligne</p>
        </div>
      </div>

      {/* Messages */}
      <div className="chatbot-messages">
        {messages.map((msg, index) => (
          <div key={index} className={`message-wrapper ${msg.type}`}>
            <div className={`message ${msg.type}`}>
              <div className="message-bubble">
                {msg.type === 'bot' && <span className="bot-icon">🤖</span>}
                <p>{msg.text}</p>
              </div>
              <span className="message-time">
                {new Date(msg.timestamp).toLocaleTimeString('fr-FR', { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </span>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="message-wrapper bot">
            <div className="message bot">
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Actions */}
      <div className="quick-actions">
        {quickActions.map((action, index) => (
          <button
            key={index}
            className="quick-action-btn"
            onClick={() => handleQuickAction(action.icon + ' ' + action.text)}
          >
            <span>{action.icon}</span>
            <span>{action.text}</span>
          </button>
        ))}
      </div>

      {/* Input */}
      <form className="chatbot-input" onSubmit={handleSend}>
        <input
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder="Décrivez vos symptômes ou posez une question..."
          disabled={isLoading}
        />
        <button type="submit" disabled={isLoading || !inputMessage.trim()}>
          {isLoading ? '⏳' : '➤'}
        </button>
      </form>
    </div>
  );
};

export default Chatbot;