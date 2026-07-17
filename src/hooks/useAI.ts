import { useState, useCallback } from 'react';
import { useToast } from '../context/ToastContext';


export const useAI = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState('');
  const { showToast } = useToast();

  const askAI = useCallback(async (prompt: string): Promise<string> => {
    setIsLoading(true);
    setResponse('');

    try {
      // Using Gemini API (free tier available)
      const apiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY || '';

      if (!apiKey) {
        // Demo mode - smart simulated responses
        await new Promise(r => setTimeout(r, 800));
        const lower = prompt.toLowerCase();

        let reply = '';
        if (lower.includes('agenda') || lower.includes('reunión') || lower.includes('reunion')) {
          reply = `📅 **Resumen de Agenda:**\n\nHoy tiene programadas reuniones importantes. Le recomiendo revisar el módulo de Calendario para una vista detallada. Puede agregar nuevas citas haciendo clic en "Nueva Cita" o diciéndome el nombre del evento y la hora.`;
        } else if (lower.includes('hola') || lower.includes('buenos') || lower.includes('buenas')) {
          const hour = new Date().getHours();
          const greeting = hour < 12 ? 'Buenos días' : hour < 18 ? 'Buenas tardes' : 'Buenas noches';
          reply = `🌟 ¡${greeting}! Soy el Asistente de IA del SIGOB. Estoy aquí para ayudarle a gestionar la agenda de la Secretaría Superior. ¿En qué le puedo asistir hoy?`;
        } else if (lower.includes('contacto') || lower.includes('funcionario') || lower.includes('alcalde')) {
          reply = `👤 **Directorio Institucional:**\n\nPuede buscar contactos en el módulo de Contactos. Allí encontrará el directorio de funcionarios, alcaldes municipales, ministerios y demás dependencias. ¿Desea que lo lleve allí?`;
        } else if (lower.includes('document') || lower.includes('archivo') || lower.includes('informe')) {
          reply = `📄 **Gestión Documental:**\n\nPuede subir, organizar y exportar documentos oficiales desde el módulo "Documentos". Soportamos formatos PDF, Word (.docx) y Excel (.xlsx). También puede exportar la agenda completa como PDF con un solo clic.`;
        } else if (lower.includes('exportar') || lower.includes('pdf') || lower.includes('excel')) {
          reply = `💾 **Exportación de Reportes:**\n\nPuede exportar la agenda en formato **PDF** o **Excel** desde el módulo de Calendario, haciendo clic en los botones de exportación. El reporte incluirá todas las citas del período seleccionado.`;
        } else {
          reply = `🤖 **Asistente SIGOB:**\n\nEntiendo su consulta: *"${prompt}"*.\n\nPuedo ayudarle con:\n• Gestión de la agenda y citas\n• Organización de documentos oficiales\n• Búsqueda de contactos institucionales\n• Exportación de reportes en PDF/Excel\n• Navegación por voz del sistema\n\n¿Desea que profundice en alguno de estos temas?`;
        }

        setResponse(reply);
        setIsLoading(false);
        return reply;
      }

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: `Eres el asistente de IA oficial del Sistema de Agenda de la Secretaría Superior de la Gobernación (SIGOB). 
                Ayudas con gestión de agenda, reuniones, documentos oficiales y contactos institucionales.
                Responde siempre en español, de forma profesional pero amable, y concisa.
                Consulta del usuario: ${prompt}`
              }]
            }]
          })
        }
      );

      const data = await res.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No pude generar una respuesta.';
      setResponse(text);
      setIsLoading(false);
      return text;

    } catch (_err) {
      showToast('Error al conectar con la IA. Modo sin conexión activo.', 'error');
      const fallback = 'El asistente de IA no está disponible en este momento. Por favor, intente más tarde o trabaje en modo manual.';
      setResponse(fallback);
      setIsLoading(false);
      return fallback;
    }
  }, [showToast]);

  return { isLoading, response, askAI, setResponse };
};
