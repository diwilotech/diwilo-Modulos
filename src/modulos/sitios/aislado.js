// HTML propio de los negocios (marco y secciones html): cualquier negocio puede traer su sitio hecho a mano.
// Donde comparte dirección con la app (/s/<sitio>/ y la vista previa del panel) va AISLADO: CSP sandbox = origen opaco,
// así su JS no alcanza la sesión ni las APIs del panel. En un dominio propio (otro origen) y en los sitios de Diwilo no hace falta.
// Rutas del marco: __BASE__ = raíz del sitio (/s/<sitio>/ o /), p. ej. href="__BASE__hospedaje", src="__BASE__img/foto.webp".
import { one } from '../../lib/crud.js';
import { IMAGENES_MARCA, imagenMarca } from './marca.js';

export const DIWILO = 'diwilo:diwilo';
const SANDBOX = 'sandbox allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals';
const cfg = (s) => (typeof s.config === 'string' ? (() => { try { return JSON.parse(s.config); } catch { return {}; } })() : s.config || {});
export const debeAislar = (s) => s.business_id !== DIWILO && !!cfg(s).marco?.head;

// Respuesta pública (entregar): pone la raíz en __BASE__ y, en /s/ (sin dominio propio), la CSP sandbox.
export function publica(res, s, { base = '/', host = '' } = {}) {
  if (!res || typeof res.body !== 'string' || !/text\/html/.test(res.headers?.['content-type'] || '')) return res;
  const headers = { ...res.headers };
  if (!host && debeAislar(s)) headers['content-security-policy'] = headers['content-security-policy'] ? `${headers['content-security-policy']}; ${SANDBOX}` : SANDBOX;
  return { ...res, headers, body: res.body.replaceAll('__BASE__', base) };
}

// Vista previa del panel (B = /api/sitios): fotos por la API del panel; aislada, las fotos van dentro (sin cookies no cargarían).
export async function vistaPanel(c, s, html, B) {
  const P = `${B}/sitios/${s.id}/`;
  html = String(html).replaceAll('__BASE__img/', `${P}img/`).replaceAll('__BASE__', `${P}vista?pagina=`);
  if (!debeAislar({ ...s, business_id: c.businessId })) return { html, headers: {} };
  const re = new RegExp(`${P.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}(blog/)?img/([A-Za-z0-9._-]+)(\\?v=[^"'\\s)]*)?`, 'g');
  const datos = new Map();
  for (const m of [...html.matchAll(re)].slice(0, 120)) {
    const k = `${m[1] || ''}${m[2]}`;
    if (datos.has(k)) continue;
    let d = null;
    if (m[1]) {
      const pm = /^portada-(\d+)$/.exec(m[2]);
      d = pm ? (await one(c.env, 'SELECT cover_data d FROM sw_entradas WHERE id = ? AND site_id = ? AND business_id = ?', pm[1], s.id, c.businessId))?.d
        : /^\d+$/.test(m[2]) ? (await one(c.env, 'SELECT data_url d FROM sw_blog_imagenes WHERE id = ? AND site_id = ? AND business_id = ?', m[2], s.id, c.businessId))?.d : null;
    } else d = IMAGENES_MARCA[`img/${m[2]}`] ? (await imagenMarca(c.env, c.businessId, `img/${m[2]}`))?.data_url : (await one(c.env, 'SELECT data_url d FROM sw_imagenes WHERE site_id = ? AND business_id = ? AND nombre = ?', s.id, c.businessId, m[2]))?.d;
    datos.set(k, d || null);
  }
  html = html.replace(re, (r, b, n) => datos.get(`${b || ''}${n}`) || r);
  return { html, headers: { 'content-security-policy': SANDBOX } };
}
