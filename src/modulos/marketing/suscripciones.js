// Suscripciones por correo (el blog de un sitio, un boletín…). Las administra Marketing: quién se suscribió, de dónde, bajas y la difusión
// «nueva entrada» a los suscriptores (queda lista en Difusión para enviarla por la bandeja de correo de Mensajes).
//   GET    /api/marketing/suscripciones?origen=&estado=&q=   lista + totales por origen
//   POST   /api/marketing/suscripciones                      { email, nombre?, origen?, origen_nombre? } agrega a mano
//   PATCH  /api/marketing/suscripciones/:id                  { estado: activa|baja }
//   DELETE /api/marketing/suscripciones/:id
// Público (lo llama el blog de Sitios web): suscribir(), darDeBaja(); al publicar una entrada: avisarSuscriptores().
import { json, readJson, HttpError } from '../../lib/http.js';
import { all, one, now } from '../../lib/crud.js';
import { audit } from '../../lib/audit.js';
import { registrarLead } from './api.js';

const MOD = 'marketing', B = '/api/marketing';
const EMAIL = /^[^\s@<>()"',;]{1,64}@[a-z0-9.-]{1,190}\.[a-z]{2,24}$/i, ORIGEN = /^[a-z]{2,20}:[a-z0-9-]{1,40}$/;
export const emailOk = (e) => { const s = String(e || '').trim().toLowerCase().slice(0, 254); return EMAIL.test(s) ? s : ''; };
const T = (v, n) => String(v ?? '').trim().slice(0, n);

// Suscribe (o reactiva) un correo. Crea o actualiza el contacto en Marketing (sin duplicar por correo) con la etiqueta «suscriptor».
export async function suscribir(env, biz, { email, nombre, origen, origen_nombre, etiqueta = 'suscriptor' } = {}) {
  const e = emailOk(email); if (!e) throw new HttpError(400, 'Escribe un correo válido');
  const o = T(origen, 61); if (!ORIGEN.test(o)) throw new HttpError(400, 'Origen de la suscripción no válido');
  const t = now(), hora = await env.DB.prepare('SELECT COUNT(*) n FROM mk_suscripciones WHERE business_id = ? AND created_at > ?').bind(biz, t - 3600000).first();
  if (hora.n >= 120) throw new HttpError(429, 'Demasiadas suscripciones en poco tiempo: intenta más tarde');
  const i = biz.indexOf(':'), nm = T(nombre, 120) || e.split('@')[0];
  const k = await registrarLead(env, biz.slice(0, i), biz.slice(i + 1), { name: nm, email: e, source: `Suscripción${origen_nombre ? ` · ${T(origen_nombre, 80)}` : ''}`, tags: etiqueta });
  const prev = await env.DB.prepare('SELECT id, estado FROM mk_suscripciones WHERE business_id = ? AND origen = ? AND email = ?').bind(biz, o, e).first();
  if (prev) {
    await env.DB.prepare("UPDATE mk_suscripciones SET estado = 'activa', contact_id = ?, nombre = COALESCE(?, nombre), origen_nombre = COALESCE(?, origen_nombre), updated_at = ? WHERE id = ?")
      .bind(k.id, T(nombre, 120) || null, T(origen_nombre, 120) || null, t, prev.id).run();
    return { id: prev.id, nueva: prev.estado !== 'activa', contacto: k.id };
  }
  const r = await env.DB.prepare('INSERT INTO mk_suscripciones (business_id, contact_id, email, nombre, origen, origen_nombre, estado, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(biz, k.id, e, T(nombre, 120) || null, o, T(origen_nombre, 120) || null, 'activa', t, t).run();
  return { id: r.meta.last_row_id, nueva: true, contacto: k.id };
}

// Baja: con origen, solo de ese; sin origen, de todas las del negocio
export async function darDeBaja(env, biz, { email, origen } = {}) {
  const e = emailOk(email); if (!e) throw new HttpError(400, 'Escribe un correo válido');
  const o = origen && ORIGEN.test(origen) ? origen : null;
  const r = await env.DB.prepare(`UPDATE mk_suscripciones SET estado = 'baja', updated_at = ? WHERE business_id = ? AND email = ? AND estado = 'activa'${o ? ' AND origen = ?' : ''}`)
    .bind(now(), biz, e, ...(o ? [o] : [])).run();
  return { bajas: r.meta.changes || 0 };
}

export const cuantos = async (env, biz, origen) => (await env.DB.prepare("SELECT COUNT(*) n FROM mk_suscripciones WHERE business_id = ? AND origen = ? AND estado = 'activa'").bind(biz, origen).first()).n;

// Deja lista en Marketing → Difusión un correo a los suscriptores activos de un origen (se envía desde allí, por tandas, por la bandeja de correo).
export async function avisarSuscriptores(env, biz, { origen, nombre, asunto, mensaje, creado_por = null } = {}) {
  const ban = await env.DB.prepare("SELECT id FROM wa_bandejas WHERE business_id = ? AND canal = 'correo' AND COALESCE(activo, 1) <> 0 ORDER BY id LIMIT 1").bind(biz).first().catch(() => null);
  if (!ban) return { creada: false, motivo: 'Para avisar a los suscriptores conecta un correo en Mensajes' };
  const dest = await all(env, `SELECT k.id, k.name FROM mk_suscripciones s JOIN mk_contacts k ON k.id = s.contact_id AND k.business_id = s.business_id
    WHERE s.business_id = ? AND s.origen = ? AND s.estado = 'activa' AND k.email IS NOT NULL AND k.email <> '' AND k.stage <> 'perdido' GROUP BY k.id ORDER BY k.id LIMIT 2000`, biz, origen);
  if (!dest.length) return { creada: false, motivo: 'Aún no hay suscriptores' };
  const t = now();
  const r = await env.DB.prepare('INSERT INTO mk_difusiones (business_id, nombre, canal, bandeja_id, asunto, mensaje, segmento, total, creado_por, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(biz, T(nombre, 100), 'correo', ban.id, T(asunto, 200), String(mensaje || '').slice(0, 8000), JSON.stringify({ suscripcion: origen }), dest.length, creado_por, t, t).run();
  const id = r.meta.last_row_id, ins = env.DB.prepare('INSERT INTO mk_difusion_dest (business_id, difusion_id, contact_id, nombre) VALUES (?, ?, ?, ?)');
  for (let i = 0; i < dest.length; i += 50) await env.DB.batch(dest.slice(i, i + 50).map((k) => ins.bind(biz, id, k.id, k.name)));
  return { creada: true, difusion_id: id, total: dest.length };
}

// Filtro de segmento para las difusiones: contactos con una suscripción activa (de un origen o de cualquiera)
export function filtroSuscripcion(seg, w, a) {
  if (!seg?.suscripcion) return;
  const o = String(seg.suscripcion);
  w.push(`EXISTS (SELECT 1 FROM mk_suscripciones s WHERE s.business_id = k.business_id AND s.contact_id = k.id AND s.estado = 'activa'${o !== 'todas' ? ' AND s.origen = ?' : ''})`);
  if (o !== 'todas') a.push(o.slice(0, 61));
}
export const origenesSuscripcion = (env, biz) => all(env, "SELECT origen, MAX(origen_nombre) nombre, SUM(estado = 'activa') activas, SUM(estado = 'baja') bajas FROM mk_suscripciones WHERE business_id = ? GROUP BY origen ORDER BY activas DESC", biz);

export function rutasSuscripciones(r) {
  r.get(`${B}/suscripciones`, `tenant:${MOD}`, async (c) => {
    const q = c.url.searchParams, w = ['s.business_id = ?'], a = [c.businessId];
    if (q.get('origen')) { w.push('s.origen = ?'); a.push(T(q.get('origen'), 61)); }
    if (['activa', 'baja'].includes(q.get('estado'))) { w.push('s.estado = ?'); a.push(q.get('estado')); }
    if (q.get('q')) { w.push('(s.email LIKE ? OR s.nombre LIKE ?)'); a.push(`%${T(q.get('q'), 80)}%`, `%${T(q.get('q'), 80)}%`); }
    const rows = await all(c.env, `SELECT s.id, s.email, s.nombre, s.origen, s.origen_nombre, s.estado, s.contact_id, s.created_at, s.updated_at FROM mk_suscripciones s WHERE ${w.join(' AND ')} ORDER BY s.created_at DESC LIMIT 2000`, ...a);
    return json({ rows, origenes: await origenesSuscripcion(c.env, c.businessId) });
  });
  r.post(`${B}/suscripciones`, `manager:${MOD}`, async (c) => {
    const b = await readJson(c.req), o = b.origen && ORIGEN.test(b.origen) ? b.origen : 'boletin:general';
    const out = await suscribir(c.env, c.businessId, { email: b.email, nombre: b.nombre, origen: o, origen_nombre: b.origen_nombre || (o === 'boletin:general' ? 'Boletín' : '') });
    await audit(c, `Agregó a ${emailOk(b.email)} a las suscripciones`, { modulo: MOD });
    return json(out, 201);
  });
  r.patch(`${B}/suscripciones/:id`, `manager:${MOD}`, async (c) => {
    const b = await readJson(c.req); if (!['activa', 'baja'].includes(b.estado)) throw new HttpError(400, 'Estado: activa o baja');
    const s = await one(c.env, 'SELECT id, email FROM mk_suscripciones WHERE id = ? AND business_id = ?', Number(c.params.id), c.businessId);
    if (!s) throw new HttpError(404, 'No encontrado');
    await c.env.DB.prepare('UPDATE mk_suscripciones SET estado = ?, updated_at = ? WHERE id = ?').bind(b.estado, now(), s.id).run();
    await audit(c, `${b.estado === 'baja' ? 'Dio de baja' : 'Reactivó'} la suscripción de ${s.email}`, { modulo: MOD });
    return json({ ok: true });
  });
  r.delete(`${B}/suscripciones/:id`, `manager:${MOD}`, async (c) => {
    const s = await one(c.env, 'SELECT id, email FROM mk_suscripciones WHERE id = ? AND business_id = ?', Number(c.params.id), c.businessId);
    if (!s) throw new HttpError(404, 'No encontrado');
    await c.env.DB.prepare('DELETE FROM mk_suscripciones WHERE id = ?').bind(s.id).run();
    await audit(c, `Borró la suscripción de ${s.email}`, { modulo: MOD });
    return json({ ok: true });
  });
}
