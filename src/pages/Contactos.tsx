import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Phone, Mail, Trash2, Edit2, Building2 } from 'lucide-react';
import TopBar from '../components/TopBar';
import { getContacts, addContact, updateContact, deleteContact } from '../utils/storage';
import type { Contact } from '../types';
import { CONTACT_CATEGORY_LABELS } from '../types';
import { useToast } from '../context/ToastContext';
import { useVoiceAction } from '../hooks/useVoiceCommands';

const categoryColors: Record<string, string> = {
  gobernacion: '#3b7ff5', alcaldia: '#f0b429', ministerio: '#8b5cf6', empresa: '#10b981', otro: '#94a3b8',
};

const categoryBadge: Record<string, string> = {
  gobernacion: 'badge-blue', alcaldia: 'badge-gold', ministerio: 'badge-purple', empresa: 'badge-green', otro: '',
};

const emptyContact = (): Partial<Contact> => ({
  name: '', title: '', institution: '', phone: '', email: '', category: 'gobernacion', notes: '',
});

const Contactos: React.FC = () => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('todos');
  const [showModal, setShowModal] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [form, setForm] = useState<Partial<Contact>>(emptyContact());
  const { showToast } = useToast();

  const refresh = async () => {
    try {
      const data = await getContacts();
      setContacts(data);
    } catch (err) {
      console.error(err);
    }
  };
  useEffect(() => { refresh(); }, []);

  // ── Comandos de Voz ─────────────────────────────────
  useVoiceAction('open-new-contact', useCallback(() => {
    setEditingContact(null);
    setForm({ name: '', title: '', institution: '', phone: '', email: '', category: 'gobernacion', notes: '' });
    setShowModal(true);
  }, []));

  useVoiceAction('close-modal', useCallback(() => {
    setShowModal(false);
  }, []));

  useVoiceAction('confirm-save', useCallback(() => {
    document.getElementById('btn-save-contact')?.click();
  }, []));

  useVoiceAction('search', useCallback((query?: string) => {
    if (query) setSearch(query);
    setTimeout(() => document.getElementById('input-search-contacts')?.focus(), 100);
  }, []));

  useVoiceAction('clear-search', useCallback(() => {
    setSearch('');
    setCategory('todos');
  }, []));

  const filtered = contacts.filter(c => {
    const q = search.toLowerCase();
    const matchSearch = c.name.toLowerCase().includes(q) ||
      c.institution.toLowerCase().includes(q) ||
      c.title.toLowerCase().includes(q);
    const matchCat = category === 'todos' || c.category === category;
    return matchSearch && matchCat;
  });

  const openAdd = () => { setEditingContact(null); setForm(emptyContact()); setShowModal(true); };
  const openEdit = (c: Contact) => { setEditingContact(c); setForm(c); setShowModal(true); };

  const handleSave = async () => {
    if (!form.name || !form.institution) {
      showToast('Nombre e institución son requeridos.', 'error'); return;
    }
    if (editingContact) {
      await updateContact({ ...editingContact, ...form } as Contact);
      showToast('Contacto actualizado.', 'success', '✓');
    } else {
      await addContact({ ...form, id: Date.now().toString(), createdAt: new Date().toISOString() } as Contact);
      showToast('Contacto añadido.', 'success', '✓');
    }
    await refresh(); setShowModal(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este contacto?')) return;
    await deleteContact(id);
    await refresh();
    showToast('Contacto eliminado.', 'info');
  };

  const getInitials = (name: string) =>
    name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();

  return (
    <>
      <TopBar title="Contactos" subtitle="Directorio institucional" />
      <main className="page-container">

        {/* Stats row */}
        <div className="grid-4" style={{ marginBottom: '24px' }}>
          {['todos', 'gobernacion', 'alcaldia', 'ministerio'].map(cat => (
            <div
              key={cat}
              className="stat-card"
              style={{ cursor: 'pointer', '--accent-color': cat === 'todos' ? '#3b7ff5' : categoryColors[cat] } as React.CSSProperties}
              onClick={() => setCategory(cat)}
            >
              <div className="stat-card-value" style={{ color: cat === 'todos' ? '#3b7ff5' : categoryColors[cat] }}>
                {cat === 'todos' ? contacts.length : contacts.filter(c => c.category === cat).length}
              </div>
              <div className="stat-card-label">
                {cat === 'todos' ? 'Total contactos' : CONTACT_CATEGORY_LABELS[cat as Contact['category']]}
              </div>
            </div>
          ))}
        </div>

        {/* Controls */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button id="btn-add-contact" className="btn btn-primary" onClick={openAdd}>
            <Plus size={14} /> Nuevo Contacto
          </button>
          <div style={{ position: 'relative', flex: 1, minWidth: '200px' }}>
            <Search size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
            <input id="input-search-contacts" className="form-input" style={{ paddingLeft: '36px' }} placeholder="Buscar por nombre, cargo, institución..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select id="filter-contact-category" className="form-select" style={{ width: 'auto' }} value={category} onChange={e => setCategory(e.target.value)}>
            <option value="todos">Todas</option>
            {Object.entries(CONTACT_CATEGORY_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>

        {/* Contacts Grid */}
        {filtered.length === 0 ? (
          <div className="empty-state" style={{ marginTop: '60px' }}>
            <Building2 size={48} color="#475569" />
            <h3>No hay contactos</h3>
            <p>{search ? 'No se encontraron resultados.' : 'Añade tu primer contacto institucional.'}</p>
            <button className="btn btn-secondary" onClick={openAdd}>+ Añadir contacto</button>
          </div>
        ) : (
          <div className="grid-3">
            {filtered.map(c => (
              <div key={c.id} className="card glass-hover">
                <div style={{ display: 'flex', gap: '14px', marginBottom: '14px' }}>
                  <div style={{
                    width: '46px', height: '46px', borderRadius: '50%', flexShrink: 0,
                    background: `linear-gradient(135deg, ${categoryColors[c.category]}33, ${categoryColors[c.category]}15)`,
                    border: `2px solid ${categoryColors[c.category]}40`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '14px', fontWeight: 700, color: categoryColors[c.category],
                  }}>
                    {getInitials(c.name)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--color-text-primary)' }}>{c.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: '2px' }}>{c.title}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button id={`btn-edit-contact-${c.id}`} className="btn btn-secondary btn-sm" style={{ padding: '4px 8px' }} onClick={() => openEdit(c)}><Edit2 size={12} /></button>
                    <button id={`btn-del-contact-${c.id}`} className="btn btn-danger btn-sm" style={{ padding: '4px 8px' }} onClick={() => handleDelete(c.id)}><Trash2 size={12} /></button>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '12px' }}>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <Building2 size={12} color="var(--color-text-muted)" /> {c.institution}
                  </div>
                  {c.phone && (
                    <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <Phone size={12} color="var(--color-text-muted)" />
                      <a href={`tel:${c.phone}`} style={{ color: 'inherit', textDecoration: 'none' }}>{c.phone}</a>
                    </div>
                  )}
                  {c.email && (
                    <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <Mail size={12} color="var(--color-text-muted)" />
                      <a href={`mailto:${c.email}`} style={{ color: 'var(--color-accent-light)', textDecoration: 'none' }}>{c.email}</a>
                    </div>
                  )}
                </div>

                <span className={`badge ${categoryBadge[c.category] || 'badge-blue'}`}>
                  {CONTACT_CATEGORY_LABELS[c.category]}
                </span>

                {c.notes && (
                  <p style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '10px', fontStyle: 'italic', borderTop: '1px solid var(--color-border)', paddingTop: '10px' }}>
                    {c.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Modal */}
        {showModal && (
          <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}>
            <div className="modal">
              <div className="modal-header">
                <h3 className="modal-title">{editingContact ? '✏️ Editar Contacto' : '➕ Nuevo Contacto'}</h3>
                <button id="btn-close-contact-modal" className="modal-close" onClick={() => setShowModal(false)}>✕</button>
              </div>

              <div className="form-group">
                <label className="form-label">Nombre completo *</label>
                <input id="input-contact-name" className="form-input" placeholder="Ej: Lcdo. Carlos Medina" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Cargo / Título</label>
                <input id="input-contact-title" className="form-input" placeholder="Ej: Gobernador del Estado" value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Institución *</label>
                <input id="input-contact-institution" className="form-input" placeholder="Ej: Gobernación del Estado" value={form.institution || ''} onChange={e => setForm({ ...form, institution: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Categoría</label>
                <select id="input-contact-category" className="form-select" value={form.category || 'gobernacion'} onChange={e => setForm({ ...form, category: e.target.value as Contact['category'] })}>
                  {Object.entries(CONTACT_CATEGORY_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Teléfono</label>
                  <input id="input-contact-phone" type="tel" className="form-input" placeholder="0212-000-0000" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Correo electrónico</label>
                  <input id="input-contact-email" type="email" className="form-input" placeholder="correo@institucion.gob" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Notas</label>
                <textarea id="input-contact-notes" className="form-textarea" placeholder="Notas adicionales..." value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>

              <div className="modal-footer">
                <button id="btn-cancel-contact-modal" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                <button id="btn-save-contact" className="btn btn-primary" onClick={handleSave}>
                  {editingContact ? 'Guardar cambios' : 'Añadir contacto'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  );
};

export default Contactos;
