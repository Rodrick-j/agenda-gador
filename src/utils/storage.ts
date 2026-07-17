import type { Appointment, Contact, Document } from '../types';

// LocalStorage keys
const KEYS = {
  APPOINTMENTS: 'sigob_appointments',
  CONTACTS: 'sigob_contacts',
  DOCUMENTS: 'sigob_documents',
};

// Generic helpers for LocalStorage fallback
function loadLocal<T>(key: string): T[] {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]') as T[];
  } catch {
    return [];
  }
}

function saveLocal<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data));
}

// ── APPOINTMENTS ──────────────────────────────────────

export const getAppointments = async (): Promise<Appointment[]> => {
  try {
    const res = await fetch('/api/appointments');
    if (!res.ok) throw new Error('Network response not ok');
    const data = await res.json();
    saveLocal(KEYS.APPOINTMENTS, data);
    return data;
  } catch (err) {
    console.warn('API getAppointments failed, using localStorage fallback:', err);
    return loadLocal<Appointment>(KEYS.APPOINTMENTS);
  }
};

export const saveAppointments = async (data: Appointment[]): Promise<void> => {
  saveLocal(KEYS.APPOINTMENTS, data);
};

export const addAppointment = async (apt: Appointment): Promise<void> => {
  const all = loadLocal<Appointment>(KEYS.APPOINTMENTS);
  saveLocal(KEYS.APPOINTMENTS, [...all, apt]);

  try {
    const res = await fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(apt)
    });
    if (!res.ok) throw new Error('API addAppointment failed');
  } catch (err) {
    console.error('Failed to sync added appointment with server:', err);
  }
};

export const updateAppointment = async (updated: Appointment): Promise<void> => {
  const all = loadLocal<Appointment>(KEYS.APPOINTMENTS).map(a => a.id === updated.id ? updated : a);
  saveLocal(KEYS.APPOINTMENTS, all);

  try {
    const res = await fetch(`/api/appointments/${updated.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated)
    });
    if (!res.ok) throw new Error('API updateAppointment failed');
  } catch (err) {
    console.error('Failed to sync updated appointment with server:', err);
  }
};

export const deleteAppointment = async (id: string): Promise<void> => {
  const all = loadLocal<Appointment>(KEYS.APPOINTMENTS).filter(a => a.id !== id);
  saveLocal(KEYS.APPOINTMENTS, all);

  try {
    const res = await fetch(`/api/appointments/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('API deleteAppointment failed');
  } catch (err) {
    console.error('Failed to sync deleted appointment with server:', err);
  }
};

// ── CONTACTS ──────────────────────────────────────────

export const getContacts = async (): Promise<Contact[]> => {
  try {
    const res = await fetch('/api/contacts');
    if (!res.ok) throw new Error('Network response not ok');
    const data = await res.json();
    saveLocal(KEYS.CONTACTS, data);
    return data;
  } catch (err) {
    console.warn('API getContacts failed, using localStorage fallback:', err);
    return loadLocal<Contact>(KEYS.CONTACTS);
  }
};

export const saveContacts = async (data: Contact[]): Promise<void> => {
  saveLocal(KEYS.CONTACTS, data);
};

export const addContact = async (c: Contact): Promise<void> => {
  const all = loadLocal<Contact>(KEYS.CONTACTS);
  saveLocal(KEYS.CONTACTS, [...all, c]);

  try {
    const res = await fetch('/api/contacts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(c)
    });
    if (!res.ok) throw new Error('API addContact failed');
  } catch (err) {
    console.error('Failed to sync added contact with server:', err);
  }
};

export const updateContact = async (updated: Contact): Promise<void> => {
  const all = loadLocal<Contact>(KEYS.CONTACTS).map(c => c.id === updated.id ? updated : c);
  saveLocal(KEYS.CONTACTS, all);

  try {
    const res = await fetch(`/api/contacts/${updated.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated)
    });
    if (!res.ok) throw new Error('API updateContact failed');
  } catch (err) {
    console.error('Failed to sync updated contact with server:', err);
  }
};

export const deleteContact = async (id: string): Promise<void> => {
  const all = loadLocal<Contact>(KEYS.CONTACTS).filter(c => c.id !== id);
  saveLocal(KEYS.CONTACTS, all);

  try {
    const res = await fetch(`/api/contacts/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('API deleteContact failed');
  } catch (err) {
    console.error('Failed to sync deleted contact with server:', err);
  }
};

// ── DOCUMENTS ─────────────────────────────────────────

export const getDocuments = async (): Promise<Document[]> => {
  try {
    const res = await fetch('/api/documents');
    if (!res.ok) throw new Error('Network response not ok');
    const data = await res.json();
    saveLocal(KEYS.DOCUMENTS, data);
    return data;
  } catch (err) {
    console.warn('API getDocuments failed, using localStorage fallback:', err);
    return loadLocal<Document>(KEYS.DOCUMENTS);
  }
};

export const saveDocuments = async (data: Document[]): Promise<void> => {
  saveLocal(KEYS.DOCUMENTS, data);
};

export const addDocument = async (d: Document): Promise<void> => {
  const all = loadLocal<Document>(KEYS.DOCUMENTS);
  saveLocal(KEYS.DOCUMENTS, [...all, d]);

  try {
    const res = await fetch('/api/documents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(d)
    });
    if (!res.ok) throw new Error('API addDocument failed');
  } catch (err) {
    console.error('Failed to sync added document with server:', err);
  }
};

