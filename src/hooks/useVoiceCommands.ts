import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { parseVoiceIntent } from '../utils/intentParser';

// ──────────────────────────────────────────────────────
// SISTEMA DE EVENTOS GLOBALES
// Cada página escucha estos eventos y reacciona
// ──────────────────────────────────────────────────────
export const fireVoiceAction = (action: string, payload?: string) => {
  window.dispatchEvent(new CustomEvent('SIGOB_VOICE', { detail: { action, payload } }));
};

export const useVoiceAction = (action: string, handler: (payload?: string) => void) => {
  useEffect(() => {
    const listener = (e: Event) => {
      const ce = e as CustomEvent<{ action: string; payload?: string }>;
      if (ce.detail.action === action) handler(ce.detail.payload);
    };
    window.addEventListener('SIGOB_VOICE', listener);
    return () => window.removeEventListener('SIGOB_VOICE', listener);
  }, [action, handler]);
};

// ──────────────────────────────────────────────────────
// MAPA DE COMANDOS DE VOZ
// Formato: texto detectado → { tipo, accion, descripcion }
// ──────────────────────────────────────────────────────
type CommandType = 'navigate' | 'action' | 'search' | 'ai';

interface VoiceCommand {
  type: CommandType;
  action: string;
  path?: string;
  description: string;
}

const VOICE_COMMANDS: Array<{ triggers: string[]; command: VoiceCommand }> = [

  // ── NAVEGACIÓN ──────────────────────────────────────
  { triggers: ['inicio', 'dashboard', 'panel de control', 'panel', 'ir al inicio', 'ir a inicio', 'volver al inicio'],
    command: { type: 'navigate', action: '/', path: '/', description: 'Panel de Control' } },

  { triggers: ['calendario', 'agenda', 'ir al calendario', 'ir a calendario', 'abrir calendario', 'ver agenda'],
    command: { type: 'navigate', action: '/calendario', path: '/calendario', description: 'Calendario' } },

  { triggers: ['documentos', 'archivos', 'ir a documentos', 'ir a archivos', 'abrir documentos', 'gestión documental'],
    command: { type: 'navigate', action: '/documentos', path: '/documentos', description: 'Documentos' } },

  { triggers: ['contactos', 'ir a contactos', 'abrir contactos', 'directorio', 'funcionarios'],
    command: { type: 'navigate', action: '/contactos', path: '/contactos', description: 'Contactos' } },

  { triggers: ['asistente', 'inteligencia artificial', 'ia', 'abrir asistente', 'ir al asistente', 'chatbot'],
    command: { type: 'navigate', action: '/asistente', path: '/asistente', description: 'Asistente IA' } },

  { triggers: ['configuracion', 'configuración', 'ajustes', 'settings'],
    command: { type: 'navigate', action: '/configuracion', path: '/configuracion', description: 'Configuración' } },

  // ── ACCIONES: CALENDARIO ─────────────────────────────
  { triggers: ['nueva cita', 'crear cita', 'agregar cita', 'nueva reunión', 'crear reunión', 'agregar reunión', 'programar reunión', 'programar cita', 'añadir cita'],
    command: { type: 'action', action: 'open-new-appointment', description: 'Abrir formulario de nueva cita' } },

  { triggers: ['mes siguiente', 'siguiente mes', 'próximo mes', 'proximo mes', 'avanzar mes'],
    command: { type: 'action', action: 'next-month', description: 'Ir al mes siguiente' } },

  { triggers: ['mes anterior', 'mes pasado', 'mes previo', 'retroceder mes', 'volver mes'],
    command: { type: 'action', action: 'prev-month', description: 'Ir al mes anterior' } },

  { triggers: ['exportar pdf', 'exportar a pdf', 'descargar pdf', 'generar pdf', 'imprimir agenda'],
    command: { type: 'action', action: 'export-pdf', description: 'Exportar agenda en PDF' } },

  { triggers: ['exportar excel', 'exportar a excel', 'descargar excel', 'generar excel', 'exportar hoja de calculo'],
    command: { type: 'action', action: 'export-excel', description: 'Exportar agenda en Excel' } },

  // ── ACCIONES: DOCUMENTOS ─────────────────────────────
  { triggers: ['subir documento', 'cargar documento', 'nuevo documento', 'subir archivo', 'cargar archivo', 'adjuntar documento', 'añadir documento'],
    command: { type: 'action', action: 'open-upload-doc', description: 'Abrir formulario para subir documento' } },

  // ── ACCIONES: CONTACTOS ──────────────────────────────
  { triggers: ['nuevo contacto', 'agregar contacto', 'añadir contacto', 'crear contacto', 'registrar contacto'],
    command: { type: 'action', action: 'open-new-contact', description: 'Abrir formulario de nuevo contacto' } },

  // ── ACCIONES GENERALES ───────────────────────────────
  { triggers: ['limpiar busqueda', 'limpiar búsqueda', 'borrar busqueda', 'limpiar filtro'],
    command: { type: 'action', action: 'clear-search', description: 'Limpiar búsqueda' } },

  { triggers: ['cerrar', 'cerrar ventana', 'cerrar modal', 'cancelar'],
    command: { type: 'action', action: 'close-modal', description: 'Cerrar modal o formulario' } },

  { triggers: ['guardar', 'confirmar', 'aceptar', 'guardar cambios'],
    command: { type: 'action', action: 'confirm-save', description: 'Guardar formulario actual' } },

  // ── IA: Enviar mensaje al asistente ──────────────────
  { triggers: ['pregunta', 'consultar ia', 'preguntale a la ia', 'enviar mensaje'],
    command: { type: 'action', action: 'focus-ai-input', description: 'Enfocar campo del asistente IA' } },

  // ── BÚSQUEDA ─────────────────────────────────────────
  { triggers: ['buscar'],
    command: { type: 'search', action: 'search', description: 'Buscar en la página actual' } },
];

