// Blog de un sitio (función del sitio, como en WordPress): entradas en Markdown con portada, categorías, etiquetas, destacadas, programadas y lecturas.
// Se activa en la configuración del sitio (config.blog = { activo, titulo, intro, autor: { nombre, foto, bio }, por_pagina }) y se sirve VIVO
// (no hace falta volver a publicar el sitio) en <sitio>/blog con el diseño del sitio: el del catálogo o el marco propio (diwilo.com).
//   GET    /api/sitios/sitios/:id/entradas                 lista (sin contenido)
//   GET    /api/sitios/sitios/:id/entradas/:eid            entrada completa
//   POST   /api/sitios/sitios/:id/entradas                 crea o actualiza { id?, title, slug?, excerpt, content, category, tags, author, status, featured, published_at, seo_title, seo_desc, cover? }
//   DELETE /api/sitios/sitios/:id/entradas/:eid
//   GET    /api/sitios/sitios/:id/entradas/:eid/vista      la entrada como se verá (borrador incluido)
//   POST   /api/sitios/sitios/:id/blog/imagenes            { data, entrada_id? } → { id, url: '/blog/img/<id>' }
//   GET    /api/sitios/sitios/:id/blog/img/:img            imagen (vista previa en el panel)
// Público (lo llama servirSitio): blog, blog/<slug>, blog/<slug>.md, blog.md, blog/rss.xml, blog/sitemap.xml, blog/latest.json, blog/img/<id> y blog/img/portada-<id>.
// POST blog/<slug>/me-gusta (suma o quita, sin datos personales), POST blog/suscribir y GET|POST blog/baja (suscripciones de Marketing).
import { json, readJson, HttpError } from '../../lib/http.js';
import { all, one, now } from '../../lib/crud.js';
import { audit } from '../../lib/audit.js';
import { renderMarkdown, plainText, slugify } from './md.js';
import { esc, renderMarco, siteCss } from './render.js';
import { fontsUrl, estiloDe } from './diseno.js';
import { conMarca } from './marca.js';
import { vistaPanel, DIWILO } from './aislado.js';
import { limpiarHtml } from './partes.js';
import { conPrefijo, cssPrefijo } from './kit.js';
import { avisosHtml, AVISOS_CSS, AVISOS_JS, hayAvisos, textos, idiomasDe } from './extras.js';
import { suscribir, darDeBaja, avisarSuscriptores, emailOk, cuantos } from '../marketing/suscripciones.js';

const MOD = 'sitios', B = '/api/sitios';
const T = (v, n = 200) => (v == null ? '' : String(v).trim().slice(0, n));
const parse = (s, d) => { try { return JSON.parse(s) ?? d; } catch { return d; } };
const DATA_IMG = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const LIST = `id, slug, title, excerpt, category, tags, author, status, featured, published_at, views, likes, created_at, updated_at, cover_data IS NOT NULL AS has_cover`;
const PUB = "status = 'publicada' AND published_at <= ?";
const fmtDate = (ms) => new Date(ms - 5 * 3600000).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const iso = (ms) => new Date(ms).toISOString();
const tagsOf = (p) => (p.tags || '').split(',').map((t) => t.trim()).filter(Boolean);
const idOf = (v) => { const n = Number(v); if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, 'Id no válido'); return n; };

async function sitioDe(c, id) {
  const s = await one(c.env, 'SELECT id, name, slug, dominio, frase, config FROM sw_sitios WHERE id = ? AND business_id = ?', idOf(id), c.businessId);
  if (!s) throw new HttpError(404, 'Ese sitio no existe');
  return s;
}

// ───────── Editor ─────────
export async function listarEntradas(c, id, { texto = '', estado = '' } = {}) {
  await sitioDe(c, id);
  const w = ['site_id = ?', 'business_id = ?'], a = [idOf(id), c.businessId];
  if (texto) { w.push('(title LIKE ? OR tags LIKE ? OR category LIKE ?)'); a.push(`%${texto}%`, `%${texto}%`, `%${texto}%`); }
  if (estado === 'programada') { w.push("status = 'publicada' AND published_at > ?"); a.push(now()); }
  else if (estado === 'publicada') { w.push("status = 'publicada' AND published_at <= ?"); a.push(now()); }
  else if (estado === 'borrador') w.push("status = 'borrador'");
  return (await all(c.env, `SELECT ${LIST} FROM sw_entradas WHERE ${w.join(' AND ')} ORDER BY COALESCE(published_at, updated_at) DESC LIMIT 300`, ...a)).map((p) => conPortada(p, idOf(id)));
}
const conPortada = (p, id) => ({ ...p, estado: p.status !== 'publicada' ? 'borrador' : p.published_at > now() ? 'programada' : 'publicada', cover_url: p.has_cover ? `${B}/sitios/${id}/blog/img/portada-${p.id}?v=${p.updated_at}` : null });

export async function verEntrada(c, id, eid) {
  await sitioDe(c, id);
  const p = await one(c.env, 'SELECT * FROM sw_entradas WHERE id = ? AND site_id = ? AND business_id = ?', idOf(eid), idOf(id), c.businessId);
  if (!p) throw new HttpError(404, 'Esa entrada no existe');
  const { cover_data, ...r } = p;
  return { ...r, has_cover: !!cover_data, cover_url: cover_data ? `${B}/sitios/${id}/blog/img/portada-${p.id}?v=${p.updated_at}` : null };
}

