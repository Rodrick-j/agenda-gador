/**
 * useVoiceDictation — Dictado por voz para formularios
 * Escucha una frase completa y extrae los datos de la cita
 */
import { useState, useCallback, useRef } from 'react';
import type { Appointment } from '../types';
import { format } from 'date-fns';

interface ParsedAppointment {
  title?: string;
  date?: string;
  time?: string;
  endTime?: string;
  location?: string;
  category?: Appointment['category'];
  priority?: Appointment['priority'];
}

// ── Ayudantes de parseo ───────────────────────────────
const normalize = (t: string) =>
  t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

const MONTH_MAP: Record<string, string> = {
  enero: '01', febrero: '02', marzo: '03', abril: '04', mayo: '05', junio: '06',
  julio: '07', agosto: '08', septiembre: '09', octubre: '10', noviembre: '11', diciembre: '12',
};

const CATEGORY_KEYWORDS: Array<{ words: string[]; cat: Appointment['category'] }> = [
  { words: ['reunion', 'reunión', 'junta', 'sesion', 'sesión'], cat: 'reunion' },
  { words: ['audiencia', 'atencion', 'atención', 'publico'], cat: 'audiencia' },
  { words: ['llamada', 'llamar', 'telefono', 'llamar', 'comunicacion'], cat: 'llamada' },
  { words: ['evento', 'acto', 'ceremonia', 'firma', 'inauguracion'], cat: 'evento' },
];

const PRIORITY_KEYWORDS: Array<{ words: string[]; pri: Appointment['priority'] }> = [
  { words: ['urgente', 'importante', 'alta prioridad', 'critica', 'prioritaria'], pri: 'alta' },
  { words: ['baja prioridad', 'sin urgencia', 'cuando pueda'], pri: 'baja' },
];

/** Convierte "3" "3pm" "15" "3:30" "3:30pm" → "HH:MM" */
const parseTime = (raw: string): string | undefined => {
  const n = normalize(raw);
  // e.g. "3pm" → 15:00
  const pmMatch = n.match(/^(\d{1,2})(?::(\d{2}))?\s*pm$/);
  if (pmMatch) {
    let h = parseInt(pmMatch[1]);
    if (h !== 12) h += 12;
    const m = pmMatch[2] || '00';
    return `${String(h).padStart(2, '0')}:${m}`;
  }
  // "3am" → 03:00
  const amMatch = n.match(/^(\d{1,2})(?::(\d{2}))?\s*am$/);
  if (amMatch) {
    const h = parseInt(amMatch[1]) % 12;
    const m = amMatch[2] || '00';
    return `${String(h).padStart(2, '0')}:${m}`;
  }
  // plain "15" or "15:30"
  const plainMatch = n.match(/^(\d{1,2})(?::(\d{2}))?$/);
  if (plainMatch) {
    const h = parseInt(plainMatch[1]);
    const m = plainMatch[2] || '00';
    return `${String(h).padStart(2, '0')}:${m}`;
  }
  return undefined;
};

