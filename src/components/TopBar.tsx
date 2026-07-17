import React from 'react';
import { Mic, MicOff, Wifi, WifiOff } from 'lucide-react';
import { useVoiceCommands } from '../hooks/useVoiceCommands';
import { useTheme } from '../context/ThemeContext';

interface TopBarProps {
  title: string;
  subtitle?: string;
}

const useOnlineStatus = () => {
  const [isOnline, setIsOnline] = React.useState(navigator.onLine);
  React.useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  return isOnline;
};

const TopBar: React.FC<TopBarProps> = ({ title, subtitle }) => {
  const { isListening, transcript, lastCommand, toggleListening } = useVoiceCommands();
  const isOnline = useOnlineStatus();
  const { theme, toggleTheme } = useTheme();

  return (
    <>
      <header className="top-bar">
        <div className="top-bar-left">
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className="top-bar-right">
          {/* Online Status */}
          <div className={`status-badge ${isOnline ? 'online' : 'offline'}`}>
            <div className="status-dot" />
            {isOnline ? <><Wifi size={12} /> En línea</> : <><WifiOff size={12} /> Sin conexión</>}
          </div>

          {/* Theme Toggle */}
          <button
            id="btn-theme-toggle"
            className="theme-toggle"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Cambiar a modo día' : 'Cambiar a modo noche'}
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>

          {/* Mic Button */}
          <button
            id="btn-mic-toggle"
            className={`mic-button ${isListening ? 'listening' : ''}`}
            onClick={toggleListening}
            title={isListening ? 'Desactivar micrófono' : 'Activar comandos de voz'}
          >
            <div className="mic-dot" />
            {isListening ? <Mic size={14} /> : <MicOff size={14} />}
            {isListening ? 'Escuchando...' : 'Control de voz'}
          </button>
        </div>
      </header>

      {/* Voice Overlay */}
      {isListening && (
        <div className="voice-overlay">
          <div className="voice-card">
            <div className="voice-card-header">
              <div className="voice-waveform">
                <span /><span /><span /><span /><span />
              </div>
              Sistema escuchando
            </div>
            <div className="voice-transcript">
              {transcript ? `"${transcript}"` : 'Diga un comando...'}
            </div>
            {lastCommand && (
              <div style={{
                marginTop: '8px',
                padding: '6px 10px',
                background: 'rgba(74,144,226,0.1)',
                borderRadius: '6px',
                fontSize: '11px',
                color: 'var(--color-accent-light)',
                fontWeight: 600,
              }}>
                ✓ Ejecutado: {lastCommand}
              </div>
            )}
            <div className="voice-commands-hint">
              <strong>Navegación:</strong> "Ir a calendario" · "Abrir contactos"<br />
              <strong>Citas:</strong> "Nueva cita" · "Mes siguiente" · "Exportar PDF"<br />
              <strong>Docs:</strong> "Subir documento" · "Buscar informe"<br />
              <strong>Contactos:</strong> "Nuevo contacto" · "Buscar [nombre]"<br />
              <strong>General:</strong> "Guardar" · "Cerrar" · "Limpiar búsqueda"
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default TopBar;