// ──────────────────────────────────────────────────────
// HOOK PRINCIPAL
// ──────────────────────────────────────────────────────
export const useVoiceCommands = () => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [lastCommand, setLastCommand] = useState('');
  const [isSupported] = useState(() =>
    !!(window as any).SpeechRecognition || !!(window as any).webkitSpeechRecognition
  );
  const [isPaused, setIsPaused] = useState(false);
  const recognitionRef = useRef<any>(null);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const normalize = (text: string) =>
    text.toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

  const processCommand = useCallback(async (rawText: string) => {
    const text = normalize(rawText);
    const apiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY || '';

    // ==========================================
    // CAPA 1: EJECUCIÓN SÚPER RÁPIDA (LOCAL)
    // ==========================================
    
    // 1A. Búsqueda explícita rápida
    const buscarMatch = text.match(/^buscar (.+)$/);
    if (buscarMatch) {
      const query = buscarMatch[1];
      setLastCommand(`Buscando: "${query}"`);
      showToast(`🔍 Buscando: "${query}"`, 'info');
      fireVoiceAction('search', query);
      setTranscript('');
      return;
    }

    // 1B. Extracción rápida de fecha (Ej: "el 20 de julio")
    const dateMatch = text.match(/(?:ir al|abrir el|el)?\s*(\d{1,2})\s+de\s+(\w+)(?:\s+de\s+(\d{4}))?/);
    if (dateMatch) {
      const day = dateMatch[1].padStart(2, '0');
      const monthMap: Record<string, string> = { enero: '01', febrero: '02', marzo: '03', abril: '04', mayo: '05', junio: '06', julio: '07', agosto: '08', septiembre: '09', octubre: '10', noviembre: '11', diciembre: '12' };
      const month = monthMap[dateMatch[2]];
      if (month) {
        const year = dateMatch[3] || String(new Date().getFullYear());
        const payload = `${year}-${month}-${day}`;
        setLastCommand(`Fecha: ${payload}`);
        showToast(`📅 Abriendo: ${day}/${month}`, 'success');
        fireVoiceAction('select-date', payload);
        setTranscript('');
        return;
      }
    }

    // 1C. Mapa de palabras clave rápidas (Navegación / Cierres)
    for (const { triggers, command } of VOICE_COMMANDS) {
      for (const trigger of triggers) {
        // Ejecutar si coincide mucho para ser ultra rápido
        if (text === normalize(trigger) || text.startsWith(normalize(trigger))) {
          setLastCommand(command.description);
          if (command.type === 'navigate' && command.path) {
            navigate(command.path);
            showToast(`🧭 Navegando: ${command.description}`, 'success', '⚡');
          } else if (command.type === 'action') {
            showToast(`⚡ ${command.description}`, 'success');
            fireVoiceAction(command.action);
          }
          setTranscript('');
          return;
        }
      }
    }

    // ==========================================
    // CAPA 2: INTELIGENCIA ARTIFICIAL (GEMINI)
    // Para oraciones complejas y múltiples tareas
    // ==========================================
    if (apiKey) {
      setLastCommand('Procesando instrucción...');
      showToast('🤖 Pensando...', 'info', '🧠');
      
      try {
        const commands = await parseVoiceIntent(rawText, apiKey);
        
        if (commands && commands.length > 0) {
          for (let i = 0; i < commands.length; i++) {
            const cmd = commands[i];
            
            // Solo esperar si hay múltiples comandos para no saturar la UI
            if (commands.length > 1 && i > 0) await new Promise(r => setTimeout(r, 400));

            setLastCommand(cmd.description);
            if (cmd.type === 'navigate' && cmd.path) {
              navigate(cmd.path);
              showToast(`🧭 ${cmd.description}`, 'success', '🤖');
            } else if (cmd.type === 'action') {
              showToast(`⚙️ ${cmd.description}`, 'success', '🤖');
              fireVoiceAction(cmd.action, cmd.payload);
            } else if (cmd.type === 'search' && cmd.payload) {
              showToast(`🔍 ${cmd.description}`, 'success', '🤖');
              fireVoiceAction('search', cmd.payload);
            }
          }
          setTranscript('');
          return;
        }
      } catch (err) {
        console.error('AI Intent Error:', err);
      }
    }

    // Si ni la capa local ni la IA entendieron
    setTranscript('');
  }, [navigate, showToast]);

  const startRecognition = useCallback(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'es-ES';
    recognition.maxAlternatives = 2;

    recognition.onresult = (event: any) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += t;
        } else {
          interimTranscript += t;
        }
      }

      setTranscript(finalTranscript || interimTranscript);
      if (finalTranscript) processCommand(finalTranscript);
    };

    recognition.onerror = (e: any) => {
      if (e.error !== 'no-speech') {
        setIsListening(false);
        showToast('Error con el micrófono. Verifica los permisos.', 'error', '🎤');
      }
    };

    recognition.onend = () => {
      // Auto-reiniciar si sigue activo y NO está pausado
      if (recognitionRef.current === recognition && !isPaused) {
        try { recognition.start(); } catch (_) {}
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [processCommand, showToast, isPaused]);

  const toggleListening = useCallback(() => {
    if (!isSupported) {
      showToast('Tu navegador no soporta reconocimiento de voz. Usa Chrome.', 'error');
      return;
    }

    if (isListening) {
      recognitionRef.current = null;
      setIsListening(false);
      setTranscript('');
      setLastCommand('');
      showToast('Micrófono desactivado', 'info', '🎤');
    } else {
      setIsListening(true);
      startRecognition();
      showToast('🎙️ ¡Sistema escuchando! Habla un comando.', 'success');
    }
  }, [isListening, isSupported, startRecognition, showToast]);

  // Escuchar eventos globales de pausa/reanudación
  useEffect(() => {
    const handlePause = () => {
      if (isListening && recognitionRef.current) {
        setIsPaused(true);
        recognitionRef.current.stop();
      }
    };
    const handleResume = () => {
      if (isListening) {
        setIsPaused(false);
        // Start recognition again after a short delay to let other recognizers clean up
        setTimeout(() => {
          startRecognition();
        }, 500);
      }
    };
    window.addEventListener('PAUSE_VOICE_COMMANDS', handlePause);
    window.addEventListener('RESUME_VOICE_COMMANDS', handleResume);
    return () => {
      window.removeEventListener('PAUSE_VOICE_COMMANDS', handlePause);
      window.removeEventListener('RESUME_VOICE_COMMANDS', handleResume);
    };
  }, [isListening, startRecognition]);

  // Limpiar al desmontar
  useEffect(() => {
    return () => { recognitionRef.current = null; };
  }, []);

  return { isListening: isListening && !isPaused, transcript, isSupported, lastCommand, toggleListening };
};
