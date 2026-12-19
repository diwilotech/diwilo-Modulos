// Convierte un sitio (diseño + configuración + páginas con secciones) en HTML estático.
// Todo texto se escapa; las direcciones se limpian (nada de javascript: ni data:). Misma salida para la vista previa, la exportación y la publicación.
import { CATALOGO as C } from './catalogo.js';
import { marcoDePartes } from './partes.js';
import { tokensCss, fontsUrl, estiloDe } from './diseno.js';
import { ANIMACIONES_CSS, ANIMACIONES_JS, TRATAMIENTOS_CSS } from './recursos.js';
import { textos, idiomasDe, avisosHtml, marcoAvisos, AVISOS_CSS, AVISOS_JS, hayAvisos, seoHead, enlaceIdioma, configEn, paginaEn, ajustarRutas, IDIOMAS } from './extras.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Enlaces: https, http, relativos, #ancla, mailto: y tel:. Imágenes: https o relativas.
export const href = (u) => { const s = String(u ?? '').trim().slice(0, 500); return /^(https?:\/\/|mailto:|tel:|#|\/|\.\/|[a-z0-9_-]+(\.html)?(#.*)?$)/i.test(s) && !/^\s*(javascript|data|vbscript):/i.test(s) ? esc(s) : '#'; };
export const img = (u) => { const s = String(u ?? '').trim().slice(0, 500); return /^(https:\/\/|\/|\.\/|[a-z0-9_./-]+\.(jpe?g|png|webp|avif|gif|svg)$)/i.test(s) && !/^\s*(javascript|data):/i.test(s) ? esc(s) : ''; };
const icono = (i) => (/^bi-[a-z0-9-]+$/.test(i || '') ? i : '');
const MAPAS = /^https:\/\/(www\.google\.com\/maps\/embed|www\.openstreetmap\.org\/export\/embed)/;
const T = (v, n = 400) => (v == null ? '' : String(v).slice(0, n));
const lista = (v, n = 24) => (Array.isArray(v) ? v.slice(0, n).filter((x) => x && typeof x === 'object') : []);
const urlPag = (slug) => (slug === 'inicio' ? 'index.html' : `${slug}.html`);

// ───────── Efectos que el diseño pidió (ids de animaciones) ─────────
export function efectos(d) {
  const a = new Set(d.animaciones || []), REV = ['fade', 'fade-up', 'fade-down', 'fade-left', 'fade-right', 'zoom-in', 'zoom-out', 'blur-in', 'flip-x', 'rotate-in', 'elastic', 'mask-right', 'mask-up', 'mask-circle'];
  return { rev: REV.find((x) => a.has(x)) || '', stagger: a.has('stagger'), count: a.has('count'), marquee: a.has('marquee'), kb: a.has('kenburns'), progress: a.has('progress'), shrink: a.has('shrink'), words: a.has('words'),
    tilt: a.has('tilt'), parallax: a.has('parallax'), card: a.has('glow') ? 'hv-glow' : a.has('lift') ? 'hv-lift' : '', link: a.has('arrow') ? 'hv-arrow' : '', under: a.has('underline'),
    btn: a.has('fill') ? 'hv-fill' : a.has('shimmer') ? 'hv-shine' : a.has('pulse') ? 'an-pulse' : '', magnet: a.has('magnet'), imgHover: a.has('zoom-hover') ? 'hv-zoom' : a.has('color-hover') ? 'hv-color hv-zoom' : '', gradBg: a.has('gradient-bg'), spin: a.has('spin'), usaJs: true };
}
const an = (fx, i = 0) => (fx.rev ? ` data-an="${fx.rev}"${i ? ` data-an-d="${(i * 0.1).toFixed(1)}"` : ''}` : '');
const grid = (fx, cls, items, f) => `<div class="${cls}"${fx.stagger ? ` data-an-stagger="${fx.rev || 'fade-up'}"` : ''}>${items.map((x, i) => f(x, i)).join('')}</div>`;
const btn = (fx, b, tipo = '') => (b && b.texto ? `<a class="btn ${tipo} ${fx.btn} ${fx.magnet ? '' : ''}"${fx.magnet ? ' data-magnet' : ''} href="${href(b.href)}"><span style="position:relative">${esc(T(b.texto, 60))}</span></a>` : '');
const head = (fx, titulo, intro) => (titulo ? `<header class="sec-h"${an(fx)}><h2>${esc(T(titulo, 120))}</h2>${intro ? `<p>${esc(T(intro, 400))}</p>` : ''}</header>` : '');
const sec = (id, cls, inner) => `<section class="sec ${cls}" id="${id}"><div class="wrap">${inner}</div></section>`;
const ic = (i) => (icono(i) ? `<i class="bi ${icono(i)} ico" aria-hidden="true"></i>` : '');
// Texto alternativo de la biblioteca de medios (img/<nombre> → alt); se fija al empezar cada página (render síncrono)
let ALTS = {};
const altDe = (src, alt = '') => ALTS[String(src || '').trim()] || alt || '';
const foto = (fx, src, alt, cls = '') => (img(src) ? `<figure class="foto ${fx.imgHover} ${cls}"><img class="z" src="${img(src)}" alt="${esc(T(altDe(src, alt), 140))}" loading="lazy"></figure>` : '');

// ───────── Secciones ─────────
export const SECCIONES = {
  hero(dt, { d, fx, sitio }) {
    const h = C.heroes.find((x) => x.id === d.portada) || C.heroes[0];
    const b = dt.boton || {};
    let html = h.html.replace(/\{\{k\}\}/g, esc(T(dt.kicker, 80))).replace(/\{\{t\}\}/g, esc(T(dt.titulo || sitio.name, 140))).replace(/\{\{p\}\}/g, esc(T(dt.texto, 360))).replace(/\{\{b\}\}/g, esc(T(b.texto, 40)));
    if (!b.texto) html = html.replace(/<a class="hx-btn">[^<]*<\/a>/g, '');
    else html = html.replace(/<a class="hx-btn">/g, `<a class="hx-btn" href="${href(b.href)}">`);
    if (!dt.kicker) html = html.replace(/<span class="hx-k"[^>]*><\/span>/g, '');
    if (!dt.texto) html = html.replace(/<p><\/p>/g, '');
    const src = img(dt.imagen);
    if (src) html = html.replace('<section class="hx ', `<section style="--img:url('${src}')" class="hx `);
    const v = dt.video && /^https:\/\//.test(dt.video) ? esc(dt.video) : '';
    if (v) html = html.replace('<div class="hx-img"></div>', `<video class="hx-img" src="${v}"${src ? ` poster="${src}"` : ''} autoplay muted loop playsinline></video>`);
    if (fx.kb && !/hx-kb/.test(html)) html = html.replace(/class="hx-img"/, 'class="hx-img an-kenburns"');
    if (fx.words) html = html.replace('<h1 class="hx-t">', '<h1 class="hx-t" data-words>');
    if (fx.parallax) html = html.replace(/class="hx-img/, 'data-parallax=".12" class="hx-img');
    return html;
  },
  cifras(dt, { fx }) {
    const it = lista(dt.items, 6);
    return sec('cifras', 'cifras', grid(fx, 'cifras-g', it, (x, i) => { const n = Number(String(x.valor).replace(/[^\d.]/g, '')); const num = fx.count && Number.isFinite(n) && String(x.valor).replace(/[^\d.]/g, '') !== '' ? `<b data-count="${n}"${x.sufijo ? ` data-suffix="${esc(T(x.sufijo, 6))}"` : ''}>0</b>` : `<b>${esc(T(x.valor, 20))}${esc(T(x.sufijo, 6))}</b>`; return `<div${an(fx, i)}>${num}<span>${esc(T(x.etiqueta, 60))}</span></div>`; }));
  },
  quienes(dt, { fx }) {
    const val = (dt.valores || []).slice(0, 8);
    return sec('quienes', 'dos', `<div class="dos-g"><div${an(fx)}>${head({ rev: '' }, dt.titulo, '')}<div class="txt">${T(dt.texto, 2500).split(/\n{2,}/).map((p) => `<p>${esc(p)}</p>`).join('')}</div>${val.length ? `<ul class="chips">${val.map((v) => `<li>${esc(T(v, 40))}</li>`).join('')}</ul>` : ''}</div>${foto(fx, dt.imagen, dt.titulo)}</div>`);
  },
  _tarjetas(id, dt, { fx, t }, cols = '') {
    const it = lista(dt.items, 12);
    return sec(id, 'tarjetas', head(fx, dt.titulo, dt.intro) + grid(fx, `grid ${cols}`, it, (x, i) => `<article class="card ${fx.card}"${an(fx, i)}${fx.tilt ? ' data-tilt' : ''}>${ic(x.icono)}${img(x.imagen) ? `<figure class="foto ${fx.imgHover}"><img class="z" src="${img(x.imagen)}" alt="${esc(altDe(x.imagen))}" loading="lazy"></figure>` : ''}<h3>${esc(T(x.titulo, 100))}</h3><p>${esc(T(x.texto, 400))}</p>${x.href ? `<a class="mas ${fx.link}" href="${href(x.href)}">${esc(T(x.enlace, 40) || t.mas)} <span class="arr">→</span></a>` : ''}</article>`));
  },
  programas(dt, o) { return SECCIONES._tarjetas('programas', dt, o); },
  servicios(dt, o) { return SECCIONES._tarjetas('servicios', dt, o); },
  timeline(dt, { fx }) {
    return sec('timeline', 'timeline', head(fx, dt.titulo, dt.intro) + `<ol class="tl">${lista(dt.items, 30).map((x, i) => `<li${an(fx, i)}><b>${esc(T(x.anio, 12))}</b><div><h3>${esc(T(x.titulo, 100))}</h3><p>${esc(T(x.texto, 400))}</p></div></li>`).join('')}</ol>`);
  },
  pasos(dt, { fx }) {
    return sec('pasos', 'pasos', head(fx, dt.titulo, dt.intro) + grid(fx, 'grid', lista(dt.items, 8), (x, i) => `<div class="paso"${an(fx, i)}><span class="n">${i + 1}</span><h3>${esc(T(x.titulo, 100))}</h3><p>${esc(T(x.texto, 300))}</p></div>`));
  },
  galeria(dt, { fx }) {
    return sec('galeria', 'galeria', head(fx, dt.titulo, dt.intro) + grid(fx, 'gal', lista(dt.imagenes, 24).filter((x) => img(x.src)), (x, i) => `<figure class="foto ${fx.imgHover}"${an(fx, i % 4)}><img class="z" src="${img(x.src)}" alt="${esc(T(altDe(x.src, x.alt), 140))}" loading="lazy"></figure>`));
  },
  testimonios(dt, { fx }) {
    return sec('testimonios', 'testimonios', head(fx, dt.titulo, '') + grid(fx, 'grid', lista(dt.items, 9), (x, i) => `<figure class="card cita ${fx.card}"${an(fx, i)}><blockquote>${esc(T(x.texto, 500))}</blockquote><figcaption>${img(x.foto) ? `<img src="${img(x.foto)}" alt="" loading="lazy">` : ''}<span><b>${esc(T(x.nombre, 80))}</b>${x.cargo ? `<small>${esc(T(x.cargo, 80))}</small>` : ''}</span></figcaption></figure>`));
  },
  casos(dt, o) { return SECCIONES._tarjetas('casos', { ...dt, items: lista(dt.items, 9).map((x) => ({ ...x, texto: [x.texto, x.resultado].filter(Boolean).join(' · ') })) }, o); },
  equipo(dt, { fx }) {
    return sec('equipo', 'equipo', head(fx, dt.titulo, dt.intro) + grid(fx, 'grid eq', lista(dt.items, 24), (x, i) => `<div class="persona"${an(fx, i % 4)}>${img(x.foto) ? `<img src="${img(x.foto)}" alt="${esc(T(x.nombre, 80))}" loading="lazy">` : '<span class="avatar"></span>'}<b>${esc(T(x.nombre, 80))}</b><small>${esc(T(x.cargo, 80))}</small></div>`));
  },
  aliados(dt, { fx }) {
    const it = lista(dt.items, 24).map((x) => `<a class="aliado" href="${href(x.href)}">${img(x.logo) ? `<img src="${img(x.logo)}" alt="${esc(T(x.nombre, 60))}" loading="lazy">` : esc(T(x.nombre, 60))}</a>`).join('');
    return sec('aliados', 'aliados', head(fx, dt.titulo, '') + (fx.marquee ? `<div class="mq"><div class="an-marquee">${it}${it}</div></div>` : `<div class="aliados-g">${it}</div>`));
  },
  noticias(dt, { fx, t }) {
    return sec('noticias', 'noticias', head(fx, dt.titulo, dt.intro) + grid(fx, 'grid', lista(dt.items, 9), (x, i) => `<article class="card ${fx.card}"${an(fx, i)}>${img(x.imagen) ? `<figure class="foto ${fx.imgHover}"><img class="z" src="${img(x.imagen)}" alt="" loading="lazy"></figure>` : ''}${x.fecha ? `<small>${esc(T(x.fecha, 30))}</small>` : ''}<h3>${esc(T(x.titulo, 140))}</h3><p>${esc(T(x.resumen, 300))}</p>${x.href ? `<a class="mas ${fx.link}" href="${href(x.href)}">${esc(t.leer)} <span class="arr">→</span></a>` : ''}</article>`));
  },
  eventos(dt, { fx, t }) {
    return sec('eventos', 'eventos', head(fx, dt.titulo, dt.intro) + `<ul class="ev">${lista(dt.items, 12).map((x, i) => `<li${an(fx, i)}><time>${esc(T(x.fecha, 30))}</time><div><b>${esc(T(x.titulo, 120))}</b>${x.lugar ? `<small>${esc(T(x.lugar, 100))}</small>` : ''}</div>${x.href ? `<a class="mas" href="${href(x.href)}">${esc(t.detalles)}</a>` : ''}</li>`).join('')}</ul>`);
  },
  buscador(dt, { fx, t }) {
    return sec('buscador', 'buscador', head(fx, dt.titulo, dt.intro) + `<form class="busca" role="search" action="${dt.accion && /^https:\/\//.test(dt.accion) ? esc(dt.accion) : '#'}" method="get"><input type="search" name="q" placeholder="${esc(T(dt.placeholder, 80) || t.buscar)}" aria-label="${esc(t.buscar)}"><button class="btn" type="submit">${esc(t.buscar)}</button></form>${grid(fx, 'accesos', lista(dt.accesos, 8), (x, i) => `<a class="acceso ${fx.card}" href="${href(x.href)}"${an(fx, i)}>${ic(x.icono)}${esc(T(x.titulo, 60))}</a>`)}`);
  },
  transparencia(dt, { fx }) {
    return sec('transparencia', 'transparencia', head(fx, dt.titulo, dt.intro) + `<ul class="docs">${lista(dt.items, 40).map((x, i) => `<li${an(fx, i % 5)}><i class="bi bi-file-earmark-text ico" aria-hidden="true"></i><a href="${href(x.href)}">${esc(T(x.titulo, 140))}</a>${x.anio ? `<small>${esc(T(x.anio, 12))}</small>` : ''}</li>`).join('')}</ul>`);
  },
  precios(dt, { fx, t }) {
    return sec('precios', 'precios', head(fx, dt.titulo, dt.intro) + grid(fx, 'grid', lista(dt.planes, 4), (x, i) => `<div class="card plan ${x.destacado ? 'dest' : ''} ${fx.card}"${an(fx, i)}><h3>${esc(T(x.nombre, 60))}</h3><p class="precio"><b>${esc(T(x.precio, 30))}</b>${x.periodo ? `<small>/${esc(T(x.periodo, 20))}</small>` : ''}</p><ul>${(x.items || []).slice(0, 12).map((t) => `<li>${esc(T(t, 100))}</li>`).join('')}</ul>${btn(fx, { texto: x.boton || t.elegir, href: x.href }, x.destacado ? '' : 'alt')}</div>`));
  },
  faq(dt, { fx }) {
    return sec('faq', 'faq', head(fx, dt.titulo, '') + `<div class="acordeon">${lista(dt.items, 16).map((x, i) => `<details${an(fx, i % 4)}><summary>${esc(T(x.pregunta, 200))}</summary><p>${esc(T(x.respuesta, 1200))}</p></details>`).join('')}</div>`);
  },
  donar(dt, { fx }) {
    return `<section class="sec donar" id="donar"><div class="wrap"><div class="donar-c"${an(fx)}><div><h2>${esc(T(dt.titulo, 120))}</h2><p>${esc(T(dt.texto, 400))}</p></div>${btn(fx, dt.boton, 'inv')}</div></div></section>`;
  },
  mapa(dt, { fx, t }) {
    const e = dt.embed && MAPAS.test(dt.embed) ? esc(dt.embed) : '';
    return sec('mapa', 'dos', `<div class="dos-g"><div${an(fx)}>${head({ rev: '' }, dt.titulo || t.llegar, '')}${dt.direccion ? `<p><b>${esc(t.direccion)}:</b> ${esc(T(dt.direccion, 200))}</p>` : ''}${dt.horario ? `<p><b>${esc(t.horario)}:</b> ${esc(T(dt.horario, 200))}</p>` : ''}</div>${e ? `<iframe class="mapa" src="${e}" title="Mapa" loading="lazy" referrerpolicy="no-referrer"></iframe>` : ''}</div>`);
  },
  contacto(dt, { fx, config, t, pagina, archivo }) {
    const k = { ...(config.contacto || {}), ...dt }, wa = String(k.whatsapp || '').replace(/\D/g, '').slice(0, 15);
    // Formulario: el del sitio (llega a «_f» → lead en Marketing) salvo que se apague o se dé una URL externa (accion)
    const externo = k.accion && /^https:\/\//.test(k.accion) ? esc(k.accion) : '', propio = !externo && config.formulario?.activo !== false && dt.formulario !== false;
    const form = externo || propio ? `<form class="form" action="${externo || '_f'}" method="post">${propio ? `<input type="hidden" name="pagina" value="${esc(archivo || urlPag(pagina?.slug || 'inicio'))}"><input class="hp" name="web" tabindex="-1" autocomplete="off" aria-hidden="true">` : ''}
<label>${esc(t.nombre)}<input name="nombre" required maxlength="120" autocomplete="name"></label><label>${esc(t.correo)}<input type="email" name="correo" required maxlength="254" autocomplete="email"></label>${propio ? `<label>${esc(t.telefono)}<input type="tel" name="telefono" maxlength="40" autocomplete="tel"></label>` : ''}<label>${esc(t.mensaje)}<textarea name="mensaje" rows="4" required maxlength="3000"></textarea></label>${propio ? `<label class="chk"><input type="checkbox" name="acepto" value="1" required> <span>${esc(t.acepto)} <a href="${config.politica_url ? href(config.politica_url) : config.marco?.head ? '__BASE__privacidad' : 'privacidad.html'}" target="_blank" rel="noopener">${esc(t.politica)}</a></span></label>` : ''}<button class="btn" type="submit">${esc(t.enviar)}</button></form>` : '';
    const via = [k.correo ? `<a class="btn alt" href="mailto:${esc(T(k.correo, 120))}">${esc(t.escribir)}</a>` : '', wa ? `<a class="btn" href="https://wa.me/${wa}">WhatsApp</a>` : '', k.telefono ? `<a class="btn line" href="tel:${esc(String(k.telefono).replace(/[^\d+]/g, '').slice(0, 20))}">${esc(T(k.telefono, 30))}</a>` : ''].join('');
    return sec('contacto', 'dos', `<div class="dos-g"><div${an(fx)}>${head({ rev: '' }, dt.titulo || t.contacto, '')}<p>${esc(T(dt.texto, 400))}</p>${k.direccion ? `<p><b>${esc(T(k.direccion, 200))}</b></p>` : ''}<div class="vias">${via}</div></div>${form}</div>`);
  },
};
// HTML propio: solo lo puede guardar la organización de Diwilo (api.js → seccionesOk); para sitios hechos a mano como diwilo.com
SECCIONES.html = (dt) => String(dt.html ?? '').slice(0, 60000);
SECCIONES.contenedor = (dt) => String(dt.html ?? '');   // sitio por partes (partes.js): HTML ya limpio al guardar
const GLOBALES = ['footer'];

// ───────── Estructura común ─────────
const menuDe = (sitio, paginas, config) => {
  const m = lista(config.menu, 8);
  const out = m.length ? m.map((x) => ({ texto: T(x.texto, 40), href: href(x.href) })) : paginas.filter((p) => p.slug !== 'inicio' || paginas.length > 1).slice(0, 7).map((p) => ({ texto: p.title, href: urlPag(p.slug) }));
  if (config.blog?.activo && !out.some((x) => /^\/?blog\/?$/.test(x.href))) out.push({ texto: T(config.blog.titulo, 40) || 'Blog', href: 'blog' });
  return out;
};
function cabecera(sitio, paginas, config, fx, actual, { t = textos('es'), idioma, archivo } = {}) {
  const m = menuDe(sitio, paginas, config), logo = img(config.logo), I = idiomasDe(config), lang = idioma || I.principal;
  const idi = I.otros.length ? `<span class="idi" aria-label="${esc(t.idioma)}">${[I.principal, ...I.otros].map((l) => (l === lang ? `<b lang="${l}">${l.toUpperCase()}</b>` : `<a lang="${l}" hreflang="${l}" href="${enlaceIdioma(lang, l, I.principal, archivo || urlPag(actual))}" title="${esc(IDIOMAS[l])}">${l.toUpperCase()}</a>`)).join('')}</span>` : '';
  return `<header class="hdr"${fx.shrink ? ' data-shrink' : ''}><div class="wrap hdr-i"><a class="logo" href="index.html">${logo ? `<img src="${logo}" alt="${esc(sitio.name)}">` : ''}<span>${esc(sitio.name)}</span></a><input type="checkbox" id="mn" class="mn-t" aria-label="${esc(t.menu)}"><label for="mn" class="burger" aria-hidden="true"><i></i></label><nav class="nav">${m.map((x) => `<a class="${fx.under ? 'hv-underline' : ''}${x.href === urlPag(actual) ? ' act' : ''}" href="${x.href}">${esc(x.texto)}</a>`).join('')}${config.cta?.texto ? `<a class="btn" href="${href(config.cta.href)}">${esc(T(config.cta.texto, 30))}</a>` : ''}${idi}</nav></div></header>`;
}
function pie(sitio, paginas, config, t = textos('es')) {
  const f = config.footer || {}, redes = lista(f.redes, 8).filter((x) => /^https:\/\//.test(x.href || ''));
  return `<footer class="ftr"><div class="wrap ftr-g"><div><b class="logo-t">${esc(sitio.name)}</b>${f.texto ? `<p>${esc(T(f.texto, 300))}</p>` : sitio.frase ? `<p>${esc(sitio.frase)}</p>` : ''}</div><nav aria-label="${esc(t.paginas)}">${paginas.slice(0, 8).map((p) => `<a href="${urlPag(p.slug)}">${esc(p.title)}</a>`).join('')}</nav><nav aria-label="${esc(t.redes)}">${redes.map((x) => `<a href="${esc(x.href)}" rel="noopener">${esc(T(x.nombre, 30))}</a>`).join('')}</nav></div><div class="wrap ftr-l"><small>${esc(T(f.legal, 300) || `© ${new Date().getFullYear()} ${sitio.name}`)}</small>${config.politica_url ? `<small><a href="${href(config.politica_url)}">${esc(t.politica)}</a></small>` : ''}</div></footer>`;
}

const PAGINA_CSS = `*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--fb);line-height:1.65;font-size:17px;-webkit-font-smoothing:antialiased}
img{max-width:100%;display:block}a{color:var(--p)}h1,h2,h3{font-family:var(--fh);font-weight:var(--hw);text-transform:var(--ht);line-height:1.1;letter-spacing:-.015em;margin:0 0 .5em}h2{font-size:clamp(28px,4vw,44px)}h3{font-size:1.2rem}p{margin:0 0 1em}
.wrap{max-width:1180px;margin:0 auto;padding:0 clamp(18px,4vw,40px)}.sec{padding:var(--sp) 0}.sec-h{max-width:680px;margin-bottom:clamp(24px,4vw,48px)}.sec-h p{color:var(--muted);font-size:1.1rem}
.hdr{position:sticky;top:0;z-index:100;background:color-mix(in srgb,var(--bg) 94%,transparent);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-bottom:var(--bw) solid color-mix(in srgb,var(--ink) 12%,transparent);padding:14px 0}.hdr-i{display:flex;align-items:center;gap:20px}
.logo{display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--ink);font-family:var(--fh);font-weight:var(--hw);text-transform:var(--ht);font-size:1.25rem}.logo img{height:40px;width:auto}
.nav{display:flex;align-items:center;gap:22px;margin-left:auto}.nav a:not(.btn){color:var(--ink);text-decoration:none;font-weight:600;font-size:.95rem}.nav a.act{color:var(--p)}
.mn-t,.burger{display:none}.btn{display:inline-block;padding:.8em 1.5em;border-radius:var(--r-btn);background:var(--s);color:var(--on-s);font-weight:700;text-decoration:none;border:var(--bw) solid transparent;cursor:pointer;font:inherit;font-weight:700}.btn.alt{background:var(--p);color:var(--on-p)}.btn.line{background:transparent;color:var(--p);border-color:var(--p)}.btn.inv{background:var(--bg);color:var(--p)}
.grid{display:grid;gap:24px;grid-template-columns:repeat(auto-fit,minmax(250px,1fr))}.card{background:var(--surface);border:var(--bw) solid color-mix(in srgb,var(--ink) 14%,transparent);border-radius:var(--r);box-shadow:var(--sombra);padding:28px;overflow:hidden}.card .foto{margin:-28px -28px 18px}.card small{color:var(--muted)}
.ico{font-size:1.8rem;color:var(--p);display:block;margin-bottom:12px}.mas{font-weight:700;text-decoration:none;display:inline-block;margin-top:.4em}.foto{margin:0;overflow:hidden;border-radius:var(--r)}.foto img{width:100%;height:100%;object-fit:cover}
.cifras{background:var(--p);color:var(--on-p);padding:calc(var(--sp)*.6) 0}.cifras-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:28px;text-align:center}.cifras b{display:block;font:var(--hw) clamp(36px,5vw,60px)/1 var(--fh)}.cifras span{opacity:.9;font-weight:600}
.dos-g{display:grid;grid-template-columns:1fr 1fr;gap:clamp(24px,5vw,64px);align-items:center}.chips{display:flex;flex-wrap:wrap;gap:8px;padding:0;list-style:none}.chips li{background:var(--surface);border-radius:99px;padding:6px 16px;font-weight:600}
.tl{list-style:none;margin:0;padding:0 0 0 20px;border-left:3px solid var(--s)}.tl li{display:grid;grid-template-columns:84px 1fr;gap:16px;padding:0 0 28px}.tl b{font:var(--hw) 1.5rem/1.2 var(--fh);color:var(--p)}
.paso .n{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--p);color:var(--on-p);font-weight:800;margin-bottom:12px}
.gal{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}.gal .foto{aspect-ratio:4/3}
.cita blockquote{margin:0 0 16px;font-size:1.1rem}.cita figcaption{display:flex;align-items:center;gap:12px}.cita img{width:48px;height:48px;border-radius:50%;object-fit:cover}.cita small{display:block}
.eq{grid-template-columns:repeat(auto-fill,minmax(190px,1fr))}.persona{text-align:center}.persona img,.avatar{width:140px;height:140px;border-radius:50%;object-fit:cover;margin:0 auto 12px;background:var(--surface);display:block}.persona b{display:block}.persona small{color:var(--muted)}
.mq{overflow:hidden}.an-marquee{gap:40px;align-items:center}.aliados-g{display:flex;flex-wrap:wrap;gap:28px;align-items:center}.aliado{color:var(--muted);font-weight:700;text-decoration:none;white-space:nowrap}.aliado img{height:48px;width:auto;filter:grayscale(1);opacity:.75}
.ev,.docs{list-style:none;margin:0;padding:0;display:grid;gap:12px}.ev li{display:grid;grid-template-columns:130px 1fr auto;gap:16px;align-items:center;padding:16px 20px;background:var(--surface);border-radius:var(--r)}.ev time{font-weight:800;color:var(--p)}.ev small{display:block;color:var(--muted)}.docs li{display:flex;gap:12px;align-items:center;padding:12px 0;border-bottom:1px solid color-mix(in srgb,var(--ink) 12%,transparent)}.docs .ico{margin:0}.docs small{margin-left:auto;color:var(--muted)}
.busca{display:flex;gap:12px;max-width:720px;margin-bottom:24px}.busca input{flex:1;padding:14px 18px;border:var(--bw) solid color-mix(in srgb,var(--ink) 25%,transparent);border-radius:var(--r-btn);font:inherit;background:var(--bg);color:var(--ink)}.accesos{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px}.acceso{display:flex;align-items:center;gap:12px;padding:18px;background:var(--surface);border-radius:var(--r);text-decoration:none;color:var(--ink);font-weight:700}.acceso .ico{margin:0}
.plan.dest{border-color:var(--p);border-width:2px}.precio b{font:var(--hw) 2.4rem/1 var(--fh)}.plan ul{padding-left:18px}
.acordeon{max-width:820px}details{border-bottom:1px solid color-mix(in srgb,var(--ink) 15%,transparent);padding:16px 0}summary{cursor:pointer;font-weight:700;font-size:1.1rem}details p{margin:10px 0 0;color:var(--muted)}
.donar{background:var(--p);color:var(--on-p)}.donar-c{display:flex;gap:32px;justify-content:space-between;align-items:center;flex-wrap:wrap}.donar h2{color:var(--on-p)}.donar p{margin:0;opacity:.92;max-width:56ch}
.mapa{width:100%;height:360px;border:0;border-radius:var(--r)}.vias{display:flex;flex-wrap:wrap;gap:10px}.form{display:grid;gap:14px}.form label{display:grid;gap:6px;font-weight:600}.form input,.form textarea{padding:12px 14px;border:var(--bw) solid color-mix(in srgb,var(--ink) 25%,transparent);border-radius:var(--r);font:inherit;background:var(--bg);color:var(--ink)}
.ftr{background:var(--ink);color:var(--bg);padding:56px 0 24px;margin-top:0}.ftr a{color:inherit;opacity:.85;text-decoration:none;display:block;margin-bottom:6px}.ftr-g{display:grid;grid-template-columns:2fr 1fr 1fr;gap:32px}.logo-t{font:var(--hw) 1.3rem var(--fh)}.ftr-l{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-top:32px;padding-top:20px;border-top:1px solid color-mix(in srgb,var(--bg) 22%,transparent);opacity:.8}
.hx{--hx-h:clamp(420px,62vh,640px)}.hx-interior{--hx-h:260px}
@media(max-width:860px){.dos-g,.ftr-g{grid-template-columns:1fr}.ev li{grid-template-columns:1fr}.burger{display:block;margin-left:auto;cursor:pointer;padding:10px}.burger i,.burger i::before,.burger i::after{display:block;width:24px;height:3px;background:var(--ink);border-radius:2px;position:relative;content:""}.burger i::before{position:absolute;top:-8px}.burger i::after{position:absolute;top:8px}.nav{display:none;position:absolute;top:100%;left:0;right:0;flex-direction:column;align-items:flex-start;background:var(--bg);padding:20px clamp(18px,4vw,40px);gap:14px;margin:0;border-bottom:var(--bw) solid color-mix(in srgb,var(--ink) 12%,transparent)}.mn-t:checked~.nav{display:flex}.tl li{grid-template-columns:1fr}}
body.tx-grain::before,body.tx-grid::before,body.tx-dots::before,body.tx-mesh::before,body.tx-lines::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none}
body.tx-grain::before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E");opacity:.22;mix-blend-mode:multiply}
body.tx-grid::before{background:linear-gradient(to right,color-mix(in srgb,var(--ink) 8%,transparent) 1px,transparent 1px) 0 0/72px 72px,linear-gradient(to bottom,color-mix(in srgb,var(--ink) 8%,transparent) 1px,transparent 1px) 0 0/72px 72px}
body.tx-dots::before{background:radial-gradient(color-mix(in srgb,var(--ink) 16%,transparent) 1.2px,transparent 1.7px) 0 0/18px 18px}
body.tx-mesh::before{background:radial-gradient(40% 40% at 10% 6%,color-mix(in srgb,var(--p) 28%,transparent),transparent),radial-gradient(40% 40% at 92% 26%,color-mix(in srgb,var(--s) 26%,transparent),transparent),radial-gradient(50% 40% at 50% 100%,color-mix(in srgb,var(--p) 18%,transparent),transparent)}
body.tx-lines::before{background:repeating-linear-gradient(45deg,transparent 0 11px,color-mix(in srgb,var(--ink) 5%,transparent) 11px 12px)}
body.al-c .sec-h{margin-inline:auto;text-align:center}
.hp{position:absolute!important;left:-9999px;width:1px;height:1px;opacity:0}.form .chk{display:flex;gap:8px;align-items:flex-start;font-weight:400;font-size:.92rem}.form .chk input{margin-top:5px}
.idi{display:flex;gap:8px;align-items:center;font-size:.82rem;letter-spacing:.04em}.idi a{color:var(--muted)!important;font-weight:700}.idi b{color:var(--p)}`;

export const siteCss = (d) => `${tokensCss(d)}\n${PAGINA_CSS}`;

// ───────── Una página completa ─────────
// opciones.inline: pone el CSS/JS dentro (vista previa y publicación); si no, enlaza css/ y js/ (exportación)
export function renderPagina(sitio, pagina, paginas, { inline = true, modo = '', analitica = false, idioma = '' } = {}) {
  const d = sitio.diseno, config = sitio.config || {}, fx = efectos(d), e = estiloDe(d), I = idiomasDe(config), lang = idioma || I.principal, t = textos(lang);
  const archivo = urlPag(pagina.slug), o = { d, fx, sitio, config, pagina, t, archivo: lang === I.principal ? archivo : `${lang}/${archivo}` };
  ALTS = sitio.alts || {};
  const secciones = lista(pagina.secciones, 30);
  // Avisos (barra, ventana, WhatsApp, cookies): no en el modo editar/calor de la pantalla, para no tapar lo que se edita
  const avisos = !modo && hayAvisos(config) ? avisosHtml(config, { t, pagina: pagina.slug, marco: !!config.marco?.head }) : '';
  if (config.marco?.head) {
    const cuerpo = secciones.map((s, i) => { const h = SECCIONES[s.tipo] && !GLOBALES.includes(s.tipo) ? SECCIONES[s.tipo](s.datos || {}, o) : ''; return modo ? `<div data-sec="${i}">${h}</div>` : h; }).join('\n');
    const cls = config.marco.clases?.[pagina.slug];
    if (config.partes && modo) sitio = { ...sitio, config: { ...config, marco: marcoDePartes(config.partes, { modo, lang }) } };
    return renderMarco(sitio, { titulo: pagina.seo_title || pagina.title, desc: pagina.seo_desc || sitio.frase || '', ruta: rutaLimpia(pagina.slug), headExtra: avisos ? `<style>${AVISOS_CSS}</style>` : '',
      cuerpo: `<main id="main"${cls ? ` class="${esc(cls)}"` : ''}>\n${cuerpo}\n</main>`, extra: (analitica ? '<script src="__BASE__js/analitica.js" data-base="__BASE__" defer></script>' : '') + (modo ? `<script>${EDITOR_JS(modo)}</script>` : '') + marcoAvisos(config) + (avisos ? `${avisos}\n<script>${AVISOS_JS}</script>` : '') });
  }
  const usaIconos = /bi-[a-z]/.test(JSON.stringify(secciones));
  // Con modo (editar/calor) cada sección lleva su número para que la pantalla sepa cuál se tocó; el índice es el de la lista guardada
  const cuerpo = secciones.map((s, i) => { const h = SECCIONES[s.tipo] && !GLOBALES.includes(s.tipo) ? SECCIONES[s.tipo](s.datos || {}, o) : ''; return !modo ? h : /^\s*<section/.test(h) ? h.replace(/^\s*<section/, `<section data-sec="${i}"`) : `<div data-sec="${i}">${h}</div>`; }).join('\n');
  const titulo = pagina.seo_title || (pagina.slug === 'inicio' ? sitio.name : `${pagina.title} · ${sitio.name}`), desc = pagina.seo_desc || sitio.frase || '';
  const css = inline ? `<style>${siteCss(d)}\n${ANIMACIONES_CSS}\n${TRATAMIENTOS_CSS}${avisos ? `\n${AVISOS_CSS}` : ''}</style>` : `<link rel="stylesheet" href="css/sitio.css"><link rel="stylesheet" href="css/animaciones.css"><link rel="stylesheet" href="css/tratamientos.css">${avisos ? '<link rel="stylesheet" href="css/avisos.css">' : ''}`;
  const js = (inline ? `<script>${ANIMACIONES_JS}</script>` : '<script src="js/animaciones.js" defer></script>') + (avisos ? (inline ? `<script>${AVISOS_JS}</script>` : '<script src="js/avisos.js" defer></script>') : '') + (analitica ? '<script src="js/analitica.js" defer></script>' : '') + (modo ? `<script>${EDITOR_JS(modo)}</script>` : '');
  return `<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(T(titulo, 120))}</title>${desc ? `<meta name="description" content="${esc(T(desc, 200))}">` : ''}<meta name="theme-color" content="${d.colores.p}">
${seoHead(sitio, pagina, { idioma: lang, titulo, desc, archivo })}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="${fontsUrl(d)}">${usaIconos || config.menu ? '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">' : ''}
${css}</head>
<body class="tx-${e.tx}${e.al === 'center' ? ' al-c' : ''}">${fx.progress ? '<div class="an-progress"></div>' : ''}${avisos ? `\n${avisos}` : ''}
${cabecera(sitio, paginas, config, fx, pagina.slug, { t, idioma: lang, archivo })}
<main>
${cuerpo}
</main>
${pie(sitio, paginas, config, t)}
${js}</body></html>`;
}

// Página en otro idioma (vista previa y publicación): config y textos traducidos; lo que falte queda en el idioma principal
export function renderTraducida(sitio, pagina, paginas, idioma, opciones = {}) {
  const sl = { ...sitio, frase: sitio.config?.traducciones?.[idioma]?.frase || sitio.frase, config: configEn(sitio.config || {}, idioma) };
  const pl = paginas.map((p) => paginaEn(p, idioma));
  return renderPagina(sl, pl.find((p) => p.slug === pagina.slug) || paginaEn(pagina, idioma), pl, { ...opciones, idioma });
}

// ───────── Marco propio (sitios hechos a mano, como diwilo.com) ─────────
// config.marco = { head, cabecera, pie, clases? }: head con __TITLE__, __DESC__, __ROUTE__, __OGIMG__, __OGTYPE__ y __HEADEXTRA__; rutas limpias (/servicios).
export const rutaLimpia = (slug) => (slug === 'inicio' ? '/' : `/${slug}`);
export function renderMarco(sitio, { titulo, desc = '', ruta = '/', cuerpo = '', headExtra = '', ogImg = '', ogType = 'website', extra = '' }) {
  const m = sitio.config.marco, dom = sitio.dominio ? `https://${sitio.dominio}` : '';
  const head = String(m.head).replaceAll('__TITLE__', esc(T(titulo, 140))).replaceAll('__DESC__', esc(T(desc, 300))).replaceAll('__ROUTE__', ruta.replace(/^\//, ''))
    .replace('__OGIMG__', ogImg ? `${dom}${ogImg}` : `${dom}/assets/img/og.png`).replace('__OGTYPE__', ogType).replace('__HEADEXTRA__', headExtra).replace('href="/.md"', 'href="/index.md"');
  const sec = ruta === '/' ? '/' : `/${ruta.split('/')[1]}`;
  let cab = String(m.cabecera || '').replace(/ aria-current="page"/g, '').replace(`class="nav__link" href="${sec}"`, `class="nav__link" href="${sec}" aria-current="page"`);
  // Sitio por partes: el enlace del menú a la página actual (href="__BASE__<página>") queda marcado
  if (sitio.config.partes) { const pg = /(^|\/)blog(\/|$)/.test(ruta) ? 'blog' : sec.slice(1); cab = cab.replaceAll(`href="__BASE__${pg}"`, `href="__BASE__${pg}" aria-current="page"`); }
  const pie = String(m.pie || '');
  return head + cab + cuerpo + (extra ? pie.replace('</body>', `${extra}\n</body>`) : pie);
}

export function archivosDe(sitio, paginas, { analitica = false } = {}) {
  const config = sitio.config || {}, avisos = hayAvisos(config);
  if (config.marco?.head) {
    const out = {};
    for (const p of paginas) out[urlPag(p.slug)] = renderPagina(sitio, p, paginas, { analitica });
    if (analitica) out['js/analitica.js'] = ANALITICA_JS;
    return out;
  }
  const d = sitio.diseno, out = {};
  for (const p of paginas) out[urlPag(p.slug)] = renderPagina(sitio, p, paginas, { inline: false, analitica });
  // Otros idiomas: carpeta por idioma (en/index.html…), con lo común (css, js, img, blog, formulario) un nivel arriba
  for (const l of idiomasDe(config).otros) for (const p of paginas) out[`${l}/${urlPag(p.slug)}`] = ajustarRutas(renderTraducida(sitio, p, paginas, l, { inline: false, analitica }));
  if (analitica) out['js/analitica.js'] = ANALITICA_JS;
  out['css/sitio.css'] = siteCss(d); out['css/animaciones.css'] = ANIMACIONES_CSS; out['css/tratamientos.css'] = TRATAMIENTOS_CSS; out['js/animaciones.js'] = ANIMACIONES_JS;
  if (avisos) { out['css/avisos.css'] = AVISOS_CSS; out['js/avisos.js'] = AVISOS_JS; }
  return out;
}
// Medidor de visitas del sitio PUBLICADO: sin cookies ni datos personales. Envía visita (de dónde llega y campaña), clics (posición, WhatsApp y botones) y hasta dónde bajó a «_e» en la raíz del sitio (data-base).
export const ANALITICA_JS = `(function(){var C=document.currentScript,B=C&&C.getAttribute('data-base')||location.pathname.replace(/[^/]*$/,''),P=location.pathname.indexOf(B)===0?location.pathname.slice(B.length):location.pathname.split('/').pop();P=P.replace(/\\/+$/,'')||'index.html';if(!/\\.html$/.test(P))P+='.html';
var M=innerWidth<700?'m':'d',E=B+'_e',Q=[['v']],mx=0,n=0,t=0,R='',U=[];
try{R=new URL(document.referrer).hostname}catch(x){}if(R===location.hostname)R='';try{var q=new URLSearchParams(location.search);U=['utm_source','utm_medium','utm_campaign'].map(function(k){return(q.get(k)||'').slice(0,60)})}catch(x){}
function dw(){return Math.max(document.documentElement.scrollWidth,innerWidth)}
function env(){if(!Q.length)return;var b=JSON.stringify({p:P,w:M,r:R,u:U,e:Q.splice(0,20)});try{if(!(navigator.sendBeacon&&navigator.sendBeacon(E,b)))fetch(E,{method:'POST',body:b,keepalive:true})}catch(x){}}
addEventListener('click',function(e){if(n++>=40)return;Q.push(['c',Math.round((e.pageX/dw())*1000)/1000,Math.round(e.pageY)]);var a=e.target.closest&&e.target.closest('a,button');
if(a)Q.push([/wa\\.me|whatsapp/i.test(a.getAttribute('href')||'')?'w':'b',(a.getAttribute('aria-label')||a.textContent||'').replace(/\\s+/g,' ').trim().slice(0,60)]);clearTimeout(t);t=setTimeout(env,1200);if(Q.length>=10)env()},true);
addEventListener('scroll',function(){var h=document.documentElement.scrollHeight-innerHeight;if(h>0)mx=Math.max(mx,Math.min(100,Math.round((scrollY/h)*100)))},{passive:true});
function fin(){if(mx)Q.push(['s',0,mx]);mx=0;env()}addEventListener('pagehide',fin);document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')fin()});
setTimeout(env,1500);
var MC=document.modelContext||navigator.modelContext;if(MC&&MC.registerTool){var tx=function(t){return{content:[{type:'text',text:t}]}},W=function(x){try{MC.registerTool(x)}catch(e){}};
W({name:'buscar_en_el_sitio',description:'Busca en las páginas y el blog de este sitio.',inputSchema:{type:'object',properties:{consulta:{type:'string'}},required:['consulta']},execute:function(a){return fetch(B+'.well-known/search?q='+encodeURIComponent(a.consulta)).then(function(r){return r.text()}).then(tx)}});
W({name:'abrir_pagina',description:'Abre una página de este sitio por su dirección corta (por ejemplo: contacto).',inputSchema:{type:'object',properties:{pagina:{type:'string'}},required:['pagina']},execute:function(a){var p=String(a.pagina||'').replace(/[^a-z0-9\\/-]/gi,'').replace(/^\\/+/,'');location.href=B+(p==='inicio'?'':p);return tx('Abriendo '+(p||'inicio'))}})}})();`;

// Script del modo editar/calor (solo en la vista previa dentro de la pantalla del módulo): etiqueta los textos, avisa qué se tocó y aplica colores y fuentes al instante.
const EDITOR_JS = (modo) => `(function(){var MODO=${JSON.stringify(modo)},O=location.origin,K='sw_scroll_'+location.search;
var st=document.createElement('style');st.textContent='[data-sec]{transition:outline-color .15s}'+(MODO==='editar'?'[data-sec]:hover,[data-parte]:hover{outline:2px solid rgba(108,92,231,.45);outline-offset:-2px;cursor:pointer}[data-sec].ed-sel{outline:3px solid #6c5ce7!important;outline-offset:-3px}.ed-pz{outline:2px solid #6c5ce7!important;outline-offset:2px;background:rgba(108,92,231,.08)}[data-ed]:hover{outline:2px dashed #6c5ce7;outline-offset:3px;background:rgba(108,92,231,.1);cursor:text}[data-ed].ed-sel{outline:2px solid #6c5ce7;outline-offset:3px}a{pointer-events:auto}':'');document.head.appendChild(st);
function norm(t){return String(t||'').replace(/\\s+/g,' ').trim()}
function tag(items){var main=document.querySelector('main');if(!main)return;var by={};items.forEach(function(i){var k=i.s+'|'+norm(i.t);(by[k]=by[k]||[]).push(i.p)});
document.querySelectorAll('[data-ed]').forEach(function(e){e.removeAttribute('data-ed')});
document.querySelectorAll('main [data-sec]').forEach(function(sec){var w=document.createTreeWalker(sec,NodeFilter.SHOW_TEXT);var n;while(n=w.nextNode()){var t=norm(n.nodeValue);if(!t)continue;var k=sec.dataset.sec+'|'+t,l=by[k];if(l&&l.length&&n.parentElement&&!n.parentElement.hasAttribute('data-ed')){n.parentElement.setAttribute('data-ed',l.shift())}}})}
function hv(c){c=c.replace('#','');var r=parseInt(c.substr(0,2),16),g=parseInt(c.substr(2,2),16),b=parseInt(c.substr(4,2),16);return (0.299*r+0.587*g+0.114*b)>150?'#10151f':'#ffffff'}
addEventListener('message',function(e){if(e.origin!==O)return;var d=e.data||{};
if(d.t==='mapa'){tag(d.items||[]);if(d.y)scrollTo({top:d.y,behavior:'instant'})}
else if(d.t==='sel'){document.querySelectorAll('.ed-sel').forEach(function(x){x.classList.remove('ed-sel')});var s=document.querySelector('[data-sec="'+d.sec+'"]');if(s){s.classList.add('ed-sel');if(d.ir)s.scrollIntoView({behavior:'smooth',block:'center'})}if(d.ed){var x=document.querySelector('[data-ed="'+d.ed+'"]');if(x)x.classList.add('ed-sel')}}
else if(d.t==='vars'){var r=document.documentElement.style;Object.keys(d.vars||{}).forEach(function(k){r.setProperty(k,d.vars[k])});if(d.vars&&d.vars['--p'])r.setProperty('--on-p',hv(d.vars['--p']));if(d.vars&&d.vars['--s'])r.setProperty('--on-s',hv(d.vars['--s']));
(d.fuentes||[]).forEach(function(f){if(!document.querySelector('link[data-f="'+f+'"]')){var l=document.createElement('link');l.rel='stylesheet';l.dataset.f=f;l.href='https://fonts.googleapis.com/css2?family='+f.replace(/ /g,'+')+':wght@400;600;700;800&display=swap';document.head.appendChild(l)}})}});
if(MODO==='editar')document.addEventListener('click',function(e){var a=e.target.closest('a,button,label');if(a||true){e.preventDefault();e.stopPropagation()}var ed=e.target.closest('[data-ed]'),sec=e.target.closest('[data-sec]'),pt=sec?null:e.target.closest('[data-parte]'),rt=sec||pt;if(rt)parent.postMessage({t:'click',sec:sec?+sec.dataset.sec:null,parte:pt?pt.dataset.parte:null,ed:ed?ed.dataset.ed:null,p:pieza(rt,e.target)},O)},true);
function ruta(r,el){var o=[];while(el&&el!==r){var p=el.parentElement;if(!p)return null;o.unshift([].indexOf.call(p.children,el));el=p}return el===r?o:null}
function txt(el){return [].filter.call(el.childNodes,function(n){return n.nodeType===3}).map(function(n){return n.nodeValue}).join('').replace(/\\s+/g,' ').trim()}
function pieza(r,t){var o={},x=t;document.querySelectorAll('.ed-pz').forEach(function(z){z.classList.remove('ed-pz')});if(t.tagName==='IMG')o.img={r:ruta(r,t),src:t.getAttribute('src')||'',alt:t.getAttribute('alt')||''};
while(x&&x!==r&&!txt(x))x=x.parentElement;if(x&&x!==r)o.tx={r:ruta(r,x),v:txt(x)};var a=t.closest('a');if(a&&r.contains(a)&&a!==r)o.a={r:ruta(r,a),href:a.getAttribute('href')||''};(x&&x!==r?x:t).classList.add('ed-pz');return o}

function alto(){if(MODO!=='calor')return;parent.postMessage({t:'alto',h:Math.max(document.documentElement.scrollHeight,document.body.scrollHeight)},O)}
try{new ResizeObserver(alto).observe(document.documentElement)}catch(x){}addEventListener('load',function(){alto();parent.postMessage({t:'listo'},O);var y=null;try{y=sessionStorage.getItem(K)}catch(x){}if(y&&MODO==='editar')scrollTo(0,+y)});
if(MODO==='editar')addEventListener('scroll',function(){parent.postMessage({t:'baja',y:scrollY},O);try{sessionStorage.setItem(K,scrollY)}catch(x){}},{passive:true})})();`;

export const SECCION_TIPOS = Object.keys(SECCIONES).filter((k) => !k.startsWith('_'));
export { urlPag };
