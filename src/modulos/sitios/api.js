// Sitios web: sitios completos (diseño del catálogo + páginas con secciones) creados desde Claude / la IA de Diwilo.
// Ver: todo el equipo; publicar, despublicar y borrar: administrador. La pantalla solo MIRA y administra; el contenido lo crea la IA (ia.js).
//   CRUD   /api/sitios/sitios                       (name, slug, tipo, frase, dominio; el diseño llega con la creación)
//   GET    /api/sitios/catalogo[?seccion=]          catálogo de diseño (tipos, estilos, paletas, pares, portadas, animaciones, secciones, fuentes)
//   GET    /api/sitios/sitios/:id/detalle           sitio + diseño + páginas + versiones
//   PUT    /api/sitios/sitios/:id/diseno            cambia solo lo que llega (estilo, paleta, colores, fuentes, portada, animaciones, secciones, ajustes)
//   PUT    /api/sitios/sitios/:id/config            menú, botón, pie, avisos, idiomas, redirecciones (lo del negocio va a Marca)
//   PUT    /api/sitios/sitios/:id/paginas/:slug     crea o reemplaza una página { titulo, secciones: [{tipo, datos}], seo_title?, seo_desc?, orden? }
//   DELETE /api/sitios/sitios/:id/paginas/:slug
//   GET    /api/sitios/sitios/:id/legal             textos de Política de privacidad y Términos de uso (se guardan en config.legal; vacío = texto base)
//   GET    /api/sitios/sitios/:id/vista[?pagina=]   la página en HTML (para abrir o imprimir)
//   GET    /api/sitios/sitios/:id/exportar          todos los archivos del sitio { ruta: contenido }
//   GET    /api/sitios/sitios/:id/imagenes          logos y fotos subidas (nombre, tamaño)
//   PUT    /api/sitios/sitios/:id/imagenes/:nombre  { dataUrl } sube o reemplaza (png, jpg, webp, gif, svg, avif; ≤ ~400 KB; 25 por sitio)
//   DELETE /api/sitios/sitios/:id/imagenes/:nombre
//   GET    /api/sitios/sitios/:id/img/:nombre       la imagen (en el sitio se usa como img/<nombre>)
//   POST   /api/sitios/sitios/:id/publicar          { nota? } guarda una versión y lo deja publicado
//   POST   /api/sitios/sitios/:id/despublicar
//   GET    /api/sitios/summary                      indicador del Inicio
//   PUT    /api/sitios/sitios/:id/paginas/:slug     con { idioma: 'en', … } guarda la TRADUCCIÓN de esa página · DELETE …/paginas/:slug/traducciones/:idioma
//   GET    /api/sitios/sitios/:id/seo               revisión SEO del borrador (qué falta) · GET …/medios biblioteca (fotos del sitio y del blog, alt, dónde se usan)
//   PUT    /api/sitios/sitios/:id/medios/sitio/:nombre | /medios/blog/:img  { alt, nombre? } · DELETE …/blog/imagenes/:img
//   GET    /api/sitios/sitios/:id/estadisticas[?dias=] | /envivo   visitas, visitantes, origen, campañas, países y tiempo real (estadisticas.js)
//   GET    /api/sitios/sitios/:id/mensajes          lo que llegó por el formulario (formulario.js) · GET …/copia → .zip de copia de seguridad (copia.js)
import { json, readJson, HttpError } from '../../lib/http.js';
import { crud, all, one, now } from '../../lib/crud.js';
import { audit } from '../../lib/audit.js';
import { Router } from '../../router.js';
import { normalizarDiseno, catalogoPublico } from './diseno.js';
import { renderPagina, renderTraducida, archivosDe, ANALITICA_JS, SECCION_TIPOS, urlPag, href, img, siteCss } from './render.js';
import { FORMATO, TONOS } from './formato.js';
import { robotsTxt, rutaAgentes, esDeAgentes, paginaMd, enlacesAgentes, quiereMd } from './agentes.js';
import { rutasBlog, blogPublico, BLOG_CSS } from './blog.js';
import { conFirma, LEGALES } from './firma.js';
import { legalOk, legalesDe, paginaLegal, cualLegal, archivosLegales } from './legal.js';
import { registrarEventos, estadisticas, enVivo, analitica, calor } from './estadisticas.js';
import { avisosOk, redireccionesOk, formularioOk, idiomasOk, traduccionesOk, redireccion, sitemapXml, conSeo, revisarSeo, idiomasDe, IDIOMAS, chatOrigen } from './extras.js';
import { recibirFormulario, rutasFormulario } from './formulario.js';
import { copiaSitio } from './copia.js';
import { rutasDominios, quitarDominio } from './dominios.js';
import { conMarca, conAvisos, marcaParaSitio, imagenMarca, imagenesDeMarca, IMAGENES_MARCA, conColores } from './marca.js';
import { guardarFicha, guardarForma } from '../marca/api.js';
import { CONTACTO } from '../../lib/marca.js';
import { esDiwilo } from '../../lib/contexto.js';

import { publica, vistaPanel } from './aislado.js';
import { partesOk, marcoDePartes, limpiarHtml } from './partes.js';
const MOD = 'sitios', B = '/api/sitios';   // la organización de Diwilo puede usar HTML propio (marco y secciones html)
const SLUG = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/, RESERVADOS = ['admin', 'api', 'm', 'c', 'l', 'chat', 'v1', 'wa', 'validar', 'staff', 'login', 's'];
const T = (v, n = 200) => (v == null ? '' : String(v).trim().slice(0, n));
const parse = (s, def) => { try { const x = JSON.parse(s); return x ?? def; } catch { return def; } };

export const slugDe = (t) => T(t, 60).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
function slugOk(v) {
  const s = slugDe(v);
  if (!SLUG.test(s) || RESERVADOS.includes(s)) throw new HttpError(400, 'La dirección debe tener 3-40 letras minúsculas, números o guiones (y no ser una palabra reservada)');
  return s;
}
async function slugLibre(c, slug, exceptoId = 0) {
  if (await one(c.env, 'SELECT 1 FROM sw_sitios WHERE app = ? AND slug = ? AND id <> ?', c.app, slug, exceptoId)) throw new HttpError(409, `La dirección «${slug}» ya está en uso: elige otra`);
}

