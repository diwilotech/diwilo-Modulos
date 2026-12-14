// Herramientas de IA del módulo Tareas (MCP, IA Diwilo, agentes y el chat de administrador). Mismas reglas de la API: validaciones, negocio y bitácora.
import { api, hoy, mover, preguntar, responder, aceptar, resumen, forma, ESTADOS } from './api.js';

const S = (props, required = []) => ({ type: 'object', properties: props, ...(required.length ? { required } : {}), additionalProperties: false });
const str = (description) => ({ type: 'string', ...(description ? { description } : {}) });
const num = (description) => ({ type: 'number', ...(description ? { description } : {}) });
const ESTADO = { type: 'string', enum: ESTADOS, description: 'por_hacer, en_curso, revision (espera una decisión), detenida (espera a alguien), hecha o descartada' };
const PRIORIDAD = { type: 'string', enum: ['alta', 'media', 'baja'] };
const LISTA = (description) => ({ type: 'array', items: { type: 'string' }, description });
// Lo que la IA necesita de cada tarea (sin columnas internas)
const corta = (t) => ({ id: t.id, titulo: t.title, estado: t.status, prioridad: t.priority, para: t.due_date, hora: t.due_time, responsable: t.assignee, es_agente: t.assignee_kind === 'agente',
  vencida: t.vencida, sugerida: t.suggested, pasos: t.steps, origen: t.ref || t.modulo, esperando: t.waiting_on, motivo: t.blocked_reason, pregunta: t.question, opciones: t.options, respuesta: t.answer, repite: t.repeat, notas: t.notes });
const datos = (a) => Object.fromEntries(Object.entries({ title: a.titulo, notes: a.notas, priority: a.prioridad, due_date: a.para, due_time: a.hora, assignee: a.responsable,
  assignee_kind: a.es_agente === undefined ? undefined : a.es_agente ? 'agente' : 'persona', steps: a.pasos, ref: a.origen, contact_id: a.contacto_id, repeat: a.repite, tags: a.etiquetas }).filter(([, v]) => v !== undefined));

