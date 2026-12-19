// Copia de seguridad de un sitio: un .zip para guardar en el computador.
//   sitio/          el sitio listo para abrir o subir a cualquier hosting (index.html, css/, js/, img/, carpetas de idiomas)
//   sitio.json      todo lo editable (diseño, configuración, páginas con sus secciones y traducciones, entradas del blog): con él se RESTAURA
//   blog/entradas/  cada entrada en Markdown · blog/portadas/ y blog/imagenes/ sus fotos
//   mensajes.csv    lo que llegó por el formulario de contacto
// Restaurar crea un sitio NUEVO en borrador (nunca pisa el actual): la pantalla lee el .zip y usa las mismas rutas de la API.
import { imagenesDeMarca } from './marca.js';
import { archivosLegales } from './legal.js';
import { HttpError } from '../../lib/http.js';
import { all } from '../../lib/crud.js';
import { audit } from '../../lib/audit.js';

const TABLA = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (u) => { let c = 0xffffffff; for (let i = 0; i < u.length; i++) c = TABLA[(c ^ u[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const enc = new TextEncoder();

// ZIP sin compresión (método «stored»): lo abre cualquier computador y es fácil de leer al restaurar
export function zip(archivos) {
  const partes = [], central = [], d = new Date(Date.now() - 5 * 3600000);
  const fecha = ((d.getUTCFullYear() - 1980) << 9) | ((d.getUTCMonth() + 1) << 5) | d.getUTCDate(), hora = (d.getUTCHours() << 11) | (d.getUTCMinutes() << 5) | (d.getUTCSeconds() >> 1);
  let off = 0;
  for (const a of archivos) {
    const nombre = enc.encode(a.nombre), datos = typeof a.datos === 'string' ? enc.encode(a.datos) : a.datos, crc = crc32(datos);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, hora, true); h.setUint16(12, fecha, true);
    h.setUint32(14, crc, true); h.setUint32(18, datos.length, true); h.setUint32(22, datos.length, true); h.setUint16(26, nombre.length, true); h.setUint16(28, 0, true);
    partes.push(new Uint8Array(h.buffer), nombre, datos);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true); c.setUint16(12, hora, true); c.setUint16(14, fecha, true);
    c.setUint32(16, crc, true); c.setUint32(20, datos.length, true); c.setUint32(24, datos.length, true); c.setUint16(28, nombre.length, true); c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), nombre);
    off += 30 + nombre.length + datos.length;
  }
  const tam = central.reduce((n, x) => n + x.length, 0), fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, archivos.length, true); fin.setUint16(10, archivos.length, true); fin.setUint32(12, tam, true); fin.setUint32(16, off, true);
  const out = new Uint8Array(off + tam + 22); let p = 0;
  for (const x of [...partes, ...central, new Uint8Array(fin.buffer)]) { out.set(x, p); p += x.length; }
  return out;
}