export async function guardarEntrada(c, id, b = {}) {
  const s = await sitioDe(c, id), sid = s.id, t = now();
  // Al editar, lo que no llega se conserva (así se puede cambiar solo la portada o solo el estado)
  if (b.id) {
    const pr = await one(c.env, 'SELECT title, slug, excerpt, content, category, tags, author, status, featured, published_at, seo_title, seo_desc FROM sw_entradas WHERE id = ? AND site_id = ? AND business_id = ?', idOf(b.id), sid, c.businessId);
    if (pr) b = { ...pr, ...Object.fromEntries(Object.entries(b).filter(([, v]) => v !== undefined)) };
  }
  const title = T(b.title ?? b.titulo, 200); if (!title) throw new HttpError(400, 'Falta el título');
  const content = String(b.content ?? b.contenido ?? '').slice(0, 200000);
  let slug = slugify(b.slug || title) || `entrada-${t}`;
  const eid = b.id ? idOf(b.id) : 0;
  const ex = eid ? await one(c.env, 'SELECT id, status, published_at FROM sw_entradas WHERE id = ? AND site_id = ? AND business_id = ?', eid, sid, c.businessId) : null;
  if (eid && !ex) throw new HttpError(404, 'Esa entrada no existe');
  for (let i = 2; await one(c.env, 'SELECT 1 FROM sw_entradas WHERE site_id = ? AND slug = ? AND id <> ?', sid, slug, eid); i++) slug = `${slugify(b.slug || title)}-${i}`;
  const st = ['publicada', 'published'].includes(b.status ?? b.estado) ? 'publicada' : 'borrador';
  let pub = b.published_at ? Number(b.published_at) || Date.parse(b.published_at) || null : ex?.published_at || null;
  if (st === 'publicada' && !pub) pub = t;
  const cfg = parse(s.config, {});
  const v = [title, slug, T(b.excerpt ?? b.resumen, 400) || null, content, T(b.category ?? b.categoria, 60) || null, T(b.tags ?? b.etiquetas, 300) || null,
    T(b.author ?? b.autor, 80) || cfg.blog?.autor?.nombre || null, st, b.featured || b.destacada ? 1 : 0, pub, T(b.seo_title, 140) || null, T(b.seo_desc, 300) || null];
  let cover;   // undefined = no cambia; '' = quitar; data URL = nueva
  if (b.cover !== undefined) {
    if (b.cover && (!DATA_IMG.test(b.cover) || b.cover.length > 1_400_000)) throw new HttpError(400, 'La portada debe ser una imagen JPG, PNG, WebP o GIF de máximo ~1 MB');
    cover = b.cover || null;
  }
  let nid = eid;
  if (ex) {
    await c.env.DB.prepare(`UPDATE sw_entradas SET title = ?, slug = ?, excerpt = ?, content = ?, category = ?, tags = ?, author = ?, status = ?, featured = ?, published_at = ?, seo_title = ?, seo_desc = ?${cover !== undefined ? ', cover_data = ?' : ''}, updated_at = ? WHERE id = ? AND business_id = ?`)
      .bind(...v, ...(cover !== undefined ? [cover] : []), t, eid, c.businessId).run();
  } else {
    const r = await c.env.DB.prepare('INSERT INTO sw_entradas (business_id, site_id, title, slug, excerpt, content, category, tags, author, status, featured, published_at, seo_title, seo_desc, cover_data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(c.businessId, sid, ...v, cover || null, t, t).run();
    nid = r.meta.last_row_id;
  }
  await audit(c, `${ex ? 'Editó' : 'Creó'} la entrada «${title}» del blog de «${s.name}»`, { modulo: MOD });
  // Al salir publicada por primera vez: Marketing deja lista la difusión por correo para los suscriptores del blog (se envía desde Marketing → Difusión)
  let aviso;
  if (st === 'publicada' && pub <= t && ex?.status !== 'publicada' && cfg.blog?.avisar !== false && s.dominio) {
    const url = `https://${s.dominio}/blog/${slug}`, nb = T(cfg.blog?.titulo, 80) || `Blog de ${s.name}`;
    aviso = await avisarSuscriptores(c.env, c.businessId, { origen: `blog:${sid}`, nombre: `Blog: ${title}`.slice(0, 100), asunto: `${title} · ${nb}`.slice(0, 200), creado_por: c.session?.name || c.session?.email || 'Sitios web',
      mensaje: `Hola {nombre}:\n\nPublicamos algo nuevo en ${nb}: «${title}».\n\n${T(b.excerpt ?? b.resumen, 400) || plainText(content).slice(0, 300)}\n\nLéelo aquí: ${url}\n\n—\nRecibes este correo porque te suscribiste al blog. Para no recibir más avisos: https://${s.dominio}/blog/baja` }).catch((e) => ({ creada: false, motivo: e.message }));
  }
  return { id: nid, slug, estado: st === 'publicada' ? (pub > t ? 'programada' : 'publicada') : 'borrador', url: `blog/${slug}`, ...(aviso ? { aviso_suscriptores: aviso } : {}) };
}

export async function borrarEntrada(c, id, eid) {
  const s = await sitioDe(c, id), p = await one(c.env, 'SELECT title FROM sw_entradas WHERE id = ? AND site_id = ? AND business_id = ?', idOf(eid), s.id, c.businessId);
  if (!p) throw new HttpError(404, 'Esa entrada no existe');
  await c.env.DB.batch([c.env.DB.prepare('DELETE FROM sw_entradas WHERE id = ? AND business_id = ?').bind(idOf(eid), c.businessId),
    c.env.DB.prepare('DELETE FROM sw_blog_imagenes WHERE entrada_id = ? AND business_id = ?').bind(idOf(eid), c.businessId)]);
  await audit(c, `Borró la entrada «${p.title}» del blog de «${s.name}»`, { modulo: MOD });
  return { ok: true };
}

export async function subirImagenBlog(c, id, { data, entrada_id, nombre, alt } = {}) {
  const s = await sitioDe(c, id);
  if (!DATA_IMG.test(data || '') || data.length > 1_400_000) throw new HttpError(400, 'La imagen debe ser JPG, PNG, WebP o GIF de máximo ~1 MB');
  const n = await one(c.env, 'SELECT COUNT(*) n FROM sw_blog_imagenes WHERE site_id = ?', s.id);
  if (n.n >= 2000) throw new HttpError(409, 'El blog llegó al máximo de imágenes');
  const r = await c.env.DB.prepare('INSERT INTO sw_blog_imagenes (business_id, site_id, entrada_id, data_url, bytes, nombre, alt, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(c.businessId, s.id, entrada_id ? idOf(entrada_id) : null, data, data.length, T(nombre, 120) || null, T(alt, 200) || null, now()).run();
  return { id: r.meta.last_row_id, url: `/blog/img/${r.meta.last_row_id}` };
}

export async function resumenBlog(c, id) {
  const s = await sitioDe(c, id), t = now();
  const r = await one(c.env, `SELECT SUM(status = 'borrador') borradores, SUM(status = 'publicada' AND published_at <= ?) publicadas, SUM(status = 'publicada' AND published_at > ?) programadas, COALESCE(SUM(views), 0) lecturas, COALESCE(SUM(likes), 0) me_gusta FROM sw_entradas WHERE site_id = ? AND business_id = ?`, t, t, s.id, c.businessId);
  const top = await all(c.env, `SELECT id, title, slug, views FROM sw_entradas WHERE site_id = ? AND business_id = ? AND ${PUB} ORDER BY views DESC LIMIT 5`, s.id, c.businessId, t);
  const suscriptores = await cuantos(c.env, c.businessId, `blog:${s.id}`).catch(() => 0);
  return { sitio: s.name, activo: !!parse(s.config, {}).blog?.activo, borradores: r.borradores || 0, publicadas: r.publicadas || 0, programadas: r.programadas || 0, lecturas: r.lecturas, me_gusta: r.me_gusta, suscriptores, mas_leidas: top };
}

// ───────── Público ─────────
const BI = { 'arrow-right': 'arrow-right', 'arrow-left': 'arrow-left', 'magnifying-glass': 'search', 'caret-right': 'chevron-right', fire: 'fire', folders: 'folder2', 'list-bullets': 'list-ul', sparkle: 'stars',
  'link-simple': 'link-45deg', heart: 'heart-fill', 'envelope-simple': 'envelope', 'whatsapp-logo': 'whatsapp', 'linkedin-logo': 'linkedin', 'x-logo': 'twitter-x', 'facebook-logo': 'facebook', notebook: 'journal', article: 'file-text', lightning: 'lightning' };
const CAT_ICON = { automatizacion: 'flow-arrow', datos: 'chart-line-up', ia: 'robot', 'agentes-de-ia': 'robot', apps: 'squares-four', casos: 'briefcase' };

export function ctxPub(env, s, { base = '/', host = '' }) {
  const config = parse(s.config, {}), marco = !!config.marco?.head;
  const dom = host ? `https://${host}` : s.dominio ? `https://${s.dominio}` : '';
  const ic = (n) => (marco ? `<i class="ph-light ph-${n}"></i>` : `<i class="bi bi-${BI[n] || 'dot'}"></i>`);
  return { env, s, config, marco, base, dom, ic, b: config.blog || {}, url: (p = '') => `${base}blog${p}` };
}

// Blog de un sitio hecho a mano: fondo, textos y acentos de Marca (Colores y letras), para que se vea como el resto del sitio.
// Si el principal no se distingue del fondo (azul sobre azul), los botones y etiquetas usan el acento.
const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
export function marcaBlog(s) {
  const m = s.marca, hex = (c) => /^#[0-9a-f]{6}$/i.test(c || '');
  if (!m || ![m.bg, m.ink, m.p].every(hex) || contraste(m.bg, m.ink) < 4.5) return '';
  const ac = contraste(m.p, m.bg) >= 3 || !hex(m.s) ? m.p : m.s, on = contraste(ac, m.bg) >= 4.5 ? m.bg : m.ink;
  const sf = hex(m.sf) ? m.sf : `color-mix(in srgb,${m.bg} 94%,${m.ink})`, mu = hex(m.mu) ? m.mu : `color-mix(in srgb,${m.ink} 78%,${m.bg})`, M = 'main#main#main';
  return `${M}{--bg:${m.bg};--ink:${m.ink};--p:${ac};--on-p:${on};--surface:${sf};--muted:${mu};--linea:color-mix(in srgb,${ac} 60%,transparent);background:${m.bg};color:${m.ink}}
${M} .post-card,${M} .side-card{border:1.5px solid var(--linea)}${M} .post-card{box-shadow:none;transition:transform .3s,border-color .3s}${M} .post-card:hover{transform:translateY(-4px);border-color:var(--p)}
${M} .btn--primary{background:var(--p);color:var(--on-p);border-color:var(--p)}${M} .post-card__excerpt{color:var(--muted);margin:0}${M} .post-card__title a:hover,${M} .prose a{color:var(--p)}
${M} .blog-hero{text-align:center;padding-top:clamp(12px,3vw,32px)}${M} .blog-hero .blog-search{margin-inline:auto}${M} .blog-hero .blog-cats{justify-content:center}${M} .blog-hero [class*=lead]{margin-inline:auto}
${M} .pill{border:1px solid var(--linea)}${M} .side-title,${M} .eyebrow{color:var(--p)}${M} .input::placeholder{color:var(--muted);opacity:1}${M} .post-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))}
${M} .post-head{max-width:1180px;padding-top:clamp(12px,3vw,32px)}${M} .post-lead{max-width:70ch}${M} .post-card__body .btn{margin-top:16px}${M} .side-thumb{flex:none}${M} .post-cover--sm{width:64px;height:48px}${M} .section{max-width:1180px;margin-inline:auto;padding-inline:clamp(18px,4vw,40px)}`;
}

export function documento(X, { titulo, desc, ruta, cuerpo, headExtra = '', ogImg = '', ogType = 'website' }) {
  const { s, config, marco, base } = X, I = idiomasDe(config), t = textos(I.principal);
  const avisos = hayAvisos(config) ? avisosHtml(config, { t, pagina: 'blog' }) : '';
  // Marco de un negocio (no diwilo.com, que trae su propio CSS del blog): el CSS del blog del módulo y los íconos, con los colores del sitio (--p, --ink…)
  const propio = marco && s.business_id !== DIWILO ? `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@phosphor-icons/web@2.1.1/src/light/style.css"><style>${cssPrefijo(BLOG_CSS + marcaBlog(s), config.partes?.prefijo)}</style>` : '';
  if (marco) return renderMarco({ ...s, config }, { titulo, desc, ruta, cuerpo: conPrefijo(cuerpo, config.partes?.prefijo), headExtra: `${headExtra}${propio}<style>${MARCO_CSS}${avisos ? AVISOS_CSS : ''}</style>`, ogImg, ogType,
    extra: `<script src="${esc(base)}blog/blog.js" defer></script>${avisos ? `\n${avisos}\n<script>${AVISOS_JS}</script>` : ''}` });
  const d = parse(s.diseno, {}), e = (d.colores && estiloDe(d)) || { tx: 'none', al: 'left' };
  // Sitio del catálogo: misma cabecera y pie de sus páginas (enlaces relativos resueltos con <base>)
  return `<!DOCTYPE html>
<html lang="${I.principal}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="${esc(base)}">
<title>${esc(titulo)}</title><meta name="description" content="${esc(T(desc, 300))}">${d.colores ? `<meta name="theme-color" content="${esc(d.colores.p)}">` : ''}
<meta property="og:title" content="${esc(titulo)}"><meta property="og:type" content="${ogType}">${ogImg ? `<meta property="og:image" content="${esc(X.dom + ogImg)}">` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>${d.colores ? `<link rel="stylesheet" href="${fontsUrl(d)}">` : ''}
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">
<link rel="stylesheet" href="css/sitio.css"><link rel="stylesheet" href="blog/blog.css">${avisos ? '<link rel="stylesheet" href="css/avisos.css">' : ''}${headExtra}</head>
<body class="tx-${e.tx}${e.al === 'center' ? ' al-c' : ''}">${avisos ? `\n${avisos}` : ''}
${X.cab || ''}
${cuerpo}
${X.pie || ''}
<script src="blog/blog.js" defer></script>${avisos ? '<script src="js/avisos.js" defer></script>' : ''}</body></html>`;
}

export async function marcoCatalogo(X) {
  if (X.marco) return;
  // Cabecera y pie salen de la página «inicio» publicada (así el blog se ve igual que el sitio)
  const v = await X.env.DB.prepare('SELECT archivos FROM sw_versiones WHERE site_id = ? AND version = (SELECT version FROM sw_sitios WHERE id = ?)').bind(X.s.id, X.s.id).first();
  const html = parse(v?.archivos, {})['index.html'] || '';
  X.cab = (html.match(/<header class="hdr"[\s\S]*?<\/header>/) || [''])[0].replace(/ act"/g, '"');
  X.pie = (html.match(/<footer class="ftr"[\s\S]*?<\/footer>/) || [''])[0];
}

const portada = (X, p) => (p.has_cover ? `${X.url(`/img/portada-${p.id}`)}?v=${p.updated_at}` : null);
const catIcon = (X, c) => X.ic(CAT_ICON[slugify(c)] || 'article');
const coverHtml = (X, p, cls = '') => { const u = portada(X, p); return u ? `<img class="post-cover ${cls}" src="${esc(u)}" alt="" loading="lazy">` : `<div class="post-cover post-cover--ph ${cls}" aria-hidden="true">${catIcon(X, p.category)}</div>`; };
const md = (X, text) => {   // las fotos internas (/blog/img/…) van con la raíz del sitio (también en /s/<sitio>/)
  const m = renderMarkdown(text || '', { host: X.s.dominio || '' });
  return { ...m, html: m.html.replace(/(src|href)="\/blog\/img\//g, `$1="${X.url('/img/')}`) };
};

// «Me gusta» (sin datos personales: el navegador recuerda si ya lo marcó) y suscripción por correo (la guarda Marketing)
const meGusta = (X, p) => `<button type="button" class="like-btn" data-like="${X.url(`/${esc(p.slug)}/me-gusta`)}" aria-pressed="false" aria-label="Me gusta">${X.ic('heart')}<span data-like-n>${Number(p.likes) || 0}</span></button>`;
const suscripcion = (X) => (X.b.suscripcion === false ? '' : `<div class="side-card sub-card"><p class="side-title">${X.ic('envelope-simple')}${esc(T(X.b.suscripcion_titulo, 80) || 'Recibe lo nuevo por correo')}</p>
    <form class="sub-form" method="post" action="${X.url('/suscribir')}"><input class="hp" name="web" tabindex="-1" autocomplete="off" aria-hidden="true">
      <input class="input" name="nombre" placeholder="Tu nombre" maxlength="120" autocomplete="name" aria-label="Tu nombre"><input class="input" type="email" name="correo" required placeholder="tu@correo.com" maxlength="254" autocomplete="email" aria-label="Tu correo">
      <button class="btn btn--primary btn--sm btn--block" type="submit">Suscribirme</button><small class="muted">Solo te escribimos cuando publiquemos algo nuevo. Te das de baja cuando quieras.</small></form></div>`);

function card(X, p, big = false) {
  const m = md(X, p.content);
  return `<article class="post-card${big ? ' post-card--big' : ''}">
    <a class="post-card__media" href="${X.url(`/${esc(p.slug)}`)}" tabindex="-1" aria-hidden="true">${coverHtml(X, p)}</a>
    <div class="post-card__body">
      <div class="post-meta">${p.category ? `<a class="tag" href="${X.url(`?cat=${encodeURIComponent(p.category)}`)}">${esc(p.category)}</a>` : ''}<span>${fmtDate(p.published_at)}</span><span>· ${m.minutes} min</span></div>
      <h${big ? 2 : 3} class="post-card__title"><a href="${X.url(`/${esc(p.slug)}`)}">${esc(p.title)}</a></h${big ? 2 : 3}>
      ${p.excerpt ? `<p class="post-card__excerpt">${esc(p.excerpt)}</p>` : ''}
      ${big ? `<a class="btn btn--primary btn--sm" href="${X.url(`/${esc(p.slug)}`)}">Leer artículo ${X.ic('arrow-right')}</a>` : ''}
    </div>
  </article>`;
}
const miniList = (X, posts, title, icon) => (!posts.length ? '' : `<div class="side-card"><p class="side-title">${X.ic(icon)}${title}</p>
    <ol class="side-posts">${posts.map((p) => `<li><a href="${X.url(`/${esc(p.slug)}`)}"><span class="side-thumb">${coverHtml(X, p, 'post-cover--sm')}</span>
      <span><span class="side-post-title">${esc(p.title)}</span><span class="side-post-meta">${fmtDate(p.published_at)}</span></span></a></li>`).join('')}</ol></div>`);
const categoriesBox = (X, cats, active) => (!cats.length ? '' : `<div class="side-card"><p class="side-title">${X.ic('folders')}Categorías</p>
    <ul class="side-cats">${cats.map((c) => `<li><a href="${X.url(`?cat=${encodeURIComponent(c.category)}`)}"${c.category === active ? ' aria-current="true"' : ''}>${catIcon(X, c.category)}<span>${esc(c.category)}</span><b>${c.n}</b></a></li>`).join('')}</ul></div>`);
// Tarjetas y cierre propios: HTML de confianza solo en sitios con marco (Diwilo); en el resto, el botón del sitio (config.cta)
function lateral(X) {
  if (X.marco) return X.b.lateral_html || '';
  const k = X.config.cta; return k?.texto ? `<div class="side-card side-cta"><p class="side-title">${X.ic('lightning')}${esc(X.s.name)}</p>${X.s.frase ? `<p class="side-text">${esc(X.s.frase)}</p>` : ''}<a class="btn btn--sm btn--block" href="${esc(k.href || 'index.html')}">${esc(k.texto)}</a></div>` : '';
}
function cierre(X) {
  if (X.marco) return X.b.cierre_html || '';
  const k = X.config.cta; return k?.texto ? `<section class="container section section--last center"><h2 class="h2">${esc(X.s.name)}</h2>${X.s.frase ? `<p class="sub">${esc(X.s.frase)}</p>` : ''}<a class="btn btn--primary btn--lg" href="${esc(k.href || 'index.html')}">${esc(k.texto)}</a></section>` : '';
}

async function lateralDatos(X, excluir = 0) {
  const t = now();
  const [pop, cats] = await X.env.DB.batch([
    X.env.DB.prepare(`SELECT ${LIST} FROM sw_entradas WHERE site_id = ? AND ${PUB} AND id != ? ORDER BY views DESC, published_at DESC LIMIT 4`).bind(X.s.id, t, excluir),
    X.env.DB.prepare(`SELECT category, COUNT(*) n FROM sw_entradas WHERE site_id = ? AND ${PUB} AND category IS NOT NULL AND category != '' GROUP BY category ORDER BY n DESC, category`).bind(X.s.id, t)]);
  return { popular: pop.results, cats: cats.results };
}

const nombreBlog = (X) => T(X.b.titulo, 80) || `Blog de ${X.s.name}`;
const MDH = (body) => ({ status: 200, headers: { 'content-type': 'text/markdown; charset=utf-8', 'x-markdown-tokens': String(Math.ceil(body.length / 4)), vary: 'Accept', 'cache-control': 'public, max-age=300' }, body });
const HTML = (body, extra = {}) => ({ status: 200, headers: { 'content-type': 'text/html; charset=utf-8', vary: 'Accept', 'cache-control': 'public, max-age=60', ...extra }, body });

async function indice(X, q0, comoMd) {
  const per = Math.min(24, Math.max(3, Number(X.b.por_pagina) || 9));
  const cat = T(q0.get('cat'), 60), q = T(q0.get('q'), 80), pg = Math.max(1, parseInt(q0.get('p'), 10) || 1), t = now();
  const w = ['site_id = ?', PUB], a = [X.s.id, t];
  if (cat) { w.push('category = ?'); a.push(cat); }
  if (q) { w.push('(title LIKE ? OR excerpt LIKE ? OR content LIKE ? OR tags LIKE ?)'); const l = `%${q}%`; a.push(l, l, l, l); }
  const W = w.join(' AND ');
  const { n } = await X.env.DB.prepare(`SELECT COUNT(*) n FROM sw_entradas WHERE ${W}`).bind(...a).first();
  const extra = !cat && !q ? 1 : 0;
  const posts = (await X.env.DB.prepare(`SELECT ${LIST}, content FROM sw_entradas WHERE ${W} ORDER BY featured DESC, published_at DESC LIMIT ? OFFSET ?`)
    .bind(...a, per + (pg === 1 ? extra : 0), pg === 1 ? 0 : (pg - 1) * per + extra).all()).results;
  if (comoMd) return MDH(`---\ntitle: ${nombreBlog(X)}\nurl: ${X.dom}${X.url()}\n---\n\n# ${nombreBlog(X)}\n\n${posts.map((p) => `- [${p.title}](${X.dom}${X.url(`/${p.slug}.md`)}) — ${p.excerpt || ''} (${fmtDate(p.published_at)})`).join('\n')}\n`);
  const side = await lateralDatos(X);
  const featured = pg === 1 && !cat && !q && posts.length ? posts[0] : null, rest = featured ? posts.slice(1) : posts;
  const pages = Math.ceil(Math.max(0, n - extra) / per) || 1;
  const qs = (p) => X.url(`?${new URLSearchParams({ ...(cat && { cat }), ...(q && { q }), ...(p > 1 && { p }) })}`).replace(/\?$/, '');
  const heading = q ? `Resultados para “${esc(q)}”` : cat ? esc(cat) : esc(T(X.b.encabezado, 140) || nombreBlog(X));
  // Portada propia del sitio hecho a mano (config.blog.portada_html; __BASE__ = raíz del sitio): encima de la lista, solo al entrar al blog
  const top = X.marco && X.b.portada_html && pg === 1 && !q && !cat ? limpiarHtml(X.b.portada_html) : '';
  const pager = pages > 1 ? `<nav class="blog-pager" aria-label="Páginas">${pg > 1 ? `<a class="btn btn--sm" href="${qs(pg - 1)}">${X.ic('arrow-left')}Anteriores</a>` : '<span></span>'}
          <span class="muted">Página ${pg} de ${pages}</span>${pg < pages ? `<a class="btn btn--sm" href="${qs(pg + 1)}">Siguientes${X.ic('arrow-right')}</a>` : '<span></span>'}</nav>` : '';
  const cuerpo = `
  <main id="main" class="${top ? 'blog pg-blog" style="padding-top:0' : 'blog'}">
    ${top}
    <section class="container blog-hero" id="articulos">
      <p class="eyebrow hero-in">${top ? 'Artículos' : esc(nombreBlog(X))}</p>
      <h${top ? 2 : 1} class="h1 h1--sm"${q || cat ? '' : ' data-split'}>${heading}</h${top ? 2 : 1}>
      ${X.b.intro ? `<p class="lead hero-in" style="--d:500">${esc(T(X.b.intro, 400))}</p>` : ''}
      <form class="blog-search hero-in" style="--d:650" action="${X.url()}" role="search">${X.ic('magnifying-glass')}
        <input class="input" type="search" name="q" value="${esc(q)}" placeholder="Buscar artículos…" aria-label="Buscar artículos">${cat ? `<input type="hidden" name="cat" value="${esc(cat)}">` : ''}
      </form>
      ${side.cats.length > 1 || cat ? `<nav class="blog-cats hero-in" style="--d:750" aria-label="Categorías"><a class="pill pill--sm${!cat ? ' is-active' : ''}" href="${X.url()}">Todas</a>
        ${side.cats.map((c) => `<a class="pill pill--sm${c.category === cat ? ' is-active' : ''}" href="${X.url(`?cat=${encodeURIComponent(c.category)}`)}">${esc(c.category)}</a>`).join('')}</nav>` : ''}
    </section>
    <section class="container blog-layout section--last">
      <div class="blog-main">
        ${featured ? `<div data-reveal>${card(X, featured, true)}</div>` : ''}
        ${rest.length ? `<div class="post-grid" data-stagger="90">${rest.map((p) => card(X, p)).join('')}</div>`
          : !featured ? `<div class="blog-empty card">${X.ic('notebook')}<p>${q || cat ? 'No encontramos artículos con ese filtro.' : 'Muy pronto publicaremos los primeros artículos.'}</p>${q || cat ? `<a class="btn btn--sm" href="${X.url()}">Ver todos</a>` : ''}</div>` : ''}
        ${pager}
      </div>
      <aside class="blog-side" aria-label="Sugerencias">${miniList(X, side.popular, 'Más leídos', 'fire')}${suscripcion(X)}${categoriesBox(X, side.cats, cat)}${lateral(X)}</aside>
    </section>
  </main>`;
  return HTML(documento(X, { titulo: cat ? `${cat} · ${nombreBlog(X)}` : T(X.b.seo_title, 140) || nombreBlog(X), desc: T(X.b.seo_desc, 300) || T(X.b.intro, 300) || X.s.frase || '', ruta: X.url(), cuerpo,
    headExtra: `<link rel="alternate" type="application/rss+xml" title="${esc(nombreBlog(X))}" href="${X.url('/rss.xml')}">${q || pg > 1 ? '\n<meta name="robots" content="noindex, follow">' : ''}` }));
}

async function articulo(X, slug, { comoMd, preview = false, ua = '', ctx, borrador = null } = {}) {
  const p = await X.env.DB.prepare(`SELECT ${LIST}, content, seo_title, seo_desc FROM sw_entradas WHERE site_id = ? AND slug = ?${preview ? '' : ` AND ${PUB}`}`).bind(...(preview ? [X.s.id, slug] : [X.s.id, slug, now()])).first();
  if (!p) return null;
  if (preview && borrador) Object.assign(p, borrador);   // vista en vivo del editor: lo escrito sin guardar
  const m = md(X, p.content), autor = p.author || X.b.autor?.nombre || X.s.name, a = X.b.autor && X.b.autor.nombre === autor ? X.b.autor : null;
  const desc = p.seo_desc || p.excerpt || plainText(p.content).slice(0, 155), pub = p.published_at || p.updated_at;
  if (comoMd) return MDH(`---\ntitle: ${p.title}\ndescription: ${desc}\nauthor: ${autor}\ndate: ${iso(pub).slice(0, 10)}\nurl: ${X.dom}${X.url(`/${p.slug}`)}\n---\n\n# ${p.title}\n\n${p.content}\n`);
  if (!preview && !/bot|crawl|spider|preview/i.test(ua)) { const u = X.env.DB.prepare('UPDATE sw_entradas SET views = views + 1 WHERE id = ?').bind(p.id).run(); if (ctx?.waitUntil) ctx.waitUntil(u); else await u; }
  const t = now();
  const [rel, side] = await Promise.all([
    X.env.DB.prepare(`SELECT ${LIST}, content FROM sw_entradas WHERE site_id = ? AND ${PUB} AND id != ? ORDER BY (category = ?) DESC, published_at DESC LIMIT 6`).bind(X.s.id, t, p.id, p.category || '').all().then((r) => r.results),
    lateralDatos(X, p.id)]);
  const tags = tagsOf(p), pageUrl = `${X.dom}${X.url(`/${p.slug}`)}`, cov = portada(X, p), enc = encodeURIComponent;
  const ld = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: desc, datePublished: iso(pub), dateModified: iso(p.updated_at), mainEntityOfPage: pageUrl, url: pageUrl,
    image: cov ? X.dom + cov : undefined, wordCount: m.words, keywords: tags.join(', ') || undefined, articleSection: p.category || undefined, author: { '@type': 'Person', name: autor }, publisher: { '@type': 'Organization', name: X.s.name } };
  const share = (label, icon, h) => `<a class="share-btn" href="${esc(h)}" target="_blank" rel="noopener" aria-label="Compartir en ${label}">${X.ic(icon)}</a>`;
  const shares = `<div class="share">${share('WhatsApp', 'whatsapp-logo', `https://wa.me/?text=${enc(`${p.title} ${pageUrl}`)}`)}${share('LinkedIn', 'linkedin-logo', `https://www.linkedin.com/sharing/share-offsite/?url=${enc(pageUrl)}`)}
    ${share('X', 'x-logo', `https://twitter.com/intent/tweet?url=${enc(pageUrl)}&text=${enc(p.title)}`)}${share('Facebook', 'facebook-logo', `https://www.facebook.com/sharer/sharer.php?u=${enc(pageUrl)}`)}
    <button type="button" class="share-btn" data-copy-link="${esc(pageUrl)}" aria-label="Copiar enlace">${X.ic('link-simple')}</button></div>`;
  const ini = esc(autor.split(/\s+/).map((w) => w[0]).slice(0, 2).join(''));
  const foto = a?.foto && /^(https:\/\/|\/)/.test(a.foto) ? esc(a.foto) : '';
  const aqui = (id) => `${X.url(`/${esc(p.slug)}`)}#${id}`;
  const cuerpo = `
  <main id="main" class="blog blog-post" data-post="${esc(p.slug)}">
    ${preview && (p.status !== 'publicada' || p.published_at > t) ? `<div class="preview-bar">Vista previa · ${p.status !== 'publicada' ? 'borrador' : `programado para el ${fmtDate(p.published_at)}`}. Solo tú puedes verla.</div>` : ''}
    <header class="container post-head">
      <nav class="crumbs hero-in" aria-label="Ruta"><a href="${X.url()}">Blog</a>${p.category ? `${X.ic('caret-right')}<a href="${X.url(`?cat=${enc(p.category)}`)}">${esc(p.category)}</a>` : ''}</nav>
      <h1 class="post-title" data-split>${esc(p.title)}</h1>
      ${p.excerpt ? `<p class="post-lead hero-in" style="--d:450">${esc(p.excerpt)}</p>` : ''}
      <div class="post-byline hero-in" style="--d:550">${foto ? `<img src="${foto}" alt="" width="44" height="44">` : `<span class="byline-ph">${ini}</span>`}
        <div><b>${esc(autor)}</b><span>${fmtDate(pub)} · ${m.minutes} min de lectura${p.views > 20 ? ` · ${p.views.toLocaleString('es-CO')} lecturas` : ''}</span></div>${meGusta(X, p)}${shares}</div>
    </header>
    ${cov ? `<div class="container post-hero-img" data-reveal="scale"><img src="${esc(cov)}" alt="${esc(p.title)}"></div>` : ''}
    <div class="container blog-layout post-layout">
      <article class="prose post-body" id="post-body">${m.html.replace(/href="#([^"]+)"/g, (_, id) => `href="${aqui(id)}"`)}
        ${tags.length ? `<div class="post-tags">${tags.map((tg) => `<a class="tag" href="${X.url(`?q=${enc(tg)}`)}">#${esc(tg)}</a>`).join('')}</div>` : ''}
        <div class="post-end">
          <div class="author-box">${foto ? `<img src="${foto}" alt="" width="64" height="64">` : ''}<div><p class="side-title" style="margin:0 0 4px">Escrito por</p><b>${esc(autor)}</b><p>${esc(a?.bio || `Equipo de ${X.s.name}.`)}</p></div></div>
          <div class="post-share"><span class="muted">¿Te gustó?</span>${meGusta(X, p)}<span class="muted">Compártelo</span>${shares}</div>
        </div>
      </article>
      <aside class="blog-side post-side" aria-label="Sugerencias">
        ${m.toc.length > 1 ? `<nav class="side-card toc" aria-label="En este artículo"><p class="side-title">${X.ic('list-bullets')}En este artículo</p>
          <ol>${m.toc.map((h) => `<li class="toc-l${h.level}"><a href="${aqui(h.id)}">${esc(h.text)}</a></li>`).join('')}</ol><div class="toc-progress"><i></i></div></nav>` : ''}
        ${miniList(X, rel.slice(0, 4), 'Te puede interesar', 'sparkle')}${suscripcion(X)}${lateral(X)}${categoriesBox(X, side.cats, p.category)}
      </aside>
    </div>
    ${rel.length ? `<section class="container section"><div class="eyebrow-rule" data-reveal><span class="eyebrow">Sigue leyendo</span></div>
      <div class="post-grid post-grid--3" data-stagger="100">${rel.slice(0, 3).map((r) => card(X, r)).join('')}</div></section>` : ''}
    ${cierre(X)}
  </main>`;
  return HTML(documento(X, { titulo: `${p.seo_title || p.title} · ${nombreBlog(X)}`, desc, ruta: X.url(`/${p.slug}`), cuerpo, ogImg: cov || '', ogType: 'article',
    headExtra: [`<meta property="article:published_time" content="${iso(pub)}">`, p.category ? `<meta property="article:section" content="${esc(p.category)}">` : '',
      `<link rel="alternate" type="application/rss+xml" title="${esc(nombreBlog(X))}" href="${X.url('/rss.xml')}">`,
      `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`, preview ? '<meta name="robots" content="noindex">' : ''].filter(Boolean).join('\n') }),
  preview ? { 'cache-control': 'no-store' } : {});
}

async function rss(X) {
  const posts = (await X.env.DB.prepare(`SELECT ${LIST}, content FROM sw_entradas WHERE site_id = ? AND ${PUB} ORDER BY published_at DESC LIMIT 30`).bind(X.s.id, now()).all()).results;
  const items = posts.map((p) => `  <item>\n    <title>${esc(p.title)}</title>\n    <link>${X.dom}${X.url(`/${p.slug}`)}</link>\n    <guid isPermaLink="true">${X.dom}${X.url(`/${p.slug}`)}</guid>\n    <pubDate>${new Date(p.published_at).toUTCString()}</pubDate>\n    ${p.category ? `<category>${esc(p.category)}</category>` : ''}\n    <description>${esc(p.excerpt || plainText(p.content).slice(0, 280))}</description>\n  </item>`).join('\n');
  return { status: 200, headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=600' }, body: `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${esc(nombreBlog(X))}</title>
  <link>${X.dom}${X.url()}</link>
  <description>${esc(T(X.b.intro, 300) || X.s.frase || nombreBlog(X))}</description>
  <language>es-co</language>
  <atom:link href="${X.dom}${X.url('/rss.xml')}" rel="self" type="application/rss+xml"/>
${items}
</channel>
</rss>` };
}

async function sitemap(X) {
  const posts = (await X.env.DB.prepare(`SELECT slug, updated_at FROM sw_entradas WHERE site_id = ? AND ${PUB} ORDER BY published_at DESC`).bind(X.s.id, now()).all()).results;
  const last = posts.reduce((m, p) => Math.max(m, p.updated_at), 0) || now();
  const u = (loc, ms, pr) => `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${iso(ms).slice(0, 10)}</lastmod>\n    <priority>${pr}</priority>\n  </url>`;
  return { status: 200, headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=600' },
    body: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[u(`${X.dom}${X.url()}`, last, '0.8'), ...posts.map((p) => u(`${X.dom}${X.url(`/${p.slug}`)}`, p.updated_at, '0.7'))].join('\n')}\n</urlset>\n` };
}

const bytesDe = (d) => { const m = String(d || '').match(/^data:(image\/[a-z+]+);base64,(.+)$/); return m ? { mime: m[1], body: Uint8Array.from(atob(m[2]), (ch) => ch.charCodeAt(0)) } : null; };
async function imagen(env, sid, rest) {
  const m = rest.match(/^(portada-)?(\d+)$/); if (!m) return null;
  const row = m[1] ? await env.DB.prepare('SELECT cover_data d FROM sw_entradas WHERE id = ? AND site_id = ?').bind(m[2], sid).first()
    : await env.DB.prepare('SELECT data_url d FROM sw_blog_imagenes WHERE id = ? AND site_id = ?').bind(m[2], sid).first();
  const b = bytesDe(row?.d);
  return b ? { status: 200, headers: { 'content-type': b.mime, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' }, body: b.body } : null;
}

// JS y CSS del blog en sitios del catálogo (los sitios con marco traen los suyos)
const BLOG_JS = `(function(){function g(k){try{return localStorage.getItem(k)}catch(x){return null}}
document.addEventListener('click',function(e){var c=e.target.closest('[data-copy-link]');if(c&&!document.documentElement.dataset.dwCopia){try{navigator.clipboard.writeText(c.dataset.copyLink);c.classList.add('ok');setTimeout(function(){c.classList.remove('ok')},1500)}catch(x){}}
var b=e.target.closest('[data-like]');if(!b||b.disabled)return;var u=b.getAttribute('data-like'),k='dwlike:'+u,on=!!g(k);b.disabled=true;
fetch(u,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:on?'quitar=1':''}).then(function(r){return r.json()}).then(function(d){
try{on?localStorage.removeItem(k):localStorage.setItem(k,'1')}catch(x){}document.querySelectorAll('[data-like="'+u+'"]').forEach(function(x){x.classList.toggle('on',!on);x.setAttribute('aria-pressed',String(!on));var n=x.querySelector('[data-like-n]');if(n)n.textContent=d.likes})}).catch(function(){}).then(function(){b.disabled=false})});
document.querySelectorAll('[data-like]').forEach(function(b){if(g('dwlike:'+b.getAttribute('data-like'))){b.classList.add('on');b.setAttribute('aria-pressed','true')}})})();`;
// Lo propio del blog que el marco (diwilo.com) no trae: «me gusta», suscripción y páginas de aviso
const EXTRA_CSS = `.like-btn{display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;border-radius:99px;padding:6px 14px;cursor:pointer;font:inherit;font-weight:600;line-height:1}.like-btn.on{color:#e0245e;border-color:#e0245e}.like-btn.on i{animation:dwlk .35s}@keyframes dwlk{50%{transform:scale(1.35)}}
.sub-form{display:grid;gap:8px}.sub-form .input{width:100%;padding:9px 12px;border-radius:10px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;font:inherit}.sub-form small{font-size:.78rem;opacity:.8}
.hp{position:absolute!important;left:-9999px;width:1px;height:1px;opacity:0}.gracias{max-width:640px;margin:0 auto;padding:clamp(48px,8vw,110px) 20px;text-align:center}.gracias form{display:grid;gap:10px;max-width:360px;margin:18px auto 0}`;
const MARCO_CSS = EXTRA_CSS;
export const BLOG_CSS = `.container{max-width:1180px;margin:0 auto;padding:0 clamp(18px,4vw,40px)}.blog{padding:clamp(32px,6vw,72px) 0}.eyebrow{text-transform:uppercase;letter-spacing:.12em;font-size:.78rem;font-weight:700;color:var(--p);margin:0 0 10px}.muted,.post-meta,.side-post-meta{color:var(--muted)}
.blog-hero{margin-bottom:32px}.blog-hero .lead{font-size:1.15rem;color:var(--muted);max-width:60ch}.blog-search{display:flex;align-items:center;gap:10px;max-width:520px;margin:18px 0;padding:10px 16px;border:var(--bw) solid color-mix(in srgb,var(--ink) 18%,transparent);border-radius:var(--r-btn);background:var(--bg)}.blog-search input{border:0;outline:0;flex:1;font:inherit;background:transparent;color:var(--ink)}
.blog-cats{display:flex;flex-wrap:wrap;gap:8px}.pill{padding:6px 14px;border-radius:99px;background:var(--surface);color:var(--ink);text-decoration:none;font-weight:600;font-size:.9rem}.pill.is-active{background:var(--p);color:var(--on-p)}
.blog-layout{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:clamp(24px,4vw,48px);align-items:start}.post-grid{display:grid;gap:24px;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));margin-top:24px}
.post-card{background:var(--surface);border:var(--bw) solid color-mix(in srgb,var(--ink) 12%,transparent);border-radius:var(--r);overflow:hidden;display:flex;flex-direction:column;box-shadow:var(--sombra)}.post-card__body{padding:18px 20px 22px}.post-card__title{font-size:1.15rem;margin:.4em 0}.post-card__title a{color:var(--ink);text-decoration:none}.post-card--big .post-card__title{font-size:clamp(1.5rem,3vw,2.1rem)}
.post-cover{width:100%;aspect-ratio:16/9;object-fit:cover;display:grid;place-items:center;background:color-mix(in srgb,var(--p) 14%,var(--bg));color:var(--p);font-size:2.4rem}.post-cover--sm{width:64px;height:48px;aspect-ratio:auto;border-radius:8px;font-size:1.2rem}
.post-meta{display:flex;flex-wrap:wrap;gap:8px;font-size:.85rem;align-items:center}.tag{background:color-mix(in srgb,var(--p) 12%,transparent);color:var(--p);padding:2px 10px;border-radius:99px;text-decoration:none;font-weight:600;font-size:.82rem}
.side-card{background:var(--surface);border-radius:var(--r);padding:18px 20px;margin-bottom:18px}.side-title{font-weight:700;display:flex;gap:8px;align-items:center;margin:0 0 12px}.side-posts,.side-cats,.toc ol{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.side-posts a,.side-cats a{display:flex;gap:10px;align-items:center;color:var(--ink);text-decoration:none}.side-post-title{display:block;font-weight:600;font-size:.92rem;line-height:1.3}.side-post-meta{font-size:.8rem}.side-cats b{margin-left:auto;color:var(--muted);font-weight:600}.side-text{color:var(--muted);font-size:.92rem}.btn--block{display:block;text-align:center}
.blog-pager{display:flex;justify-content:space-between;align-items:center;margin-top:32px}.blog-empty{text-align:center;padding:40px;font-size:1.1rem}
.post-head{max-width:820px}.crumbs{display:flex;gap:6px;align-items:center;font-size:.9rem}.crumbs a{color:var(--muted)}.post-title{font-size:clamp(2rem,5vw,3.2rem)}.post-lead{font-size:1.2rem;color:var(--muted)}
.post-byline{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin:18px 0}.post-byline img,.byline-ph{width:44px;height:44px;border-radius:50%;object-fit:cover}.byline-ph{display:grid;place-items:center;background:var(--p);color:var(--on-p);font-weight:800}.post-byline b,.post-byline span{display:block}.post-byline span{color:var(--muted);font-size:.88rem}
.share{display:flex;gap:6px;margin-left:auto}.share-btn{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:var(--surface);color:var(--ink);border:0;cursor:pointer;text-decoration:none}.share-btn.ok{background:var(--p);color:var(--on-p)}
.post-hero-img img{width:100%;border-radius:var(--r);margin:12px 0 32px;max-height:560px;object-fit:cover}.prose{font-size:1.08rem;max-width:72ch}.prose h2{font-size:1.7rem;margin-top:1.6em}.prose h3{margin-top:1.3em}.prose img{border-radius:var(--r);margin:1em 0}.prose figure{margin:1.4em 0}.prose figcaption{color:var(--muted);font-size:.88rem}
.prose blockquote{border-left:4px solid var(--s);margin:1.2em 0;padding:.4em 1.2em;color:var(--muted)}.prose table{border-collapse:collapse;width:100%}.prose td,.prose th{border:1px solid color-mix(in srgb,var(--ink) 15%,transparent);padding:8px 10px}.prose code{background:var(--surface);padding:2px 6px;border-radius:6px}.prose pre{background:var(--surface);padding:16px;border-radius:var(--r);overflow:auto}
.post-tags{display:flex;flex-wrap:wrap;gap:8px;margin:24px 0}.post-end{border-top:1px solid color-mix(in srgb,var(--ink) 12%,transparent);padding-top:24px;display:grid;gap:18px}.author-box{display:flex;gap:14px;align-items:center}.author-box img{border-radius:50%}.post-share{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.toc li a{color:var(--ink);text-decoration:none;font-size:.9rem}${EXTRA_CSS}
.toc-l3{padding-left:14px}.toc-progress{display:none}.section{padding:var(--sp) 0}.center{text-align:center}.preview-bar{background:#fff3cd;color:#664d03;text-align:center;padding:8px;font-weight:600}
@media(max-width:900px){.blog-layout{grid-template-columns:1fr}.share{margin-left:0}}`;

// Página corta con el diseño del sitio (gracias, baja, errores del formulario): la usan el blog y el formulario de contacto
export async function paginaSimple(env, s, { base = '/', host = '' } = {}, titulo, html, status = 200) {
  const X = ctxPub(env, s, { base, host });
  await marcoCatalogo(X);
  const r = HTML(documento(X, { titulo: `${titulo} · ${s.name}`, desc: '', ruta: X.url(), cuerpo: `<main id="main" class="blog"><section class="container gracias">${html}</section></main>`, headExtra: '<meta name="robots" content="noindex">' }), { 'cache-control': 'no-store' });
  return { ...r, status };
}
const form = (body) => new URLSearchParams(String(body || '').slice(0, 20000));
const JSONR = (o, status = 200) => ({ status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }, body: JSON.stringify(o) });

// Entrada pública: devuelve { status, headers, body } o null si la ruta no es del blog / no existe
export async function blogPublico(env, s, ruta, { base = '/', host = '', query = '', accept = '', ua = '', ctx = null, method = 'GET', body = '' } = {}) {
  const config = parse(s.config, {});
  if (!/^blog(\.md|\/.*)?$/.test(ruta)) return null;
  // CSS y JS del blog (también los usan las páginas de gracias del formulario, aunque el blog esté apagado)
  if (ruta === 'blog/blog.js') return { status: 200, headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'public, max-age=3600' }, body: BLOG_JS };
  if (ruta === 'blog/blog.css') return { status: 200, headers: { 'content-type': 'text/css; charset=utf-8', 'cache-control': 'public, max-age=3600' }, body: BLOG_CSS };
  if (!config.blog?.activo) return null;
  const X = ctxPub(env, s, { base, host }), q = new URLSearchParams(query), quiereMd = /(^|,)\s*text\/markdown/i.test(accept), r = ruta.slice(5);
  const op = { base, host }, nb = nombreBlog(X);
  // Suscripción por correo (Marketing) y baja
  if (r === 'suscribir' && method === 'POST') {
    const f = form(body);
    if (f.get('web')) return paginaSimple(env, s, op, '¡Listo!', `<h1 class="h2">¡Listo!</h1><p>Te avisaremos cuando publiquemos algo nuevo.</p><p><a class="btn" href="${X.url()}">Volver al blog</a></p>`);
    try {
      await suscribir(env, s.business_id, { email: f.get('correo'), nombre: f.get('nombre'), origen: `blog:${s.id}`, origen_nombre: nb });
      return paginaSimple(env, s, op, '¡Listo!', `<h1 class="h2">¡Listo, ya estás suscrito!</h1><p>Te escribiremos cuando publiquemos algo nuevo en ${esc(nb)}.</p><p><a class="btn" href="${X.url()}">Volver al blog</a></p>`);
    } catch (e) { return paginaSimple(env, s, op, 'Revisa tu correo', `<h1 class="h2">No pudimos suscribirte</h1><p>${esc(e.message)}</p><p><a class="btn" href="${X.url()}">Volver al blog</a></p>`, e.status || 400); }
  }
  if (r === 'baja') {
    if (method === 'POST') {
      const f = form(body), e = emailOk(f.get('correo'));
      if (e && !f.get('web')) await darDeBaja(env, s.business_id, { email: e, origen: `blog:${s.id}` }).catch(() => null);
      return paginaSimple(env, s, op, 'Listo', `<h1 class="h2">Listo</h1><p>${e ? 'Ya no recibirás más avisos de este blog.' : 'Escribe un correo válido.'}</p><p><a class="btn" href="${X.url()}">Volver al blog</a></p>`, e ? 200 : 400);
    }
    return paginaSimple(env, s, op, 'Dejar de recibir avisos', `<h1 class="h2">Dejar de recibir avisos</h1><p>Escribe el correo con el que te suscribiste a ${esc(nb)}.</p>
      <form method="post" action="${X.url('/baja')}"><input class="hp" name="web" tabindex="-1" autocomplete="off" aria-hidden="true"><input class="input" type="email" name="correo" required value="${esc(emailOk(q.get('c')))}" placeholder="tu@correo.com" aria-label="Tu correo"><button class="btn" type="submit">Darme de baja</button></form>`);
  }
  // «Me gusta»: suma o quita uno (el navegador recuerda si ya lo marcó)
  const lk = r.match(/^([a-z0-9-]+)\/me-gusta$/);
  if (lk) {
    if (method !== 'POST') return null;
    const quitar = form(body).get('quitar') === '1', t = now();
    await env.DB.prepare(`UPDATE sw_entradas SET likes = ${quitar ? 'MAX(0, likes - 1)' : 'likes + 1'} WHERE site_id = ? AND slug = ? AND ${PUB}`).bind(s.id, lk[1], t).run();
    const p = await env.DB.prepare(`SELECT likes FROM sw_entradas WHERE site_id = ? AND slug = ? AND ${PUB}`).bind(s.id, lk[1], t).first();
    return p ? JSONR({ likes: p.likes }) : JSONR({ error: 'No existe' }, 404);
  }
  if (method !== 'GET') return null;
  if (ruta === 'blog' || ruta === 'blog/' || ruta === 'blog.md') { await marcoCatalogo(X); return indice(X, q, ruta === 'blog.md' || quiereMd); }
  if (r === 'rss.xml') return rss(X);
  if (r === 'sitemap.xml') return sitemap(X);
  if (r === 'latest.json') {
    const t = now();
    const [lat, sl] = await env.DB.batch([env.DB.prepare(`SELECT ${LIST}, content FROM sw_entradas WHERE site_id = ? AND ${PUB} ORDER BY published_at DESC LIMIT 3`).bind(s.id, t),
      env.DB.prepare(`SELECT slug FROM sw_entradas WHERE site_id = ? AND ${PUB}`).bind(s.id, t)]);
    return { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=120' }, body: JSON.stringify({
      posts: lat.results.map((p) => ({ slug: p.slug, title: p.title, excerpt: p.excerpt, category: p.category, cover: portada(X, p), date: fmtDate(p.published_at), minutes: renderMarkdown(p.content).minutes })),
      slugs: sl.results.map((x) => x.slug) }) };
  }
  if (r.startsWith('img/')) return imagen(env, s.id, r.slice(4));
  const m = r.match(/^([a-z0-9-]+)(\.md)?$/);
  if (!m) return null;
  await marcoCatalogo(X);
  return articulo(X, m[1], { comoMd: !!m[2] || quiereMd, ua, ctx });
}

// Vista previa de una entrada desde el panel (incluye borradores; imágenes por la API para que se vean en cualquier app)
async function vistaEntrada(c, id, eid, b = null) {
  const s = await conMarca(c.env, await one(c.env, 'SELECT * FROM sw_sitios WHERE id = ? AND business_id = ?', idOf(id), c.businessId));
  if (!s) throw new HttpError(404, 'Ese sitio no existe');
  const p = await one(c.env, 'SELECT slug FROM sw_entradas WHERE id = ? AND site_id = ? AND business_id = ?', idOf(eid), s.id, c.businessId);
  if (!p) throw new HttpError(404, 'Esa entrada no existe');
  const X = ctxPub(c.env, s, { base: '/' }); X.b = { ...X.b, activo: true };
  if (!X.marco) {   // en la vista previa el CSS del sitio va dentro (no hay base pública)
    const d = parse(s.diseno, {});
    X.css = `<style>${d.colores ? siteCss(d) : ''}\n${BLOG_CSS}</style>`;
    await marcoCatalogo(X);
  }
  // Lo que llega del editor (sin guardar) reemplaza lo guardado solo en esta vista
  const borrador = b ? Object.fromEntries(Object.entries({ title: T(b.title, 200), excerpt: T(b.excerpt, 400), content: b.content == null ? undefined : String(b.content).slice(0, 200000), category: T(b.category, 60), tags: T(b.tags, 300), author: T(b.author, 80) }).filter(([k, v]) => v !== undefined && (k === 'content' || v))) : null;
  const r = await articulo(X, p.slug, { preview: true, borrador });
  let html = r.body.replace(/(src|href)="\/blog\/img\//g, `$1="${B}/sitios/${s.id}/blog/img/`);
  if (X.css) html = html.replace('<link rel="stylesheet" href="css/sitio.css"><link rel="stylesheet" href="blog/blog.css">', X.css).replace(/<base href="[^"]*">/, '');
  return { html, s };
}
async function respVista(c, { html, s }) {
  const v = await vistaPanel(c, s, html, B);
  return new Response(v.html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...v.headers } });
}

export function rutasBlog(r) {
  r.get(`${B}/sitios/:id/entradas`, `tenant:${MOD}`, async (c) => json({ rows: await listarEntradas(c, c.params.id, { texto: T(c.url.searchParams.get('q'), 80), estado: c.url.searchParams.get('estado') || '' }) }));
  r.get(`${B}/sitios/:id/entradas/:eid`, `tenant:${MOD}`, async (c) => json(await verEntrada(c, c.params.id, c.params.eid)));
  r.post(`${B}/sitios/:id/entradas`, `tenant:${MOD}`, async (c) => json(await guardarEntrada(c, c.params.id, await readJson(c.req))));
  r.delete(`${B}/sitios/:id/entradas/:eid`, `manager:${MOD}`, async (c) => json(await borrarEntrada(c, c.params.id, c.params.eid)));
  r.get(`${B}/sitios/:id/entradas/:eid/vista`, `tenant:${MOD}`, async (c) => respVista(c, await vistaEntrada(c, c.params.id, c.params.eid)));
  r.post(`${B}/sitios/:id/entradas/:eid/vista`, `tenant:${MOD}`, async (c) => respVista(c, await vistaEntrada(c, c.params.id, c.params.eid, await readJson(c.req))));
  r.post(`${B}/sitios/:id/blog/imagenes`, `tenant:${MOD}`, async (c) => json(await subirImagenBlog(c, c.params.id, await readJson(c.req))));
  r.delete(`${B}/sitios/:id/blog/imagenes/:img`, `manager:${MOD}`, async (c) => {
    const s = await sitioDe(c, c.params.id), x = await c.env.DB.prepare('DELETE FROM sw_blog_imagenes WHERE id = ? AND site_id = ? AND business_id = ?').bind(idOf(c.params.img), s.id, c.businessId).run();
    if (!x.meta.changes) throw new HttpError(404, 'Esa imagen no existe');
    return json({ ok: true });
  });
  r.get(`${B}/sitios/:id/blog/resumen`, `tenant:${MOD}`, async (c) => json(await resumenBlog(c, c.params.id)));
  r.get(`${B}/sitios/:id/blog/img/:img`, `tenant:${MOD}`, async (c) => {
    const s = await sitioDe(c, c.params.id), im = await imagen(c.env, s.id, c.params.img);
    if (!im) throw new HttpError(404, 'No existe esa imagen');
    return new Response(im.body, { headers: im.headers });
  });
}