// Configuración común: se reconstruye campo por campo (solo lo conocido, con límites)
export function configOk(x = {}, { confianza = false } = {}) {
  const o = {}, L = (v, n = 8) => (Array.isArray(v) ? v.slice(0, n).filter((i) => i && typeof i === 'object') : []);
  if (x.logo != null) { if (x.logo && !img(x.logo)) throw new HttpError(400, 'El logo debe ser una imagen https:// o una ruta del sitio'); o.logo = T(x.logo, 500); }
  if (x.menu) o.menu = L(x.menu).map((m) => ({ texto: T(m.texto, 40), href: T(m.href, 300) })).filter((m) => m.texto);
  if (x.cta?.texto) o.cta = { texto: T(x.cta.texto, 30), href: T(x.cta.href, 300) };
  if (x.footer) o.footer = { texto: T(x.footer.texto, 300), legal: T(x.footer.legal, 300), redes: L(x.footer.redes).map((r) => ({ nombre: T(r.nombre, 30), href: T(r.href, 300) })).filter((r) => /^https:\/\//.test(r.href)) };
  if (x.contacto?.accion) o.contacto = { accion: T(x.contacto.accion, 200) };   // correo, teléfono, WhatsApp y dirección van en Marca (fichaDe)
  if (x.brief) o.brief = Object.fromEntries(['paginas', 'notas'].filter((k) => x.brief[k] !== undefined).map((k) => [k, T(x.brief[k], 4000)]));
  for (const k of ['politica_url', 'terminos_url']) if (x[k] != null) o[k] = !x[k] || href(x[k]) === '#' ? '' : T(x[k], 300);
  if (x.blog && typeof x.blog === 'object') {
    const b = x.blog, a = b.autor && typeof b.autor === 'object' ? b.autor : null;
    o.blog = { activo: !!b.activo, titulo: T(b.titulo, 80), encabezado: T(b.encabezado, 140), intro: T(b.intro, 400), por_pagina: Math.min(24, Math.max(3, Number(b.por_pagina) || 9)), seo_title: T(b.seo_title, 140), seo_desc: T(b.seo_desc, 300),
      suscripcion: b.suscripcion !== false, suscripcion_titulo: T(b.suscripcion_titulo, 80), avisar: b.avisar !== false,
      ...(a ? { autor: { nombre: T(a.nombre, 80), foto: img(a.foto) ? T(a.foto, 500) : '', bio: T(a.bio, 300) } } : {}) };
    if (confianza) for (const k of ['lateral_html', 'cierre_html', 'portada_html']) if (typeof b[k] === 'string') o.blog[k] = b[k].slice(0, 20000);
  }
  if (x.legal !== undefined) { const v = legalOk(x.legal); if (v) o.legal = v; }
  // Complementos (extras.js): SEO, avisos y cookies, redirecciones, formulario, idiomas y textos traducidos
  for (const [k, f] of [['avisos', avisosOk], ['redirecciones', redireccionesOk], ['formulario', formularioOk], ['idiomas', idiomasOk], ['traducciones', traduccionesOk]]) if (x[k] !== undefined) { const v = f(x[k]); if (v !== undefined) o[k] = v; }
  if (x.marco !== undefined) {
    o.marco = x.marco && typeof x.marco === 'object' && x.marco.head ? { head: String(x.marco.head).slice(0, 120000), cabecera: String(x.marco.cabecera || '').slice(0, 60000), pie: String(x.marco.pie || '').slice(0, 60000),
      clases: Object.fromEntries(Object.entries(x.marco.clases || {}).filter(([k, v]) => /^[a-z0-9-]{1,40}$/.test(k) && /^[a-z0-9 _-]{1,60}$/i.test(v))) } : null;
  }
  // Sitio por partes (partes.js): encabezado, pie y estilo; el marco se arma solo con ellas
  if (x.partes !== undefined) { o.partes = partesOk(x.partes); o.marco = o.partes ? marcoDePartes(o.partes, { lang: x.idiomas?.principal || 'es' }) : null; }
  return o;
}

// Lo que llega del sitio pero es del NEGOCIO (nombre, contenido real, contacto, Google): se guarda en Marca, que es la única que lo tiene
function fichaDe(x, nombre) {
  const o = {}, pon = (de, claves) => { for (const k of claves) if (de?.[k] !== undefined) o[k] = de[k]; };
  if (nombre) o.nombre = nombre;
  pon(x?.brief, ['contenido', 'referencias']); pon(x?.contacto, CONTACTO); pon(x?.seo, ['tipo', 'google', 'indexar']);
  return Object.keys(o).length ? o : null;
}
async function aMarca(c, x, nombre, opciones) {
  const f = fichaDe(x, nombre); if (!f) return;
  if (!['owner', 'admin'].includes(c.role)) throw new HttpError(403, 'Los datos del negocio los cambia un administrador en Marca');
  await guardarFicha(c, f, opciones);
}

export const ENTITIES = {
  sitios: { table: 'sw_sitios', label: 'el sitio', title: 'name', search: ['name', 'slug', 'frase'], order: "CASE status WHEN 'publicado' THEN 0 WHEN 'borrador' THEN 1 ELSE 2 END, id DESC",
    fields: { name: 'text!', slug: 'text', tipo: 'text', frase: 'text' },   // el dominio se cambia en /dominio (conecta con Cloudflare)
    async beforeCreate(c, row, body) {
      // Un negocio = un sitio web (con su blog). El nombre, el contacto y lo que hace el negocio salen de Marca.
      if (await one(c.env, 'SELECT 1 FROM sw_sitios WHERE business_id = ?', c.businessId)) throw new HttpError(409, 'Este negocio ya tiene su sitio web: cada negocio tiene uno solo (ábrelo y edítalo)');
      row.app = c.app; row.slug = slugOk(row.slug || row.name);
      if (!body.slug) { const base = row.slug.slice(0, 37); for (let i = 2; i < 30 && await one(c.env, 'SELECT 1 FROM sw_sitios WHERE app = ? AND slug = ?', c.app, row.slug); i++) row.slug = `${base}-${i}`; }   // sin dirección escrita: se busca una libre
      await slugLibre(c, row.slug);
      const d = normalizarDiseno({ ...body, tipo: typeof body.tipo === 'string' ? body.tipo : undefined });
      row.tipo = d.tipo; row.diseno = JSON.stringify(d);
      row.config = JSON.stringify(configOk(body.config || {}, { confianza: true }));
      if (body.estilo || body.portada || body.animaciones || body.ajustes) await guardarForma(c, d, { soloVacios: true });
      await aMarca(c, body.config, row.name === c.ctx?.business?.name ? '' : row.name, { soloVacios: true });   // completa Marca sin pisar lo que ya tenga
    },
    async beforeUpdate(c, row, before) {
      if ('name' in row && row.name !== before.name) await aMarca(c, null, row.name);
      if ('slug' in row) {
        row.slug = slugOk(row.slug);
        if (row.slug !== before.slug) { if (!esDiwilo(c)) throw new HttpError(403, 'La dirección del sitio la cambia Diwilo'); if (before.status === 'publicado') throw new HttpError(409, 'No se cambia la dirección de un sitio publicado: despublícalo primero'); await slugLibre(c, row.slug, before.id); }
      }
    },
    async beforeDelete(c, before) { if (before.dominio) await quitarDominio(c, before.id, { silencioso: true }).catch(() => null); },
    async afterDelete(c, before) {
      await c.env.DB.prepare('DELETE FROM sw_entradas WHERE site_id = ? AND business_id = ?').bind(before.id, c.businessId).run();
      await c.env.DB.prepare('DELETE FROM sw_blog_imagenes WHERE site_id = ? AND business_id = ?').bind(before.id, c.businessId).run();
      await c.env.DB.prepare('DELETE FROM sw_paginas WHERE site_id = ? AND business_id = ?').bind(before.id, c.businessId).run();
      await c.env.DB.prepare('DELETE FROM sw_versiones WHERE site_id = ? AND business_id = ?').bind(before.id, c.businessId).run();
      await c.env.DB.prepare('DELETE FROM sw_imagenes WHERE site_id = ? AND business_id = ?').bind(before.id, c.businessId).run();
      await c.env.DB.prepare('DELETE FROM sw_eventos WHERE site_id = ? AND business_id = ?').bind(before.id, c.businessId).run();
      await c.env.DB.prepare('DELETE FROM sw_mensajes WHERE site_id = ? AND business_id = ?').bind(before.id, c.businessId).run();
    },
    async decorate(c, rows) {
      const n = await all(c.env, 'SELECT site_id, COUNT(*) n FROM sw_paginas WHERE business_id = ? GROUP BY site_id', c.businessId);
      return rows.map((r) => ({ ...r, diseno: parse(r.diseno, {}), config: parse(r.config, {}), paginas: n.find((x) => x.site_id === r.id)?.n || 0 }));
    } },
};
const api = crud(new Router(), { base: B, modulo: MOD, entities: ENTITIES });

// ───────── Lectura de un sitio completo ─────────
export async function sitioCompleto(c, id) {
  const s = await api.get(c, 'sitios', id);
  const paginas = (await all(c.env, 'SELECT * FROM sw_paginas WHERE site_id = ? AND business_id = ? ORDER BY orden, id', s.id, c.businessId)).map((p) => ({ ...p, secciones: parse(p.secciones, []), traducciones: parse(p.traducciones, null) }));
  const alts = Object.fromEntries((await all(c.env, "SELECT nombre, alt FROM sw_imagenes WHERE site_id = ? AND business_id = ? AND alt IS NOT NULL AND alt <> ''", s.id, c.businessId)).map((i) => [`img/${i.nombre}`, i.alt]));
  return conMarca(c.env, { ...s, diseno: parse(s.diseno, {}), config: parse(s.config, {}), paginas, alts });
}
const idOf = (c) => { const n = Number(c.params.id); if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, 'Id no válido'); return n; };

// ───────── Diseño y configuración ─────────
export async function cambiarDiseno(c, id, cambios) {
  const s = await api.get(c, 'sitios', id), m = await marcaParaSitio(c.env, c.businessId), d = parse(s.diseno, {}), previo = m.forma && Object.keys(d).length ? { ...d, ...m.forma, ajustes: { ...d.ajustes, ...m.forma.ajustes } } : d, nuevo = normalizarDiseno(cambios, previo);
  // La forma vive en Marca: lo que llegue por aquí (la IA) también queda allá
  if (['estilo', 'portada', 'animaciones', 'ajustes'].some((k) => cambios?.[k] != null)) await guardarForma(c, nuevo);
  await c.env.DB.prepare('UPDATE sw_sitios SET diseno = ?, tipo = ?, updated_at = ? WHERE id = ? AND business_id = ?').bind(JSON.stringify(nuevo), nuevo.tipo, now(), id, c.businessId).run();
  await audit(c, `Cambió el diseño del sitio «${s.name}»`, { modulo: MOD });
  return nuevo;
}
export async function cambiarConfig(c, id, cambios, { nombre, frase } = {}) {
  const s = await api.get(c, 'sitios', id), previa = parse(s.config, {});
  // Prender o apagar un aviso ({ barra: { activo: true } }) conserva lo que ya tenía escrito
  if (cambios?.avisos && typeof cambios.avisos === 'object') {
    const hay = conAvisos(previa.avisos, await marcaParaSitio(c.env, c.businessId));
    cambios = { ...cambios, avisos: Object.fromEntries(Object.entries(cambios.avisos).map(([k, v]) => [k, v && typeof v === 'object' && Object.keys(v).join() === 'activo' ? { ...hay[k], ...v } : v])) };
  }
  const nueva = configOk(cambios || {}, { confianza: true });
  const junta = (k) => (nueva[k] ? { [k]: { ...(previa[k] || {}), ...nueva[k] } } : {});   // objetos que se completan (solo cambia lo que llega)
  const cfg = { ...previa, ...nueva, ...junta('brief'), ...junta('blog'), ...junta('avisos'), ...junta('formulario'), ...junta('legal'),
    ...(nueva.traducciones ? { traducciones: { ...(previa.traducciones || {}), ...Object.fromEntries(Object.entries(nueva.traducciones).map(([l, v]) => [l, { ...(previa.traducciones?.[l] || {}), ...v }])) } } : {}) };
  if (cfg.marco === null) delete cfg.marco;
  await aMarca(c, cambios, nombre);
  if (JSON.stringify(cfg).length > 400000) throw new HttpError(400, 'La configuración es demasiado grande');   // con partes guarda también el marco derivado
  const nm = nombre ? T(nombre, 120) : s.name, fr = frase !== undefined ? T(frase, 200) || null : s.frase;
  await c.env.DB.prepare('UPDATE sw_sitios SET config = ?, name = ?, frase = ?, updated_at = ? WHERE id = ? AND business_id = ?').bind(JSON.stringify(cfg), nm, fr, now(), id, c.businessId).run();
  await audit(c, `Cambió la configuración del sitio «${nm}»`, { modulo: MOD });
  return cfg;
}

// ───────── Páginas ─────────
export function seccionesOk(v, { confianza = false } = {}) {
  if (!Array.isArray(v) || !v.length) throw new HttpError(400, 'La página necesita al menos una sección: [{ tipo, datos }]');
  if (v.length > 30) throw new HttpError(400, 'Máximo 30 secciones por página');
  const out = v.map((s, i) => {
    if (!s || typeof s !== 'object' || !SECCION_TIPOS.includes(s.tipo)) throw new HttpError(400, `Sección ${i + 1}: tipo no válido «${s?.tipo}». Opciones: ${SECCION_TIPOS.join(', ')}`);
    const datos = s.datos && typeof s.datos === 'object' && !Array.isArray(s.datos) ? s.datos : {};
    if (s.tipo === 'contenedor') return { tipo: 'contenedor', datos: { html: limpiarHtml(datos.html), ...(datos.nombre ? { nombre: T(datos.nombre, 60) } : {}) } };
    if (s.tipo === 'html') return { tipo: 'html', datos: { html: String(datos.html ?? '').slice(0, 60000), ...(datos.nombre ? { nombre: T(datos.nombre, 60) } : {}) } };
    return { tipo: s.tipo, datos };
  });
  if (JSON.stringify(out).length > (confianza ? 250000 : 80000)) throw new HttpError(400, 'La página es demasiado grande (máx. ~80 KB de contenido)');
  return out;
}
export async function guardarPagina(c, id, slug, { titulo, secciones, seo_title, seo_desc, orden, idioma }) {
  if (idioma) return guardarTraduccion(c, id, slug, idioma, { titulo, secciones, seo_title, seo_desc });
  const s = await api.get(c, 'sitios', id), sl = T(slug, 40).toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{0,38}$/.test(sl) || (RESERVADOS.includes(sl) && sl !== 'inicio')) throw new HttpError(400, 'La dirección de la página debe ser minúsculas, números y guiones («inicio» es la principal)');
  const sec = seccionesOk(secciones, { confianza: true }), ex = await one(c.env, 'SELECT id, title FROM sw_paginas WHERE site_id = ? AND business_id = ? AND slug = ?', id, c.businessId, sl), t = now();
  const ttl = T(titulo, 120) || ex?.title; if (!ttl) throw new HttpError(400, 'Falta el título de la página');
  if (ex) {
    await c.env.DB.prepare('UPDATE sw_paginas SET title = ?, secciones = ?, seo_title = ?, seo_desc = ?, orden = COALESCE(?, orden), updated_at = ? WHERE id = ? AND business_id = ?')
      .bind(ttl, JSON.stringify(sec), T(seo_title, 120) || null, T(seo_desc, 200) || null, Number.isInteger(orden) ? orden : null, t, ex.id, c.businessId).run();
  } else {
    const max = await one(c.env, 'SELECT COALESCE(MAX(orden), 0) m FROM sw_paginas WHERE site_id = ? AND business_id = ?', id, c.businessId);
    await c.env.DB.prepare('INSERT INTO sw_paginas (business_id, site_id, slug, title, orden, seo_title, seo_desc, secciones, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(c.businessId, id, sl, ttl, sl === 'inicio' ? 0 : Number.isInteger(orden) ? orden : max.m + 1, T(seo_title, 120) || null, T(seo_desc, 200) || null, JSON.stringify(sec), t, t).run();
  }
  await c.env.DB.prepare('UPDATE sw_sitios SET updated_at = ? WHERE id = ? AND business_id = ?').bind(t, id, c.businessId).run();
  await audit(c, `${ex ? 'Editó' : 'Creó'} la página «${ttl}» del sitio «${s.name}»`, { modulo: MOD });
  return { sitio_id: id, slug: sl, titulo: ttl, secciones: sec.length, creada: !ex, url_pagina: urlPag(sl) };
}
// Traducción de una página a otro idioma (el idioma se suma solo a los del sitio)
export async function guardarTraduccion(c, id, slug, idioma, { titulo, secciones, seo_title, seo_desc }) {
  const s = await api.get(c, 'sitios', id), cfg = parse(s.config, {}), I = idiomasDe(cfg);
  if (!IDIOMAS[idioma]) throw new HttpError(400, `Idioma no válido. Opciones: ${Object.keys(IDIOMAS).join(', ')}`);
  if (cfg.marco?.head) throw new HttpError(400, 'Los sitios con marco propio no tienen idiomas por ahora');
  if (idioma === I.principal) throw new HttpError(400, `«${idioma}» es el idioma principal: guarda la página sin «idioma»`);
  const p = await one(c.env, 'SELECT id, title, traducciones FROM sw_paginas WHERE site_id = ? AND business_id = ? AND slug = ?', id, c.businessId, T(slug, 40).toLowerCase());
  if (!p) throw new HttpError(404, 'Esa página no existe en el idioma principal: créala primero');
  const tr = parse(p.traducciones, {}) || {};
  tr[idioma] = { titulo: T(titulo, 120) || tr[idioma]?.titulo || p.title, secciones: seccionesOk(secciones, { confianza: true }), seo_title: T(seo_title, 120) || null, seo_desc: T(seo_desc, 200) || null };
  await c.env.DB.prepare('UPDATE sw_paginas SET traducciones = ?, updated_at = ? WHERE id = ? AND business_id = ?').bind(JSON.stringify(tr), now(), p.id, c.businessId).run();
  if (!I.otros.includes(idioma)) await cambiarConfig(c, id, { idiomas: { principal: I.principal, otros: [...I.otros, idioma] } });
  await audit(c, `Tradujo la página «${p.title}» al ${IDIOMAS[idioma]} en el sitio «${s.name}»`, { modulo: MOD });
  return { sitio_id: id, slug, idioma, titulo: tr[idioma].titulo, secciones: tr[idioma].secciones.length, url_pagina: `${idioma}/${urlPag(slug)}` };
}
export async function borrarTraduccion(c, id, slug, idioma) {
  await api.get(c, 'sitios', id);
  const p = await one(c.env, 'SELECT id, traducciones FROM sw_paginas WHERE site_id = ? AND business_id = ? AND slug = ?', id, c.businessId, T(slug, 40));
  const tr = parse(p?.traducciones, {}) || {};
  if (!p || !tr[idioma]) throw new HttpError(404, 'Esa traducción no existe');
  delete tr[idioma];
  await c.env.DB.prepare('UPDATE sw_paginas SET traducciones = ?, updated_at = ? WHERE id = ? AND business_id = ?').bind(Object.keys(tr).length ? JSON.stringify(tr) : null, now(), p.id, c.businessId).run();
  return { ok: true };
}
export async function borrarPagina(c, id, slug) {
  const s = await api.get(c, 'sitios', id), r = await c.env.DB.prepare('DELETE FROM sw_paginas WHERE site_id = ? AND business_id = ? AND slug = ?').bind(id, c.businessId, T(slug, 40)).run();
  if (!r.meta.changes) throw new HttpError(404, 'Esa página no existe');
  await audit(c, `Borró la página «${slug}» del sitio «${s.name}»`, { modulo: MOD });
  return { ok: true };
}

// ───────── Vista, exportación y publicación ─────────
// Vista dentro de la pantalla: tocar un enlace o enviar un formulario no cambia de página (se escoge en la lista de arriba)
const SIN_SALIR = `(function(){addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;e.preventDefault();var h=a.getAttribute('href'),i=h.indexOf('#'),d=i>=0&&h.length>i+1&&document.getElementById(h.slice(i+1));if(d)d.scrollIntoView({behavior:'smooth'});else if(h!=='#')parent.postMessage({t:'enlace'},'*')},true);addEventListener('submit',function(e){e.preventDefault()},true);window.open=function(){return null}})();`;
export async function vista(c, id, slug, modo = '', idioma = '') {
  const s = await sitioCompleto(c, id);
  if (!s.paginas.length) throw new HttpError(404, 'El sitio aún no tiene páginas: crea la página «inicio» primero');
  // El blog vivo también se ve desde el panel (lista y entradas publicadas), con los enlaces por la misma vista
  if (/^blog(\/[a-z0-9-]+)?$/.test(slug || '') && s.config.blog?.activo) {
    const b = await blogPublico(c.env, { ...s, config: JSON.stringify(s.config), diseno: JSON.stringify(s.diseno) }, slug, { base: '__BASE__', query: c.url?.search?.slice(1) || '' });
    if (b?.status === 200 && typeof b.body === 'string') return conColores(conFirma(b.body, s.name, s.config), s).replaceAll('__BASE__blog/img/', `${B}/sitios/${s.id}/blog/img/`)
      .replace('<link rel="stylesheet" href="css/sitio.css"><link rel="stylesheet" href="blog/blog.css">', () => `<style>${siteCss(s.diseno)}\n${BLOG_CSS}</style>`).replace(/<base href="[^"]*">/, '');
  }
  const p = s.paginas.find((x) => x.slug === (slug || 'inicio')) || (slug ? null : s.paginas[0]);
  if (!p && cualLegal(slug)) {   // Política de privacidad y Términos de uso (legal.js)
    const h = await paginaLegal(c.env, s, cualLegal(slug));
    if (h) return conColores(conFirma(h, s.name, s.config), s).replace('<link rel="stylesheet" href="css/sitio.css"><link rel="stylesheet" href="blog/blog.css">', () => `<style>${siteCss(s.diseno)}\n${BLOG_CSS}</style>`).replace(/<base href="[^"]*">/, '');
  }
  if (!p) throw new HttpError(404, 'Esa página no existe');
  if (idioma && idioma !== idiomasDe(s.config).principal && IDIOMAS[idioma]) return renderTraducida(s, p, s.paginas, idioma, { inline: true });
  const m = ['editar', 'calor'].includes(modo) ? modo : '', html = conColores(renderPagina(s, p, s.paginas, { inline: true, modo: m }), s);
  return m ? altoFijo(html) : conFirma(html, s.name, s.config);
}
// En editar/calor el marco se estira al alto de la página: las medidas en «vh» crecerían con él sin parar (la portada se volvía enorme). Van como en una pantalla de 760 px.
export function altoFijo(html) {
  const px = (t) => t.replace(/(?<![\w#.])(\d*\.?\d+)[sdl]?vh\b/g, (_, n) => `${Math.round(n * 7.6)}px`);
  return html.replace(/<style[^>]*>[\s\S]*?<\/style>/g, px).replace(/\sstyle="[^"]*"/g, px).replace('</head>', '<style>.vh-100{height:760px!important}.min-vh-100{min-height:760px!important}</style></head>');
}
export async function exportar(c, id) {
  const s = await sitioCompleto(c, id);
  if (!s.paginas.length) throw new HttpError(404, 'El sitio aún no tiene páginas');
  const files = { ...(await archivosLegales(c.env, s)), ...archivosDe(s, s.paginas) }, suelto = !s.config.marco?.head;
  for (const k of Object.keys(files)) if (k.endsWith('.html')) files[k] = conColores(conFirma(files[k], s.name, s.config, suelto ? { base: k.includes('/') ? '../' : '', ext: '.html' } : {}), s);
  for (const i of await all(c.env, 'SELECT nombre, data_url FROM sw_imagenes WHERE site_id = ? AND business_id = ? ORDER BY nombre', id, c.businessId)) files[`img/${i.nombre}`] = i.data_url;   // imágenes como data URL
  return { ...files, ...await imagenesDeMarca(c.env, c.businessId) };   // logo, ícono e imagen al compartir
}
export async function publicar(c, id, nota) {
  const s = await sitioCompleto(c, id);
  if (!s.paginas.some((p) => p.slug === 'inicio')) throw new HttpError(409, 'Para publicar hace falta la página «inicio»');
  const archivos = archivosDe(s, s.paginas, { analitica: true }), v = (s.version || 0) + 1, t = now();
  await c.env.DB.prepare('INSERT INTO sw_versiones (business_id, site_id, version, archivos, nota, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(c.businessId, id, v, JSON.stringify(archivos), T(nota, 200) || null, c.session?.email || c.origin || null, t).run();
  await c.env.DB.prepare("UPDATE sw_sitios SET status = 'publicado', version = ?, published_at = ?, updated_at = ? WHERE id = ? AND business_id = ?").bind(v, t, t, id, c.businessId).run();
  await audit(c, `Publicó la versión ${v} del sitio «${s.name}»`, { modulo: MOD });
  return { id, version: v, paginas: s.paginas.length, archivos: Object.keys(archivos).length, direccion: `/s/${s.slug}/` };
}
export async function despublicar(c, id) {
  const s = await api.get(c, 'sitios', id);
  await c.env.DB.prepare("UPDATE sw_sitios SET status = 'borrador', updated_at = ? WHERE id = ? AND business_id = ?").bind(now(), id, c.businessId).run();
  await audit(c, `Despublicó el sitio «${s.name}»`, { modulo: MOD });
  return { id, estado: 'borrador' };
}

// ───────── Logos e imágenes ─────────
const IMG_URL = /^data:image\/(png|jpeg|webp|gif|svg\+xml|avif);base64,[A-Za-z0-9+/=]+$/, EXT = { png: 'png', jpeg: 'jpg', webp: 'webp', gif: 'gif', 'svg+xml': 'svg', avif: 'avif' };
const MAX_IMG = 60, MAX_BYTES_URL = 560000;
export const nombreImg = (n) => { const s = String(n || '').toLowerCase(); if (!/^[a-z0-9][a-z0-9-]{0,38}\.(png|jpg|webp|gif|svg|avif)$/.test(s)) throw new HttpError(400, 'El nombre debe ser minúsculas, números y guiones con extensión png, jpg, webp, gif, svg o avif'); return s; };
export async function listarImagenes(c, id) {
  await api.get(c, 'sitios', id);
  return all(c.env, 'SELECT nombre, mime, bytes, updated_at FROM sw_imagenes WHERE site_id = ? AND business_id = ? ORDER BY nombre', id, c.businessId);
}
export async function subirImagen(c, id, nombre, dataUrl, alt) {
  await api.get(c, 'sitios', id);
  const n = nombreImg(nombre), url = String(dataUrl || ''), m = IMG_URL.exec(url);
  if (!m) throw new HttpError(400, 'La imagen debe ser PNG, JPG, WEBP, GIF, SVG o AVIF');
  if (EXT[m[1]] !== n.split('.').pop()) throw new HttpError(400, `La extensión de «${n}» no coincide con el tipo de imagen (${m[1]})`);
  if (url.length > MAX_BYTES_URL) throw new HttpError(400, 'La imagen pesa más de 400 KB: reduce su tamaño (la pantalla la ajusta sola)');
  const ex = await one(c.env, 'SELECT id FROM sw_imagenes WHERE site_id = ? AND nombre = ?', id, n);
  if (!ex && (await one(c.env, 'SELECT COUNT(*) n FROM sw_imagenes WHERE site_id = ?', id)).n >= MAX_IMG) throw new HttpError(400, `Máximo ${MAX_IMG} imágenes por sitio`);
  const t = now(), bytes = Math.round((url.length - url.indexOf(',') - 1) * 0.75);
  await c.env.DB.prepare(`INSERT INTO sw_imagenes (business_id, site_id, nombre, mime, data_url, bytes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(site_id, nombre) DO UPDATE SET mime = excluded.mime, data_url = excluded.data_url, bytes = excluded.bytes, updated_at = excluded.updated_at`).bind(c.businessId, id, n, `image/${m[1]}`, url, bytes, t, t).run();
  await c.env.DB.prepare('UPDATE sw_sitios SET updated_at = ? WHERE id = ? AND business_id = ?').bind(t, id, c.businessId).run();
  if (alt !== undefined) await c.env.DB.prepare('UPDATE sw_imagenes SET alt = ? WHERE site_id = ? AND nombre = ?').bind(T(alt, 200) || null, id, n).run();
  return { nombre: n, ruta: `img/${n}`, bytes };
}
// Biblioteca de medios: fotos del sitio (img/<nombre>) y del blog (/blog/img/<id>), con su texto alternativo y dónde se usan
export async function medios(c, id) {
  const s = await sitioCompleto(c, id), usa = (txt) => s.paginas.filter((p) => JSON.stringify([p.secciones, p.traducciones]).includes(txt)).map((p) => p.title);
  const sitio = (await all(c.env, 'SELECT nombre, mime, bytes, alt, updated_at FROM sw_imagenes WHERE site_id = ? AND business_id = ? ORDER BY nombre', id, c.businessId))
    .map((i) => { const r = `img/${i.nombre}`, cfg = JSON.stringify([s.config.avisos, s.config.blog?.autor]); return { ...i, ruta: r, usos: [...(cfg.includes(r) ? ['Ajustes'] : []), ...usa(r)] }; });
  const ents = await all(c.env, 'SELECT id, title, content FROM sw_entradas WHERE site_id = ? AND business_id = ?', id, c.businessId);
  const blog = (await all(c.env, 'SELECT id, entrada_id, nombre, alt, bytes, created_at FROM sw_blog_imagenes WHERE site_id = ? AND business_id = ? ORDER BY id DESC LIMIT 500', id, c.businessId))
    .map((i) => { const re = new RegExp(`/blog/img/${i.id}(?!\\d)`); return { ...i, ruta: `/blog/img/${i.id}`, usos: ents.filter((e) => re.test(e.content || '')).map((e) => e.title) }; });
  return { sitio, blog, limite_sitio: MAX_IMG };
}
export async function editarMedio(c, id, tipo, clave, b) {
  await api.get(c, 'sitios', id);
  const alt = T(b.alt, 200) || null;
  const r = tipo === 'sitio'
    ? await c.env.DB.prepare('UPDATE sw_imagenes SET alt = ? WHERE site_id = ? AND business_id = ? AND nombre = ?').bind(alt, id, c.businessId, nombreImg(clave)).run()
    : await c.env.DB.prepare('UPDATE sw_blog_imagenes SET alt = ?, nombre = COALESCE(?, nombre) WHERE id = ? AND site_id = ? AND business_id = ?').bind(alt, T(b.nombre, 120) || null, Number(clave), id, c.businessId).run();
  if (!r.meta.changes) throw new HttpError(404, 'Esa imagen no existe');
  return { ok: true };
}
export async function borrarImagen(c, id, nombre) {
  await api.get(c, 'sitios', id);
  const r = await c.env.DB.prepare('DELETE FROM sw_imagenes WHERE site_id = ? AND business_id = ? AND nombre = ?').bind(id, c.businessId, nombreImg(nombre)).run();
  if (!r.meta.changes) throw new HttpError(404, 'Esa imagen no existe');
  return { ok: true };
}
const aBytes = (url) => { const b = atob(url.slice(url.indexOf(',') + 1)), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const cabImg = (mime) => ({ 'content-type': mime, 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" });

// Servicio público (RPC Modulos.sitio): la app reenvía /s/<slug>/… y aquí se entrega la última versión PUBLICADA (nunca el borrador)
const TIPOS = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8' };
// CSP de los sitios publicados; con el asistente de IA activo se permite su burbuja (script) y su ventana (iframe) desde el origen de la app
const CSP = (config) => { const ch = chatOrigen(config) || ''; return `default-src 'none'; img-src https: data:; media-src https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net; font-src https://fonts.gstatic.com https://cdn.jsdelivr.net; script-src 'self'${ch ? ` ${ch}` : ''}; connect-src 'self'; frame-src https://www.google.com https://www.openstreetmap.org${ch ? ` ${ch}` : ''}; form-action https:; base-uri 'none'; frame-ancestors 'none'`; };
export async function servirSitio(env, app, slug, ruta = '', opciones = {}) {
  if (!/^[a-z][a-z0-9]{1,30}$/.test(app || '') || !SLUG.test(slug || '')) return noEncontrado();
  const s = await env.DB.prepare("SELECT id, business_id, name, slug, dominio, frase, diseno, config, version FROM sw_sitios WHERE app = ? AND slug = ? AND status = 'publicado'").bind(app, slug).first();
  return entregar(env, s, ruta, { ...opciones, base: `/s/${slug}/`, host: '' });
}
// Dominio propio (RPC Modulos.sitioDominio): el Worker que recibe el dominio (diwilo) pregunta por el Host. www.x.com y x.com son el mismo sitio.
export async function servirDominio(env, host, ruta = '', opciones = {}) {
  const h = String(host || '').toLowerCase().replace(/:\d+$/, '');
  if (!/^[a-z0-9.-]{3,253}$/.test(h)) return noEncontrado();
  const s = await env.DB.prepare("SELECT id, business_id, name, slug, dominio, frase, diseno, config, version FROM sw_sitios WHERE dominio IN (?, ?, ?) AND status = 'publicado' ORDER BY dominio = ? DESC LIMIT 1")
    .bind(h, h.replace(/^www\./, ''), `www.${h}`, h).first();
  return entregar(env, s, ruta, { ...opciones, base: '/', host: h });
}
const noEncontrado = () => ({ status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' }, body: 'No encontrado' });
async function entregar(env, s0, ruta, opciones = {}) {
  const r = await entregar0(env, s0, ruta, opciones);
  if (!s0 || !r) return r;
  const out = publica(r, s0, opciones);
  return opciones.method === 'POST' ? { ...out, headers: { ...out.headers, 'access-control-allow-origin': '*' } } : out;
}
// El medidor se pide desde la raíz del sitio (/s/<sitio>/ o /): antes iba a /js/… y en /s/ no existía, así que no contaba nada
const MEDIDOR = '<script src="__BASE__js/analitica.js" data-base="__BASE__" defer></script>';
async function entregar0(env, s0, ruta, { method = 'GET', body = '', query = '', accept = '', ua = '', ip = '', pais = '', base = '/', host = '', origen = '' } = {}) {
  if (!s0) return noEncontrado();
  const s = await conMarca(env, s0);   // si el sitio usa la marca: color, letra, logo y tono de Marca (el blog vivo los toma al instante)
  const r0 = String(ruta || '').replace(/^\/+/, '');
  // Medidor y formulario (también desde las carpetas de idiomas: en/_e, en/_f)
  if (/(^|\/)_e$/.test(r0)) return method === 'POST' ? registrarEventos(env, s, body, { ua, ip, pais }) : noEncontrado();
  if (/(^|\/)_f$/.test(r0)) return method === 'POST' ? recibirFormulario(env, s, body, { base, host }) : noEncontrado();
  const config = parse(s.config, {});
  // Dirección completa del sitio: su dominio; si no tiene, la de la app (origen) + /s/<sitio>/
  const dom = host ? `https://${host}` : s.dominio ? `https://${s.dominio}` : '', raiz = dom ? `${dom}/` : `${/^https?:\/\/[a-z0-9.:-]+$/i.test(origen) ? origen : ''}${base}`;
  const rd = method === 'GET' ? redireccion(config, r0, base) : null;
  if (rd) return rd;
  // Blog: vivo (no espera a volver a publicar el sitio)
  const blog = await blogPublico(env, s, r0.replace(/\/+$/, ''), { base, host, query, accept, ua, method, body });
  if (blog) return method === 'GET' && blog.status === 200 && /text\/html/.test(blog.headers?.['content-type'] || '') && typeof blog.body === 'string' ? { ...blog, body: conSeo(conColores(conFirma(blog.body, s.name, config), s), s, config, { raiz, ruta: r0.replace(/\/+$/, ''), blog: true }).replace('</body>', () => `${MEDIDOR}</body>`) } : blog;
  const deAgentes = esDeAgentes(r0);
  if (method !== 'GET' && !deAgentes) return noEncontrado();
  let r = r0.replace(/\/+$/, '') || 'index.html';
  if (IMAGENES_MARCA[r]) { const lm = await imagenMarca(env, s.business_id, r); return lm ? { status: 200, headers: { ...cabImg(lm.mime), 'cache-control': 'public, max-age=300' }, body: aBytes(lm.data_url) } : noEncontrado(); }
  if (r.startsWith('img/')) {
    const im = await env.DB.prepare('SELECT mime, data_url FROM sw_imagenes WHERE site_id = ? AND nombre = ?').bind(s.id, r.slice(4)).first();
    return im ? { status: 200, headers: { ...cabImg(im.mime), 'cache-control': 'public, max-age=300' }, body: aBytes(im.data_url) } : noEncontrado();
  }
  if (r === 'js/analitica.js') return { status: 200, headers: { 'content-type': TIPOS.js, 'cache-control': 'public, max-age=300', 'x-content-type-options': 'nosniff' }, body: ANALITICA_JS };   // siempre el actual, sin volver a publicar
  const v = await env.DB.prepare('SELECT archivos FROM sw_versiones WHERE site_id = ? AND version = ?').bind(s.id, s.version).first();
  const files = parse(v?.archivos, {});
  // Para agentes de IA (agentes.js): llms.txt, buscador, MCP, /.well-known y cada página en Markdown
  if (deAgentes) return (files[r] == null && await rutaAgentes(env, s, config, r, { raiz, dom, files, query, method, body })) || noEncontrado();
  const esMd = /\.md$/.test(r) && files[r] == null, enMd = esMd || quiereMd(accept);
  if (esMd) r = `${r.slice(0, -3)}.html`;
  // robots.txt y sitemap.xml vivos (con las entradas del blog), salvo que el sitio traiga los suyos
  if (r === 'robots.txt' && files[r] == null) return { status: 200, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' }, body: robotsTxt(config, dom) };
  if (r === 'sitemap.xml' && files[r] == null) {
    const ents = config.blog?.activo ? (await env.DB.prepare("SELECT slug, updated_at FROM sw_entradas WHERE site_id = ? AND status = 'publicada' AND published_at <= ? ORDER BY published_at DESC LIMIT 2000").bind(s.id, now()).all()).results : [];
    return { status: 200, headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=600' }, body: sitemapXml(dom, files, ents, { blog: !!config.blog?.activo, base }) };
  }
  let cuerpo = files[r] ?? (files[`${r}.html`] ?? (/\/$|^[a-z]{2}$/.test(r) ? files[`${r.replace(/\/$/, '')}/index.html`] : null) ?? null);
  if (cuerpo == null && cualLegal(r)) cuerpo = await paginaLegal(env, s, cualLegal(r), { base, host });
  if (cuerpo == null) return noEncontrado();
  if (cualLegal(r) && !/analitica\.js/.test(cuerpo)) cuerpo = cuerpo.replace('</body>', () => `${MEDIDOR}</body>`);
  cuerpo = cuerpo.replace(/<script src="[^"]*js\/analitica\.js"[^>]*><\/script>/, MEDIDOR);
  if (/<\/body>/.test(cuerpo)) cuerpo = conColores(conFirma(cuerpo, s.name, config), s);
  const ext = (r.match(/\.([a-z]+)$/) || [, 'html'])[1], marco = !!config.marco?.head;
  const corta = r.replace(/(^|\/)index(\.html)?$|\.html$/, '$1'), esHtml = /<\/body>/.test(cuerpo);
  if (esHtml) cuerpo = conSeo(cuerpo, s, config, { raiz, ruta: corta });
  if (esHtml && enMd) return paginaMd(cuerpo, { url: `${raiz}${corta}`, raiz, seo: config.seo });
  // Con marco propio (sitios de Diwilo, HTML de confianza) no se aplica la CSP estricta: trae sus propios scripts (chat, analítica)
  return { status: 200, headers: { 'content-type': TIPOS[ext] || TIPOS.html, 'cache-control': 'public, max-age=300', 'x-content-type-options': 'nosniff', ...(marco ? {} : { 'content-security-policy': CSP(config) }), 'referrer-policy': 'strict-origin-when-cross-origin', ...(esHtml ? { link: enlacesAgentes(base, `${corta.replace(/\/$/, '/index') || 'index'}.md`), vary: 'Accept' } : {}) }, body: cuerpo };
}

export async function resumen(c) {
  const e = await all(c.env, 'SELECT status, COUNT(*) n FROM sw_sitios WHERE business_id = ? GROUP BY status', c.businessId);
  const p = await one(c.env, 'SELECT COUNT(*) n FROM sw_paginas WHERE business_id = ?', c.businessId);
  const n = (s) => e.find((x) => x.status === s)?.n || 0;
  return { sitios: n('borrador') + n('publicado') + n('archivado'), publicados: n('publicado'), borradores: n('borrador'), paginas: p.n };
}

export function routes(r) {
  crud(r, { base: B, modulo: MOD, entities: ENTITIES });
  rutasBlog(r);
  rutasDominios(r);
  rutasFormulario(r, B, MOD);
  r.get(`${B}/sitios/:id/seo`, `tenant:${MOD}`, async (c) => {
    const s = await sitioCompleto(c, idOf(c));
    const ents = await all(c.env, 'SELECT title, excerpt, seo_desc, status, cover_data IS NOT NULL has_cover FROM sw_entradas WHERE site_id = ? AND business_id = ?', s.id, c.businessId);
    return json(revisarSeo(s, ents));
  });
  r.get(`${B}/sitios/:id/medios`, `tenant:${MOD}`, async (c) => json(await medios(c, idOf(c))));
  r.put(`${B}/sitios/:id/medios/:tipo/:clave`, `tenant:${MOD}`, async (c) => { if (!['sitio', 'blog'].includes(c.params.tipo)) throw new HttpError(404, 'No encontrado'); return json(await editarMedio(c, idOf(c), c.params.tipo, c.params.clave, await readJson(c.req))); });
  r.delete(`${B}/sitios/:id/paginas/:slug/traducciones/:idioma`, `manager:${MOD}`, async (c) => json(await borrarTraduccion(c, idOf(c), c.params.slug, c.params.idioma)));
  r.get(`${B}/sitios/:id/copia`, `manager:${MOD}`, async (c) => {
    const s = await sitioCompleto(c, idOf(c)), z = await copiaSitio(c, s, archivosDe);
    return new Response(z, { headers: { 'content-type': 'application/zip', 'content-disposition': `attachment; filename="sitio-${s.slug}-${new Date(Date.now() - 18000000).toISOString().slice(0, 10)}.zip"`, 'cache-control': 'no-store' } });
  });
  r.get(`${B}/catalogo`, `tenant:${MOD}`, async (c) => json(c.url.searchParams.get('seccion') === 'todo' ? { ...catalogoPublico('todo'), formatos: FORMATO, tonos: TONOS } : catalogoPublico(c.url.searchParams.get('seccion') || undefined)));
  r.get(`${B}/sitios/:id`, `tenant:${MOD}`, async (c) => json(await sitioCompleto(c, idOf(c))));
  r.get(`${B}/sitios/:id/detalle`, `tenant:${MOD}`, async (c) => {
    const s = await sitioCompleto(c, idOf(c));
    const versiones = await all(c.env, 'SELECT version, nota, created_by, created_at, LENGTH(archivos) bytes FROM sw_versiones WHERE site_id = ? AND business_id = ? ORDER BY version DESC LIMIT 20', s.id, c.businessId);
    return json({ ...s, paginas: s.paginas.map(({ id, slug, title, orden, secciones, seo_title, seo_desc, updated_at, traducciones }) => ({ id, slug, title, orden, secciones: secciones.map((x) => x.tipo), seo_title, seo_desc, updated_at, idiomas: Object.keys(traducciones || {}) })), versiones });
  });
  r.put(`${B}/sitios/:id/diseno`, `tenant:${MOD}`, async (c) => json({ diseno: await cambiarDiseno(c, idOf(c), await readJson(c.req)) }));
  r.put(`${B}/sitios/:id/config`, `tenant:${MOD}`, async (c) => { const id = idOf(c); await cambiarConfig(c, id, await readJson(c.req)); return json({ config: (await sitioCompleto(c, id)).config }); });
  r.get(`${B}/sitios/:id/legal`, `tenant:${MOD}`, async (c) => { const s = await sitioCompleto(c, idOf(c)), l = legalesDe(s); for (const k of Object.keys(LEGALES)) l[k].pagina = s.paginas.some((p) => p.slug === k); return json(l); });
  r.put(`${B}/sitios/:id/paginas/:slug`, `tenant:${MOD}`, async (c) => json(await guardarPagina(c, idOf(c), c.params.slug, await readJson(c.req))));
  r.delete(`${B}/sitios/:id/paginas/:slug`, `manager:${MOD}`, async (c) => json(await borrarPagina(c, idOf(c), c.params.slug)));
  r.get(`${B}/sitios/:id/vista`, `tenant:${MOD}`, async (c) => {
    const s = await api.get(c, 'sitios', idOf(c));
    const modo = c.url.searchParams.get('modo') || '';   // dentro de la pantalla (ver, editar, calor) los enlaces no salen de la página; en «Abrir aparte» sí
    const quieta = (h) => (['ver', 'editar', 'calor'].includes(modo) ? String(h).replace(/<head[^>]*>/i, (x) => `${x}<script>${SIN_SALIR}</script>`) : h);
    const v = await vistaPanel(c, s, quieta(await vista(c, idOf(c), c.url.searchParams.get('pagina'), modo, c.url.searchParams.get('idioma') || '')), B);
    return new Response(v.html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...v.headers } });
  });
  r.get(`${B}/sitios/:id/imagenes`, `tenant:${MOD}`, async (c) => json({ rows: await listarImagenes(c, idOf(c)) }));
  r.put(`${B}/sitios/:id/imagenes/:nombre`, `tenant:${MOD}`, async (c) => { const b = await readJson(c.req); return json(await subirImagen(c, idOf(c), c.params.nombre, b.dataUrl, b.alt)); });
  r.delete(`${B}/sitios/:id/imagenes/:nombre`, `manager:${MOD}`, async (c) => json(await borrarImagen(c, idOf(c), c.params.nombre)));
  r.get(`${B}/sitios/:id/img/:nombre`, `tenant:${MOD}`, async (c) => {
    await api.get(c, 'sitios', idOf(c));
    const im = IMAGENES_MARCA[`img/${c.params.nombre}`] ? await imagenMarca(c.env, c.businessId, `img/${c.params.nombre}`) : await one(c.env, 'SELECT mime, data_url FROM sw_imagenes WHERE site_id = ? AND business_id = ? AND nombre = ?', idOf(c), c.businessId, c.params.nombre);
    if (!im) throw new HttpError(404, 'Esa imagen no existe');
    return new Response(aBytes(im.data_url), { headers: { ...cabImg(im.mime), 'cache-control': 'private, max-age=60' } });
  });
  r.get(`${B}/sitios/:id/analitica`, `tenant:${MOD}`, async (c) => json(await analitica(c, idOf(c), c.url.searchParams.get('dias'))));
  r.get(`${B}/sitios/:id/estadisticas`, `tenant:${MOD}`, async (c) => json(await estadisticas(c, idOf(c), c.url.searchParams.get('dias'))));
  r.get(`${B}/sitios/:id/envivo`, `tenant:${MOD}`, async (c) => json(await enVivo(c, idOf(c))));
  r.get(`${B}/sitios/:id/calor`, `tenant:${MOD}`, async (c) => json(await calor(c, idOf(c), c.url.searchParams.get('pagina'), c.url.searchParams.get('equipo') || 'd', c.url.searchParams.get('dias'))));
  r.get(`${B}/sitios/:id/exportar`, `tenant:${MOD}`, async (c) => json({ archivos: await exportar(c, idOf(c)) }));
  r.post(`${B}/sitios/:id/publicar`, `manager:${MOD}`, async (c) => json(await publicar(c, idOf(c), (await readJson(c.req).catch(() => ({}))).nota)));
  r.post(`${B}/sitios/:id/despublicar`, `manager:${MOD}`, async (c) => json(await despublicar(c, idOf(c))));
  r.get(`${B}/summary`, `tenant:${MOD}`, async (c) => {
    const s = await resumen(c);
    return json({ ...s, titulo: 'Sitios web', icono: 'bi-window-stack', valor: `${s.publicados} ${s.publicados === 1 ? 'publicado' : 'publicados'}`, detalle: s.borradores ? `${s.borradores} en borrador` : s.sitios ? 'Todo publicado' : 'Aún no hay sitios' });
  });
}
export { api, analitica };
