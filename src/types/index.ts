// Types for SIGOB application

export interface Appointment {
  id: string;
  title: string;
  description?: string;
  date: string; // ISO date string
  time: string; // HH:MM
  endTime?: string;
  location?: string;
  category: 'reunion' | 'audiencia' | 'evento' | 'llamada' | 'otro';
  priority: 'alta' | 'media' | 'baja';
  attendees?: string[];
  documents?: string[];
  createdAt: string;
}

export interface Contact {
  id: string;
  name: string;
  title: string;
  institution: string;
  phone?: string;
  email?: string;
  category: 'gobernacion' | 'alcaldia' | 'ministerio' | 'empresa' | 'otro';
  notes?: string;
  createdAt: string;
}

export interface Document {
  id: string;
  name: string;
  type: 'pdf' | 'docx' | 'xlsx' | 'otro';
  size: number; // bytes
  category: 'oficio' | 'informe' | 'memorando' | 'acuerdo' | 'otro';
  description?: string;
  appointmentId?: string;
  createdAt: string;
  dataUrl?: string; // base64
}

export type CategoryColor = {
  [key: string]: string;
};

export const APPOINTMENT_CATEGORY_LABELS: Record<Appointment['category'], string> = {
  reunion: 'Reunión',
  audiencia: 'Audiencia',
  evento: 'Evento',
  llamada: 'Llamada',
  otro: 'Otro',
};

export const APPOINTMENT_PRIORITY_LABELS: Record<Appointment['priority'], string> = {
  alta: 'Alta',
  media: 'Media',
  baja: 'Baja',
};

export const CONTACT_CATEGORY_LABELS: Record<Contact['category'], string> = {
  gobernacion: 'Gobernación',
  alcaldia: 'Alcaldía',
  ministerio: 'Ministerio',
  empresa: 'Empresa',
  otro: 'Otro',
};
