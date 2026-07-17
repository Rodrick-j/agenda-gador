import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Users, FileText, Clock, TrendingUp, AlertCircle, Plus } from 'lucide-react';
import TopBar from '../components/TopBar';
import { getAppointments, getContacts, getDocuments } from '../utils/storage';
import type { Appointment } from '../types';
import { format, isToday, isTomorrow, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

const Dashboard: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [contactCount, setContactCount] = useState(0);
  const [docCount, setDocCount] = useState(0);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const loadData = async () => {
      try {
        const apts = await getAppointments();
        setAppointments(apts);
        const cts = await getContacts();
        setContactCount(cts.length);
        const docs = await getDocuments();
        setDocCount(docs.length);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      }
    };
    loadData();
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const todayApts = appointments.filter(a => isToday(parseISO(a.date + 'T00:00:00')));
  const tomorrowApts = appointments.filter(a => isTomorrow(parseISO(a.date + 'T00:00:00')));
  const highPriority = appointments.filter(a => a.priority === 'alta' && (isToday(parseISO(a.date + 'T00:00:00')) || isTomorrow(parseISO(a.date + 'T00:00:00'))));

  const upcomingAll = [...appointments]
    .filter(a => {
      const d = parseISO(a.date + 'T00:00:00');
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      return d >= now;
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
    .slice(0, 5);

  const categoryColors: Record<string, string> = {
    reunion: '#3b7ff5',
    audiencia: '#f0b429',
    evento: '#10b981',
    llamada: '#8b5cf6',
    otro: '#94a3b8',
  };

  const priorityColors: Record<string, string> = {
    alta: '#f43f5e',
    media: '#f0b429',
    baja: '#10b981',
  };

  const formatDateLabel = (dateStr: string) => {
    const d = parseISO(dateStr + 'T00:00:00');
    if (isToday(d)) return 'Hoy';
    if (isTomorrow(d)) return 'Mañana';
    return format(d, "EEE d 'de' MMM", { locale: es });
  };

  return (
    <>
      <TopBar title="Panel de Control" subtitle={`${format(currentTime, "EEEE, d 'de' MMMM 'de' yyyy — HH:mm:ss", { locale: es })}`} />
      <main className="page-container">

        {/* Welcome Banner */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(59,127,245,0.15) 0%, rgba(139,92,246,0.1) 100%)',
          border: '1px solid rgba(59,127,245,0.25)',
          borderRadius: '16px',
          padding: '24px 28px',
          marginBottom: '28px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <div>
            <h2 style={{ fontSize: '22px', fontWeight: 800, marginBottom: '6px' }}>
              ¡Buenos días, Secretaria Superior! <span style={{ fontSize: '20px' }}>👋</span>
            </h2>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '14px' }}>
              {todayApts.length > 0
                ? `Tiene ${todayApts.length} cita${todayApts.length > 1 ? 's' : ''} programada${todayApts.length > 1 ? 's' : ''} para hoy.`
                : 'No tiene citas programadas para hoy. ¡Buen momento para planificar!'}
            </p>
          </div>
          <Link to="/calendario" className="btn btn-primary" id="btn-nueva-cita-dashboard">
            <Plus size={15} /> Nueva Cita
          </Link>
        </div>

        {/* Stat Cards */}
        <div className="grid-4" style={{ marginBottom: '28px' }}>
          <div className="stat-card" style={{ '--accent-color': '#3b7ff5' } as React.CSSProperties}>
            <div className="stat-card-icon" style={{ background: 'rgba(59,127,245,0.15)' }}>
              <CalendarDays size={20} color="#3b7ff5" />
            </div>
            <div className="stat-card-value gradient-text">{todayApts.length}</div>
            <div className="stat-card-label">Citas hoy</div>
          </div>

          <div className="stat-card" style={{ '--accent-color': '#f0b429' } as React.CSSProperties}>
            <div className="stat-card-icon" style={{ background: 'rgba(240,180,41,0.15)' }}>
              <Clock size={20} color="#f0b429" />
            </div>
            <div className="stat-card-value gold-text">{tomorrowApts.length}</div>
            <div className="stat-card-label">Citas mañana</div>
          </div>

          <div className="stat-card" style={{ '--accent-color': '#10b981' } as React.CSSProperties}>
            <div className="stat-card-icon" style={{ background: 'rgba(16,185,129,0.15)' }}>
              <Users size={20} color="#10b981" />
            </div>
            <div className="stat-card-value" style={{ color: '#10b981' }}>{contactCount}</div>
            <div className="stat-card-label">Contactos</div>
          </div>

          <div className="stat-card" style={{ '--accent-color': '#8b5cf6' } as React.CSSProperties}>
            <div className="stat-card-icon" style={{ background: 'rgba(139,92,246,0.15)' }}>
              <FileText size={20} color="#8b5cf6" />
            </div>
            <div className="stat-card-value" style={{ color: '#8b5cf6' }}>{docCount}</div>
            <div className="stat-card-label">Documentos</div>
          </div>
        </div>

        {/* Two columns: Upcoming + Priority */}
        <div className="grid-2" style={{ marginBottom: '28px' }}>

          {/* Upcoming Appointments */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">
                <TrendingUp size={14} color="#3b7ff5" /> Próximas citas
              </span>
              <Link to="/calendario" id="btn-ver-agenda" className="btn btn-secondary btn-sm">Ver agenda</Link>
            </div>

            {upcomingAll.length === 0 ? (
              <div className="empty-state" style={{ padding: '30px' }}>
                <CalendarDays size={32} color="#475569" />
                <p>No hay citas próximas</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {upcomingAll.map(apt => (
                  <div key={apt.id} style={{
                    display: 'flex',
                    gap: '12px',
                    padding: '12px',
                    background: 'rgba(255,255,255,0.03)',
                    borderRadius: '8px',
                    borderLeft: `3px solid ${categoryColors[apt.category]}`,
                    transition: 'all 0.15s',
                  }}>
                    <div style={{
                      minWidth: '50px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                      <span style={{ fontSize: '10px', color: 'var(--color-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                        {formatDateLabel(apt.date)}
                      </span>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: categoryColors[apt.category] }}>
                        {apt.time}
                      </span>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {apt.title}
                      </div>
                      {apt.location && (
                        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                          📍 {apt.location}
                        </div>
                      )}
                    </div>
                    <div style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: priorityColors[apt.priority],
                      alignSelf: 'center',
                      flexShrink: 0,
                    }} title={`Prioridad ${apt.priority}`} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* High Priority */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">
                <AlertCircle size={14} color="#f43f5e" /> Alta prioridad
              </span>
              <span className="badge badge-red">{highPriority.length}</span>
            </div>

            {highPriority.length === 0 ? (
              <div className="empty-state" style={{ padding: '30px' }}>
                <AlertCircle size={32} color="#475569" />
                <p>Sin alertas pendientes</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {highPriority.map(apt => (
                  <div key={apt.id} style={{
                    padding: '14px',
                    background: 'rgba(244, 63, 94, 0.06)',
                    border: '1px solid rgba(244,63,94,0.2)',
                    borderRadius: '8px',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-text-primary)' }}>{apt.title}</span>
                      <span style={{ fontSize: '11px', color: '#f43f5e', fontWeight: 700 }}>🔴 ALTA</span>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                      {formatDateLabel(apt.date)} · {apt.time}
                      {apt.location && ` · 📍 ${apt.location}`}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">⚡ Acciones rápidas</span>
          </div>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Link to="/calendario" id="btn-quick-calendar" className="btn btn-primary">
              <CalendarDays size={15} /> Nueva cita
            </Link>
            <Link to="/contactos" id="btn-quick-contacts" className="btn btn-secondary">
              <Users size={15} /> Añadir contacto
            </Link>
            <Link to="/documentos" id="btn-quick-docs" className="btn btn-secondary">
              <FileText size={15} /> Subir documento
            </Link>
            <Link to="/asistente" id="btn-quick-ai" className="btn btn-secondary" style={{ borderColor: 'rgba(139,92,246,0.3)', color: '#a78bfa' }}>
              ✦ Consultar IA
            </Link>
          </div>
        </div>

      </main>
    </>
  );
};

export default Dashboard;
