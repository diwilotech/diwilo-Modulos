// Formulario de contacto de los sitios: la sección «contacto» envía a «_f» (junto a las páginas). Se guarda el mensaje (sw_mensajes)
// y, si el negocio usa Marketing, llega como lead (sin duplicar por correo o teléfono; corre la automatización «llega un lead nuevo»).
// Sin datos de más: nombre, correo, teléfono, mensaje y la página. Campo trampa contra robots y tope por hora.
import { json, HttpError } from '../../lib/http.js';
import { all, one } from '../../lib/crud.js';
import { orgUsa } from '../../lib/contexto.js';
import { registrarLead } from '../marketing/api.js';
import { emailOk } from '../marketing/suscripciones.js';
import { paginaSimple } from './blog.js';
import { esc } from './render.js';
import { textos, idiomasDe } from './extras.js';

const T = (v, n) => String(v ?? '').trim().slice(0, n);
const MAX_HORA = 30;

export async function recibirFormulario(env, s, body, { base = '/', host = '' } = {}) {
  const f = new URLSearchParams(String(body || '').slice(0, 20000)), config = (() => { try { return JSON.parse(s.config || '{}'); } catch { return {}; } })();
  const pagina = /^([a-z]{2}\/)?[a-z0-9][a-z0-9-]{0,38}\.html$/.test(f.get('pagina') || '') ? f.get('pagina') : 'index.html';
  const lang = pagina.match(/^([a-z]{2})\//)?.[1] || idiomasDe(config).principal, t = textos(lang), op = { base, host };
  const volver = `<p><a class="btn" href="${esc(base + pagina.replace(/(^|\/)index\.html$/, '$1'))}">${esc(t.volver)}</a></p>`;
  const gracias = () => paginaSimple(env, s, op, '¡Gracias!', `<h1 class="h2">${esc(T(config.formulario?.gracias, 300) || t.gracias)}</h1>${volver}`);
  if (f.get('web')) return gracias();   // campo trampa lleno = robot: se le responde igual, sin guardar
  const nombre = T(f.get('nombre'), 120), correo = emailOk(f.get('correo')), telefono = T(f.get('telefono'), 40).replace(/[^\d+ ()-]/g, ''), mensaje = T(f.get('mensaje'), 3000);
  if (!nombre || (!correo && telefono.replace(/\D/g, '').length < 7)) return paginaSimple(env, s, op, 'Faltan datos', `<h1 class="h2">Faltan datos</h1><p>Escribe tu nombre y un correo o teléfono válido.</p>${volver}`, 400);
  const t0 = Date.now(), hora = await env.DB.prepare('SELECT COUNT(*) n FROM sw_mensajes WHERE site_id = ? AND created_at > ?').bind(s.id, t0 - 3600000).first();
  if (hora.n >= MAX_HORA) return paginaSimple(env, s, op, 'Intenta más tarde', `<h1 class="h2">Recibimos muchos mensajes</h1><p>Intenta de nuevo en un rato o escríbenos por otro medio.</p>${volver}`, 429);
  let contacto = null;
  if (await orgUsa(env, s.business_id, 'marketing')) {
    const i = s.business_id.indexOf(':');
    contacto = await registrarLead(env, s.business_id.slice(0, i), s.business_id.slice(i + 1), { name: nombre, email: correo, phone: telefono,
      note: `Formulario del sitio «${s.name}» (${pagina}): ${mensaje}`.slice(0, 3000), source: `Sitio web · ${s.name}`.slice(0, 300), tags: T(config.formulario?.etiqueta, 40) || 'sitio-web' }).catch((e) => { console.error('formulario lead', e.message); return null; });
  }
  await env.DB.prepare('INSERT INTO sw_mensajes (business_id, site_id, nombre, correo, telefono, mensaje, pagina, contact_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(s.business_id, s.id, nombre, correo || null, telefono || null, mensaje || null, pagina, contacto?.id || null, t0).run();
  return gracias();
}

// Lo recibido, para la pantalla del sitio y la IA
export async function listarMensajes(c, siteId, limite = 200) {
  const s = await one(c.env, 'SELECT id FROM sw_sitios WHERE id = ? AND business_id = ?', siteId, c.businessId);
  if (!s) throw new HttpError(404, 'Ese sitio no existe');
  const rows = await all(c.env, 'SELECT id, nombre, correo, telefono, mensaje, pagina, contact_id, created_at FROM sw_mensajes WHERE site_id = ? AND business_id = ? ORDER BY created_at DESC LIMIT ?', siteId, c.businessId, Math.min(500, Number(limite) || 200));
  return { rows, marketing: await orgUsa(c.env, c.businessId, 'marketing') };
}
export function rutasFormulario(r, B, MOD) {
  r.get(`${B}/sitios/:id/mensajes`, `tenant:${MOD}`, async (c) => json(await listarMensajes(c, Number(c.params.id))));
  r.delete(`${B}/sitios/:id/mensajes/:mid`, `manager:${MOD}`, async (c) => {
    const x = await c.env.DB.prepare('DELETE FROM sw_mensajes WHERE id = ? AND site_id = ? AND business_id = ?').bind(Number(c.params.mid), Number(c.params.id), c.businessId).run();
    if (!x.meta.changes) throw new HttpError(404, 'No encontrado');
    return json({ ok: true });
  });
}
