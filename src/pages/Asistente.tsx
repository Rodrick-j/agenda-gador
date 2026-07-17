import React, { useState, useCallback } from 'react';
import { Send } from 'lucide-react';
import TopBar from '../components/TopBar';
import { useAI } from '../hooks/useAI';
import { useVoiceAction } from '../hooks/useVoiceCommands';

const SUGGESTIONS = [
  '¿Cómo organizo mejor mi agenda?',
  'Resumen de funciones del sistema',
  '¿Cómo exporto la agenda en PDF?',
  '¿Cómo funciona el control por voz?',
  'Ayuda para gestionar documentos',
];

interface Message {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const Asistente: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 0,
      role: 'assistant',
      content: '¡Hola! Soy el **Asistente de IA** del SIGOB. Estoy aquí para ayudarle a gestionar la agenda de la Secretaría Superior.\n\nPuede preguntarme sobre el sistema, pedirme consejos de organización o consultarme cualquier cosa relacionada con la Gobernación.',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const { isLoading, askAI } = useAI();
  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  // ── Comandos de Voz ─────────────────────────────────
  // Enfocar el campo de texto del asistente
  useVoiceAction('focus-ai-input', useCallback(() => {
    setTimeout(() => document.getElementById('input-ai-message')?.focus(), 100);
  }, []));

  // Enviar una consulta por voz directamente a la IA
  useVoiceAction('search', useCallback((query?: string) => {
    if (query) {
      setInput(query);
      setTimeout(() => {
        sendMessage(query);
      }, 300);
    }
  }, []));

  const scrollToBottom = () => {
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  };

  const sendMessage = async (text?: string) => {
    const q = text || input.trim();
    if (!q || isLoading) return;
    setInput('');

    const userMsg: Message = { id: Date.now(), role: 'user', content: q, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    scrollToBottom();

    const reply = await askAI(q);
    const assistantMsg: Message = { id: Date.now() + 1, role: 'assistant', content: reply, timestamp: new Date() };
    setMessages(prev => [...prev, assistantMsg]);
    scrollToBottom();
  };

  const formatMessage = (text: string) => {
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br/>');
  };

  return (
    <>
      <TopBar title="Asistente IA" subtitle="Inteligencia artificial institucional" />
      <main className="page-container" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 64px)', padding: '0' }}>

        {/* Chat container */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: '28px 28px 0' }}>

          {/* AI Header Card */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(59,127,245,0.1), rgba(139,92,246,0.08))',
            border: '1px solid rgba(59,127,245,0.25)',
            borderRadius: '16px',
            padding: '20px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
          }}>
            <div style={{
              width: '52px', height: '52px', borderRadius: '14px', flexShrink: 0,
              background: 'linear-gradient(135deg, #3b7ff5, #8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 0 20px rgba(59,127,245,0.4)',
              fontSize: '22px',
            }}>
              ✦
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '16px', color: 'var(--color-text-primary)' }}>
                Asistente SIGOB — Inteligencia Artificial
              </div>
              <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: '3px' }}>
                Powered by AI · Disponible 24/7 · Responde en español
              </div>
            </div>
            <div className="badge badge-green" style={{ marginLeft: 'auto' }}>● Activo</div>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '16px' }}>
            {messages.map(msg => (
              <div key={msg.id} style={{
                display: 'flex',
                gap: '12px',
                flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                alignItems: 'flex-start',
              }}>
                {/* Avatar */}
                <div style={{
                  width: '36px', height: '36px', borderRadius: '50%', flexShrink: 0,
                  background: msg.role === 'user'
                    ? 'linear-gradient(135deg, #f0b429, #f59e0b)'
                    : 'linear-gradient(135deg, #3b7ff5, #8b5cf6)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: msg.role === 'user' ? '13px' : '14px',
                  fontWeight: 700,
                  color: msg.role === 'user' ? '#0a0f1e' : 'white',
                }}>
                  {msg.role === 'user' ? 'S' : '✦'}
                </div>

                {/* Message bubble */}
                <div style={{
                  maxWidth: '75%',
                  padding: '14px 18px',
                  borderRadius: msg.role === 'user' ? '18px 4px 18px 18px' : '4px 18px 18px 18px',
                  background: msg.role === 'user'
                    ? 'linear-gradient(135deg, rgba(59,127,245,0.2), rgba(99,102,241,0.15))'
                    : 'rgba(255,255,255,0.04)',
                  border: '1px solid',
                  borderColor: msg.role === 'user' ? 'rgba(59,127,245,0.3)' : 'var(--color-border)',
                  fontSize: '14px',
                  lineHeight: '1.7',
                  color: 'var(--color-text-primary)',
                }}>
                  <div dangerouslySetInnerHTML={{ __html: formatMessage(msg.content) }} />
                  <div style={{ fontSize: '10px', color: 'var(--color-text-muted)', marginTop: '8px', textAlign: msg.role === 'user' ? 'right' : 'left' }}>
                    {msg.timestamp.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}

            {isLoading && (
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <div style={{
                  width: '36px', height: '36px', borderRadius: '50%',
                  background: 'linear-gradient(135deg, #3b7ff5, #8b5cf6)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '14px',
                }}>✦</div>
                <div style={{
                  padding: '14px 18px', borderRadius: '4px 18px 18px 18px',
                  background: 'rgba(255,255,255,0.04)', border: '1px solid var(--color-border)',
                }}>
                  <div className="ai-thinking">
                    Procesando consulta
                    <div className="ai-dots">
                      <span /><span /><span />
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Suggestions */}
        {messages.length <= 1 && (
          <div style={{ padding: '0 28px 12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {SUGGESTIONS.map(s => (
              <button
                key={s}
                className="btn btn-secondary btn-sm"
                style={{ fontSize: '12px' }}
                onClick={() => sendMessage(s)}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div style={{ padding: '16px 28px 28px', borderTop: '1px solid var(--color-border)', background: 'rgba(10,15,30,0.6)', backdropFilter: 'blur(10px)' }}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end' }}>
            <textarea
              id="input-ai-message"
              className="form-textarea"
              style={{ flex: 1, minHeight: '48px', maxHeight: '120px', resize: 'none', lineHeight: '1.5', padding: '12px 16px' }}
              placeholder="Escriba su consulta al asistente de IA..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
            />
            <button
              id="btn-send-ai"
              className="btn btn-primary"
              style={{ height: '48px', width: '48px', padding: '0', justifyContent: 'center', flexShrink: 0 }}
              onClick={() => sendMessage()}
              disabled={isLoading || !input.trim()}
            >
              {isLoading ? <div className="spinner" style={{ width: '16px', height: '16px' }} /> : <Send size={16} />}
            </button>
          </div>
          <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '8px', textAlign: 'center' }}>
            ↵ Enter para enviar · Shift+Enter para nueva línea
          </div>
        </div>
      </main>
    </>
  );
};

export default Asistente;
