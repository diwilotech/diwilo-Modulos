// Marketing (Marketing Hub de Diwilo, por negocio). Ver: todo el equipo; borrar: propietario y administrador.
//   CRUD   /api/marketing/{contacts|deals|campaigns|spend|tasks|automations|lists|list_items|tools}
//   GET    /api/marketing/pipelines                     pipelines con sus etapas · POST { name, stages } · PATCH/DELETE /:id (propietario o administrador)
//   GET    /api/marketing/pipelines/:id/informe?from=&to=  conversión entre etapas, días por etapa y motivos de pérdida
//   /api/marketing/difusiones                           GET lista · POST crear { nombre, canal, bandeja_id, plantilla|asunto+mensaje, segmento } · POST /vista · POST /:id/enviar (por tandas) · DELETE
//   /api/marketing/suscripciones                       suscriptores por correo (blog de los sitios, boletín): suscripciones.js
//   GET    /api/marketing/seguimientos                  oportunidades abiertas con su próximo paso (vencidas primero)
//   GET    /api/marketing/summary?from=&to=             leads, embudo, campañas (gasto, costo por lead, ROI, clics), tareas
//   GET    /api/marketing/resumen                       widget del dashboard
//   GET    /api/marketing/campaigns/:id/links           links de rastreo de la campaña · POST { platform, target }
//   DELETE /api/marketing/links/:id
//   POST   /api/marketing/lists/:id/check               revisa los sitios o feeds de una lista (p. ej. blogs de competidores)
//   CRUD   /api/marketing/reports                       informes del analista (los escribe el asistente de IA del negocio por MCP)
//   GET    /api/marketing/reports/datos                 datos del periodo para escribir un informe
//   CRUD   /api/marketing/cards                         tarjetas de presentación (tarjetas.js; la del negocio se crea sola)
//   /l/:slug (público, en el dominio de cada app): link() y click() de src/index.js
// Automatizaciones: «llega un lead nuevo» corre al instante; «sin contacto», «presupuesto de campaña», «factura vencida»
// (si el negocio usa Finanzas) y «semanal» (lunes), cada día (daily). «informe_ia» deja la tarea de pedir el informe al
// asistente o, si la app tiene Workers AI (binding AI), lo escribe solo.
import { rutasEntrega } from './entrega.js';
import { emitirInicio } from '../../lib/inicio.js';
import { json, readJson, HttpError } from '../../lib/http.js';
import { crud, today, now, addDays, all, one, DATE } from '../../lib/crud.js';
import { audit } from '../../lib/audit.js';
import { readFeed } from './web.js';
import { orgUsa } from '../../lib/contexto.js';
import { CARD_ENTITY, cardRoutes } from './tarjetas.js';
import { llamar } from '../../lib/interno.js';
import { siguiente as siguienteTarea } from '../tareas/api.js';
import { rutasSuscripciones, filtroSuscripcion, origenesSuscripcion } from './suscripciones.js';

const MOD = 'marketing';
const B = '/api/marketing';
export const STAGES_CONTACT = ['lead', 'cliente', 'perdido'];
export const STAGES_DEAL = ['nuevo', 'calificado', 'propuesta', 'negociacion', 'ganado', 'perdido'];

const slugify = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
// utm_campaign único dentro del negocio (los links de rastreo y los leads se asocian por él).
async function uniqueUtm(c, wanted, exceptId = 0) {
  const base = slugify(wanted) || 'campana';
  for (let i = 1; i < 50; i++) {
    const u = i === 1 ? base : `${base}-${i}`;
    if (!(await one(c.env, 'SELECT 1 FROM mk_campaigns WHERE business_id = ? AND utm_campaign = ? AND id <> ?', c.businessId, u, exceptId))) return u;
  }
  return `${base}-${Date.now().toString(36)}`;
}
// Plataforma -> nombre, utm_source, utm_medium
export const PLATFORMS = {
  instagram: ['Instagram', 'instagram', 'social'], facebook: ['Facebook', 'facebook', 'social'], tiktok: ['TikTok', 'tiktok', 'social'],
  whatsapp: ['WhatsApp', 'whatsapp', 'mensajeria'], google: ['Google Ads', 'google', 'cpc'], youtube: ['YouTube', 'youtube', 'video'],
  linkedin: ['LinkedIn', 'linkedin', 'social'], correo: ['Correo', 'email', 'email'], qr: ['QR impreso', 'qr', 'offline'], otro: ['Otro', 'otro', 'referido'],
};

/* ---------------- pipelines de oportunidades ---------------- */
// Cada negocio tiene uno o varios pipelines con sus etapas abiertas ([{k, n}]); «ganado» y «perdido» cierran en todos.
// El primero es el principal: ahí caen las oportunidades sin pipeline (las de antes y las que crean automatizaciones y chats).
export const CIERRES = ['ganado', 'perdido'];
const ETAPAS_BASE = [{ k: 'nuevo', n: 'Nuevo' }, { k: 'calificado', n: 'Calificado' }, { k: 'propuesta', n: 'Propuesta' }, { k: 'negociacion', n: 'Negociación' }];
const leerEtapas = (txt) => { try { const v = JSON.parse(txt).filter((x) => x?.k && x?.n).map((x) => ({ k: String(x.k), n: String(x.n) })); if (v.length) return v; } catch {} return ETAPAS_BASE; };
export async function pipelinesDe(env, biz) {
  const leer = () => all(env, 'SELECT id, name, stages, autos FROM mk_pipelines WHERE business_id = ? ORDER BY position, id', biz);
  let rows = await leer();
  if (!rows.length) {
    const t = now();
    await env.DB.prepare('INSERT INTO mk_pipelines (business_id, name, stages, position, created_at, updated_at) SELECT ?, ?, ?, 0, ?, ? WHERE NOT EXISTS (SELECT 1 FROM mk_pipelines WHERE business_id = ?)')
      .bind(biz, 'Embudo comercial', JSON.stringify(ETAPAS_BASE), t, t, biz).run();
    rows = await leer();
  }
  return rows.map((r, i) => ({ id: r.id, name: r.name, principal: i === 0, stages: leerEtapas(r.stages), autos: leerAutos(r.autos) }));
}
// Etapas que llegan del formulario o de la IA: [{k?, n}] o ['Nombre'] o ['clave=Nombre nuevo']. Una etapa que ya existía conserva su clave
// (así sus oportunidades no se mueven); las nuevas reciben una clave a partir del nombre.
function armarEtapas(lista, antes = []) {
  if (!Array.isArray(lista)) throw new HttpError(400, 'Las etapas deben ser una lista');
  const out = [], usadas = new Set(CIERRES), igual = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  for (const x of lista.slice(0, 15)) {
    let k = '', n = '';
    if (typeof x === 'string') { const m = x.match(/^([a-z0-9_]+)=(.+)$/); if (m && antes.some((a) => a.k === m[1])) [, k, n] = m; else n = x; }
    else { n = x?.n ?? x?.name ?? x?.nombre ?? ''; k = x?.k && antes.some((a) => a.k === x.k) ? String(x.k) : ''; }
    n = String(n).trim().slice(0, 40);
    if (!n) continue;
    if (!k) k = antes.find((a) => igual(a.n, n))?.k || '';
    if (!k || usadas.has(k)) { const base = slugify(n).replace(/-/g, '_') || 'etapa'; k = base; for (let i = 2; usadas.has(k); i++) k = `${base}_${i}`; }
    usadas.add(k); out.push({ k, n });
  }
  if (!out.length) throw new HttpError(400, 'El pipeline necesita al menos una etapa');
  return out;
}
// Valida pipeline, etapa y hora de una oportunidad antes de guardarla
async function prepararOportunidad(c, row, before) {
  if (row.next_time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(row.next_time)) throw new HttpError(400, 'La hora va como HH:MM');
  if (row.stage === null) delete row.stage;
  if (before && !('stage' in row) && !('pipeline_id' in row)) return;
  const ps = await pipelinesDe(c.env, c.businessId);
  const p = ps.find((x) => x.id === (row.pipeline_id ?? before?.pipeline_id)) || ps[0];
  const claves = [...p.stages.map((e) => e.k), ...CIERRES];
  if (before && row.stage && !claves.includes(row.stage)) throw new HttpError(400, `Etapa no válida. Las de «${p.name}» son: ${claves.join(', ')}`);
  if (!claves.includes(row.stage ?? before?.stage)) row.stage = p.stages[0].k;   // al crear o al cambiar de pipeline: entra por la primera etapa
  if (!before || (row.stage && row.stage !== before.stage)) { row.stage_at = now(); row.closed_at = CIERRES.includes(row.stage) ? now() : null; }
  if (!before && !row.closed_at) delete row.closed_at;
}

/* ---------------- automatizaciones ---------------- */
const fill = (tpl, vars) => String(tpl || '').replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
function stepsOf(a, fallback) {
  try { const v = JSON.parse(a.task_title); if (Array.isArray(v) && v.length) return v.slice(0, 20).map((x) => ({ t: String(x.t || '').slice(0, 300), d: Math.max(0, Math.min(365, Number(x.d) || 0)) })).filter((x) => x.t); } catch {}
  return [{ t: a.task_title || fallback, d: a.trigger === 'lead_nuevo' ? a.days || 0 : 0 }];
}
async function addTask(env, biz, title, { due, contact_id = null, deal_id = null, source }) {
  if (source && await one(env, 'SELECT 1 FROM mk_tasks WHERE business_id = ? AND source = ? AND done = 0', biz, source)) return false; // no duplicar
  const t = now();
  await env.DB.prepare("INSERT INTO mk_tasks (business_id, title, due_date, contact_id, deal_id, source, modulo, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'marketing', ?, ?)")
    .bind(biz, title.slice(0, 300), due || today(), contact_id, deal_id, source || 'manual', t, t).run();
  return true;
}
async function addSteps(env, a, fallback, vars, link, key) {
  let did = false;
  for (const [i, st] of stepsOf(a, fallback).entries()) did = (await addTask(env, a.business_id, fill(st.t, vars), { due: addDays(today(), st.d), ...link, source: `auto:${a.id}:${key}:${i}` })) || did;
  return did;
}
const bump = (env, a) => env.DB.prepare('UPDATE mk_automations SET runs = runs + 1, last_run_at = ? WHERE id = ?').bind(now(), a.id).run();

