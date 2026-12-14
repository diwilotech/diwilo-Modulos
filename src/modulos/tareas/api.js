// Tareas: el módulo central de tareas del negocio. Usa la MISMA tabla que Marketing (mk_tasks), así las tareas que crean Marketing,
// Mensajes, las automatizaciones y la IA aparecen aquí sin copiar nada, y Marketing sigue funcionando igual.
// Una tarea tiene estado (por hacer → en curso → en revisión / detenida → hecha o descartada), prioridad, responsable (persona o agente),
// pasos, de dónde viene (ref: whatsapp:chat:5, marketing:deal:12…) y, si espera una decisión, su pregunta y sus respuestas posibles.
//   CRUD   /api/tareas/tareas                      (filtros f_status, f_assignee, f_modulo, f_ref, f_priority)
//   GET    /api/tareas/tareas/:id                  una tarea
//   POST   /api/tareas/tareas/:id/mover            { estado, esperando?, motivo? } cambia el estado (detenida pide a quién se espera o por qué)
//   POST   /api/tareas/tareas/:id/preguntar        { pregunta, opciones? } la deja en revisión con lo que hay que decidir
//   POST   /api/tareas/tareas/:id/responder        { respuesta } guarda la decisión y la devuelve a «en curso»
//   POST   /api/tareas/tareas/:id/aceptar          una tarea sugerida pasa a ser del equipo
//   GET    /api/tareas/hoy                         vencidas, de hoy, próximos 7 días, en revisión, detenidas y sugeridas
//   GET    /api/tareas/summary                     indicador del Inicio
// Al terminar una tarea que se repite (diaria, semanal o mensual) se crea la siguiente.
import { json, readJson, HttpError } from '../../lib/http.js';
import { crud, today, addDays, addMonths, all, one, now } from '../../lib/crud.js';
import { audit } from '../../lib/audit.js';
import { Router } from '../../router.js';

const MOD = 'tareas', B = '/api/tareas';
export const ESTADOS = ['por_hacer', 'en_curso', 'revision', 'detenida', 'hecha', 'descartada'];
export const NOMBRE_ESTADO = { por_hacer: 'Por hacer', en_curso: 'En curso', revision: 'En revisión', detenida: 'Detenida', hecha: 'Hecha', descartada: 'Descartada' };
const CERRADAS = ['hecha', 'descartada'];
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const PRIORIDAD = "CASE priority WHEN 'alta' THEN 0 WHEN 'media' THEN 1 ELSE 2 END";

// Listas guardadas como JSON (pasos y opciones) y los campos que dependen del estado
function preparar(row, before = {}) {
  if (Array.isArray(row.steps)) row.steps = JSON.stringify(row.steps.slice(0, 30).map((p) => (typeof p === 'string' ? { texto: p.slice(0, 200), hecho: false } : { texto: String(p?.texto || '').slice(0, 200), hecho: !!p?.hecho })).filter((p) => p.texto));
  if (Array.isArray(row.options)) row.options = JSON.stringify(row.options.slice(0, 6).map((o) => String(o).slice(0, 60)).filter(Boolean));
  if (row.repeat === '') row.repeat = null;
  if (row.due_time != null && row.due_time !== '' && !HORA.test(row.due_time)) throw new HttpError(400, 'La hora debe ir como HH:MM');
  if (row.due_time === '') row.due_time = null;
  if ('status' in row) {
    const cerrada = CERRADAS.includes(row.status);
    row.done = cerrada ? 1 : 0;
    if (cerrada && !CERRADAS.includes(before.status)) row.done_at = now();
    if (!cerrada) row.done_at = null;
  } else if ('done' in row) {   // quien solo marca «hecha» (como Marketing) mueve también el estado
    row.status = row.done ? 'hecha' : (CERRADAS.includes(before.status) ? 'por_hacer' : before.status || 'por_hacer');
    row.done_at = row.done ? now() : null;
  }
}

const parse = (s, d) => { try { const v = JSON.parse(s); return Array.isArray(v) ? v : d; } catch { return d; } };
export function forma(r) {
  if (!r) return r;
  const hoy = today();
  return { ...r, steps: parse(r.steps, []), options: parse(r.options, []), suggested: !!r.suggested, done: !!r.done,
    vencida: !CERRADAS.includes(r.status) && !!r.due_date && r.due_date < hoy };
}