export const deleteDocument = async (id: string): Promise<void> => {
  const all = loadLocal<Document>(KEYS.DOCUMENTS).filter(d => d.id !== id);
  saveLocal(KEYS.DOCUMENTS, all);

  try {
    const res = await fetch(`/api/documents/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('API deleteDocument failed');
  } catch (err) {
    console.error('Failed to sync deleted document with server:', err);
  }
};

// Seed sample data if empty
export const seedSampleData = async (): Promise<void> => {
  if (loadLocal(KEYS.APPOINTMENTS).length === 0) {
    const today = new Date();
    const fmt = (d: Date) => d.toISOString().split('T')[0];
    const tom = new Date(today); tom.setDate(tom.getDate() + 1);
    const tom2 = new Date(today); tom2.setDate(tom2.getDate() + 2);

    const sample: Appointment[] = [
      {
        id: '1',
        title: 'Reunión con el Gobernador',
        description: 'Revisión del Plan Anual de Gestión 2026',
        date: fmt(today),
        time: '09:00',
        endTime: '10:00',
        location: 'Despacho del Gobernador — Piso 5',
        category: 'reunion',
        priority: 'alta',
        attendees: ['Gobernador', 'Secretario General', 'Director de Planificación'],
        createdAt: new Date().toISOString(),
      },
      {
        id: '2',
        title: 'Audiencia Pública — Municipio Vargas',
        description: 'Atención de solicitudes ciudadanas del municipio',
        date: fmt(today),
        time: '11:30',
        endTime: '13:00',
        location: 'Sala de Conferencias A',
        category: 'audiencia',
        priority: 'media',
        createdAt: new Date().toISOString(),
      },
      {
        id: '3',
        title: 'Llamada con Ministerio del Interior',
        description: 'Coordinación de fondos para proyectos sociales',
        date: fmt(tom),
        time: '10:00',
        endTime: '10:30',
        location: 'Llamada Telefónica',
        category: 'llamada',
        priority: 'alta',
        createdAt: new Date().toISOString(),
      },
      {
        id: '4',
        title: 'Firma de Acuerdos Municipales',
        description: 'Rúbrica de los convenios de cooperación intermunicipal',
        date: fmt(tom2),
        time: '15:00',
        endTime: '16:00',
        location: 'Sala Principal',
        category: 'evento',
        priority: 'alta',
        createdAt: new Date().toISOString(),
      },
    ];
    saveLocal(KEYS.APPOINTMENTS, sample);
  }

  if (loadLocal(KEYS.CONTACTS).length === 0) {
    const contacts: Contact[] = [
      { id: 'c1', name: 'Lcdo. Carlos Medina', title: 'Gobernador del Estado', institution: 'Gobernación', phone: '0212-555-1234', email: 'gobernador@gobernacion.gob.ve', category: 'gobernacion', createdAt: new Date().toISOString() },
      { id: 'c2', name: 'Dra. Ana Rodríguez', title: 'Secretaria General', institution: 'Gobernación', phone: '0212-555-1235', email: 'secretaria@gobernacion.gob.ve', category: 'gobernacion', createdAt: new Date().toISOString() },
      { id: 'c3', name: 'Ing. Pedro Gómez', title: 'Alcalde Municipal', institution: 'Alcaldía de Libertador', phone: '0414-123-4567', email: 'alcalde@alcaldialibertador.gob.ve', category: 'alcaldia', createdAt: new Date().toISOString() },
      { id: 'c4', name: 'Min. Laura Torres', title: 'Ministra del Interior', institution: 'Ministerio del Interior', phone: '0212-555-9999', email: 'ministra@ministerio.gob.ve', category: 'ministerio', createdAt: new Date().toISOString() },
    ];
    saveLocal(KEYS.CONTACTS, contacts);
  }
};
