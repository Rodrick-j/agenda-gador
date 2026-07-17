import React, { useState } from 'react';
import { Mic, Database } from 'lucide-react';
import TopBar from '../components/TopBar';
import { useToast } from '../context/ToastContext';

const Configuracion: React.FC = () => {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('sigob_gemini_key') || '');
  const [saved, setSaved] = useState(false);
  const { showToast } = useToast();

  // SQL Console State
  const [sqlQuery, setSqlQuery] = useState('SELECT * FROM appointments ORDER BY date ASC, time ASC;');
  const [sqlRows, setSqlRows] = useState<any[] | null>(null);
  const [sqlError, setSqlError] = useState<string>('');
  const [sqlExecuting, setSqlExecuting] = useState(false);

  const handleSaveApiKey = () => {
    localStorage.setItem('sigob_gemini_key', apiKey);
    showToast('Clave API guardada correctamente.', 'success', '🔑');
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleClearData = () => {
    if (confirm('¿Seguro que deseas borrar TODOS los datos del sistema? Esta acción no se puede deshacer.')) {
      localStorage.clear();
      showToast('Datos borrados. Recarga la página para reiniciar.', 'info', '🗑️');
    }
  };

  const handleExecuteSQL = async () => {
    if (!sqlQuery.trim()) return;
    setSqlExecuting(true);
    setSqlError('');
    setSqlRows(null);
    try {
      const res = await fetch('/api/sql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: sqlQuery })
      });
      const data = await res.json();
      if (data.success) {
        setSqlRows(data.rows || []);
        showToast('Consulta ejecutada.', 'success', '⚡');
      } else {
        setSqlError(data.error || 'Ocurrió un error al ejecutar la consulta.');
      }
    } catch (err: any) {
      setSqlError(err.message || 'Error de red.');
    } finally {
      setSqlExecuting(false);
    }
  };

  const voiceCommands = [
    // Navegación
    { cmd: '"Ir a inicio" / "Dashboard"', action: 'Navega al Panel de Control' },
    { cmd: '"Calendario" / "Agenda"', action: 'Navega al Calendario' },
    { cmd: '"Documentos" / "Archivos"', action: 'Navega a Documentos' },
    { cmd: '"Contactos" / "Directorio"', action: 'Navega a Contactos' },
    { cmd: '"Asistente" / "IA"', action: 'Navega al Asistente IA' },
    // Calendario
    { cmd: '"Nueva cita" / "Crear cita"', action: 'Abre el formulario de nueva cita' },
    { cmd: '"Mes siguiente" / "Mes anterior"', action: 'Navega entre meses del calendario' },
    { cmd: '"Exportar PDF" / "Exportar Excel"', action: 'Descarga la agenda en ese formato' },
    { cmd: '"Guardar" / "Confirmar"', action: 'Guarda el formulario abierto' },
    { cmd: '"Cerrar" / "Cancelar"', action: 'Cierra cualquier modal o formulario' },
    // Documentos
    { cmd: '"Subir documento" / "Cargar archivo"', action: 'Abre el modal para subir documento' },
    { cmd: '"Buscar [texto]"', action: 'Busca en la página actual (ej: "Buscar informe")' },
    { cmd: '"Limpiar búsqueda"', action: 'Borra el filtro de búsqueda' },
    // Contactos
    { cmd: '"Nuevo contacto" / "Agregar contacto"', action: 'Abre el formulario de nuevo contacto' },
    // Asistente IA
    { cmd: '"Pregunta" / "Consultar IA"', action: 'Enfoca el campo del asistente IA' },
  ];

  return (
    <>
      <TopBar title="Configuración" subtitle="Ajustes del sistema SIGOB" />
      <main className="page-container">

        {/* About card */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(59,127,245,0.1), rgba(139,92,246,0.07))',
          border: '1px solid rgba(59,127,245,0.25)',
          borderRadius: '16px',
          padding: '24px',
          marginBottom: '28px',
          display: 'flex',
          gap: '20px',
          alignItems: 'center',
        }}>
          <div style={{
            width: '56px', height: '56px', borderRadius: '14px', flexShrink: 0,
            background: 'linear-gradient(135deg, #3b7ff5, #8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '24px', boxShadow: '0 0 20px rgba(59,127,245,0.4)',
          }}>🏛️</div>
          <div>
            <h2 style={{ fontSize: '20px', fontWeight: 800 }}>SIGOB v1.0</h2>
            <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginTop: '4px' }}>
              Sistema de Agenda Inteligente — Secretaría Superior de la Gobernación.<br />
              Construido con React, TypeScript, Web Speech API y módulos de exportación Office.
            </p>
          </div>
          <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
            <div className="badge badge-green">● Sistema activo</div>
            <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '6px' }}>PWA · Offline ready</div>
          </div>
        </div>

        <div className="grid-2" style={{ gap: '24px' }}>

          {/* Voice Commands Reference */}
          <div className="card">
            <div className="card-header">
              <span className="card-title"><Mic size={14} color="#3b7ff5" /> Comandos de Voz</span>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '16px' }}>
              Haga clic en <strong>"Control de voz"</strong> en la barra superior y use estos comandos para navegar:
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {voiceCommands.map(vc => (
                <div key={vc.cmd} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '10px 14px', borderRadius: '8px',
                  background: 'rgba(59,127,245,0.05)',
                  border: '1px solid rgba(59,127,245,0.1)',
                  gap: '12px',
                }}>
                  <code style={{
                    fontSize: '12px', color: 'var(--color-accent-light)',
                    fontFamily: 'var(--font-mono)', background: 'rgba(59,127,245,0.1)',
                    padding: '2px 8px', borderRadius: '4px',
                  }}>{vc.cmd}</code>
                  <span style={{ fontSize: '11px', color: 'var(--color-text-muted)', textAlign: 'right', flexShrink: 0 }}>
                    {vc.action}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

            {/* AI API Key */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">✦ Clave API de IA (Gemini)</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '14px' }}>
                Ingrese una clave de la API de Google Gemini para activar el Asistente IA con IA real.
                Sin clave, el sistema funciona en modo demostración.
              </p>
              <div className="form-group">
                <label className="form-label">Google Gemini API Key</label>
                <input
                  id="input-api-key"
                  type="password"
                  className="form-input"
                  placeholder="AIza..."
                  value={apiKey}
                  onChange={e => setApiKey(e.target.value)}
                />
              </div>
              <button id="btn-save-api-key" className={`btn ${saved ? 'btn-secondary' : 'btn-primary'} btn-sm`} onClick={handleSaveApiKey}>
                {saved ? '✓ Guardado' : 'Guardar clave API'}
              </button>
            </div>

            {/* Export Info */}
            <div className="card">
              <div className="card-header">
                <span className="card-title"><Database size={14} color="#10b981" /> Exportación de Datos</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '14px' }}>
                Desde el módulo de Calendario puede exportar la agenda en dos formatos:
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {[
                  { icon: '📄', label: 'PDF', desc: 'Documento listo para imprimir o compartir oficialmente.' },
                  { icon: '📊', label: 'Excel (.xlsx)', desc: 'Hoja de cálculo editable con todos los detalles de las citas.' },
                ].map(item => (
                  <div key={item.label} style={{
                    display: 'flex', gap: '12px', padding: '10px 14px',
                    background: 'rgba(255,255,255,0.03)', borderRadius: '8px',
                    border: '1px solid var(--color-border)',
                  }}>
                    <span style={{ fontSize: '18px' }}>{item.icon}</span>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 600 }}>{item.label}</div>
                      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Danger zone */}
            <div className="card" style={{ border: '1px solid rgba(244,63,94,0.2)', background: 'rgba(244,63,94,0.03)' }}>
              <div className="card-header">
                <span className="card-title" style={{ color: 'var(--color-rose)' }}>⚠️ Zona de Peligro</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '14px' }}>
                Esta acción eliminará permanentemente todos los datos del sistema (citas, contactos y documentos).
              </p>
              <button id="btn-clear-data" className="btn btn-danger btn-sm" onClick={handleClearData}>
                🗑️ Borrar todos los datos
              </button>
            </div>

          </div>
        </div>

        {/* Database Management & SQL Console */}
        <div className="card" style={{ marginTop: '24px' }}>
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Database size={14} color="#3b7ff5" /> Consola SQL Administrativa (Base de Datos SQLite)
            </span>
            <span className="badge badge-blue">SQLite Activo</span>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '14px' }}>
            Ejecute consultas SQL personalizadas directamente en la base de datos SQLite del sistema.
          </p>

          <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
            <button className="btn btn-secondary btn-sm" style={{ padding: '4px 10px', fontSize: '11px' }} onClick={() => setSqlQuery('SELECT * FROM appointments ORDER BY date ASC, time ASC;')}>📅 Ver Citas</button>
            <button className="btn btn-secondary btn-sm" style={{ padding: '4px 10px', fontSize: '11px' }} onClick={() => setSqlQuery('SELECT * FROM contacts ORDER BY name ASC;')}>👥 Ver Contactos</button>
            <button className="btn btn-secondary btn-sm" style={{ padding: '4px 10px', fontSize: '11px' }} onClick={() => setSqlQuery('SELECT * FROM documents ORDER BY name ASC;')}>📄 Ver Documentos</button>
            <button className="btn btn-secondary btn-sm" style={{ padding: '4px 10px', fontSize: '11px' }} onClick={() => setSqlQuery('SELECT category, COUNT(*) as total FROM appointments GROUP BY category;')}>📊 Citas por Categoría</button>
            <button className="btn btn-secondary btn-sm" style={{ padding: '4px 10px', fontSize: '11px' }} onClick={() => setSqlQuery('SELECT * FROM appointments WHERE priority = \'alta\';')}>🚨 Citas Alta Prioridad</button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
            <textarea
              className="form-textarea"
              style={{
                fontFamily: 'monospace',
                fontSize: '13px',
                background: '#0d1117',
                color: '#58a6ff',
                border: '1px solid var(--color-border)',
                height: '100px',
                padding: '12px',
                borderRadius: '8px',
                resize: 'vertical'
              }}
              value={sqlQuery}
              onChange={e => setSqlQuery(e.target.value)}
              placeholder="Escribe tu consulta SQL aquí..."
            />
            <button
              className="btn btn-primary btn-sm"
              style={{ alignSelf: 'flex-start', minWidth: '150px' }}
              onClick={handleExecuteSQL}
              disabled={sqlExecuting}
            >
              {sqlExecuting ? 'Ejecutando...' : '⚡ Ejecutar Consulta'}
            </button>
          </div>

          {sqlError && (
            <div style={{
              padding: '12px',
              background: 'rgba(244,63,94,0.1)',
              border: '1px solid rgba(244,63,94,0.3)',
              borderRadius: '8px',
              color: '#f43f5e',
              fontFamily: 'monospace',
              fontSize: '12px',
              marginBottom: '16px'
            }}>
              <strong>Error SQL:</strong> {sqlError}
            </div>
          )}

          {sqlRows && (
            <div>
              <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '8px' }}>
                Registros devueltos: <strong>{sqlRows.length}</strong>
              </div>
              {sqlRows.length === 0 ? (
                <div style={{ padding: '16px', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--color-border)', color: 'var(--color-text-muted)' }}>
                  La consulta se ejecutó, pero no devolvió ningún registro.
                </div>
              ) : (
                <div style={{ overflowX: 'auto', border: '1px solid var(--color-border)', borderRadius: '8px', maxHeight: '350px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: 'rgba(255,255,255,0.05)', borderBottom: '1px solid var(--color-border)' }}>
                        {Object.keys(sqlRows[0]).map(col => (
                          <th key={col} style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--color-text-primary)' }}>{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sqlRows.map((row, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid var(--color-border)', background: idx % 2 === 0 ? 'rgba(255,255,255,0.01)' : 'transparent' }}>
                          {Object.values(row).map((val: any, colIdx) => (
                            <td key={colIdx} style={{ padding: '10px 12px', color: 'var(--color-text-secondary)', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {val === null ? <em style={{ color: 'var(--color-text-muted)' }}>NULL</em> : typeof val === 'object' ? JSON.stringify(val) : String(val)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

      </main>
    </>
  );
};

export default Configuracion;