export default [
  { name: 'tareas.hoy', modulo: 'tareas', rol: 'staff', tipo: 'lectura',
    description: 'Lo que pide atención hoy en Tareas: vencidas, de hoy, próximos 7 días, en revisión (esperan una decisión), detenidas (esperan a alguien) y sugeridas por aceptar. Úsala cuando pregunten qué hay que hacer o qué está atrasado.',
    inputSchema: S({}), run: async (c) => { const h = await hoy(c); return { fecha: h.fecha, conteo: h.conteo, ...Object.fromEntries(['vencidas', 'hoy', 'proximas', 'revision', 'detenidas', 'sugeridas', 'sin_fecha'].map((k) => [k, h[k].map(corta)])) }; } },
  { name: 'tareas.resumen', modulo: 'tareas', rol: 'staff', tipo: 'lectura',
    description: 'Cuántas tareas hay abiertas, vencidas, para hoy, en revisión, detenidas, sugeridas y hechas en los últimos 7 días.',
    inputSchema: S({}), run: (c) => resumen(c) },
  { name: 'tareas.listar', modulo: 'tareas', rol: 'staff', tipo: 'lectura',
    description: 'Busca tareas por texto, estado, responsable, prioridad u origen (p. ej. «whatsapp:chat:5»). Devuelve su id para editarlas o moverlas.',
    inputSchema: S({ texto: str('Palabras del título, notas o responsable'), estado: ESTADO, responsable: str(), prioridad: PRIORIDAD, origen: str('ref exacta, p. ej. marketing:deal:12') }),
    run: async (c, a) => ({ tareas: (await api.list(c, 'tareas', new URLSearchParams({ q: a.texto || '', f_status: a.estado || '', f_assignee: a.responsable || '', f_priority: a.prioridad || '', f_ref: a.origen || '', limit: '100' }))).map(corta) }) },
  { name: 'tareas.crear', modulo: 'tareas', rol: 'staff', tipo: 'escritura',
    description: 'Crea una tarea. Con `sugerida: true` queda como sugerencia que alguien del equipo acepta (úsalo cuando la idea es tuya y no te la pidieron). `pasos` es una lista corta de pasos; `repite` la vuelve a crear al terminarla.',
    inputSchema: S({ titulo: str('Qué hay que hacer, empezando por un verbo'), notas: str(), prioridad: PRIORIDAD, para: str('AAAA-MM-DD'), hora: str('HH:MM'), responsable: str('Nombre de la persona o del agente'), es_agente: { type: 'boolean' },
      pasos: LISTA('Pasos, uno por ítem'), origen: str('De dónde viene: whatsapp:chat:<id>, marketing:deal:<id>, proyectos:quote:<id>…'), contacto_id: num('Id del contacto de Marketing'),
      repite: { type: 'string', enum: ['diaria', 'semanal', 'mensual'] }, etiquetas: str('Separadas por coma'), sugerida: { type: 'boolean' } }, ['titulo']),
    run: async (c, a) => {
      const r = await api.create(c, 'tareas', { ...datos(a), suggested: !!a.sugerida, modulo: c.ctx?.via === 'mcp' ? 'mcp' : 'tareas' });
      return { id: r.id, creada: true, sugerida: !!a.sugerida };
    } },
  { name: 'tareas.editar', modulo: 'tareas', rol: 'staff', tipo: 'escritura',
    description: 'Cambia el título, notas, prioridad, fecha, hora, responsable, pasos, origen, repetición o etiquetas de una tarea (id de tareas.listar). Para el estado usa tareas.mover.',
    inputSchema: S({ id: num(), titulo: str(), notas: str(), prioridad: PRIORIDAD, para: str('AAAA-MM-DD'), hora: str('HH:MM'), responsable: str(), es_agente: { type: 'boolean' }, pasos: LISTA(), origen: str(), contacto_id: num(),
      repite: { type: 'string', enum: ['', 'diaria', 'semanal', 'mensual'] }, etiquetas: str() }, ['id']),
    run: async (c, a) => { await api.update(c, 'tareas', Number(a.id), datos(a)); return corta(forma(await api.get(c, 'tareas', Number(a.id)))); } },
  { name: 'tareas.mover', modulo: 'tareas', rol: 'staff', tipo: 'escritura',
    description: 'Cambia el estado de una tarea. Para «detenida» di a quién se espera (`esperando`) o por qué (`motivo`). Para pedir una decisión usa tareas.preguntar.',
    inputSchema: S({ id: num(), estado: ESTADO, esperando: str('Persona o empresa a la que se espera'), motivo: str() }, ['id', 'estado']),
    run: async (c, a) => corta(await mover(c, Number(a.id), a)) },
  { name: 'tareas.completar', modulo: 'tareas', rol: 'staff', tipo: 'escritura',
    description: 'Marca una tarea como hecha. Si se repite, se crea la siguiente.',
    inputSchema: S({ id: num() }, ['id']),
    run: async (c, a) => corta(await mover(c, Number(a.id), { estado: 'hecha' })) },
  { name: 'tareas.preguntar', modulo: 'tareas', rol: 'staff', tipo: 'escritura',
    description: 'Deja una tarea en revisión con la decisión que necesita de una persona: la pregunta y, si son pocas, las respuestas posibles. La persona la ve en «En revisión» y responde allí.',
    inputSchema: S({ id: num(), pregunta: str('Una pregunta corta y clara'), opciones: LISTA('2 a 4 respuestas posibles') }, ['id', 'pregunta']),
    run: async (c, a) => corta(await preguntar(c, Number(a.id), { pregunta: a.pregunta, opciones: a.opciones })) },
  { name: 'tareas.responder', modulo: 'tareas', rol: 'staff', tipo: 'escritura',
    description: 'Guarda la respuesta de la persona a una tarea en revisión y la devuelve a «en curso». Solo con lo que la persona dijo.',
    inputSchema: S({ id: num(), respuesta: str() }, ['id', 'respuesta']),
    run: async (c, a) => corta(await responder(c, Number(a.id), { respuesta: a.respuesta })) },
  { name: 'tareas.aceptar', modulo: 'tareas', rol: 'staff', tipo: 'escritura',
    description: 'Acepta una tarea sugerida: deja de ser sugerencia y pasa a ser del equipo. Solo cuando la persona lo pide.',
    inputSchema: S({ id: num() }, ['id']),
    run: async (c, a) => corta(await aceptar(c, Number(a.id))) },
  { name: 'tareas.borrar', modulo: 'tareas', rol: 'staff', tipo: 'escritura',
    description: 'Borra una tarea (id de tareas.listar). Para dejar constancia de que no se hará, mejor muévela a «descartada».',
    inputSchema: S({ id: num() }, ['id']),
    run: async (c, a) => api.remove(c, 'tareas', Number(a.id)) },
];
