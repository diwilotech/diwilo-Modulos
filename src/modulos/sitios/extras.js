// Complementos de un sitio (como los plugins típicos de WordPress), todos por configuración del sitio (config.*):
//   idiomas      { principal: 'es', otros: ['en'] } + config.traducciones[en] = { frase, menu, cta, footer, avisos } y sw_paginas.traducciones
//   avisos       barra superior, ventana emergente, botón de WhatsApp y aviso de cookies (activo en todos los sitios salvo que se apague)
//   seo          { indexar, imagen, favicon, google, tipo }: etiquetas para buscadores y redes, datos estructurados, robots.txt y sitemap.xml
//   redirecciones [{ de: '/viejo', a: '/nuevo' | 'https://…', tipo: 301 | 302 }]
//   formulario   { activo, gracias, etiqueta }: el formulario de contacto envía a «_f» → lead en Marketing (formulario.js)
import { flotantesOk, idiomasBotonOk, flotantesHtml, FLOT_CSS } from './partes.js';
import { esc, href, img } from './render.js';
import { HttpError } from '../../lib/http.js';

const T = (v, n = 400) => (v == null ? '' : String(v).trim().slice(0, n));

// ───────── Idiomas ─────────
export const IDIOMAS = { es: 'Español', en: 'English', pt: 'Português', fr: 'Français', it: 'Italiano', de: 'Deutsch' };
const TX = {
  es: { mas: 'Ver más', leer: 'Leer más', detalles: 'Detalles', buscar: 'Buscar', elegir: 'Elegir', llegar: 'Cómo llegar', direccion: 'Dirección', horario: 'Horario', contacto: 'Contacto',
    escribir: 'Escribir un correo', nombre: 'Nombre', correo: 'Correo', telefono: 'Teléfono (opcional)', mensaje: 'Mensaje', enviar: 'Enviar', acepto: 'Acepto la', politica: 'Política de tratamiento de datos',
    menu: 'Abrir menú', paginas: 'Páginas', redes: 'Redes', cerrar: 'Cerrar', aceptar: 'Aceptar', wa: 'Escríbenos por WhatsApp', idioma: 'Idioma',
    cookies: 'Usamos solo lo necesario para que el sitio funcione y para contar visitas sin datos personales. Al seguir navegando lo aceptas.',
    gracias: '¡Gracias! Recibimos tu mensaje y te responderemos pronto.', volver: 'Volver' },
  en: { mas: 'Learn more', leer: 'Read more', detalles: 'Details', buscar: 'Search', elegir: 'Choose', llegar: 'How to get here', direccion: 'Address', horario: 'Hours', contacto: 'Contact',
    escribir: 'Send an email', nombre: 'Name', correo: 'Email', telefono: 'Phone (optional)', mensaje: 'Message', enviar: 'Send', acepto: 'I accept the', politica: 'Privacy policy',
    menu: 'Open menu', paginas: 'Pages', redes: 'Social', cerrar: 'Close', aceptar: 'Accept', wa: 'Chat with us on WhatsApp', idioma: 'Language',
    cookies: 'We only use what is needed for the site to work and to count visits without personal data. By browsing you accept it.',
    gracias: 'Thank you! We received your message and will get back to you soon.', volver: 'Back' },
  pt: { mas: 'Saiba mais', leer: 'Ler mais', detalles: 'Detalhes', buscar: 'Buscar', elegir: 'Escolher', llegar: 'Como chegar', direccion: 'Endereço', horario: 'Horário', contacto: 'Contato',
    escribir: 'Enviar um e-mail', nombre: 'Nome', correo: 'E-mail', telefono: 'Telefone (opcional)', mensaje: 'Mensagem', enviar: 'Enviar', acepto: 'Aceito a', politica: 'Política de privacidade',
    menu: 'Abrir menu', paginas: 'Páginas', redes: 'Redes', cerrar: 'Fechar', aceptar: 'Aceitar', wa: 'Fale conosco no WhatsApp', idioma: 'Idioma',
    cookies: 'Usamos apenas o necessário para o site funcionar e contar visitas sem dados pessoais. Ao continuar, você aceita.',
    gracias: 'Obrigado! Recebemos sua mensagem e responderemos em breve.', volver: 'Voltar' },
  fr: { mas: 'En savoir plus', leer: 'Lire la suite', detalles: 'Détails', buscar: 'Rechercher', elegir: 'Choisir', llegar: 'Comment venir', direccion: 'Adresse', horario: 'Horaires', contacto: 'Contact',
    escribir: 'Envoyer un e-mail', nombre: 'Nom', correo: 'E-mail', telefono: 'Téléphone (facultatif)', mensaje: 'Message', enviar: 'Envoyer', acepto: "J'accepte la", politica: 'Politique de confidentialité',
    menu: 'Ouvrir le menu', paginas: 'Pages', redes: 'Réseaux', cerrar: 'Fermer', aceptar: 'Accepter', wa: 'Écrivez-nous sur WhatsApp', idioma: 'Langue',
    cookies: 'Nous utilisons seulement le nécessaire au fonctionnement du site et pour compter les visites sans données personnelles. En naviguant, vous l’acceptez.',
    gracias: 'Merci ! Nous avons reçu votre message et vous répondrons bientôt.', volver: 'Retour' },
  it: { mas: 'Scopri di più', leer: 'Leggi tutto', detalles: 'Dettagli', buscar: 'Cerca', elegir: 'Scegli', llegar: 'Come arrivare', direccion: 'Indirizzo', horario: 'Orari', contacto: 'Contatti',
    escribir: 'Invia un’e-mail', nombre: 'Nome', correo: 'E-mail', telefono: 'Telefono (facoltativo)', mensaje: 'Messaggio', enviar: 'Invia', acepto: 'Accetto la', politica: 'Informativa sulla privacy',
    menu: 'Apri il menu', paginas: 'Pagine', redes: 'Social', cerrar: 'Chiudi', aceptar: 'Accetta', wa: 'Scrivici su WhatsApp', idioma: 'Lingua',
    cookies: 'Usiamo solo il necessario per far funzionare il sito e contare le visite senza dati personali. Continuando accetti.',
    gracias: 'Grazie! Abbiamo ricevuto il tuo messaggio e ti risponderemo presto.', volver: 'Indietro' },
  de: { mas: 'Mehr erfahren', leer: 'Weiterlesen', detalles: 'Details', buscar: 'Suchen', elegir: 'Auswählen', llegar: 'Anfahrt', direccion: 'Adresse', horario: 'Öffnungszeiten', contacto: 'Kontakt',
    escribir: 'E-Mail schreiben', nombre: 'Name', correo: 'E-Mail', telefono: 'Telefon (optional)', mensaje: 'Nachricht', enviar: 'Senden', acepto: 'Ich akzeptiere die', politica: 'Datenschutzerklärung',
    menu: 'Menü öffnen', paginas: 'Seiten', redes: 'Netzwerke', cerrar: 'Schließen', aceptar: 'Akzeptieren', wa: 'Schreib uns auf WhatsApp', idioma: 'Sprache',
    cookies: 'Wir nutzen nur, was für die Website nötig ist, und zählen Besuche ohne personenbezogene Daten. Mit dem Weitersurfen stimmst du zu.',
    gracias: 'Danke! Wir haben deine Nachricht erhalten und melden uns bald.', volver: 'Zurück' },
};
export const textos = (lang) => TX[lang] || TX.es;
export const idiomasDe = (config = {}) => {
  const i = config.idiomas || {}, principal = IDIOMAS[i.principal] ? i.principal : 'es';
  return { principal, otros: config.marco?.head ? [] : (Array.isArray(i.otros) ? i.otros : []).filter((x) => IDIOMAS[x] && x !== principal).slice(0, 5) };
};
export function idiomasOk(x) {
  if (!x || typeof x !== 'object') return undefined;
  const principal = IDIOMAS[x.principal] ? x.principal : 'es';
  return { principal, otros: [...new Set((Array.isArray(x.otros) ? x.otros : []).filter((l) => IDIOMAS[l] && l !== principal))].slice(0, 5) };
}
// Lo que se traduce de la configuración común
export function traduccionesOk(x) {
  if (!x || typeof x !== 'object') return undefined;
  const out = {};
  for (const [lang, v] of Object.entries(x)) {
    if (!IDIOMAS[lang] || !v || typeof v !== 'object') continue;
    const o = {};
    if (v.frase) o.frase = T(v.frase, 200);
    if (Array.isArray(v.menu)) o.menu = v.menu.slice(0, 8).filter((m) => m && m.texto).map((m) => ({ texto: T(m.texto, 40), href: T(m.href, 300) }));
    if (v.cta?.texto) o.cta = { texto: T(v.cta.texto, 30), href: T(v.cta.href, 300) };
    if (v.footer) o.footer = { texto: T(v.footer.texto, 300), legal: T(v.footer.legal, 300) };
    if (v.avisos && typeof v.avisos === 'object') {
      const a = v.avisos; o.avisos = {};
      if (a.barra) o.avisos.barra = { texto: T(a.barra.texto, 200), enlace_texto: T(a.barra.enlace_texto, 40) };
      if (a.emergente) o.avisos.emergente = { titulo: T(a.emergente.titulo, 100), texto: T(a.emergente.texto, 400), boton_texto: T(a.emergente.boton_texto, 40) };
      if (a.cookies) o.avisos.cookies = { texto: T(a.cookies.texto, 400) };
    }
    out[lang] = o;
  }
  return out;
}
// Configuración y página de un sitio en otro idioma (lo que no esté traducido queda como en el idioma principal)
export function configEn(config, lang) {
  const tc = config.traducciones?.[lang] || {}, av = config.avisos || {}, ta = tc.avisos || {};
  const mezcla = (k) => (av[k] ? { ...av[k], ...Object.fromEntries(Object.entries(ta[k] || {}).filter(([, v]) => v)) } : av[k]);
  return { ...config, ...(tc.menu?.length ? { menu: tc.menu } : {}), ...(tc.cta ? { cta: tc.cta } : {}),
    footer: { ...(config.footer || {}), ...Object.fromEntries(Object.entries(tc.footer || {}).filter(([, v]) => v)) },
    avisos: { ...av, barra: mezcla('barra'), emergente: mezcla('emergente'), cookies: mezcla('cookies') } };
}
export function paginaEn(p, lang) {
  const t = (typeof p.traducciones === 'string' ? (() => { try { return JSON.parse(p.traducciones); } catch { return {}; } })() : p.traducciones || {})?.[lang];
  return t ? { ...p, title: t.titulo || p.title, secciones: Array.isArray(t.secciones) && t.secciones.length ? t.secciones : p.secciones, seo_title: t.seo_title || null, seo_desc: t.seo_desc || null, traducida: true } : { ...p, traducida: false };
}
// En las páginas de otro idioma (carpeta en/, pt/…) lo común (css, js, img, blog, formulario) sube un nivel
export const ajustarRutas = (html) => html.replace(/\b(href|src|action|poster)="(?=(?:css|js|img)\/|blog(?:["/?#])|_f")/g, '$1="../').replace(/url\('(?=img\/)/g, "url('../");
// Enlace a la misma página en otro idioma, desde la página actual
export const enlaceIdioma = (desde, hacia, principal, archivo) => {
  const raiz = desde === principal ? '' : '../';
  return hacia === principal ? `${raiz}${archivo}` : `${raiz}${hacia}/${archivo}`;
};

// ───────── Avisos: barra, ventana emergente, WhatsApp y cookies ─────────
const hash = (s) => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return (h >>> 0).toString(36); };
const FREC = ['sesion', 'dia', 'semana', 'una', 'siempre'];
const WA_SVG = '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.4-.2z"/></svg>';
export function avisosOk(x) {
  if (!x || typeof x !== 'object') return undefined;
  const o = {};
  if (x.barra) o.barra = { activo: !!x.barra.activo, texto: T(x.barra.texto, 200), enlace: T(x.barra.enlace, 300), enlace_texto: T(x.barra.enlace_texto, 40) };
  if (x.emergente) { const e = x.emergente; o.emergente = { activo: !!e.activo, titulo: T(e.titulo, 100), texto: T(e.texto, 400), imagen: img(e.imagen) ? T(e.imagen, 500) : '', boton_texto: T(e.boton_texto, 40), boton_href: T(e.boton_href, 300),
    retraso: Math.min(120, Math.max(0, Math.round(Number(e.retraso) || 0))), frecuencia: FREC.includes(e.frecuencia) ? e.frecuencia : 'dia', paginas: e.paginas === 'inicio' ? 'inicio' : 'todas' }; }
  if (x.whatsapp) o.whatsapp = { activo: !!x.whatsapp.activo, numero: String(x.whatsapp.numero || '').replace(/\D/g, '').slice(0, 15), mensaje: T(x.whatsapp.mensaje, 300) };
  if (x.cookies) o.cookies = { activo: x.cookies.activo !== false, texto: T(x.cookies.texto, 400) };
  // Asistente de IA: la burbuja de un chat del módulo IA (<origen de la app>/chat/<slug>/widget.js)
  if (x.chat) { const sl = /^[a-z0-9-]{1,60}$/.test(x.chat.slug || '') ? x.chat.slug : '', src = String(x.chat.src || '');
    // propio = el asistente que ya tiene un sitio con marco (diwilo.com), que se prende o apaga desde aquí
    o.chat = { activo: !!x.chat.activo && (!!sl || !!x.chat.propio), propio: !!x.chat.propio, slug: sl, src: sl && new RegExp(`^https?://[a-z0-9.-]+(:\\d+)?/chat/${sl}/widget\\.js$`, 'i').test(src) ? src : '' }; }
  const fl = flotantesOk(x.flotantes); if (fl) o.flotantes = fl;
  const ib = idiomasBotonOk(x.idiomas_boton); if (ib) o.idiomas_boton = ib;
  return o;
}
// Sitios con marco (diwilo.com): WhatsApp y asistente los dibuja su propio script; aquí se le dice cómo (window.DW_SITIO).
// Sin configurar, no se dice nada y el sitio sigue como siempre (los dos activos).
// Sin cambios en el número ni el mensaje, el botón de WhatsApp de diwilo.com manda el resumen de la charla con la IA (openHandoff de su main.js)
const WA_DIWILO = { numero: '573207445260', mensaje: 'Hola Diwilo, vengo del chat de diwilo.com. Quiero información sobre sus servicios.' };
export function marcoAvisos(config = {}) {
  const a = config.avisos || {};
  if (!a.whatsapp && !a.chat) return '';
  const o = { wa: { activo: a.whatsapp ? !!a.whatsapp.activo : true, numero: String(a.whatsapp?.numero || config.contacto?.whatsapp || '').replace(/\D/g, '').slice(0, 15), mensaje: T(a.whatsapp?.mensaje, 300) }, chat: { activo: a.chat ? !!a.chat.activo : true } };
  if (!a.whatsapp?.numero || (o.wa.numero === WA_DIWILO.numero && [WA_DIWILO.mensaje, ''].includes(o.wa.mensaje))) o.wa.numero = '';
  return `<script>window.DW_SITIO=${JSON.stringify(o).replace(/</g, '\\u003c')};</script>`;
}
// Origen del chat de IA (para la CSP del sitio publicado) o null
export const chatOrigen = (config = {}) => { const c = config.avisos?.chat; if (!c?.activo || !c.src) return null; try { return new URL(c.src).origin; } catch { return null; } };
export function avisosHtml(config, { t = TX.es, pagina = 'inicio', marco = false } = {}) {
  const a = config.avisos || {}, out = [];
  const b = a.barra;
  if (b?.activo && b.texto) out.push(`<div class="dwa-barra" data-dwa="b${hash(b.texto + b.enlace)}" data-dwa-frec="sesion" hidden><span>${esc(T(b.texto, 200))}</span>${b.enlace ? ` <a href="${href(b.enlace)}">${esc(T(b.enlace_texto, 40) || t.mas)}</a>` : ''}<button type="button" class="dwa-x" data-dwa-cerrar aria-label="${esc(t.cerrar)}">×</button></div>`);
  const e = a.emergente;
  if (e?.activo && (e.titulo || e.texto) && (e.paginas !== 'inicio' || pagina === 'inicio')) {
    out.push(`<div class="dwa-pop" data-dwa="p${hash(`${e.titulo}${e.texto}${e.imagen}`)}" data-dwa-frec="${FREC.includes(e.frecuencia) ? e.frecuencia : 'dia'}" data-dwa-ret="${Number(e.retraso) || 0}" hidden><div class="dwa-pop-c" role="dialog" aria-modal="true" aria-label="${esc(T(e.titulo, 100) || 'Aviso')}">
<button type="button" class="dwa-x" data-dwa-cerrar aria-label="${esc(t.cerrar)}">×</button>${img(e.imagen) ? `<img src="${img(e.imagen)}" alt="">` : ''}${e.titulo ? `<h2>${esc(T(e.titulo, 100))}</h2>` : ''}${e.texto ? `<p>${esc(T(e.texto, 400))}</p>` : ''}${e.boton_texto && e.boton_href ? `<a class="btn" href="${href(e.boton_href)}" data-dwa-cerrar>${esc(T(e.boton_texto, 40))}</a>` : ''}</div></div>`);
  }
  const w = a.whatsapp, num = String(w?.numero || config.contacto?.whatsapp || '').replace(/\D/g, '').slice(0, 15);
  const ch = marco ? null : a.chat;   // con marco, WhatsApp y asistente los dibuja el sitio con lo que diga marcoAvisos()
  if (ch?.activo && ch.src) out.push(`<script src="${esc(ch.src)}" defer></script>`);
  if (!marco && w?.activo && num.length >= 8) out.push(`<a class="dwa-wa${ch?.activo && ch.src ? ' dwa-alto' : ''}" href="https://wa.me/${num}${w.mensaje ? `?text=${encodeURIComponent(T(w.mensaje, 300))}` : ''}" target="_blank" rel="noopener" aria-label="${esc(t.wa)}" title="${esc(t.wa)}">${WA_SVG}</a>`);
  const fh = flotantesHtml(config); if (fh) out.push(fh);
  const k = a.cookies || {};
  if (k.activo !== false) out.push(`<div class="dwa-ck" data-dwa="c${hash(k.texto || '')}" data-dwa-frec="una" role="region" aria-label="Cookies" hidden><p>${esc(T(k.texto, 400) || t.cookies)} <a href="${config.politica_url ? href(config.politica_url) : config.marco?.head ? '__BASE__privacidad' : 'privacidad.html'}">${esc(t.politica)}</a></p><button type="button" class="btn" data-dwa-cerrar>${esc(t.aceptar)}</button></div>`);
  return out.join('\n');
}
export const AVISOS_CSS = FLOT_CSS + `
.dwa-barra,.dwa-pop,.dwa-ck,.dwa-wa{--dwa-p:var(--p,var(--primary,#2563eb));--dwa-on:var(--on-p,#fff);--dwa-bg:var(--bg,var(--panel,#fff));--dwa-ink:var(--ink,#111);--dwa-r:var(--r,14px);font-family:inherit}
.dwa-barra[hidden],.dwa-pop[hidden],.dwa-ck[hidden]{display:none!important}
.dwa-barra{position:relative;z-index:120;background:var(--dwa-p);color:var(--dwa-on);text-align:center;padding:9px 48px;font-size:.95rem;line-height:1.4}.dwa-barra a{color:inherit;font-weight:700}
.dwa-x{position:absolute;top:4px;right:10px;background:none;border:0;color:inherit;font-size:1.6rem;line-height:1;cursor:pointer;opacity:.8;padding:4px 8px}
.dwa-pop{position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.55);display:grid;place-items:center;padding:20px}
.dwa-pop-c{position:relative;background:var(--dwa-bg);color:var(--dwa-ink);border-radius:var(--dwa-r);max-width:460px;width:100%;padding:28px;box-shadow:0 20px 60px rgba(0,0,0,.35);text-align:center;overflow:hidden}
.dwa-pop-c img{width:calc(100% + 56px);max-width:none;margin:-28px -28px 18px;max-height:240px;object-fit:cover;display:block}.dwa-pop-c h2{margin:0 0 .4em}.dwa-pop-c .btn{margin-top:6px}
.dwa-wa{position:fixed;right:18px;bottom:18px;z-index:150;width:56px;height:56px;border-radius:50%;background:#25d366;color:#fff;display:grid;place-items:center;box-shadow:0 6px 20px rgba(0,0,0,.25)}.dwa-wa.dwa-alto{bottom:88px}
.dwa-ck{position:fixed;left:18px;bottom:18px;z-index:160;max-width:440px;background:var(--dwa-bg);color:var(--dwa-ink);border:1px solid rgba(127,127,127,.25);border-radius:var(--dwa-r);box-shadow:0 10px 30px rgba(0,0,0,.2);padding:14px 16px;display:flex;gap:14px;align-items:center;font-size:.88rem;line-height:1.45}.dwa-ck p{margin:0}.dwa-ck a{color:inherit;text-decoration:underline}.dwa-ck .btn{white-space:nowrap}
@media(max-width:600px){.dwa-ck{left:10px;right:10px;bottom:84px;max-width:none}}`;
export const AVISOS_JS = `(function(){function al(ses){try{return ses?sessionStorage:localStorage}catch(e){return null}}function g(s,k){try{return s.getItem(k)}catch(e){return null}}function p(s,k,v){try{s.setItem(k,v)}catch(e){}}var D={dia:864e5,semana:6048e5};
document.querySelectorAll('[data-dwa]').forEach(function(el){var k='dwa_'+el.getAttribute('data-dwa'),f=el.getAttribute('data-dwa-frec')||'una',ses=f==='sesion',v=g(al(ses),k);
if(f!=='siempre'&&v&&(!D[f]||Date.now()-(+v)<D[f]))return;
setTimeout(function(){el.hidden=false},(+(el.getAttribute('data-dwa-ret')||0))*1000);
el.addEventListener('click',function(e){if(e.target.closest('[data-dwa-cerrar]')||e.target===el){el.hidden=true;p(al(ses),k,ses?'1':String(Date.now()))}})});
document.addEventListener('keydown',function(e){if(e.key==='Escape')document.querySelectorAll('.dwa-pop:not([hidden]) [data-dwa-cerrar]').forEach(function(b){b.click()})})})();`;
export const hayAvisos = (config = {}) => { const a = config.avisos || {}; return !!(a.barra?.activo || a.emergente?.activo || a.whatsapp?.activo || a.chat?.activo || a.flotantes?.activo || a.idiomas_boton?.activo || a.cookies?.activo !== false); };

