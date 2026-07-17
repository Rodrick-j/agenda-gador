import React, { useState, useEffect, useCallback } from 'react';
import { Plus, ChevronLeft, ChevronRight, FileDown, TableProperties } from 'lucide-react';
import TopBar from '../components/TopBar';
import { getAppointments, addAppointment, updateAppointment, deleteAppointment } from '../utils/storage';
import type { Appointment } from '../types';
import { APPOINTMENT_CATEGORY_LABELS, APPOINTMENT_PRIORITY_LABELS } from '../types';
import { exportToPDF, exportToExcel } from '../utils/exportUtils';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay,
  addMonths, subMonths, isToday, parseISO, getDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { useToast } from '../context/ToastContext';
import { useVoiceAction } from '../hooks/useVoiceCommands';
import { useVoiceDictation } from '../hooks/useVoiceDictation';

const categoryColors: Record<string, string> = {
  reunion: '#3b7ff5', audiencia: '#f0b429', evento: '#10b981', llamada: '#8b5cf6', otro: '#94a3b8',
};

const priorityBadgeClass: Record<string, string> = {
  alta: 'badge-red', media: 'badge-gold', baja: 'badge-green',
};

const emptyForm = (): Partial<Appointment> => ({
  title: '', description: '', date: format(new Date(), 'yyyy-MM-dd'),
  time: '09:00', endTime: '10:00', location: '', category: 'reunion', priority: 'media', attendees: [],
});