async function onNewContact(env, biz, contact) {
  await emitirInicio(env, biz, 'lead.nuevo');
  const autos = await all(env, "SELECT * FROM mk_automations WHERE business_id = ? AND active = 1 AND trigger = 'lead_nuevo'", biz);
  for (const a of autos) {
    const vars = { nombre: contact.name || 'el lead' };
    if (a.action === 'crear_oportunidad') {
      const t = now(), etapa = (await pipelinesDe(env, biz))[0].stages[0].k;
      await env.DB.prepare('INSERT INTO mk_deals (business_id, title, contact_id, campaign_id, value, stage, stage_at, created_at, updated_at) VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?)')
        .bind(biz, fill(stepsOf(a, 'Oportunidad: {nombre}')[0].t, vars).slice(0, 300), contact.id, contact.campaign_id || null, etapa, t, t, t).run()
        .then((res) => alEntrar(env, biz, { id: res.meta.last_row_id, title: fill(stepsOf(a, 'Oportunidad: {nombre}')[0].t, vars).slice(0, 300), contact_id: contact.id, stage: etapa, pipeline_id: null }, null));
    } else await addSteps(env, a, 'Contactar a {nombre}', vars, { contact_id: contact.id }, `c${contact.id}`);
    await bump(env, a);
  }
}

// Tarea diaria (3:00 a. m.): leads sin contacto y campañas que pasan el % del presupuesto.
export async function daily(env) {
  const autos = await all(env, "SELECT * FROM mk_automations WHERE active = 1 AND trigger <> 'lead_nuevo'");
  const t = today();
  for (const a of autos) {
    let did = false;
    if (a.trigger === 'sin_contacto') {
      const days = a.days || 3, limitMs = now() - days * 86400000;
      const rows = await all(env, `SELECT id, name FROM mk_contacts WHERE business_id = ? AND stage = 'lead' AND created_at < ?
        AND (last_contact_at IS NULL OR last_contact_at < ?) LIMIT 50`, a.business_id, limitMs, addDays(t, -days));
      for (const ct of rows) did = (await addSteps(env, a, 'Hacer seguimiento a {nombre}', { nombre: ct.name }, { contact_id: ct.id }, `c${ct.id}`)) || did;
    } else if (a.trigger === 'presupuesto_campana') {
      const pct = a.percent || 80;
      const rows = await all(env, `SELECT k.id, k.name, k.budget, COALESCE(SUM(s.amount), 0) spend FROM mk_campaigns k LEFT JOIN mk_spend s ON s.campaign_id = k.id AND s.business_id = k.business_id
        WHERE k.business_id = ? AND k.status = 'activa' AND k.budget > 0 GROUP BY k.id HAVING spend * 100 >= k.budget * ?`, a.business_id, pct);
      for (const k of rows) did = (await addSteps(env, a, 'La campaña {campana} va en {porcentaje}% del presupuesto', { campana: k.name, porcentaje: Math.round(k.spend * 100 / k.budget) }, {}, `k${k.id}`)) || did;
    } else if (a.trigger === 'factura_vencida') {
      // Solo si el negocio también usa Finanzas (la tabla existe y el módulo está activo)
      if (!(await orgUsa(env, a.business_id, 'finanzas'))) continue;
      const rows = await all(env, "SELECT id, number, counterparty, kind FROM fin_invoices WHERE business_id = ? AND status = 'pendiente' AND due_date < ? LIMIT 50", a.business_id, t).catch(() => []);
      for (const i of rows) did = (await addSteps(env, a, i.kind === 'emitida' ? 'Cobrar factura {factura} a {tercero}' : 'Pagar factura {factura} de {tercero}', { factura: i.number || '#' + i.id, tercero: i.counterparty }, {}, `f${i.id}`)) || did;
    } else if (a.trigger === 'semanal' && new Date(Date.now() - 5 * 3600000).getUTCDay() === 1) {
      const last = a.last_run_at ? new Date(a.last_run_at - 5 * 3600000).toISOString().slice(0, 10) : null;
      if (last === t) continue;
      if (a.action === 'informe_ia') did = (await weeklyReport(env, a)) || did;
      else did = (await addSteps(env, a, 'Revisión semanal de marketing', {}, {}, `w${t}`)) || did;
    }
    if (did) await bump(env, a);
  }
}