const bytes = (url) => { const m = String(url || '').match(/^data:([a-z]+\/[a-z0-9.+-]+);base64,(.+)$/i); if (!m) return null; const b = atob(m[2]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return { mime: m[1], u }; };
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg', 'image/avif': 'avif' };
const csv = (filas) => filas.map((f) => f.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
const fechaIso = (ms) => (ms ? new Date(ms).toISOString() : '');

// Trae data URLs pesadas en tandas (≈ 6 MB por consulta) para no pasar los límites de D1
async function enTandas(env, tabla, col, ids, siteId) {
  const out = new Map(); let lote = [], peso = 0;
  const sale = async () => { if (!lote.length) return; const r = await env.DB.prepare(`SELECT id, ${col} d FROM ${tabla} WHERE site_id = ? AND id IN (${lote.map(() => '?').join(',')})`).bind(siteId, ...lote.map((x) => x.id)).all(); for (const x of r.results) out.set(x.id, x.d); lote = []; peso = 0; };
  for (const x of ids) { if (peso + x.n > 6_000_000) await sale(); lote.push(x); peso += x.n; }
  await sale();
  return out;
}

export async function copiaSitio(c, s, archivosDe) {
  const id = s.id, env = c.env;
  const imgs = await all(env, 'SELECT nombre, mime, data_url, alt FROM sw_imagenes WHERE site_id = ? AND business_id = ? ORDER BY nombre', id, c.businessId);
  const ents = await all(env, 'SELECT id, slug, title, excerpt, content, category, tags, author, status, featured, published_at, seo_title, seo_desc, views, likes, created_at, updated_at, LENGTH(cover_data) n FROM sw_entradas WHERE site_id = ? AND business_id = ? ORDER BY id', id, c.businessId);
  const bimg = await all(env, 'SELECT id, entrada_id, nombre, alt, LENGTH(data_url) n FROM sw_blog_imagenes WHERE site_id = ? AND business_id = ? ORDER BY id LIMIT 2000', id, c.businessId);
  const msgs = await all(env, 'SELECT nombre, correo, telefono, mensaje, pagina, created_at FROM sw_mensajes WHERE site_id = ? AND business_id = ? ORDER BY created_at DESC LIMIT 5000', id, c.businessId).catch(() => []);
  const portadas = await enTandas(env, 'sw_entradas', 'cover_data', ents.filter((e) => e.n).map((e) => ({ id: e.id, n: e.n })), id);
  const fotos = await enTandas(env, 'sw_blog_imagenes', 'data_url', bimg.map((b) => ({ id: b.id, n: b.n })), id);
  const F = [];
  // Sitio listo para abrir (el del catálogo funciona sin internet salvo fuentes e íconos; el de marco propio usa los recursos de su dominio)
  for (const [ruta, cont] of Object.entries({ ...(await archivosLegales(env, s)), ...archivosDe(s, s.paginas) })) F.push({ nombre: `sitio/${ruta}`, datos: cont });
  for (const i of imgs) { const b = bytes(i.data_url); if (b) F.push({ nombre: `sitio/img/${i.nombre}`, datos: b.u }); }
  for (const [ruta, url] of Object.entries(await imagenesDeMarca(env, c.businessId))) { const b = bytes(url); if (b) F.push({ nombre: `sitio/${ruta}`, datos: b.u }); }   // logo, ícono e imagen al compartir de Marca
  const entradas = [], blogImgs = [];
  for (const e of ents) {
    const b = bytes(portadas.get(e.id)), portada = b ? `blog/portadas/${e.id}.${EXT[b.mime] || 'img'}` : null;
    if (b) F.push({ nombre: portada, datos: b.u });
    F.push({ nombre: `blog/entradas/${e.slug}.md`, datos: `---\ntitulo: ${JSON.stringify(e.title)}\nestado: ${e.status}\nfecha: ${fechaIso(e.published_at)}\ncategoria: ${JSON.stringify(e.category || '')}\netiquetas: ${JSON.stringify(e.tags || '')}\nautor: ${JSON.stringify(e.author || '')}\n---\n\n# ${e.title}\n\n${e.content || ''}\n` });
    entradas.push({ id: e.id, slug: e.slug, titulo: e.title, resumen: e.excerpt, contenido: e.content, categoria: e.category, etiquetas: e.tags, autor: e.author, estado: e.status, destacada: !!e.featured,
      publicada: e.published_at, seo_title: e.seo_title, seo_desc: e.seo_desc, lecturas: e.views, me_gusta: e.likes, portada });
  }
  for (const x of bimg) {
    const b = bytes(fotos.get(x.id)); if (!b) continue;
    const archivo = `blog/imagenes/${x.id}.${EXT[b.mime] || 'img'}`;
    F.push({ nombre: archivo, datos: b.u }); blogImgs.push({ id: x.id, entrada_id: x.entrada_id, nombre: x.nombre, alt: x.alt, archivo });
  }
  const datos = { formato: 'diwilo-sitio', version: 1, exportado: new Date().toISOString(),
    sitio: { nombre: s.name, direccion: s.slug, tipo: s.tipo, frase: s.frase, dominio: s.dominio || null, estado: s.status, version_publicada: s.version || 0, diseno: s.diseno, config: s.config },
    paginas: s.paginas.map((p) => ({ slug: p.slug, titulo: p.title, orden: p.orden, seo_title: p.seo_title, seo_desc: p.seo_desc, secciones: p.secciones, traducciones: p.traducciones || null })),
    imagenes: imgs.map((i) => ({ nombre: i.nombre, alt: i.alt, archivo: `sitio/img/${i.nombre}` })), entradas, blog_imagenes: blogImgs };
  F.unshift({ nombre: 'sitio.json', datos: JSON.stringify(datos, null, 1) });
  if (msgs.length) F.push({ nombre: 'mensajes.csv', datos: `﻿${csv([['Fecha', 'Nombre', 'Correo', 'Teléfono', 'Mensaje', 'Página'], ...msgs.map((m) => [fechaIso(m.created_at), m.nombre, m.correo, m.telefono, m.mensaje, m.pagina])])}` });
  F.unshift({ nombre: 'LEEME.txt', datos: `Copia de seguridad del sitio «${s.name}» (${new Date().toISOString().slice(0, 10)})\r\n\r\n`
    + `- sitio/: el sitio listo. Abre sitio/index.html en el navegador o sube la carpeta a cualquier hosting.\r\n`
    + `- sitio.json: todo lo editable (diseño, páginas, idiomas, blog). Con este .zip se restaura en Sitios web → «Restaurar copia» (crea un sitio nuevo en borrador).\r\n`
    + `- blog/: cada entrada en Markdown, sus portadas y fotos.\r\n- mensajes.csv: lo que llegó por el formulario de contacto (si hubo).\r\n\r\nNo cambies los nombres de los archivos si piensas restaurarlo.\r\n` });
  if (F.reduce((n, f) => n + (typeof f.datos === 'string' ? f.datos.length : f.datos.length), 0) > 90_000_000) throw new HttpError(413, 'El sitio es demasiado grande para una sola copia');
  await audit(c, `Descargó la copia de seguridad del sitio «${s.name}»`, { modulo: 'sitios' });
  return zip(F);
}
