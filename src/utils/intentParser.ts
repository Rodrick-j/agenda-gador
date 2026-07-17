export interface ParsedCommand {
  type: 'navigate' | 'action' | 'search';
  action: string;
  path?: string;
  payload?: any;
  description: string;
}

const SYSTEM_PROMPT = `
Eres el cerebro de IA de un Sistema de Gestión (SIGOB) para la Gobernación.
Tu tarea es traducir el lenguaje natural hablado por el usuario en una lista estructurada de comandos en formato JSON.
El usuario puede pedir múltiples cosas en una sola frase. Extrae TODAS las intenciones en el orden lógico de ejecución.

Comandos disponibles:
1. Navegación (type: "navigate")
   - action: "/" (Inicio)
   - action: "/calendario"
   - action: "/documentos"
   - action: "/contactos"
   - action: "/asistente"
   - action: "/configuracion"

2. Búsqueda (type: "search")
   - action: "search"
   - payload: "el texto a buscar" (solo la palabra clave, sin artículos)

3. Acciones de Calendario (type: "action")
   - action: "open-new-appointment" (Crear nueva cita/reunión)
   - action: "next-month"
   - action: "prev-month"
   - action: "export-pdf"
   - action: "export-excel"
   - action: "select-date", payload: "YYYY-MM-DD" (Seleccionar/ver una fecha específica del calendario, extraer del texto la fecha correcta. Ej: "el 20 de julio" -> "2026-07-20")

4. Acciones de Documentos (type: "action")
   - action: "open-upload-doc" (Subir documento/archivo)

5. Acciones de Contactos (type: "action")
   - action: "open-new-contact" (Crear/Agregar contacto)

6. Acciones Generales (type: "action")
   - action: "close-modal" (Cerrar)
   - action: "confirm-save" (Guardar/Confirmar)
   - action: "clear-search" (Limpiar búsqueda)

Reglas Críticas:
- RESPONDE ÚNICAMENTE CON UN ARRAY DE OBJETOS JSON, sin texto adicional, sin formato markdown (\`\`\`json).
- Cada objeto debe tener: "type", "action", "description" (texto breve para mostrar al usuario), y opcionalmente "path" o "payload".
- Si no entiendes el comando o no se relaciona con la aplicación, devuelve un array vacío [].
- Ejemplo de usuario: "Ve a documentos y busca el informe mensual, luego abre el asistente"
- Ejemplo de salida JSON:
[
  {"type": "navigate", "action": "/documentos", "path": "/documentos", "description": "Abriendo Documentos"},
  {"type": "search", "action": "search", "payload": "informe mensual", "description": "Buscando 'informe mensual'"},
  {"type": "navigate", "action": "/asistente", "path": "/asistente", "description": "Abriendo Asistente"}
]
`;

export const parseVoiceIntent = async (transcript: string, apiKey: string): Promise<ParsedCommand[]> => {
  if (!apiKey) {
    throw new Error('API Key no configurada');
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: SYSTEM_PROMPT },
              { text: `Frase del usuario: "${transcript}"` }
            ]
          }]
        })
      }
    );

    const data = await res.json();
    let text = data.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
    
    // Limpiar markdown si Gemini lo incluye a pesar de la instrucción
    text = text.replace(/\`\`\`json/g, '').replace(/\`\`\`/g, '').trim();

    const commands: ParsedCommand[] = JSON.parse(text);
    return commands;
  } catch (err) {
    console.error('Error procesando intención con IA:', err);
    return [];
  }
};