export const ENTITIES = {
  tareas: { table: 'mk_tasks', label: 'la tarea', title: 'title', search: ['title', 'notes', 'assignee', 'tags', 'waiting_on'], borrar: 'tenant',
    order: `done, ${PRIORIDAD}, COALESCE(due_date, '9999'), COALESCE(due_time, '99'), created_at DESC`,
    fields: { title: 'text!', notes: 'long', status: ESTADOS, priority: ['media', 'alta', 'baja'], due_date: 'date', due_time: 'text',
      assignee: 'text', assignee_kind: ['persona', 'agente'], steps: 'json', ref: 'text', modulo: 'text', contact_id: 'int', deal_id: 'int',
      waiting_on: 'text', blocked_reason: 'text', question: 'long', options: 'json', answer: 'long', suggested: 'bool', repeat: ['', 'diaria', 'semanal', 'mensual'], tags: 'text' },
    refs: { contact_id: 'mk_contacts', deal_id: 'mk_deals' },
    beforeCreate(c, row) { preparar(row); row.source = 'manual'; if (!row.modulo) row.modulo = MOD; },
    beforeUpdate(c, row, before) { preparar(row, before); },
    async afterUpdate(c, id, row, before) { if (row.status === 'hecha' && before.status !== 'hecha') await siguiente(c, before); },
    decorate: (c, rows) => rows.map(forma) },
};
const api = crud(new Router(), { base: B, modulo: MOD, entities: ENTITIES });
export { api };

// Tarea que se repite: al terminarla nace la siguiente, con la fecha corrida y los pasos sin marcar
export async function siguiente(c, t) {
  if (!['diaria', 'semanal', 'mensual'].includes(t.repeat)) return null;
  const base = t.due_date && t.due_date > today() ? t.due_date : (t.due_date || today());
  const fecha = t.repeat === 'diaria' ? addDays(base, 1) : t.repeat === 'semanal' ? addDays(base, 7) : addMonths(base, 1);
  const pasos = parse(t.steps, []).map((p) => ({ texto: p.texto, hecho: false }));
  const r = await api.create(c, 'tareas', { title: t.title, notes: t.notes, priority: t.priority, due_date: fecha, due_time: t.due_time, assignee: t.assignee, assignee_kind: t.assignee_kind,
    steps: pasos, ref: t.ref, modulo: t.modulo, contact_id: t.contact_id, deal_id: t.deal_id, repeat: t.repeat, tags: t.tags });
  return { id: r.id, due_date: fecha };
}