// Informe semanal: con Workers AI (binding AI) lo escribe solo; sin él, deja la tarea de pedírselo al asistente.
const SYSTEM_INFORME = (name) => `Eres el analista de marketing de ${name}. Escribe en español de Colombia un informe breve para el dueño:
1) qué pasó (con cifras en pesos colombianos), 2) qué preocupa, 3) tres acciones concretas para esta semana.
Usa solo los datos que te doy; si faltan datos, dilo y sugiere qué registrar. Máximo 220 palabras, con títulos cortos y viñetas.`;
async function weeklyReport(env, a) {
  if (!env.AI) return addTask(env, a.business_id, 'Pídele a tu asistente de IA el informe semanal de marketing (herramienta marketing_datos_informe)', { source: `auto:${a.id}:informe:${today()}` });
  const c = { env, businessId: a.business_id };
  const data = await marketingSummary(c);
  const name = (await one(env, 'SELECT name FROM orgs WHERE id = ?', a.business_id))?.name || 'el negocio';
  const r = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', { messages: [{ role: 'system', content: SYSTEM_INFORME(name) }, { role: 'user', content: 'Datos (JSON):\n' + JSON.stringify(data).slice(0, 12000) }], max_tokens: 900 }).catch(() => null);
  if (!r?.response) return false;
  await saveReport(env, a.business_id, { title: `Marketing · ${today()}`, content: r.response, origen: 'automatico' });
  return true;
}
export async function reportData(c, from, to) {
  const name = (await one(c.env, 'SELECT name FROM orgs WHERE id = ?', c.businessId))?.name || 'el negocio';
  return { instruccion: SYSTEM_INFORME(name), datos: await marketingSummary(c, from, to) };
}
export async function saveReport(env, biz, { title, content, origen = 'ia', by = null }) {
  const t = now();
  const res = await env.DB.prepare('INSERT INTO mk_reports (business_id, title, content, origen, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(biz, String(title || 'Informe de marketing').slice(0, 200), String(content || '').slice(0, 20000), origen, by, t, t).run();
  return { id: res.meta.last_row_id };
}


// Crea un link de rastreo de una campaña. El destino es una dirección https:// o una ruta de la propia app (/matricula).
async function createLink(env, biz, k, platform, targetRaw, title) {
  const key = PLATFORMS[platform] ? platform : 'otro', p = PLATFORMS[key];
  const target = String(targetRaw || '').trim();
  if (!/^\/[a-z0-9][\w\-/]*$/i.test(target)) { try { if (!/^https?:$/.test(new URL(target).protocol)) throw 0; } catch { throw new HttpError(400, 'El destino debe empezar por https:// o ser una página de la app (por ejemplo /matricula)'); } }
  const base = slugify(`${k.utm_campaign || k.name}-${p[1]}`).slice(0, 60) || 'link';
  let slug = base;
  for (let i = 2; await one(env, 'SELECT 1 FROM mk_links WHERE slug = ?', slug); i++) slug = `${base}-${i}`;
  const t = now();
  const res = await env.DB.prepare('INSERT INTO mk_links (business_id, campaign_id, slug, platform, title, target, utm_source, utm_medium, utm_campaign, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(biz, k.id, slug, key, String(title || `${k.name} · ${p[0]}`).slice(0, 200), target.slice(0, 1000), p[1], p[2], k.utm_campaign, t, t).run();
  return { id: res.meta.last_row_id, slug, platform: p[0] };
}
const CANAL_PLATAFORMA = { meta_ads: 'facebook', google_ads: 'google', whatsapp: 'whatsapp', correo: 'correo' };

/* ---------------- links públicos (/l/:slug en el dominio de cada app) ---------------- */
// Busca el link de esa app; la app revisa que el negocio esté activo y con Marketing, y después cuenta el clic.
export async function linkBySlug(env, app, slug) {
  const l = await one(env, 'SELECT * FROM mk_links WHERE slug = ? AND business_id LIKE ?', String(slug || '').toLowerCase().slice(0, 80), `${app}:%`);
  if (!l) return null;
  const rel = l.target.startsWith('/'), u = new URL(l.target, 'https://app.invalid');
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign']) if (l[k] && !u.searchParams.has(k)) u.searchParams.set(k, l[k]);
  if (rel) u.searchParams.set('ref', l.slug);   // las páginas de la app (matrícula) reconocen de qué link llegó la persona
  return { id: l.id, business_id: l.business_id.slice(app.length + 1), url: rel ? `${u.pathname}${u.search}` : u.toString() };
}
export const countClick = (env, app, id) => env.DB.prepare('UPDATE mk_links SET clicks = clicks + 1, last_click_at = ? WHERE id = ? AND business_id LIKE ?').bind(now(), Number(id), `${app}:%`).run();

// Embudo de conversión: una persona deja sus datos en la página de matrícula (lead del link) y, al matricularse, pasa a cliente.
export async function registrarLead(env, app, negocio, d) {
  const biz = `${app}:${negocio}`, name = String(d.name || '').trim().slice(0, 120);
  const email = String(d.email || '').trim().toLowerCase().slice(0, 120), phone = String(d.phone || '').trim().slice(0, 40);
  if (!name || (!email && !phone)) throw new HttpError(400, 'Escribe tu nombre y un teléfono o correo');
  const l = d.ref ? await one(env, 'SELECT id, campaign_id, platform, utm_source FROM mk_links WHERE slug = ? AND business_id = ?', String(d.ref).toLowerCase().slice(0, 80), biz) : null;
  const dup = await one(env, "SELECT id, link_id FROM mk_contacts WHERE business_id = ? AND ((? <> '' AND lower(email) = ?) OR (? <> '' AND phone = ?)) LIMIT 1", biz, email, email, phone, phone);
  const t = now(), nota = String(d.note || '').slice(0, 3000);
  // tags (opcional): etiqueta que se suma sin repetir (p. ej. «sitio-web», «suscriptor»)
  const tag = String(d.tags || '').toLowerCase().replace(/[^a-z0-9áéíóúñ -]/g, '').trim().slice(0, 40);
  if (dup) {
    await env.DB.prepare('UPDATE mk_contacts SET link_id = COALESCE(link_id, ?), campaign_id = COALESCE(campaign_id, ?), notes = CASE WHEN ? <> \'\' THEN COALESCE(notes || char(10), \'\') || ? ELSE notes END, updated_at = ? WHERE id = ?')
      .bind(l?.id ?? null, l?.campaign_id ?? null, nota, nota, t, dup.id).run();
    if (tag) await env.DB.prepare("UPDATE mk_contacts SET tags = CASE WHEN tags IS NULL OR tags = '' THEN ? WHEN (',' || REPLACE(LOWER(tags), ' ', '') || ',') LIKE ? THEN tags ELSE tags || ', ' || ? END WHERE id = ?")
      .bind(tag, `%,${tag.replace(/\s/g, '')},%`, tag, dup.id).run();
    return { id: dup.id, nuevo: false };
  }
  const res = await env.DB.prepare("INSERT INTO mk_contacts (business_id, name, email, phone, stage, source, campaign_id, link_id, notes, tags, created_at, updated_at) VALUES (?, ?, ?, ?, 'lead', ?, ?, ?, ?, ?, ?, ?)")
    .bind(biz, name, email || null, phone || null, l ? `${l.utm_source || 'link'}` : String(d.source || '').slice(0, 300) || 'matricula', l?.campaign_id ?? null, l?.id ?? null, nota || null, tag || null, t, t).run();
  await onNewContact(env, biz, { id: res.meta.last_row_id, name, email, phone, stage: 'lead', campaign_id: l?.campaign_id ?? null });
  return { id: res.meta.last_row_id, nuevo: true };
}
export async function marcarMatriculado(env, app, negocio, d) {
  const biz = `${app}:${negocio}`, email = String(d.email || '').trim().toLowerCase(), tel = String(d.phone || '').replace(/\D/g, '').slice(-10);
  if (!email && tel.length < 7) return { n: 0 };
  const rows = await all(env, "SELECT id, email, phone FROM mk_contacts WHERE business_id = ? AND stage = 'lead'", biz);
  const ids = rows.filter((r) => (email && String(r.email || '').toLowerCase() === email) || (tel.length >= 7 && String(r.phone || '').replace(/\D/g, '').slice(-10) === tel)).map((r) => r.id);
  for (const id of ids) await env.DB.prepare("UPDATE mk_contacts SET stage = 'cliente', updated_at = ? WHERE id = ?").bind(now(), id).run();
  return { n: ids.length };
}

/* ---------------- listas: revisar sitios y feeds ---------------- */
export async function checkList(c, listId) {
  const list = await one(c.env, 'SELECT * FROM mk_lists WHERE id = ? AND business_id = ?', listId, c.businessId);
  if (!list) throw new HttpError(404, 'Lista no encontrada');
  const items = await all(c.env, "SELECT * FROM mk_list_items WHERE business_id = ? AND list_id = ? AND status <> 'descartado' AND (url IS NOT NULL OR feed_url IS NOT NULL) ORDER BY updated_at DESC LIMIT 15", c.businessId, listId);
  const out = [];
  await Promise.all(items.map(async (it) => {
    try {
      const f = await readFeed(it.feed_url || it.url, 6);
      const latest = f.items.length ? f.items.map(({ titulo, url, fecha }) => ({ titulo, url, fecha })) : (f.articulos_en_pagina || []).map(({ titulo, url }) => ({ titulo, url }));
      await c.env.DB.prepare('UPDATE mk_list_items SET data = ?, feed_url = COALESCE(feed_url, ?), last_checked_at = ?, updated_at = ? WHERE id = ? AND business_id = ?')
        .bind(JSON.stringify({ ultimas: latest.slice(0, 6) }), f.items.length ? f.url : null, now(), now(), it.id, c.businessId).run();
      out.push({ id: it.id, nombre: it.title, sitio: it.url, ultimas: latest.slice(0, 6) });
    } catch (e) { out.push({ id: it.id, nombre: it.title, sitio: it.url, error: e.message }); }
  }));
  await audit(c, `Revisó los sitios de la lista «${list.name}»`, { modulo: MOD });
  return { lista: list.name, revisados: out.length, sitios: out };
}

/* ---------------- disparadores por etapa ---------------- */
// Qué pasa cuando una oportunidad ENTRA a una etapa (mk_pipelines.autos = { etapa: [acciones] }):
//   tarea        crea una tarea a N días ({nombre}, {oportunidad}, {etapa})
//   seguimiento  deja el próximo paso de la oportunidad a N días
//   plantilla    envía una plantilla aprobada de WhatsApp al contacto (por Mensajes; si falla queda una tarea avisando)
function limpiarAutos(v, claves) {
  const out = {};
  if (!v || typeof v !== 'object') return out;
  for (const k of claves) {
    const lista = (Array.isArray(v[k]) ? v[k] : []).slice(0, 5).map((a) => {
      const dias = Math.max(0, Math.min(365, Math.round(Number(a?.dias) || 0)));
      if (a?.tipo === 'tarea' && String(a.texto || '').trim()) return { tipo: 'tarea', texto: String(a.texto).trim().slice(0, 200), dias };
      if (a?.tipo === 'seguimiento') return { tipo: 'seguimiento', dias, nota: String(a.nota || '').trim().slice(0, 100) };
      if (a?.tipo === 'plantilla' && Number(a.bandeja_id) > 0 && a.plantilla && a.idioma) return { tipo: 'plantilla', bandeja_id: Number(a.bandeja_id), plantilla: String(a.plantilla).slice(0, 100), idioma: String(a.idioma).slice(0, 12), variables: (Array.isArray(a.variables) ? a.variables : []).slice(0, 10).map((x) => String(x ?? '').slice(0, 300)) };
      return null;
    }).filter(Boolean);
    if (lista.length) out[k] = lista;
  }
  return out;
}
function autosDe(b, antes, stages) {
  const crudos = { ...(b.autos && typeof b.autos === 'object' ? b.autos : antes) };
  for (const [i, v] of Object.entries(b.autos_nuevas && typeof b.autos_nuevas === 'object' ? b.autos_nuevas : {})) if (stages[Number(i)]) crudos[stages[Number(i)].k] = v;
  return limpiarAutos(crudos, [...stages.map((e) => e.k), ...CIERRES]);
}
const leerAutos = (txt) => { try { const v = JSON.parse(txt); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } };
const NOMBRE_CIERRE = { ganado: 'Ganado', perdido: 'Perdido' };
// Guarda el paso por la etapa (para el informe de conversión) y corre sus disparadores. `c` solo llega cuando lo mueve una persona o la IA.
async function alEntrar(env, biz, deal, de, c = null, conFecha = false) {
  await env.DB.prepare('INSERT INTO mk_deal_moves (business_id, deal_id, de, a, ts) VALUES (?, ?, ?, ?, ?)').bind(biz, deal.id, de || null, deal.stage, now()).run();
  const ps = await pipelinesDe(env, biz), p = ps.find((x) => x.id === deal.pipeline_id) || ps[0], autos = p.autos[deal.stage] || [];
  if (!autos.length) return;
  const k = deal.contact_id ? await one(env, 'SELECT id, name FROM mk_contacts WHERE id = ? AND business_id = ?', deal.contact_id, biz) : null;
  const vars = { nombre: k?.name || 'el cliente', oportunidad: deal.title || '', etapa: p.stages.find((e) => e.k === deal.stage)?.n || NOMBRE_CIERRE[deal.stage] || deal.stage };
  const liga = { contact_id: k?.id || null, deal_id: deal.id };
  for (const [i, a] of autos.entries()) {
    try {
      if (a.tipo === 'tarea') await addTask(env, biz, fill(a.texto, vars), { due: addDays(today(), a.dias), ...liga, source: `etapa:${deal.id}:${deal.stage}:${i}` });
      else if (a.tipo === 'seguimiento') { if (!conFecha) await env.DB.prepare('UPDATE mk_deals SET next_date = ?, next_time = NULL, next_note = ? WHERE id = ? AND business_id = ?').bind(addDays(today(), a.dias), a.nota || null, deal.id, biz).run(); }
      else if (a.tipo === 'plantilla') {
        if (!k) throw new Error('la oportunidad no tiene contacto');
        if (!c) throw new Error('solo se envía cuando una persona o la IA mueve la oportunidad');
        const n = (c.auditLog ||= []).length;
        const out = await llamar(c, 'POST', '/api/whatsapp/plantillas/enviar', { body: { bandeja_id: a.bandeja_id, plantilla: a.plantilla, idioma: a.idioma, variables: a.variables, contactos: [k.id] } });
        c.auditLog.length = n;
        if (!out.enviados) throw new Error(out.fallidos?.[0]?.error || 'no se envió');
        await audit(c, `Disparador de etapa: envió la plantilla «${a.plantilla}» a ${vars.nombre}`, { modulo: MOD });
      }
    } catch (e) {
      console.error('disparador de etapa', a.tipo, e.message);
      if (a.tipo === 'plantilla') await addTask(env, biz, `No se envió el WhatsApp «${a.plantilla}» a ${vars.nombre}: ${e.message}`, { ...liga, source: `etapa:${deal.id}:${deal.stage}:${i}:error` }).catch(() => {});
    }
  }
}

/* ---------------- informe del pipeline ---------------- */
// Conversión entre etapas (cuántas llegaron a cada una y qué parte avanzó), días promedio en cada etapa, dónde se pierden y por qué.
// Una ganada cuenta como que pasó por todas; lo que no tiene historial (oportunidades de antes) cuenta hasta la etapa donde está.
export async function informePipeline(c, id, fromP, toP) {
  const p = (await pipelinesDe(c.env, c.businessId)).find((x) => x.id === id);
  if (!p) throw new HttpError(404, 'No encontrado');
  const w = (t) => (p.principal ? `(${t}pipeline_id = ? OR ${t}pipeline_id IS NULL)` : `${t}pipeline_id = ?`);
  const desde = DATE.test(fromP || '') ? fromP : null, hasta = DATE.test(toP || '') ? toP : null;
  const fromMs = desde ? Date.parse(desde + 'T05:00:00Z') : 0, toMs = hasta ? Date.parse(hasta + 'T05:00:00Z') + 86400000 : now() + 1;
  const deals = await all(c.env, `SELECT id, value, stage, lost_reason, created_at, closed_at FROM mk_deals WHERE business_id = ? AND ${w('')} AND created_at >= ? AND created_at < ? LIMIT 5000`, c.businessId, p.id, fromMs, toMs);
  const moves = deals.length ? await all(c.env, `SELECT m.deal_id, m.de, m.a, m.ts FROM mk_deal_moves m JOIN mk_deals d ON d.id = m.deal_id AND d.business_id = m.business_id
    WHERE m.business_id = ? AND ${w('d.')} AND d.created_at >= ? AND d.created_at < ? ORDER BY m.deal_id, m.ts, m.id`, c.businessId, p.id, fromMs, toMs) : [];
  const por = new Map();
  for (const m of moves) (por.get(m.deal_id) || por.set(m.deal_id, []).get(m.deal_id)).push(m);
  const idx = (k) => p.stages.findIndex((e) => e.k === k);
  const E = p.stages.map((e) => ({ etapa: e.n, clave: e.k, llegaron: 0, abiertas: 0, valor_abierto: 0, perdidas_aqui: 0, ms: 0, pasos: 0 }));
  const gan = { n: 0, valor: 0 }, per = { n: 0, valor: 0 }, motivos = new Map();
  let ciclo = 0;
  for (const d of deals) {
    const ms = por.get(d.id) || [];
    let max = Math.max(0, ...ms.flatMap((m) => [idx(m.de), idx(m.a)]));
    if (d.stage === 'ganado') { max = E.length - 1; gan.n++; gan.valor += d.value; ciclo += Math.max(0, (d.closed_at || d.created_at) - d.created_at); }
    else if (d.stage === 'perdido') {
      per.n++; per.valor += d.value;
      const ult = [...ms].reverse().find((m) => m.a === 'perdido'), i = ult ? Math.max(0, idx(ult.de)) : max;
      max = Math.max(max, i); E[i].perdidas_aqui++;
      const mo = (d.lost_reason || '').trim() || 'Sin motivo', x = motivos.get(mo) || { motivo: mo, n: 0, valor: 0 };
      x.n++; x.valor += d.value; motivos.set(mo, x);
    } else { const i = Math.max(0, idx(d.stage)); max = Math.max(max, i); E[i].abiertas++; E[i].valor_abierto += d.value; }
    for (let i = 0; i <= max; i++) E[i].llegaron++;
    for (let j = 0; j < ms.length - 1; j++) { const i = idx(ms[j].a); if (i >= 0) { E[i].ms += ms[j + 1].ts - ms[j].ts; E[i].pasos++; } }
  }
  return { pipeline: { id: p.id, nombre: p.name }, desde, hasta, total: deals.length,
    etapas: E.map((e, i) => { const sig = i < E.length - 1 ? E[i + 1].llegaron : gan.n; return { etapa: e.etapa, clave: e.clave, llegaron: e.llegaron, avanzan_pct: e.llegaron ? Math.round((sig / e.llegaron) * 100) : null, dias_promedio: e.pasos ? Math.round((e.ms / e.pasos / 86400000) * 10) / 10 : null, abiertas: e.abiertas, valor_abierto: e.valor_abierto, perdidas_aqui: e.perdidas_aqui }; }),
    ganadas: gan, perdidas: per, tasa_cierre: gan.n + per.n ? Math.round((gan.n / (gan.n + per.n)) * 100) : null, ciclo_dias: gan.n ? Math.round((ciclo / gan.n / 86400000) * 10) / 10 : null,
    motivos: [...motivos.values()].sort((a, b) => b.n - a.n) };
}

/* ---------------- difusiones ---------------- */
// Un mensaje a un segmento de contactos: plantilla aprobada de WhatsApp o correo, por las bandejas de Mensajes (mismas reglas: quien pidió
// no recibir más mensajes no lo recibe). Se envía por tandas cortas que pide la pantalla; si se cierra, se retoma donde iba.
const TANDA = 8, MAX_DIFUSION = 2000;
async function segmentoContactos(c, seg, canal) {
  seg = seg && typeof seg === 'object' ? seg : {};
  const w = ['k.business_id = ?', canal === 'correo' ? "k.email IS NOT NULL AND k.email <> ''" : "k.phone IS NOT NULL AND k.phone <> ''"], a = [c.businessId];
  if (STAGES_CONTACT.includes(seg.stage)) { w.push('k.stage = ?'); a.push(seg.stage); } else w.push("k.stage <> 'perdido'");
  if (seg.source) { w.push('k.source = ?'); a.push(String(seg.source).slice(0, 300)); }
  if (seg.tag) { w.push("(',' || REPLACE(LOWER(COALESCE(k.tags, '')), ' ', '') || ',') LIKE ?"); a.push(`%,${String(seg.tag).toLowerCase().replace(/\s/g, '').slice(0, 60)},%`); }
  if (Number(seg.campaign_id) > 0) { w.push('k.campaign_id = ?'); a.push(Number(seg.campaign_id)); }
  filtroSuscripcion(seg, w, a);
  if (Number(seg.sin_contacto_dias) > 0) { w.push("COALESCE(k.last_contact_at, '') < ?"); a.push(addDays(today(), -Number(seg.sin_contacto_dias))); }
  if (seg.etapa || Number(seg.pipeline_id) > 0) {
    const d = ['d.business_id = k.business_id', 'd.contact_id = k.id'];
    if (Number(seg.pipeline_id) > 0) { const p = (await pipelinesDe(c.env, c.businessId)).find((x) => x.id === Number(seg.pipeline_id)); if (!p) throw new HttpError(400, 'Ese pipeline no existe'); d.push(p.principal ? '(d.pipeline_id = ? OR d.pipeline_id IS NULL)' : 'd.pipeline_id = ?'); a.push(p.id); }
    if (seg.etapa) { d.push('d.stage = ?'); a.push(String(seg.etapa).slice(0, 60)); } else d.push("d.stage NOT IN ('ganado', 'perdido')");
    w.push(`EXISTS (SELECT 1 FROM mk_deals d WHERE ${d.join(' AND ')})`);
  }
  const rows = await all(c.env, `SELECT k.id, k.name, k.phone, k.email FROM mk_contacts k WHERE ${w.join(' AND ')} ORDER BY k.id LIMIT ${MAX_DIFUSION + 1}`, ...a);
  const vistos = new Set();
  return rows.filter((k) => { const llave = canal === 'correo' ? k.email.toLowerCase() : k.phone.replace(/\D/g, ''); if (!llave || vistos.has(llave)) return false; vistos.add(llave); return true; });
}
function difusionRoutes(r) {
  const una = async (c) => { const d = await one(c.env, 'SELECT * FROM mk_difusiones WHERE id = ? AND business_id = ?', Number(c.params.id), c.businessId); if (!d) throw new HttpError(404, 'No encontrado'); return d; };
  const lista = (txt) => { try { const v = JSON.parse(txt); return Array.isArray(v) ? v : []; } catch { return []; } };
  r.get(`${B}/difusiones/opciones`, `tenant:${MOD}`, async (c) => {
    const [src, tags] = await Promise.all([all(c.env, "SELECT DISTINCT source k FROM mk_contacts WHERE business_id = ? AND source IS NOT NULL AND source <> '' ORDER BY source LIMIT 60", c.businessId), all(c.env, "SELECT tags FROM mk_contacts WHERE business_id = ? AND tags IS NOT NULL AND tags <> '' LIMIT 2000", c.businessId)]);
    return json({ suscripciones: await origenesSuscripcion(c.env, c.businessId), origenes: src.map((x) => x.k), etiquetas: [...new Set(tags.flatMap((x) => x.tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean)))].sort().slice(0, 80), maximo: MAX_DIFUSION });
  });
  r.post(`${B}/difusiones/vista`, `tenant:${MOD}`, async (c) => {
    const b = await readJson(c.req), rows = await segmentoContactos(c, b.segmento, b.canal === 'correo' ? 'correo' : 'whatsapp');
    return json({ total: Math.min(rows.length, MAX_DIFUSION), hay_mas: rows.length > MAX_DIFUSION, muestra: rows.slice(0, 6).map((k) => k.name) });
  });
  r.get(`${B}/difusiones`, `tenant:${MOD}`, async (c) => json({ rows: (await all(c.env, 'SELECT id, nombre, canal, bandeja_id, plantilla, asunto, estado, total, enviados, fallidos, creado_por, created_at, updated_at FROM mk_difusiones WHERE business_id = ? ORDER BY id DESC LIMIT 100', c.businessId)).map((d) => ({ ...d, pendientes: Math.max(0, d.total - d.enviados - d.fallidos) })) }));
  r.get(`${B}/difusiones/:id`, `tenant:${MOD}`, async (c) => {
    const d = await una(c);
    const fallidos = await all(c.env, "SELECT nombre, error FROM mk_difusion_dest WHERE business_id = ? AND difusion_id = ? AND estado = 'fallido' ORDER BY id LIMIT 100", c.businessId, d.id);
    return json({ ...d, variables: lista(d.variables), segmento: leerAutos(d.segmento), pendientes: Math.max(0, d.total - d.enviados - d.fallidos), lista_fallidos: fallidos });
  });
  r.post(`${B}/difusiones`, `manager:${MOD}`, async (c) => {
    const b = await readJson(c.req), canal = b.canal === 'correo' ? 'correo' : 'whatsapp', nombre = String(b.nombre || '').trim().slice(0, 100);
    if (!nombre) throw new HttpError(400, 'Ponle un nombre a la difusión');
    if (!(Number(b.bandeja_id) > 0)) throw new HttpError(400, canal === 'correo' ? 'Elige la bandeja de correo' : 'Elige la bandeja de WhatsApp');
    const plantilla = String(b.plantilla || '').slice(0, 100), idioma = String(b.idioma || '').slice(0, 12), asunto = String(b.asunto || '').trim().slice(0, 200), mensaje = String(b.mensaje || '').trim().slice(0, 8000);
    if (canal === 'whatsapp' && (!plantilla || !idioma)) throw new HttpError(400, 'Elige la plantilla de WhatsApp (debe estar aprobada por Meta)');
    if (canal === 'correo' && (!asunto || !mensaje)) throw new HttpError(400, 'Escribe el asunto y el mensaje');
    const ban = await one(c.env, 'SELECT canal, activo FROM wa_bandejas WHERE id = ? AND business_id = ?', Number(b.bandeja_id), c.businessId).catch(() => null);
    if (!ban || ban.canal !== canal || ban.activo === 0) throw new HttpError(400, `Esa bandeja de ${canal === 'correo' ? 'correo' : 'WhatsApp'} no existe o está apagada (se conectan en Mensajes)`);
    const dest = (await segmentoContactos(c, b.segmento, canal)).slice(0, MAX_DIFUSION);
    if (!dest.length) throw new HttpError(400, canal === 'correo' ? 'Ningún contacto de ese segmento tiene correo' : 'Ningún contacto de ese segmento tiene teléfono');
    const t = now(), vars = (Array.isArray(b.variables) ? b.variables : []).slice(0, 20).map((v) => String(v ?? '').slice(0, 500));
    const res = await c.env.DB.prepare('INSERT INTO mk_difusiones (business_id, nombre, canal, bandeja_id, plantilla, idioma, variables, asunto, mensaje, segmento, total, creado_por, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(c.businessId, nombre, canal, Number(b.bandeja_id), plantilla || null, idioma || null, JSON.stringify(vars), asunto || null, mensaje || null, JSON.stringify(b.segmento && typeof b.segmento === 'object' ? b.segmento : {}).slice(0, 2000), dest.length, c.session?.name || c.session?.email || null, t, t).run();
    const id = res.meta.last_row_id, ins = c.env.DB.prepare('INSERT INTO mk_difusion_dest (business_id, difusion_id, contact_id, nombre) VALUES (?, ?, ?, ?)');
    for (let i = 0; i < dest.length; i += 50) await c.env.DB.batch(dest.slice(i, i + 50).map((k) => ins.bind(c.businessId, id, k.id, k.name)));
    await audit(c, `Creó la difusión «${nombre}» para ${dest.length} ${dest.length === 1 ? 'contacto' : 'contactos'} (${canal === 'correo' ? 'correo' : 'WhatsApp'})`, { modulo: MOD });
    return json({ id, total: dest.length }, 201);
  });
  // Envía la siguiente tanda. Un error general (bandeja sin clave, plantilla que ya no existe, Mensajes apagado) detiene el envío sin marcar a nadie.
  r.post(`${B}/difusiones/:id/enviar`, `manager:${MOD}`, async (c) => {
    const d = await una(c), t = now();
    const pend = await all(c.env, "SELECT id, contact_id, nombre FROM mk_difusion_dest WHERE business_id = ? AND difusion_id = ? AND estado = 'pendiente' ORDER BY id LIMIT ?", c.businessId, d.id, TANDA);
    const n0 = (c.auditLog ||= []).length;
    let ok = 0, mal = 0;
    for (const x of pend) {
      let out;
      try {
        out = await llamar(c, 'POST', d.canal === 'correo' ? '/api/whatsapp/correo/enviar' : '/api/whatsapp/plantillas/enviar', { body: d.canal === 'correo' ? { bandeja_id: d.bandeja_id, asunto: d.asunto, mensaje: d.mensaje, contactos: [x.contact_id] } : { bandeja_id: d.bandeja_id, plantilla: d.plantilla, idioma: d.idioma, variables: lista(d.variables), contactos: [x.contact_id] } });
      } catch (e) {
        c.auditLog.length = n0;
        // «elige al menos un contacto» = este contacto ya no tiene teléfono o correo: falla solo él
        if (!/al menos un contacto/i.test(e.message)) { await cerrar(); throw new HttpError(e.status && e.status < 500 ? 400 : 502, `El envío se detuvo: ${e.message}`); }
        out = { enviados: 0, fallidos: [{ error: d.canal === 'correo' ? 'Ya no tiene correo' : 'Ya no tiene teléfono' }] };
      }
      const bien = out.enviados > 0;
      await c.env.DB.prepare('UPDATE mk_difusion_dest SET estado = ?, error = ?, ts = ? WHERE id = ?').bind(bien ? 'enviado' : 'fallido', bien ? null : String(out.fallidos?.[0]?.error || 'No se envió').slice(0, 300), t, x.id).run();
      if (bien) { ok++; await c.env.DB.prepare('UPDATE mk_contacts SET last_contact_at = ? WHERE id = ? AND business_id = ?').bind(today(), x.contact_id, c.businessId).run(); } else mal++;
    }
    c.auditLog.length = n0;
    async function cerrar() {
      const n = await one(c.env, "SELECT COALESCE(SUM(estado = 'enviado'), 0) e, COALESCE(SUM(estado = 'fallido'), 0) f, COALESCE(SUM(estado = 'pendiente'), 0) p FROM mk_difusion_dest WHERE business_id = ? AND difusion_id = ?", c.businessId, d.id);
      const estado = n.p ? (n.e + n.f ? 'enviando' : 'pendiente') : 'terminada';
      await c.env.DB.prepare('UPDATE mk_difusiones SET enviados = ?, fallidos = ?, estado = ?, updated_at = ? WHERE id = ?').bind(n.e, n.f, estado, t, d.id).run();
      return { enviados: n.e, fallidos: n.f, pendientes: n.p, estado };
    }
    const fin = await cerrar();
    if (fin.estado === 'terminada' && pend.length) await audit(c, `Envió la difusión «${d.nombre}»: ${fin.enviados} ${fin.enviados === 1 ? 'enviado' : 'enviados'}${fin.fallidos ? `, ${fin.fallidos} con error` : ''}`, { modulo: MOD });
    return json({ ...fin, total: d.total, tanda: { enviados: ok, fallidos: mal } });
  });
  r.delete(`${B}/difusiones/:id`, `manager:${MOD}`, async (c) => {
    const d = await una(c);
    await c.env.DB.batch([c.env.DB.prepare('DELETE FROM mk_difusion_dest WHERE business_id = ? AND difusion_id = ?').bind(c.businessId, d.id), c.env.DB.prepare('DELETE FROM mk_difusiones WHERE id = ? AND business_id = ?').bind(d.id, c.businessId)]);
    await audit(c, `Borró la difusión «${d.nombre}»`, { modulo: MOD });
    return json({ ok: true });
  });
}

/* ---------------- entidades ---------------- */
// Ficha 360 de un contacto: todo lo que hay con esa persona o empresa (oportunidades, tareas, chats, cotizaciones y cobros) y su historia en orden
const org0 = (c) => c.businessId;
export async function fichaContacto(c, id) {
  const org = c.businessId, ct = await one(c.env, 'SELECT * FROM mk_contacts WHERE id = ? AND business_id = ?', id, org0(c));
  if (!ct) throw new HttpError(404, 'No encontrado');
  const seguro = (q, ...a) => all(c.env, q, ...a).catch(() => []);
  const [deals, tasks, chats, quotes, cuentas] = await Promise.all([
    seguro('SELECT id, title, value, stage, expected_close, created_at, updated_at FROM mk_deals WHERE business_id = ? AND contact_id = ? ORDER BY id DESC', org, id),
    seguro('SELECT id, title, due_date, done, done_at, created_at FROM mk_tasks WHERE business_id = ? AND contact_id = ? ORDER BY done, due_date LIMIT 50', org, id),
    seguro('SELECT id, nombre, ultimo_texto, ultimo_ts, created_at FROM wa_conversaciones WHERE business_id = ? AND contact_id = ? ORDER BY ultimo_ts DESC LIMIT 10', org, id),
    seguro('SELECT q.id, q.number, q.title, q.total, q.status, q.issue_date, q.created_at FROM pr_quotes q JOIN pr_projects p ON p.id = q.project_id WHERE q.business_id = ? AND p.contact_id = ? ORDER BY q.id DESC', org, id),
    seguro("SELECT i.id, i.number, i.total, i.paid, i.status, i.issue_date, i.due_date, i.created_at FROM fin_invoices i JOIN pr_projects p ON p.id = i.project_id WHERE i.business_id = ? AND p.contact_id = ? AND i.kind = 'emitida' AND i.status <> 'anulada' ORDER BY i.id DESC", org, id),
  ]);
  const ms = (v) => (v > 1e12 ? v : v * 1000), dia = (t) => new Date(ms(t)).toISOString().slice(0, 10);
  const eventos = [
    { t: ct.created_at, titulo: 'Entró como ' + (ct.stage === 'cliente' ? 'cliente' : 'contacto'), detalle: ct.source ? `Origen: ${ct.source}` : '', icono: 'bi-person-plus' },
    ...deals.map((d) => ({ t: d.created_at, titulo: `Oportunidad «${d.title}»`, detalle: `Etapa: ${d.stage}`, valor: d.value, icono: 'bi-funnel' })),
    ...tasks.map((x) => ({ t: x.done ? x.done_at || x.created_at : x.created_at, titulo: `${x.done ? 'Tarea hecha' : 'Tarea'}: ${x.title}`, detalle: x.due_date && !x.done ? `Para el ${x.due_date}` : '', icono: x.done ? 'bi-check2-circle' : 'bi-list-check', tono: x.done ? 'ok' : undefined })),
    ...chats.map((h) => ({ t: h.ultimo_ts || h.created_at, titulo: 'Conversación en Mensajes', detalle: (h.ultimo_texto || '').slice(0, 90), icono: 'bi-chat-dots' })),
    ...quotes.map((q) => ({ t: q.created_at, titulo: `Cotización ${q.number}`, detalle: `${q.title || ''} · ${q.status}`, valor: q.total, icono: 'bi-file-earmark-text', tono: q.status === 'aprobada' ? 'ok' : q.status === 'rechazada' ? 'mal' : undefined })),
    ...cuentas.map((i) => ({ t: i.created_at, titulo: `Cuenta de cobro ${i.number || '#' + i.id}`, detalle: i.status === 'pagada' ? 'Pagada' : `Falta ${Math.max(0, i.total - i.paid)}`, valor: i.total, icono: 'bi-receipt', tono: i.status === 'pagada' ? 'ok' : (i.due_date && i.due_date < today() ? 'mal' : 'aviso') })),
  ].filter((e) => e.t).sort((a, b) => ms(b.t) - ms(a.t)).slice(0, 40).map((e) => ({ ...e, fecha: dia(e.t), t: undefined }));
  const suma = (arr, f) => arr.reduce((t, x) => t + (f(x) || 0), 0);
  return { contacto: ct, oportunidades: deals, tareas: tasks, chats, cotizaciones: quotes, cuentas, eventos,
    totales: { en_juego: suma(deals.filter((d) => !['ganado', 'perdido'].includes(d.stage)), (d) => d.value), ganado: suma(deals.filter((d) => d.stage === 'ganado'), (d) => d.value),
      cotizado: suma(quotes.filter((q) => q.status !== 'rechazada'), (q) => q.total), cobrado: suma(cuentas, (i) => i.paid), por_cobrar: suma(cuentas.filter((i) => i.status === 'pendiente'), (i) => i.total - i.paid), tareas_abiertas: tasks.filter((x) => !x.done).length } };
}

export const ENTITIES = {
  contacts: { table: 'mk_contacts', label: 'el contacto', title: 'name', search: ['name', 'email', 'company', 'legal_name', 'tax_id', 'phone'], order: 'updated_at DESC',
    fields: { name: 'text!', email: 'email', phone: 'text', company: 'text', legal_name: 'text', tax_id: 'text', stage: STAGES_CONTACT, source: 'text', campaign_id: 'int', owner: 'text', tags: 'text', notes: 'long', last_contact_at: 'date' },
    refs: { campaign_id: 'mk_campaigns' },
    async afterCreate(c, id, row) { if (row.stage === 'lead' || !row.stage) await onNewContact(c.env, c.businessId, { id, ...row }); } },
  deals: { table: 'mk_deals', label: 'la oportunidad', title: 'title', search: ['title', 'notes'], order: 'updated_at DESC',
    fields: { title: 'text!', contact_id: 'int', campaign_id: 'int', pipeline_id: 'int', value: 'money', stage: 'text', expected_close: 'date', next_date: 'date', next_time: 'text', next_note: 'text', lost_reason: 'text', notes: 'long' },
    refs: { contact_id: 'mk_contacts', campaign_id: 'mk_campaigns', pipeline_id: 'mk_pipelines' },
    beforeCreate: (c, row) => prepararOportunidad(c, row, null),
    beforeUpdate: (c, row, before) => prepararOportunidad(c, row, before),
    afterCreate: (c, id, row) => alEntrar(c.env, c.businessId, { id, ...row }, null, c, !!row.next_date),
    afterUpdate: (c, id, row, before) => (row.stage_at ? alEntrar(c.env, c.businessId, { ...before, ...row, id }, before.stage, c, !!row.next_date && row.next_date !== before.next_date) : null),
    async afterDelete(c, before) { await c.env.DB.prepare('DELETE FROM mk_deal_moves WHERE business_id = ? AND deal_id = ?').bind(c.businessId, before.id).run(); } },
  campaigns: { table: 'mk_campaigns', label: 'la campaña', title: 'name', search: ['name', 'utm_campaign'], order: "CASE status WHEN 'activa' THEN 0 WHEN 'pausada' THEN 1 ELSE 2 END, start_date DESC",
    fields: { name: 'text!', channel: ['meta_ads', 'google_ads', 'whatsapp', 'correo', 'organico', 'otro'], status: ['activa', 'pausada', 'terminada'], start_date: 'date', end_date: 'date', budget: 'money', goal_leads: 'int', utm_campaign: 'text', notes: 'long' },
    async beforeCreate(c, row) { row.utm_campaign = await uniqueUtm(c, row.utm_campaign || row.name); },
    // Cada campaña nueva de una academia nace con su link de rastreo hacia la página de matrícula (vistas + embudo hasta la matrícula).
    async afterCreate(c, id, row) {
      if (!c.businessId.startsWith('cdacademia:')) return;
      await createLink(c.env, c.businessId, { id, name: row.name, utm_campaign: row.utm_campaign }, CANAL_PLATAFORMA[row.channel] || 'otro', '/matricula', `${row.name} · matrícula`).catch(() => {});
    },
    async beforeUpdate(c, row, before) { if ('utm_campaign' in row) row.utm_campaign = await uniqueUtm(c, row.utm_campaign || before.name, before.id); },
    async afterDelete(c, before) { await c.env.DB.prepare('DELETE FROM mk_links WHERE campaign_id = ? AND business_id = ?').bind(before.id, c.businessId).run(); } },
  spend: { table: 'mk_spend', label: 'el gasto de campaña', search: ['note'], order: 'date DESC',
    fields: { campaign_id: 'int!', date: 'date!', amount: 'money!', leads: 'int', clicks: 'int', impressions: 'int', note: 'text' },
    refs: { campaign_id: 'mk_campaigns' } },
  tasks: { table: 'mk_tasks', label: 'la tarea', title: 'title', search: ['title', 'notes', 'assignee'], order: "done, COALESCE(due_date, '9999'), created_at DESC", borrar: 'tenant',
    fields: { title: 'text!', due_date: 'date', done: 'bool', contact_id: 'int', deal_id: 'int', assignee: 'text', notes: 'long', source: ['manual', 'plantilla'] },
    refs: { contact_id: 'mk_contacts', deal_id: 'mk_deals' },
    beforeCreate(c, row) { row.modulo = 'marketing'; },
    // Marcar «hecha» aquí mueve también el estado del módulo Tareas (y, si la tarea se repite, crea la siguiente)
    beforeUpdate(c, row, before) { if ('done' in row) { row.done_at = row.done ? now() : null; row.status = row.done ? 'hecha' : (['hecha', 'descartada'].includes(before.status) ? 'por_hacer' : before.status || 'por_hacer'); } },
    async afterUpdate(c, id, row, before) { if (row.done && !before.done) await siguienteTarea(c, before); } },
  automations: { table: 'mk_automations', label: 'la automatización', title: 'name', search: ['name'], order: 'created_at DESC', crear: 'manager',
    fields: { name: 'text!', trigger: ['lead_nuevo', 'sin_contacto', 'presupuesto_campana', 'factura_vencida', 'semanal'], action: ['crear_tarea', 'crear_oportunidad', 'informe_ia'], days: 'int', percent: 'int', task_title: 'long', active: 'bool+' } },
  lists: { table: 'mk_lists', label: 'la lista', title: 'name', search: ['name', 'description'], order: 'name',
    fields: { name: 'text!', kind: ['otra', 'competidores', 'fuentes', 'temas', 'tendencias', 'prospectos'], description: 'long' },
    async afterDelete(c, before) { await c.env.DB.prepare('DELETE FROM mk_list_items WHERE list_id = ? AND business_id = ?').bind(before.id, c.businessId).run(); } },
  list_items: { table: 'mk_list_items', label: 'el elemento de la lista', title: 'title', search: ['title', 'url', 'notes'], order: "CASE status WHEN 'descartado' THEN 1 ELSE 0 END, updated_at DESC", borrar: 'tenant',
    fields: { list_id: 'int!', title: 'text!', url: 'url', feed_url: 'url', notes: 'long', status: ['activo', 'revisado', 'descartado'], score: 'int' },
    refs: { list_id: 'mk_lists' },
    decorate(c, rows) { return rows.map((r) => { let d = null; try { d = JSON.parse(r.data || 'null'); } catch {} return { ...r, data: undefined, ultimas: d?.ultimas || null }; }); } },
  reports: { table: 'mk_reports', label: 'el informe', title: 'title', search: ['title', 'content'], order: 'created_at DESC', crear: 'manager',
    fields: { title: 'text!', content: 'long!', origen: ['manual', 'ia', 'automatico'] } },
  tools: { table: 'mk_tools', label: 'la herramienta', title: 'name', search: ['name', 'vendor', 'account_email'], order: "CASE status WHEN 'cancelada' THEN 1 ELSE 0 END, name",
    fields: { name: 'text!', category: ['marketing', 'crm', 'infraestructura', 'software', 'api', 'ia', 'otro'], vendor: 'text', plan: 'text', cost: 'money', cycle: ['mensual', 'anual', 'por uso'], renews_on: 'date', url: 'url', account_email: 'email', status: ['activa', 'prueba', 'cancelada'], cost_center_id: 'int', notes: 'long' },
    async beforeCreate(c, row) { await centroDeFinanzas(c, row); }, async beforeUpdate(c, row) { await centroDeFinanzas(c, row); } },
};

// El centro de costo de una suscripción es de Finanzas: solo se acepta uno del mismo negocio (si usa Finanzas).
async function centroDeFinanzas(c, row) {
  if (row.cost_center_id == null) return;
  const ok = await one(c.env, 'SELECT 1 FROM fin_cost_centers WHERE id = ? AND business_id = ?', row.cost_center_id, c.businessId).catch(() => null);
  if (!ok) throw new HttpError(400, 'Ese centro de costo no existe en Finanzas');
}

/* ---------------- resumen ---------------- */
export async function marketingSummary(c, fromP, toP) {
  const biz = c.businessId, env = c.env;
  const to = DATE.test(toP || '') ? toP : today();
  const from = DATE.test(fromP || '') ? fromP : addDays(to, -29);
  const fromMs = Date.parse(from + 'T05:00:00Z'), toMs = Date.parse(to + 'T05:00:00Z') + 86400000;
  const p0 = (await pipelinesDe(env, biz))[0];
  const seg = await one(env, "SELECT COALESCE(SUM(next_date < ?), 0) vencidos, COALESCE(SUM(next_date = ?), 0) hoy FROM mk_deals WHERE business_id = ? AND stage NOT IN ('ganado', 'perdido') AND next_date IS NOT NULL", today(), today(), biz);
  const [contacts, newContacts, bySource, pipeline, won, lost, camps, spendRows, contactsByCamp, wonByCamp, tasks, tools, clicks] = await Promise.all([
    all(env, 'SELECT stage, COUNT(*) n FROM mk_contacts WHERE business_id = ? GROUP BY stage', biz),
    one(env, 'SELECT COUNT(*) n FROM mk_contacts WHERE business_id = ? AND created_at >= ? AND created_at < ?', biz, fromMs, toMs),
    all(env, "SELECT COALESCE(NULLIF(source, ''), '(sin dato)') k, COUNT(*) n FROM mk_contacts WHERE business_id = ? AND created_at >= ? AND created_at < ? GROUP BY k ORDER BY n DESC LIMIT 8", biz, fromMs, toMs),
    all(env, "SELECT stage, COUNT(*) n, COALESCE(SUM(value), 0) v FROM mk_deals WHERE business_id = ? AND stage NOT IN ('ganado', 'perdido') AND (pipeline_id IS NULL OR pipeline_id = ?) GROUP BY stage", biz, p0.id),
    one(env, "SELECT COUNT(*) n, COALESCE(SUM(value), 0) v FROM mk_deals WHERE business_id = ? AND stage = 'ganado' AND closed_at >= ? AND closed_at < ?", biz, fromMs, toMs),
    one(env, "SELECT COUNT(*) n FROM mk_deals WHERE business_id = ? AND stage = 'perdido' AND closed_at >= ? AND closed_at < ?", biz, fromMs, toMs),
    all(env, 'SELECT id, name, channel, status, budget, goal_leads, start_date, end_date, utm_campaign FROM mk_campaigns WHERE business_id = ?', biz),
    all(env, 'SELECT campaign_id, COALESCE(SUM(amount), 0) spend, COALESCE(SUM(leads), 0) leads, COALESCE(SUM(CASE WHEN date >= ? AND date <= ? THEN amount END), 0) spend_period FROM mk_spend WHERE business_id = ? GROUP BY campaign_id', from, to, biz),
    all(env, 'SELECT campaign_id, COUNT(*) n FROM mk_contacts WHERE business_id = ? AND campaign_id IS NOT NULL GROUP BY campaign_id', biz),
    all(env, "SELECT campaign_id, COUNT(*) n, COALESCE(SUM(value), 0) v FROM mk_deals WHERE business_id = ? AND stage = 'ganado' AND campaign_id IS NOT NULL GROUP BY campaign_id", biz),
    one(env, 'SELECT COUNT(*) open, SUM(CASE WHEN due_date < ? THEN 1 ELSE 0 END) overdue FROM mk_tasks WHERE business_id = ? AND done = 0', today(), biz),
    one(env, "SELECT COUNT(*) n, COALESCE(SUM(CASE cycle WHEN 'anual' THEN cost / 12 WHEN 'mensual' THEN cost ELSE 0 END), 0) monthly FROM mk_tools WHERE business_id = ? AND status <> 'cancelada'", biz),
    all(env, 'SELECT campaign_id, COUNT(*) links, COALESCE(SUM(clicks), 0) clicks FROM mk_links WHERE business_id = ? GROUP BY campaign_id', biz),
  ]);
  const by = (rows) => Object.fromEntries(rows.map((r) => [r.campaign_id, r]));
  const sp = by(spendRows), cc = by(contactsByCamp), wc = by(wonByCamp), ck = by(clicks);
  const campaigns = camps.map((k) => {
    const spend = sp[k.id]?.spend || 0, leads = Math.max(sp[k.id]?.leads || 0, cc[k.id]?.n || 0), revenue = wc[k.id]?.v || 0;
    return { ...k, spend, spend_period: sp[k.id]?.spend_period || 0, leads, won: wc[k.id]?.n || 0, revenue, links: ck[k.id]?.links || 0, clicks: ck[k.id]?.clicks || 0,
      cpl: leads ? Math.round(spend / leads) : null, roi: spend ? Math.round(((revenue - spend) / spend) * 100) : null, budget_used: k.budget ? Math.round((spend / k.budget) * 100) : null };
  });
  const channels = {};
  for (const k of campaigns) { channels[k.channel] ||= { channel: k.channel, spend: 0, leads: 0, revenue: 0 }; channels[k.channel].spend += k.spend; channels[k.channel].leads += k.leads; channels[k.channel].revenue += k.revenue; }
  const totals = campaigns.reduce((a, k) => ({ budget: a.budget + (k.budget || 0), spend: a.spend + k.spend, spend_period: a.spend_period + k.spend_period, leads: a.leads + k.leads, revenue: a.revenue + k.revenue }), { budget: 0, spend: 0, spend_period: 0, leads: 0, revenue: 0 });
  return {
    from, to,
    contacts: { by_stage: Object.fromEntries(contacts.map((r) => [r.stage, r.n])), new: newContacts.n, by_source: bySource },
    // Embudo del pipeline principal; lo que quedó en una etapa que ya no existe cuenta en la primera
    deals: { pipeline: p0.stages.map((e, i) => { const de = pipeline.filter((x) => x.stage === e.k || (i === 0 && !p0.stages.some((y) => y.k === x.stage))); return { stage: e.k, name: e.n, n: de.reduce((a, x) => a + x.n, 0), value: de.reduce((a, x) => a + x.v, 0) }; }),
      followups: { overdue: seg.vencidos, today: seg.hoy },
      won: won.n, won_value: won.v, lost: lost.n, win_rate: won.n + lost.n ? Math.round((won.n / (won.n + lost.n)) * 100) : null },
    campaigns, channels: Object.values(channels),
    totals: { ...totals, cpl: totals.leads ? Math.round(totals.spend / totals.leads) : null, roi: totals.spend ? Math.round(((totals.revenue - totals.spend) / totals.spend) * 100) : null },
    tasks: { open: tasks.open || 0, overdue: tasks.overdue || 0 },
    tools: { active: tools.n, monthly: Math.round(tools.monthly) },
  };
}

export function routes(r) {
  cardRoutes(r); // antes del CRUD: la lista de tarjetas crea la predeterminada
  rutasSuscripciones(r);
  rutasEntrega(r);
  // Contactos que llegan de otro sistema (formulario del sitio, otro módulo de la app…): no se duplican por `ref`.
  //   POST /api/marketing/contacts/externo  { ref, name, email?, phone?, source?, utm_campaign?, notes?, stage?, fecha? } -> { id, nuevo }
  //   PATCH /api/marketing/contacts/externo { ref, stage }
  r.post(`${B}/contacts/externo`, `manager:${MOD}`, async (c) => {
    const b = await readJson(c.req), ref = String(b.ref || '').slice(0, 120);
    if (!ref) throw new HttpError(400, 'Falta ref');
    const prev = await one(c.env, 'SELECT id FROM mk_contacts WHERE business_id = ? AND ref = ?', c.businessId, ref);
    if (prev) return json({ id: prev.id, nuevo: false });
    const camp = b.utm_campaign ? await one(c.env, 'SELECT id FROM mk_campaigns WHERE business_id = ? AND utm_campaign = ?', c.businessId, String(b.utm_campaign)) : null;
    const stage = STAGES_CONTACT.includes(b.stage) ? b.stage : 'lead', t = now(), created = Number(b.fecha) > 0 ? Number(b.fecha) : t;
    const res = await c.env.DB.prepare(`INSERT OR IGNORE INTO mk_contacts (business_id, name, email, phone, stage, source, campaign_id, notes, ref, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(c.businessId, String(b.name || b.email || 'Lead').slice(0, 300), b.email ? String(b.email).slice(0, 254) : null, b.phone ? String(b.phone).slice(0, 60) : null, stage,
        b.source ? String(b.source).slice(0, 300) : null, camp?.id || null, b.notes ? String(b.notes).slice(0, 2000) : null, ref, created, t).run();
    if (!res.meta.changes) return json({ id: (await one(c.env, 'SELECT id FROM mk_contacts WHERE business_id = ? AND ref = ?', c.businessId, ref))?.id, nuevo: false });
    const id = res.meta.last_row_id;
    if (stage === 'lead') await onNewContact(c.env, c.businessId, { id, name: b.name, campaign_id: camp?.id || null });
    await audit(c, `Llegó el lead «${String(b.name || b.email || 'Lead').slice(0, 60)}»${b.source ? ` (${String(b.source).slice(0, 40)})` : ''}`, { modulo: MOD });
    return json({ id, nuevo: true }, 201);
  });
  r.patch(`${B}/contacts/externo`, `manager:${MOD}`, async (c) => {
    const b = await readJson(c.req);
    if (!STAGES_CONTACT.includes(b.stage)) throw new HttpError(400, 'Etapa no válida');
    await c.env.DB.prepare('UPDATE mk_contacts SET stage = ?, updated_at = ? WHERE business_id = ? AND ref = ?').bind(b.stage, now(), c.businessId, String(b.ref || '')).run();
    return json({ ok: true });
  });
  const api = crud(r, { base: B, modulo: MOD, entities: { ...ENTITIES, cards: CARD_ENTITY } });

  // Pipelines: etapas propias por negocio
  const conteo = async (c) => all(c.env, "SELECT pipeline_id, COUNT(*) n, COALESCE(SUM(CASE WHEN stage NOT IN ('ganado', 'perdido') THEN 1 ELSE 0 END), 0) abiertas, COALESCE(SUM(CASE WHEN stage NOT IN ('ganado', 'perdido') THEN value ELSE 0 END), 0) valor FROM mk_deals WHERE business_id = ? GROUP BY pipeline_id", c.businessId);
  r.get(`${B}/pipelines`, `tenant:${MOD}`, async (c) => {
    const [ps, n] = [await pipelinesDe(c.env, c.businessId), await conteo(c)];
    const de = (p) => n.filter((x) => x.pipeline_id === p.id || (p.principal && x.pipeline_id == null));
    return json({ pipelines: ps.map((p) => ({ ...p, oportunidades: de(p).reduce((a, x) => a + x.n, 0), abiertas: de(p).reduce((a, x) => a + x.abiertas, 0), valor_abierto: de(p).reduce((a, x) => a + x.valor, 0) })), cierres: [{ k: 'ganado', n: 'Ganado' }, { k: 'perdido', n: 'Perdido' }] });
  });
  r.post(`${B}/pipelines`, `manager:${MOD}`, async (c) => {
    const b = await readJson(c.req), ps = await pipelinesDe(c.env, c.businessId), name = String(b.name || b.nombre || '').trim().slice(0, 60);
    if (!name) throw new HttpError(400, 'Ponle un nombre al pipeline');
    if (ps.length >= 10) throw new HttpError(400, 'Máximo 10 pipelines');
    const stages = armarEtapas(b.stages || b.etapas || ETAPAS_BASE), t = now(), autos = autosDe(b, {}, stages);
    const res = await c.env.DB.prepare('INSERT INTO mk_pipelines (business_id, name, stages, autos, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(c.businessId, name, JSON.stringify(stages), JSON.stringify(autos), ps.length, t, t).run();
    await audit(c, `Creó el pipeline «${name}» (${stages.length} etapas)`, { modulo: MOD });
    return json({ id: res.meta.last_row_id, name, stages, autos }, 201);
  });
  r.patch(`${B}/pipelines/:id`, `manager:${MOD}`, async (c) => {
    const b = await readJson(c.req), p = (await pipelinesDe(c.env, c.businessId)).find((x) => x.id === Number(c.params.id));
    if (!p) throw new HttpError(404, 'No encontrado');
    const name = String(b.name ?? b.nombre ?? p.name).trim().slice(0, 60) || p.name, lista = b.stages || b.etapas, stages = lista ? armarEtapas(lista, p.stages) : p.stages, t = now();
    // Los disparadores llegan por la clave de la etapa; los de una etapa nueva (aún sin clave) llegan por su posición: autos_nuevas = { "<posición>": [...] }
    const autos = autosDe(b, p.autos, stages);
    await c.env.DB.prepare('UPDATE mk_pipelines SET name = ?, stages = ?, autos = ?, updated_at = ? WHERE id = ? AND business_id = ?').bind(name, JSON.stringify(stages), JSON.stringify(autos), t, p.id, c.businessId).run();
    // Las oportunidades de una etapa que se quitó pasan a la primera (no se pierden)
    for (const e of p.stages.filter((x) => !stages.some((y) => y.k === x.k))) {
      await c.env.DB.prepare(`UPDATE mk_deals SET stage = ?, stage_at = ?, updated_at = ? WHERE business_id = ? AND stage = ? AND (pipeline_id = ?${p.principal ? ' OR pipeline_id IS NULL' : ''})`).bind(stages[0].k, t, t, c.businessId, e.k, p.id).run();
    }
    await audit(c, `Editó el pipeline «${name}»`, { modulo: MOD });
    return json({ ok: true, id: p.id, name, stages, autos });
  });
  r.delete(`${B}/pipelines/:id`, `manager:${MOD}`, async (c) => {
    const p = (await pipelinesDe(c.env, c.businessId)).find((x) => x.id === Number(c.params.id));
    if (!p) throw new HttpError(404, 'No encontrado');
    if (p.principal) throw new HttpError(400, 'El pipeline principal no se borra: puedes cambiarle el nombre y las etapas');
    const n = (await one(c.env, 'SELECT COUNT(*) n FROM mk_deals WHERE business_id = ? AND pipeline_id = ?', c.businessId, p.id)).n;
    if (n) throw new HttpError(400, `Este pipeline tiene ${n} ${n === 1 ? 'oportunidad' : 'oportunidades'}: pásalas a otro o bórralas primero`);
    await c.env.DB.prepare('DELETE FROM mk_pipelines WHERE id = ? AND business_id = ?').bind(p.id, c.businessId).run();
    await audit(c, `Borró el pipeline «${p.name}»`, { modulo: MOD });
    return json({ ok: true });
  });
  r.get(`${B}/pipelines/:id/informe`, `tenant:${MOD}`, async (c) => json(await informePipeline(c, Number(c.params.id), c.url.searchParams.get('from'), c.url.searchParams.get('to'))));
  difusionRoutes(r);
  // Seguimiento: las oportunidades abiertas con su próximo paso, primero las vencidas y luego las que llevan más tiempo quietas
  r.get(`${B}/seguimientos`, `tenant:${MOD}`, async (c) => {
    const ps = await pipelinesDe(c.env, c.businessId), hoy = today(), t = now();
    const rows = await all(c.env, `SELECT d.id, d.title, d.value, d.stage, d.pipeline_id, d.next_date, d.next_time, d.next_note, d.expected_close, d.stage_at, d.updated_at, d.created_at, k.name contacto, k.phone telefono, k.email correo, k.company empresa
      FROM mk_deals d LEFT JOIN mk_contacts k ON k.id = d.contact_id AND k.business_id = d.business_id WHERE d.business_id = ? AND d.stage NOT IN ('ganado', 'perdido') LIMIT 500`, c.businessId);
    const out = rows.map((d) => {
      const p = ps.find((x) => x.id === d.pipeline_id) || ps[0], e = p.stages.find((x) => x.k === d.stage) || p.stages[0];
      const dias = Math.max(0, Math.floor((t - (d.stage_at || d.updated_at || d.created_at)) / 86400000));
      return { id: d.id, oportunidad: d.title, valor: d.value, pipeline: p.name, etapa: e.n, etapa_clave: e.k, dias_en_etapa: dias, contacto: d.contacto, empresa: d.empresa, telefono: d.telefono, correo: d.correo,
        proximo: d.next_date ? { fecha: d.next_date, hora: d.next_time, que: d.next_note } : null, estado: !d.next_date ? 'sin_proximo_paso' : d.next_date < hoy ? 'vencido' : d.next_date === hoy ? 'hoy' : 'programado', cierre_esperado: d.expected_close };
    });
    const orden = { vencido: 0, hoy: 1, sin_proximo_paso: 2, programado: 3 };
    out.sort((a, b) => orden[a.estado] - orden[b.estado] || (a.proximo && b.proximo ? a.proximo.fecha.localeCompare(b.proximo.fecha) : b.dias_en_etapa - a.dias_en_etapa));
    return json({ hoy, vencidos: out.filter((x) => x.estado === 'vencido').length, para_hoy: out.filter((x) => x.estado === 'hoy').length, sin_proximo_paso: out.filter((x) => x.estado === 'sin_proximo_paso').length, oportunidades: out.slice(0, 100) });
  });

  r.get(`${B}/summary`, `tenant:${MOD}`, async (c) => json(await marketingSummary(c, c.url.searchParams.get('from'), c.url.searchParams.get('to'))));
  r.get(`${B}/contacts/:id/ficha`, `tenant:${MOD}`, async (c) => json(await fichaContacto(c, Number(c.params.id))));
  r.get(`${B}/resumen`, `tenant:${MOD}`, async (c) => {
    const s = await marketingSummary(c);
    return json({ titulo: 'Leads nuevos (30 días)', valor: s.contacts.new, detalle: `${s.contacts.by_stage.lead || 0} abiertos · ${s.tasks.open} tareas${s.tasks.overdue ? ` (${s.tasks.overdue} vencidas)` : ''}`, icono: 'bi-megaphone', ruta: '/staff/marketing.html' });
  });

  // Revisar los sitios de una lista (feeds o páginas) y guardar sus últimas publicaciones
  r.post(`${B}/lists/:id/check`, `tenant:${MOD}`, async (c) => json(await checkList(c, Number(c.params.id))));
  // Datos para que el asistente escriba el informe (y la instrucción del analista de Diwilo)
  r.get(`${B}/reports/datos`, `tenant:${MOD}`, async (c) => json(await reportData(c, c.url.searchParams.get('from'), c.url.searchParams.get('to'))));

  // Links de rastreo por campaña y plataforma
  r.get(`${B}/campaigns/:id/links`, `tenant:${MOD}`, async (c) => {
    const k = await api.get(c, 'campaigns', Number(c.params.id));
    const links = await all(c.env, "SELECT l.id, l.slug, l.platform, l.title, l.target, l.utm_source, l.utm_medium, l.utm_campaign, l.clicks, l.last_click_at, l.created_at, (SELECT COUNT(*) FROM mk_contacts x WHERE x.link_id = l.id) AS leads, (SELECT COUNT(*) FROM mk_contacts x WHERE x.link_id = l.id AND x.stage = 'cliente') AS matriculados FROM mk_links l WHERE l.business_id = ? AND l.campaign_id = ? ORDER BY l.created_at", c.businessId, k.id);
    return json({ campaign: { id: k.id, name: k.name, utm_campaign: k.utm_campaign }, links });
  });
  r.post(`${B}/campaigns/:id/links`, `tenant:${MOD}`, async (c) => {
    const k = await api.get(c, 'campaigns', Number(c.params.id));
    const body = await readJson(c.req);
    const out = await createLink(c.env, c.businessId, k, body.platform, body.target, body.title);
    await audit(c, `Creó el link de rastreo /l/${out.slug} (${out.platform}) de la campaña «${k.name}»`, { modulo: MOD });
    return json({ id: out.id, slug: out.slug }, 201);
  });
  r.delete(`${B}/links/:id`, `manager:${MOD}`, async (c) => {
    const l = await one(c.env, 'SELECT slug FROM mk_links WHERE id = ? AND business_id = ?', Number(c.params.id), c.businessId);
    if (!l) throw new HttpError(404, 'No encontrado');
    await c.env.DB.prepare('DELETE FROM mk_links WHERE id = ? AND business_id = ?').bind(Number(c.params.id), c.businessId).run();
    await audit(c, `Borró el link de rastreo /l/${l.slug}`, { modulo: MOD });
    return json({ ok: true });
  });
  // Público: cuenta el clic y redirige con los UTM. Un negocio archivado o sin el módulo activo no redirige.
}