const Calendario: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showModal, setShowModal] = useState(false);
  const [editingApt, setEditingApt] = useState<Appointment | null>(null);
  const [form, setForm] = useState<Partial<Appointment>>(emptyForm());
  const [voiceConfirmMode, setVoiceConfirmMode] = useState(false);
  const { showToast } = useToast();
  const { isDictating, dictationText, startDictation, stopDictation } = useVoiceDictation();
  const confirmListenerRef = React.useRef<any>(null);

  const refresh = async () => {
    try {
      const data = await getAppointments();
      setAppointments(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { refresh(); }, []);

  // ── Comandos de Voz ─────────────────────────────────
  useVoiceAction('open-new-appointment', useCallback(() => {
    setEditingApt(null);
    setForm({ title: '', description: '', date: format(new Date(), 'yyyy-MM-dd'),
      time: '09:00', endTime: '10:00', location: '', category: 'reunion', priority: 'media', attendees: [] });
    setShowModal(true);
  }, []));

  useVoiceAction('next-month', useCallback(() => {
    setCurrentMonth(prev => addMonths(prev, 1));
  }, []));

  useVoiceAction('prev-month', useCallback(() => {
    setCurrentMonth(prev => subMonths(prev, 1));
  }, []));

  useVoiceAction('select-date', useCallback((dateStr?: string) => {
    if (dateStr) {
      const parsed = parseISO(dateStr + 'T00:00:00');
      if (!isNaN(parsed.getTime())) {
        setSelectedDate(parsed);
        setCurrentMonth(parsed); // Also shift the calendar view to that month
      }
    }
  }, []));

  useVoiceAction('export-pdf', useCallback(async () => {
    const all = await getAppointments();
    exportToPDF(all);
    showToast('PDF exportado por voz.', 'success');
  }, [showToast]));

  useVoiceAction('export-excel', useCallback(async () => {
    const all = await getAppointments();
    exportToExcel(all);
    showToast('Excel exportado por voz.', 'success');
  }, [showToast]));

  useVoiceAction('close-modal', useCallback(() => {
    setShowModal(false);
  }, []));

  useVoiceAction('confirm-save', useCallback(() => {
    document.getElementById('btn-save-apt')?.click();
  }, []));

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Padding for first day
  const startPadding = (getDay(monthStart) + 6) % 7; // Monday=0
  const paddedDays = [...Array(startPadding).fill(null), ...days];

  const apts = (date: Date) =>
    appointments.filter(a => isSameDay(parseISO(a.date + 'T00:00:00'), date))
      .sort((a, b) => a.time.localeCompare(b.time));

  const selectedApts = apts(selectedDate);

  const openAdd = () => {
    setEditingApt(null);
    setForm({ ...emptyForm(), date: format(selectedDate, 'yyyy-MM-dd') });
    setShowModal(true);
  };

  const openEdit = (apt: Appointment) => {
    setEditingApt(apt);
    setForm(apt);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.title || !form.date || !form.time) {
      showToast('Título, fecha y hora son requeridos.', 'error'); return;
    }
    if (editingApt) {
      await updateAppointment({ ...editingApt, ...form } as Appointment);
      showToast('Cita actualizada correctamente.', 'success', '✓');
    } else {
      await addAppointment({ ...form, id: Date.now().toString(), createdAt: new Date().toISOString() } as Appointment);
      showToast('Cita creada correctamente.', 'success', '✓');
    }
    setVoiceConfirmMode(false);
    if (confirmListenerRef.current) {
      confirmListenerRef.current.stop();
      confirmListenerRef.current = null;
    }
    window.dispatchEvent(new CustomEvent('RESUME_VOICE_COMMANDS'));
    await refresh();
    setShowModal(false);
  };

  // Iniciar escucha de confirmación por voz después del dictado
  const startVoiceConfirm = React.useCallback(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.lang = 'es-ES';
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (event: any) => {
      const text = (event.results[0][0].transcript || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
      if (['si', 'sí', 'guardar', 'crear', 'confirmar', 'listo', 'ok', 'aceptar', 'dale', 'correcto'].some(w => text.includes(w))) {
        setVoiceConfirmMode(false);
        confirmListenerRef.current = null;
        showToast('✅ Cita guardada por voz!', 'success', '🎙️');
        document.getElementById('btn-save-apt')?.click();
      } else if (['no', 'cancelar', 'borrar', 'limpiar'].some(w => text.includes(w))) {
        setVoiceConfirmMode(false);
        confirmListenerRef.current = null;
        showToast('Dictado cancelado. Edita el formulario manualmente.', 'info');
        window.dispatchEvent(new CustomEvent('RESUME_VOICE_COMMANDS'));
      } else {
        // Reintentar si no detectó
        startVoiceConfirm();
      }
    };
    rec.onerror = () => { setVoiceConfirmMode(false); confirmListenerRef.current = null; window.dispatchEvent(new CustomEvent('RESUME_VOICE_COMMANDS')); };
    rec.onend = () => { if (confirmListenerRef.current === rec) { setVoiceConfirmMode(false); confirmListenerRef.current = null; window.dispatchEvent(new CustomEvent('RESUME_VOICE_COMMANDS')); } };
    confirmListenerRef.current = rec;
    rec.start();
  }, [showToast]);

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar esta cita?')) return;
    await deleteAppointment(id);
    showToast('Cita eliminada.', 'info');
    await refresh();
  };

  return (
    <>
      <TopBar title="Calendario" subtitle="Gestión de citas y reuniones" />
      <main className="page-container">

        {/* Action bar */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '24px', flexWrap: 'wrap' }}>
          <button id="btn-nueva-cita" className="btn btn-primary" onClick={openAdd}>
            <Plus size={15} /> Nueva Cita
          </button>
          <button id="btn-export-pdf" className="btn btn-secondary" onClick={() => { exportToPDF(appointments); showToast('PDF exportado.', 'success', '📄'); }}>
            <FileDown size={14} /> Exportar PDF
          </button>
          <button id="btn-export-excel" className="btn btn-secondary" onClick={() => { exportToExcel(appointments); showToast('Excel exportado.', 'success', '📊'); }}>
            <TableProperties size={14} /> Exportar Excel
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '24px' }}>

          {/* Calendar Grid */}
          <div className="card" style={{ padding: '20px' }}>
            {/* Month navigation */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <button className="btn btn-secondary btn-sm" id="btn-prev-month" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
                <ChevronLeft size={14} />
              </button>
              <h3 style={{ fontSize: '16px', fontWeight: 700, textTransform: 'capitalize' }}>
                {format(currentMonth, "MMMM yyyy", { locale: es })}
              </h3>
              <button className="btn btn-secondary btn-sm" id="btn-next-month" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
                <ChevronRight size={14} />
              </button>
            </div>

            {/* Day headers */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: '4px', marginBottom: '8px' }}>
              {['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map(d => (
                <div key={d} style={{ textAlign: 'center', fontSize: '11px', fontWeight: 700, color: 'var(--color-text-muted)', padding: '6px 0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {d}
                </div>
              ))}
            </div>

            {/* Calendar cells */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: '4px' }}>
              {paddedDays.map((day, i) => {
                if (!day) return <div key={`pad-${i}`} />;
                const dayApts = apts(day);
                const selected = isSameDay(day, selectedDate);
                const today = isToday(day);
                return (
                  <div
                    key={day.toISOString()}
                    id={`cal-day-${format(day, 'yyyy-MM-dd')}`}
                    onClick={() => setSelectedDate(day)}
                    style={{
                      padding: '8px 4px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      background: selected ? 'linear-gradient(135deg, rgba(59,127,245,0.25), rgba(139,92,246,0.15))' : today ? 'rgba(59,127,245,0.08)' : 'transparent',
                      border: selected ? '1px solid rgba(59,127,245,0.5)' : today ? '1px solid rgba(59,127,245,0.2)' : '1px solid transparent',
                      transition: 'all 0.15s',
                      minHeight: '75px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '3px',
                      overflow: 'hidden',
                    }}
                    onMouseEnter={e => { if (!selected) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)'; }}
                    onMouseLeave={e => { if (!selected) (e.currentTarget as HTMLElement).style.background = today ? 'rgba(59,127,245,0.08)' : 'transparent'; }}
                  >
                    <span style={{
                      fontSize: '13px', fontWeight: selected || today ? 700 : 400,
                      color: selected ? 'var(--color-accent-light)' : today ? 'var(--color-accent)' : 'var(--color-text-secondary)',
                      textAlign: 'center', display: 'block',
                    }}>
                      {format(day, 'd')}
                    </span>
                    {dayApts.slice(0, 2).map(apt => (
                      <div key={apt.id} style={{
                        fontSize: '10px', padding: '1px 4px', borderRadius: '3px',
                        background: categoryColors[apt.category] + '30',
                        color: categoryColors[apt.category],
                        overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis',
                        fontWeight: 600,
                      }}>
                        {apt.time} {apt.title}
                      </div>
                    ))}
                    {dayApts.length > 2 && (
                      <div style={{ fontSize: '10px', color: 'var(--color-text-muted)', textAlign: 'center' }}>
                        +{dayApts.length - 2} más
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Day Detail Panel */}
          <div className="card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
                  {isToday(selectedDate) ? '✦ Hoy' : format(selectedDate, "EEEE", { locale: es })}
                </div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--color-text-primary)' }}>
                  {format(selectedDate, "d 'de' MMMM", { locale: es })}
                </div>
              </div>
              <button id="btn-add-from-panel" className="btn btn-primary btn-sm" onClick={openAdd}>
                <Plus size={12} />
              </button>
            </div>

            {selectedApts.length === 0 ? (
              <div className="empty-state">
                <span style={{ fontSize: '32px' }}>📅</span>
                <h3>Sin citas</h3>
                <p>No hay citas para este día</p>
                <button className="btn btn-secondary btn-sm" onClick={openAdd}>+ Agregar cita</button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {selectedApts.map(apt => (
                  <div key={apt.id} style={{
                    padding: '14px',
                    background: 'rgba(255,255,255,0.03)',
                    borderRadius: '10px',
                    borderLeft: `3px solid ${categoryColors[apt.category]}`,
                    border: `1px solid rgba(255,255,255,0.07)`,
                    borderLeftWidth: '3px',
                    borderLeftColor: categoryColors[apt.category],
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                      <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-text-primary)', flex: 1, marginRight: '8px' }}>
                        {apt.title}
                      </span>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button id={`btn-edit-apt-${apt.id}`} className="btn btn-secondary btn-sm" style={{ padding: '3px 8px', fontSize: '11px' }} onClick={() => openEdit(apt)}>Editar</button>
                        <button id={`btn-del-apt-${apt.id}`} className="btn btn-danger btn-sm" style={{ padding: '3px 8px', fontSize: '11px' }} onClick={() => handleDelete(apt.id)}>✕</button>
                      </div>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                      <span>🕐 {apt.time}{apt.endTime ? ` — ${apt.endTime}` : ''}</span>
                      {apt.location && <span>📍 {apt.location}</span>}
                      {apt.description && <span style={{ marginTop: '4px', color: 'var(--color-text-secondary)', fontStyle: 'italic' }}>{apt.description}</span>}
                    </div>
                    <div style={{ display: 'flex', gap: '6px', marginTop: '10px' }}>
                      <span className={`badge ${priorityBadgeClass[apt.priority]}`}>{APPOINTMENT_PRIORITY_LABELS[apt.priority]}</span>
                      <span className="badge badge-blue">{APPOINTMENT_CATEGORY_LABELS[apt.category]}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Modal */}
        {showModal && (
          <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}>
            <div className="modal">
              <div className="modal-header">
                <h3 className="modal-title">{editingApt ? '✏️ Editar Cita' : '➕ Nueva Cita'}</h3>
                <button id="btn-close-modal" className="modal-close" onClick={() => { setShowModal(false); window.dispatchEvent(new CustomEvent('RESUME_VOICE_COMMANDS')); }}>✕</button>
              </div>

              {/* ── DICTADO POR VOZ ── */}
              {!editingApt && (
                <div style={{
                  marginBottom: '20px',
                  padding: '14px 16px',
                  borderRadius: '10px',
                  background: isDictating
                    ? 'linear-gradient(135deg, rgba(74,144,226,0.15), rgba(139,92,246,0.1))'
                    : 'var(--color-bg-card)',
                  border: `1px solid ${isDictating ? 'var(--color-accent)' : 'var(--color-border)'}`,
                  transition: 'all 0.2s',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: isDictating ? '10px' : '0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {isDictating ? (
                        <>
                          <div style={{ display: 'flex', gap: '3px', alignItems: 'center' }}>
                            {[8,16,12,20,10].map((h,i) => (
                              <div key={i} style={{
                                width: '3px', height: `${h}px`, borderRadius: '2px',
                                background: 'var(--color-accent)',
                                animation: `wave 1.2s infinite ease-in-out`,
                                animationDelay: `${i * 0.1}s`,
                              }} />
                            ))}
                          </div>
                          <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-accent-light)' }}>
                            Escuchando... hable ahora
                          </span>
                        </>
                      ) : (
                        <>
                          <span style={{ fontSize: '16px' }}>🎙️</span>
                          <div>
                            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-primary)' }}>Dictar cita por voz</div>
                            <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>Diga el título, fecha, hora y lugar en una sola frase</div>
                          </div>
                        </>
                      )}
                    </div>
                    <button
                      id="btn-dictate-appointment"
                      className={`btn btn-sm ${isDictating ? 'btn-danger' : 'btn-primary'}`}
                      style={{ flexShrink: 0 }}
                      onClick={() => {
                        if (isDictating) {
                          stopDictation();
                        } else {
                          startDictation((parsed) => {
                            setForm(prev => ({
                              ...prev,
                              ...(parsed.title && { title: parsed.title }),
                              ...(parsed.date && { date: parsed.date }),
                              ...(parsed.time && { time: parsed.time }),
                              ...(parsed.endTime && { endTime: parsed.endTime }),
                              ...(parsed.location && { location: parsed.location }),
                              ...(parsed.category && { category: parsed.category }),
                              ...(parsed.priority && { priority: parsed.priority }),
                            }));
                            setVoiceConfirmMode(true);
                            showToast('✓ Entendido. Di "Guardar" o "Sí" para confirmar.', 'success', '🎙️');
                            setTimeout(() => {
                              startVoiceConfirm();
                            }, 500);
                          }, selectedDate);
                        }
                      }}
                    >
                      {isDictating ? '⏹ Detener' : '🎤 Dictar'}
                    </button>
                  </div>

                    {isDictating && dictationText && (
                      <div style={{
                        fontSize: '13px', fontStyle: 'italic',
                        color: 'var(--color-text-primary)', padding: '8px 12px',
                        background: 'rgba(74,144,226,0.08)', borderRadius: '6px',
                      }}>
                        "{dictationText}"
                      </div>
                    )}

                    {voiceConfirmMode && (
                      <div style={{
                        marginTop: '10px', padding: '10px', borderRadius: '8px',
                        background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.3)',
                        display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-emerald)'
                      }}>
                        <div className="mic-dot" style={{ background: 'var(--color-emerald)', animation: 'mic-pulse 1s infinite' }} />
                        <span style={{ fontSize: '13px', fontWeight: 600 }}>¿Guardar cita? Di "Sí" o "Guardar"</span>
                      </div>
                    )}

                    {!isDictating && !voiceConfirmMode && (
                    <div style={{ marginTop: '8px', fontSize: '11px', color: 'var(--color-text-muted)', lineHeight: '1.5' }}>
                      💡 Ejemplo: <em>"Reunión con el Alcalde el 15 de julio a las 3pm en la Sala de Conferencias"</em>
                    </div>
                  )}
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Título *</label>
                <input id="input-apt-title" className="form-input" placeholder="Ej: Reunión con el Gobernador" value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Fecha *</label>
                  <input id="input-apt-date" type="date" className="form-input" value={form.date || ''} onChange={e => setForm({ ...form, date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Hora inicio *</label>
                  <input id="input-apt-time" type="time" className="form-input" value={form.time || ''} onChange={e => setForm({ ...form, time: e.target.value })} />
                </div>
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Hora fin</label>
                  <input id="input-apt-endtime" type="time" className="form-input" value={form.endTime || ''} onChange={e => setForm({ ...form, endTime: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Categoría</label>
                  <select id="input-apt-category" className="form-select" value={form.category || 'reunion'} onChange={e => setForm({ ...form, category: e.target.value as Appointment['category'] })}>
                    {Object.entries(APPOINTMENT_CATEGORY_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Prioridad</label>
                <select id="input-apt-priority" className="form-select" value={form.priority || 'media'} onChange={e => setForm({ ...form, priority: e.target.value as Appointment['priority'] })}>
                  {Object.entries(APPOINTMENT_PRIORITY_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Ubicación</label>
                <input id="input-apt-location" className="form-input" placeholder="Ej: Sala de reuniones - Piso 3" value={form.location || ''} onChange={e => setForm({ ...form, location: e.target.value })} />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Descripción / Notas</label>
                <textarea id="input-apt-desc" className="form-textarea" placeholder="Detalles adicionales..." value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>

              <div className="modal-footer">
                <button id="btn-cancel-modal" className="btn btn-secondary" onClick={() => { setShowModal(false); window.dispatchEvent(new CustomEvent('RESUME_VOICE_COMMANDS')); }}>Cancelar</button>
                <button id="btn-save-apt" className="btn btn-primary" onClick={handleSave}>
                  {editingApt ? 'Guardar cambios' : 'Crear cita'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  );
};

export default Calendario;