// ───────── SEO ─────────
// config.seo lo pone Marca al leer el sitio (sitios/marca.js): { indexar, tipo, google, imagen, favicon }
const abs = (dom, u) => (!u ? '' : /^https:\/\//.test(u) ? u : dom ? `${dom}/${String(u).replace(/^(\.\.\/|\.\/|\/)+/, '')}` : u);
// Etiquetas del <head> de una página del catálogo: canónica, redes (Open Graph), ícono, verificación de Google, robots, idiomas y datos estructurados
export function seoHead(sitio, pagina, { idioma, titulo, desc, archivo }) {
  const c = sitio.config || {}, s = c.seo || {}, dom = sitio.dominio ? `https://${sitio.dominio}` : '', I = idiomasDe(c), lang = idioma || I.principal;
  const ruta = (l) => `${l === I.principal ? '' : `${l}/`}${archivo === 'index.html' ? '' : archivo}`;
  const hero = (pagina.secciones || []).find((x) => x?.tipo === 'hero')?.datos?.imagen;
  const og = abs(dom, s.imagen || (img(hero) ? hero : '') || c.logo || ''), fav = s.favicon || c.logo || '';
  const out = [`<meta property="og:site_name" content="${esc(sitio.name)}">`, `<meta property="og:title" content="${esc(T(titulo, 140))}">`, desc ? `<meta property="og:description" content="${esc(T(desc, 300))}">` : '',
    `<meta property="og:type" content="website">`, `<meta property="og:locale" content="${lang}">`, og ? `<meta property="og:image" content="${esc(og)}">` : '', `<meta name="twitter:card" content="${og ? 'summary_large_image' : 'summary'}">`];
  if (dom) out.push(`<link rel="canonical" href="${esc(`${dom}/${ruta(lang)}`)}">`, `<meta property="og:url" content="${esc(`${dom}/${ruta(lang)}`)}">`);
  if (fav && img(fav)) out.push(`<link rel="icon" href="${img(fav)}">`);
  if (s.google) out.push(`<meta name="google-site-verification" content="${esc(s.google)}">`);
  if (s.indexar === false) out.push('<meta name="robots" content="noindex, nofollow">');
  if (I.otros.length) {
    for (const l of [I.principal, ...I.otros]) out.push(`<link rel="alternate" hreflang="${l}" href="${esc(dom ? `${dom}/${ruta(l)}` : enlaceIdioma(lang, l, I.principal, archivo))}">`);
    out.push(`<link rel="alternate" hreflang="x-default" href="${esc(dom ? `${dom}/${ruta(I.principal)}` : enlaceIdioma(lang, I.principal, I.principal, archivo))}">`);
  }
  if (pagina.slug === 'inicio') out.push(datosEstructurados(sitio, c, dom, og));
  return out.filter(Boolean).join('');
}
// Datos estructurados del negocio (JSON-LD) para la página de inicio
function datosEstructurados(sitio, c, dom, imagen) {
  const k = c.contacto || {}, redes = (c.footer?.redes || []).map((r) => r.href).filter((h) => /^https:\/\//.test(h || ''));
  const ld = { '@context': 'https://schema.org', '@type': c.seo?.tipo || 'Organization', name: sitio.name, description: sitio.marca?.descripcion || sitio.frase || undefined, url: dom || undefined, logo: c.logo ? abs(dom, c.logo) : undefined,
    email: k.correo || undefined, telephone: k.telefono || undefined, address: k.direccion || undefined, sameAs: redes.length ? redes : undefined, image: imagen || undefined };
  return `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`;
}
// Sitios con marco propio (por partes): lo de Google y redes de Marca se pone EN VIVO al entregar (los del catálogo lo llevan desde seoHead).
// La imagen al compartir y el ícono de Marca mandan sobre los del sitio; lo demás solo si falta. raiz = dirección completa del sitio, ruta = dirección corta
export function conSeo(html, sitio, config, { raiz, ruta = '', blog = false }) {
  const fin = html.indexOf('</head>'), s = config.seo || {};
  if (fin < 0 || !config.marco?.head) return html;
  const u = raiz.replace(/\/$/, ''), img1 = s.imagen ? `${u}/${s.imagen}` : '', out = [];
  let h = html.slice(0, fin);
  const hay = (re) => re.test(h), OG = /<meta\s[^>]*property="og:image"[^>]*>\s*/gi, ICONO = /<link\s[^>]*rel="(?:shortcut )?icon"[^>]*>\s*/gi;
  if (img1 && !(blog && hay(OG))) { h = h.replace(OG, ''); out.push(`<meta property="og:image" content="${esc(img1)}">`); }
  if (s.favicon) { h = h.replace(ICONO, ''); out.push(`<link rel="icon" href="${esc(`${u}/${s.favicon}`)}">`); }
  if (!hay(/property="og:site_name"/i)) out.push(`<meta property="og:site_name" content="${esc(sitio.name)}">`);
  if (!hay(/name="twitter:card"/i)) out.push(`<meta name="twitter:card" content="summary_large_image">`);
  if (/^https:/.test(u) && !hay(/rel="canonical"/i)) out.push(`<link rel="canonical" href="${esc(`${u}/${ruta}`)}">`);
  if (s.google && !hay(/name="google-site-verification"/i)) out.push(`<meta name="google-site-verification" content="${esc(s.google)}">`);
  if (s.indexar === false) out.push('<meta name="robots" content="noindex, nofollow">');
  if (!ruta && !/application\/ld\+json/i.test(html)) out.push(datosEstructurados(sitio, config, u, img1));
  return `${h}${out.join('')}${html.slice(fin)}`;
}

// Revisión SEO del borrador (lo que falta o sobra), para la pantalla y la IA
export function revisarSeo(s, entradas = []) {
  const c = s.config || {}, seo = c.seo || {}, p = [], I = idiomasDe(c);
  const add = (nivel, donde, texto) => p.push({ nivel, donde, texto });
  if (!s.dominio) add('aviso', 'Sitio', 'No tiene dominio propio: los buscadores lo encuentran mejor en su propio dominio.');
  if (seo.indexar === false) add('error', 'Sitio', 'Está marcado para que los buscadores NO lo muestren.');
  if (!seo.imagen && !c.logo) add('aviso', 'Sitio', 'Falta la imagen para compartir en redes (o al menos el logo).');
  if (!c.politica_url && !c.legal?.privacidad?.texto) add('aviso', 'Sitio', 'La política de privacidad usa el texto base: revísala y guárdala en «Uso de imagen».');
  if (!s.frase) add('aviso', 'Sitio', 'Falta la frase corta: se usa como descripción cuando una página no tiene la suya.');
  const titulos = new Map();
  for (const pg of s.paginas || []) {
    const t = pg.seo_title || pg.title || '', d = pg.seo_desc || '', donde = `Página «${pg.title || pg.slug}»`;
    if (!pg.seo_title) add('aviso', donde, 'Sin título para buscadores (usa el de la página).');
    else if (pg.seo_title.length > 65) add('aviso', donde, `El título para buscadores es largo (${pg.seo_title.length} letras; ideal ≤ 60).`);
    if (!d) add('error', donde, 'Sin descripción para buscadores (≤ 160 letras).');
    else if (d.length < 70 || d.length > 165) add('aviso', donde, `La descripción tiene ${d.length} letras (ideal 70-160).`);
    titulos.set(t, (titulos.get(t) || 0) + 1);
    const sec = pg.secciones || [];
    if (!sec.some((x) => x?.tipo === 'hero' || x?.tipo === 'html')) add('aviso', donde, 'No tiene portada (hero): la página queda sin título principal (H1).');
    const sinAlt = [];
    for (const x of sec) for (const im of x?.datos?.imagenes || []) if (im?.src && !im.alt) sinAlt.push(im.src);
    if (sinAlt.length) add('aviso', donde, `${sinAlt.length} foto(s) de galería sin descripción (alt).`);
    for (const l of I.otros) if (!paginaEn(pg, l).traducida) add('aviso', donde, `Sin traducción al ${IDIOMAS[l]}.`);
  }
  for (const [t, n] of titulos) if (n > 1 && t) add('aviso', 'Sitio', `${n} páginas tienen el mismo título «${t}».`);
  for (const e of entradas) {
    if (e.status !== 'publicada') continue;
    if (!e.excerpt && !e.seo_desc) add('aviso', `Entrada «${e.title}»`, 'Sin resumen ni descripción para buscadores.');
    if (!e.has_cover) add('aviso', `Entrada «${e.title}»`, 'Sin portada (se ve pobre al compartir en redes).');
  }
  const errores = p.filter((x) => x.nivel === 'error').length, avisos = p.length - errores;
  return { puntaje: Math.max(0, 100 - errores * 10 - avisos * 3), errores, avisos, problemas: p };
}

// sitemap.xml del sitio publicado (vivo: incluye el blog). robots.txt está en agentes.js
export function sitemapXml(dom, archivos, entradas, { blog = false, base = '/' } = {}) {
  const pre = dom || base.replace(/\/$/, '');
  const u = (loc, ms, pr) => `  <url>\n    <loc>${esc(`${pre}/${loc}`)}</loc>${ms ? `\n    <lastmod>${new Date(ms).toISOString().slice(0, 10)}</lastmod>` : ''}\n    <priority>${pr}</priority>\n  </url>`;
  const pags = Object.keys(archivos).filter((k) => /\.html$/.test(k)).sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.localeCompare(b)));
  const filas = [...pags.map((k) => u(k === 'index.html' ? '' : k.replace(/(^|\/)index\.html$/, '$1'), null, k === 'index.html' ? '1.0' : '0.8')),
    ...(blog ? [u('blog', entradas[0]?.updated_at, '0.8'), ...entradas.map((e) => u(`blog/${e.slug}`, e.updated_at, '0.7'))] : [])];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${filas.join('\n')}\n</urlset>\n`;
}

// ───────── Redirecciones ─────────
const RUTA = /^\/[a-z0-9/_.%*-]{0,300}$/i;
export function redireccionesOk(x) {
  if (!Array.isArray(x)) return undefined;
  const vistos = new Set();
  return x.slice(0, 200).map((r) => {
    if (!r || typeof r !== 'object') return null;
    let de = T(r.de, 300).replace(/^https?:\/\/[^/]+/i, '').toLowerCase(); if (!de.startsWith('/')) de = `/${de}`; if (de.length > 1) de = de.replace(/\/+$/, '');
    const a = T(r.a, 500);
    if (!RUTA.test(de) || de === '/' || (de.includes('*') && !/\/\*$/.test(de))) throw new HttpError(400, `Redirección no válida: «${r.de}» (empieza por / y sin espacios; * solo al final, como /viejo/*)`);
    if (!/^(\/[^\s"<>]*|https?:\/\/[^\s"<>]+)$/i.test(a)) throw new HttpError(400, `El destino de «${de}» debe empezar por / o por https://`);
    if (a.toLowerCase() === de || vistos.has(de)) return null;
    vistos.add(de);
    return { de, a, tipo: Number(r.tipo) === 302 ? 302 : 301 };
  }).filter(Boolean);
}
export function redireccion(config, ruta, base = '/') {
  const lista = Array.isArray(config.redirecciones) ? config.redirecciones : [];
  if (!lista.length) return null;
  const p = `/${String(ruta || '').replace(/^\/+/, '').replace(/\/+$/, '')}`.toLowerCase(), sin = p.replace(/\.html$/, '');
  for (const r of lista) {
    const comodin = r.de.endsWith('/*'), raiz = comodin ? r.de.slice(0, -2) : r.de;
    if (comodin ? p === raiz || p.startsWith(`${raiz}/`) : p === r.de || sin === r.de || sin === r.de.replace(/\.html$/, '')) {
      const destino = /^https?:\/\//i.test(r.a) ? r.a : `${base}${r.a.replace(/^\/+/, '')}`;
      return { status: r.tipo === 302 ? 302 : 301, headers: { location: destino, 'cache-control': r.tipo === 302 ? 'no-store' : 'public, max-age=3600' }, body: '' };
    }
  }
  return null;
}

// ───────── Formulario ─────────
export function formularioOk(x) {
  if (!x || typeof x !== 'object') return undefined;
  return { activo: x.activo !== false, gracias: T(x.gracias, 300), etiqueta: T(x.etiqueta, 40).toLowerCase().replace(/[^a-z0-9áéíóúñ -]/g, '') };
}