/** Extrae datos de una frase en lenguaje natural */
export const parseAppointmentFromSpeech = (text: string, baseDate: Date): ParsedAppointment => {
  const n = normalize(text);
  const result: ParsedAppointment = {};

  // ── Fecha ──────────────────────────────────────────
  // "el 5 de julio" / "el 15 de agosto de 2026"
  const dateMatch = n.match(/(?:el\s+)?(\d{1,2})\s+de\s+(\w+)(?:\s+de\s+(\d{4}))?/);
  if (dateMatch) {
    const day = dateMatch[1].padStart(2, '0');
    const monthWord = normalize(dateMatch[2]);
    const month = MONTH_MAP[monthWord];
    const year = dateMatch[3] || String(new Date().getFullYear());
    if (month) result.date = `${year}-${month}-${day}`;
  } else {
    // "hoy" / "mañana"
    if (n.includes('hoy')) {
      result.date = format(baseDate, 'yyyy-MM-dd');
    } else if (n.includes('manana') || n.includes('mañana')) {
      const tm = new Date(baseDate); tm.setDate(tm.getDate() + 1);
      result.date = format(tm, 'yyyy-MM-dd');
    } else if (n.includes('pasado manana') || n.includes('pasado mañana')) {
      const tm = new Date(baseDate); tm.setDate(tm.getDate() + 2);
      result.date = format(tm, 'yyyy-MM-dd');
    }
  }

  // ── Hora ──────────────────────────────────────────
  // "a las 3pm" / "a las 3:30" / "a las 15:00"
  const timeMatch = n.match(/a\s+las?\s+(\d{1,2}(?::\d{2})?(?:\s*(?:am|pm))?)/);
  if (timeMatch) {
    const parsed = parseTime(timeMatch[1]);
    if (parsed) {
      result.time = parsed;
      // Hora fin = hora inicio + 1h
      const [hh, mm] = parsed.split(':').map(Number);
      const endH = (hh + 1) % 24;
      result.endTime = `${String(endH).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    }
  }

  // ── Ubicación ─────────────────────────────────────
  // "en [lugar]" → capturar todo lo que siga a "en "
  // pero ignorar "en la tarde", "en la mañana"
  const locMatch = n.match(/en\s+((?!la tarde|la manana|la mañana|la noche|el\s+\d)\w[\w\s,\-\.]+?)(?:\s+(?:a las?|el|con|prioridad|urgente|categoria)|$)/);
  if (locMatch) {
    result.location = locMatch[1].trim()
      .split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }

  // ── Categoría ─────────────────────────────────────
  for (const { words, cat } of CATEGORY_KEYWORDS) {
    if (words.some(w => n.includes(w))) {
      result.category = cat;
      break;
    }
  }

  // ── Prioridad ─────────────────────────────────────
  for (const { words, pri } of PRIORITY_KEYWORDS) {
    if (words.some(w => n.includes(w))) {
      result.priority = pri;
      break;
    }
  }

  // ── Título ────────────────────────────────────────
  // Extraer todo lo relevante como título, limpiando preposiciones de tiempo/lugar
  let title = text;
  // Quitar frases de tiempo, lugar al final
  title = title
    .replace(/\s+el\s+\d{1,2}\s+de\s+\w+(\s+de\s+\d{4})?/gi, '')
    .replace(/\s+hoy|mañana|manana|pasado mañana/gi, '')
    .replace(/\s+a\s+las?\s+\d{1,2}(?::\d{2})?(?:\s*(?:am|pm))?/gi, '')
    .replace(/\s+en\s+[\w\s,\-\.]+$/gi, '')
    .replace(/\s+(urgente|importante|prioritaria|alta prioridad|baja prioridad)/gi, '')
    .replace(/^(agenda|cita|reunion|reunión|agendar|crear|nueva|programar)\s+/i, '')
    .trim();

  if (title.length > 3) {
    result.title = title.charAt(0).toUpperCase() + title.slice(1);
  }

  return result;
};

// ── Hook principal ─────────────────────────────────────
export const useVoiceDictation = () => {
  const [isDictating, setIsDictating] = useState(false);
  const [dictationText, setDictationText] = useState('');
  const recognitionRef = useRef<any>(null);

  const startDictation = useCallback((onResult: (parsed: ParsedAppointment, raw: string) => void, baseDate: Date) => {
    // Pausar el listener global para liberar el micrófono
    window.dispatchEvent(new CustomEvent('PAUSE_VOICE_COMMANDS'));

    // Darle un pequeño tiempo al global para que suelte el recurso
    setTimeout(() => {
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SR) {
        alert('Tu navegador no soporta reconocimiento de voz. Usa Chrome.');
        return;
      }

    const recognition = new SR();
    recognition.lang = 'es-ES';
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsDictating(true);
      setDictationText('');
    };

    recognition.onresult = (event: any) => {
      let interim = '';
      let final = '';
      for (let i = 0; i < event.results.length; i++) {
        if (event.results[i].isFinal) final += event.results[i][0].transcript;
        else interim += event.results[i][0].transcript;
      }
      setDictationText(final || interim);
      if (final) {
        const parsed = parseAppointmentFromSpeech(final, baseDate);
        onResult(parsed, final);
        setIsDictating(false);
        recognitionRef.current = null;
        // NOTA: No reanudamos aquí el global, ya que el modal de confirmación
        // usará su propia instancia. La reanudación final ocurre cuando se cierra el modal o finaliza el guardado.
      }
    };

    recognition.onerror = () => {
      setIsDictating(false);
      recognitionRef.current = null;
      window.dispatchEvent(new CustomEvent('RESUME_VOICE_COMMANDS'));
    };

    recognition.onend = () => {
      setIsDictating(false);
      recognitionRef.current = null;
      // No reanudar global si tuvo éxito para dar paso a la confirmación
    };

    recognitionRef.current = recognition;
    recognition.start();
    }, 400); // 400ms para permitir que el global libere
  }, []);

  const stopDictation = useCallback(() => {
    recognitionRef.current?.stop();
    setIsDictating(false);
    setDictationText('');
    window.dispatchEvent(new CustomEvent('RESUME_VOICE_COMMANDS'));
  }, []);

  return { isDictating, dictationText, startDictation, stopDictation };
};