const idDe = (c) => { const id = Number(c.params.id); if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Id no válido'); return id; };
const TXT = (v, n = 300) => (v == null ? '' : String(v).trim().slice(0, n));

export async function mover(c, id, { estado, esperando, motivo } = {}) {
  if (!ESTADOS.includes(estado)) throw new HttpError(400, `Estado no válido: usa ${ESTADOS.join(', ')}`);
  const cambio = { status: estado };
  if (estado === 'detenida') {
    if (!TXT(esperando) && !TXT(motivo)) throw new HttpError(400, 'Para detenerla di a quién se espera o por qué');
    cambio.waiting_on = TXT(esperando) || null; cambio.blocked_reason = TXT(motivo) || null;
  } else { cambio.waiting_on = null; cambio.blocked_reason = null; }
  await api.update(c, 'tareas', id, cambio);
  return forma(await api.get(c, 'tareas', id));
}

export async function preguntar(c, id, { pregunta, opciones } = {}) {
  if (!TXT(pregunta)) throw new HttpError(400, 'Falta la pregunta');
  await api.update(c, 'tareas', id, { status: 'revision', question: TXT(pregunta, 1000), options: Array.isArray(opciones) ? opciones : [], answer: null });
  return forma(await api.get(c, 'tareas', id));
}

export async function responder(c, id, { respuesta } = {}) {
  const t = await api.get(c, 'tareas', id);
  if (!TXT(respuesta)) throw new HttpError(400, 'Falta la respuesta');
  if (t.status !== 'revision') throw new HttpError(409, 'Esta tarea no está esperando una respuesta');
  await api.update(c, 'tareas', id, { answer: TXT(respuesta, 1000), status: 'en_curso' });
  return forma(await api.get(c, 'tareas', id));
}

export async function aceptar(c, id) {
  const t = await api.get(c, 'tareas', id);
  if (!t.suggested) return forma(t);
  await c.env.DB.prepare('UPDATE mk_tasks SET suggested = 0, updated_at = ? WHERE id = ? AND business_id = ?').bind(now(), id, c.businessId).run();
  await audit(c, `Aceptó la tarea sugerida «${String(t.title).slice(0, 60)}»`, { modulo: MOD });
  return forma(await api.get(c, 'tareas', id));
}

// La vista de hoy: lo que pide atención primero
export async function hoy(c) {
  const d = today(), semana = addDays(d, 7);
  const abiertas = (await all(c.env, `SELECT * FROM mk_tasks WHERE business_id = ? AND done = 0 ORDER BY ${PRIORIDAD}, COALESCE(due_date, '9999'), COALESCE(due_time, '99'), created_at DESC LIMIT 500`, c.businessId)).map(forma);
  const activas = abiertas.filter((t) => !t.suggested);
  const grupo = (f) => activas.filter(f);
  const out = {
    fecha: d,
    vencidas: grupo((t) => t.due_date && t.due_date < d && !['revision', 'detenida'].includes(t.status)),
    hoy: grupo((t) => t.due_date === d && !['revision', 'detenida'].includes(t.status)),
    proximas: grupo((t) => t.due_date && t.due_date > d && t.due_date <= semana && !['revision', 'detenida'].includes(t.status)),
    sin_fecha: grupo((t) => !t.due_date && !['revision', 'detenida'].includes(t.status)).slice(0, 20),
    revision: grupo((t) => t.status === 'revision'),
    detenidas: grupo((t) => t.status === 'detenida'),
    sugeridas: abiertas.filter((t) => t.suggested),
  };
  out.conteo = { abiertas: activas.length, vencidas: out.vencidas.length, hoy: out.hoy.length, revision: out.revision.length, detenidas: out.detenidas.length, sugeridas: out.sugeridas.length };
  return out;
}

export async function resumen(c) {
  const d = today();
  const r = await one(c.env, `SELECT SUM(CASE WHEN done = 0 AND suggested = 0 THEN 1 ELSE 0 END) AS abiertas,
      SUM(CASE WHEN done = 0 AND suggested = 0 AND due_date < ? AND status NOT IN ('revision','detenida') THEN 1 ELSE 0 END) AS vencidas,
      SUM(CASE WHEN done = 0 AND suggested = 0 AND due_date = ? THEN 1 ELSE 0 END) AS hoy,
      SUM(CASE WHEN done = 0 AND status = 'revision' THEN 1 ELSE 0 END) AS revision,
      SUM(CASE WHEN done = 0 AND status = 'detenida' THEN 1 ELSE 0 END) AS detenidas,
      SUM(CASE WHEN done = 0 AND suggested = 1 THEN 1 ELSE 0 END) AS sugeridas,
      SUM(CASE WHEN status = 'hecha' AND done_at >= ? THEN 1 ELSE 0 END) AS hechas_semana
    FROM mk_tasks WHERE business_id = ?`, d, d, Date.now() - 7 * 86400000, c.businessId);
  return Object.fromEntries(Object.entries(r || {}).map(([k, v]) => [k, Number(v) || 0]));
}

export function routes(r) {
  crud(r, { base: B, modulo: MOD, entities: ENTITIES });
  r.get(`${B}/tareas/:id`, `tenant:${MOD}`, async (c) => json(forma(await api.get(c, 'tareas', idDe(c)))));
  r.post(`${B}/tareas/:id/mover`, `tenant:${MOD}`, async (c) => json(await mover(c, idDe(c), await readJson(c.req))));
  r.post(`${B}/tareas/:id/preguntar`, `tenant:${MOD}`, async (c) => json(await preguntar(c, idDe(c), await readJson(c.req))));
  r.post(`${B}/tareas/:id/responder`, `tenant:${MOD}`, async (c) => json(await responder(c, idDe(c), await readJson(c.req))));
  r.post(`${B}/tareas/:id/aceptar`, `tenant:${MOD}`, async (c) => json(await aceptar(c, idDe(c))));
  r.get(`${B}/hoy`, `tenant:${MOD}`, async (c) => json(await hoy(c)));
  r.get(`${B}/summary`, `tenant:${MOD}`, async (c) => {
    const s = await resumen(c);
    const detalle = [s.vencidas && `${s.vencidas} ${s.vencidas === 1 ? 'vencida' : 'vencidas'}`, s.hoy && `${s.hoy} para hoy`, s.revision && `${s.revision} en revisión`].filter(Boolean).join(' · ') || 'Nada vencido';
    return json({ ...s, titulo: 'Tareas', icono: 'bi-check2-square', valor: `${s.abiertas} ${s.abiertas === 1 ? 'abierta' : 'abiertas'}`, detalle });
  });
}
