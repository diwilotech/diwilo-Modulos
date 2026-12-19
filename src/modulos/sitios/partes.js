// Sitio por partes (1.9): encabezado + pie + estilo del sitio, y cada página es una lista de CONTENEDORES (franjas de HTML con su
// propio diseño). Se edita con clic (texto, foto, enlace) y la IA crea o rehace un contenedor a la vez con el estilo del sitio.
//   config.partes = { head, css, js, encabezado, pie, envoltura, clases: { <página>: 'clase' } }
//   página: secciones [{ tipo: 'contenedor', datos: { nombre, html } }]
// Los contenedores, el encabezado y el pie NO llevan código (se limpia): el JS del sitio va una sola vez en partes.js (y head);
// corre al terminar de cargar la página (DOMContentLoaded), cuando ya están los botones flotantes y los avisos.
// Al guardar se arma también config.marco (derivado), así la publicación, el blog y el aislamiento funcionan igual que con un marco.
import { HttpError } from '../../lib/http.js';
import { KIT_HEAD, KIT_CSS, KIT_JS, KIT_JS_SRC } from './kit.js';

const T = (v, n) => String(v ?? '').trim().slice(0, n);
const MAPAS = /^https:\/\/(www\.google\.com\/maps|maps\.google\.com|www\.openstreetmap\.org|www\.youtube(-nocookie)?\.com\/embed\/|player\.vimeo\.com\/video\/)/i;

// HTML sin código: sin <script>, sin on…= y sin javascript:; iframes solo de mapas y videos
export function limpiarHtml(h = '', max = 60000) {
  let s = String(h ?? '').slice(0, max);
  s = s.replace(/<script\b[\s\S]*?<\/script\s*>/gi, '').replace(/<script\b[^>]*>/gi, '');
  s = s.replace(/<\/?(base|meta|link|object|embed|applet|frame|frameset)\b[^>]*>/gi, '');
  s = s.replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  s = s.replace(/\b(href|src|action|formaction|xlink:href|poster)\s*=\s*(["']?)\s*(javascript|vbscript|data:text\/html)[^"'\s>]*\2/gi, '$1="#"');
  s = s.replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe\s*>/gi, (f) => { const m = /\ssrc\s*=\s*["']([^"']+)["']/i.exec(f); return m && MAPAS.test(m[1].replace(/&amp;/g, '&')) ? f : ''; });
  return s;
}
const clase = (v) => (/^[a-z0-9 _-]{0,80}$/i.test(String(v || '')) ? String(v || '').trim() : '');

export function partesOk(x) {
  if (x === null) return null;
  if (!x || typeof x !== 'object') throw new HttpError(400, 'partes debe ser { encabezado, pie, css, js, head }');
  const o = {
    head: T(x.head, 20000), css: String(x.css ?? '').slice(0, 150000).replace(/<\/style/gi, ''), js: String(x.js ?? '').slice(0, 120000).replace(/<\/script/gi, ''),
    encabezado: limpiarHtml(x.encabezado), pie: limpiarHtml(x.pie), envoltura: clase(x.envoltura), kit: x.kit === 'bootstrap' ? 'bootstrap' : '', prefijo: /^[a-z]{1,4}-$/.test(x.prefijo || '') ? x.prefijo : '',
    clases: Object.fromEntries(Object.entries(x.clases || {}).filter(([k, v]) => /^[a-z0-9-]{1,40}$/.test(k) && clase(v)).map(([k, v]) => [k, clase(v)]).slice(0, 60)),
  };
  if (!o.encabezado && !o.pie && !o.css) throw new HttpError(400, 'El sitio por partes necesita al menos encabezado, pie o estilo');
  return o;
}

// El JS del sitio corre al cargar la página; si él mismo espera DOMContentLoaded (como muchos sitios), se le llama enseguida
const CARGA_YA = "var da=document.addEventListener,wa=window.addEventListener,ya=function(o,f){return function(t,h,x){if(t==='DOMContentLoaded'){setTimeout(typeof h==='function'?h:function(){h.handleEvent(new Event(t))},0);return}return f.call(o,t,h,x)}};document.addEventListener=ya(document,da);window.addEventListener=ya(window,wa);";
// El marco (head, cabecera, pie) que sale de las partes. Con modo (vista para editar): marca encabezado y pie y no corre el JS del sitio.
export function marcoDePartes(p, { modo = '', lang = 'es' } = {}) {
  const head = modo ? String(p.head || '').replace(/<script\b[\s\S]*?<\/script\s*>/gi, '') : String(p.head || '');
  const editar = modo ? '<style>.reveal,[data-reveal],.dw-reveal{opacity:1!important;transform:none!important}[data-parte]{display:block}</style>' : '';
  // Estándar (kit bootstrap): Bootstrap e íconos antes del estilo del sitio; su JS y el del kit al final
  const kit = p.kit === 'bootstrap', kh = kit ? `${KIT_HEAD}\n<style>${KIT_CSS}</style>\n` : '', kj = kit && !modo ? `<script src="${KIT_JS_SRC}"></script>\n<script>${KIT_JS}</script>\n` : '';
  const env = p.envoltura ? `<div class="${p.envoltura}">\n` : '';
  return {
    head: `<!DOCTYPE html>\n<html lang="${lang}">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>__TITLE__</title>\n<meta name="description" content="__DESC__">\n<meta property="og:title" content="__TITLE__">\n<meta property="og:description" content="__DESC__">\n<meta property="og:type" content="__OGTYPE__">\n${kh}${head}\n<style>${p.css || ''}</style>${editar}\n__HEADEXTRA__\n</head>\n<body>\n`,
    cabecera: env + (modo ? `<div data-parte="encabezado">${p.encabezado || ''}</div>` : p.encabezado || ''),
    pie: `${modo ? `<div data-parte="pie">${p.pie || ''}</div>` : p.pie || ''}\n${env ? '</div>\n' : ''}${kj}${!modo && p.js ? `<script>addEventListener('DOMContentLoaded',function(){${CARGA_YA}\ntry{\n${p.js}\n}finally{document.addEventListener=da;window.addEventListener=wa}});</script>\n` : ''}</body>\n</html>`,
    clases: p.clases || {},
  };
}

// ───────── Botones flotantes (Avisos → flotantes) ─────────
// { activo, lado: 'derecha'|'izquierda', items: [{ tipo, valor, texto }] } · tipo: whatsapp (número), telefono, correo o enlace (https)
const ICONOS = {
  whatsapp: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z',
  maps: 'M19.527 4.799c1.212 2.608.937 5.678-.405 8.173-1.101 2.047-2.744 3.74-4.098 5.614-.619.858-1.244 1.75-1.669 2.727-.141.325-.263.658-.383.992-.121.333-.224.673-.34 1.008-.109.314-.236.684-.627.687h-.007c-.466-.001-.579-.53-.695-.887-.284-.874-.581-1.713-1.019-2.525-.51-.944-1.145-1.817-1.79-2.671L19.527 4.799zM8.545 7.705l-3.959 4.707c.724 1.54 1.821 2.863 2.871 4.18.247.31.494.622.737.936l4.984-5.925-.029.01c-1.741.601-3.691-.291-4.392-1.987a3.377 3.377 0 0 1-.209-.716c-.063-.437-.077-.761-.004-1.198l.001-.007zM5.492 3.149l-.003.004c-1.947 2.466-2.281 5.88-1.117 8.77l4.785-5.689-.058-.05-3.607-3.035zM14.661.436l-3.838 4.563a.295.295 0 0 1 .027-.01c1.6-.551 3.403.15 4.22 1.626.176.319.323.683.377 1.045.068.446.085.773.012 1.22l-.003.016 3.836-4.561A8.382 8.382 0 0 0 14.67.439l-.009-.003zM9.466 5.868L14.162.285l-.047-.012A8.31 8.31 0 0 0 11.986 0a8.439 8.439 0 0 0-6.169 2.766l-.016.018 3.665 3.084z',
  waze: 'M13.218 0C9.915 0 6.835 1.49 4.723 4.148c-1.515 1.913-2.31 4.272-2.31 6.706v1.739c0 .894-.62 1.738-1.862 1.813-.298.025-.547.224-.547.522-.05.82.82 2.31 2.012 3.502.82.844 1.788 1.515 2.832 2.036a3 3 0 0 0 2.955 3.528 2.966 2.966 0 0 0 2.931-2.385h2.509c.323 1.689 2.086 2.856 3.974 2.21 1.64-.546 2.36-2.409 1.763-3.924a12.84 12.84 0 0 0 1.838-1.465 10.73 10.73 0 0 0 3.18-7.65c0-2.882-1.118-5.589-3.155-7.625A10.899 10.899 0 0 0 13.218 0zm0 1.217c2.558 0 4.967.994 6.78 2.807a9.525 9.525 0 0 1 2.807 6.78A9.526 9.526 0 0 1 20 17.585a9.647 9.647 0 0 1-6.78 2.807h-2.46a3.008 3.008 0 0 0-2.93-2.41 3.03 3.03 0 0 0-2.534 1.367v.024a8.945 8.945 0 0 1-2.41-1.788c-.844-.844-1.316-1.614-1.515-2.11a2.858 2.858 0 0 0 1.441-.846 2.959 2.959 0 0 0 .795-2.036v-1.789c0-2.11.696-4.197 2.012-5.861 1.863-2.385 4.62-3.726 7.6-3.726zm-2.41 5.986a1.192 1.192 0 0 0-1.191 1.192 1.192 1.192 0 0 0 1.192 1.193A1.192 1.192 0 0 0 12 8.395a1.192 1.192 0 0 0-1.192-1.192zm7.204 0a1.192 1.192 0 0 0-1.192 1.192 1.192 1.192 0 0 0 1.192 1.193 1.192 1.192 0 0 0 1.192-1.193 1.192 1.192 0 0 0-1.192-1.192zm-7.377 4.769a.596.596 0 0 0-.546.845 4.813 4.813 0 0 0 4.346 2.757 4.77 4.77 0 0 0 4.347-2.757.596.596 0 0 0-.547-.845h-.025a.561.561 0 0 0-.521.348 3.59 3.59 0 0 1-3.254 2.061 3.591 3.591 0 0 1-3.254-2.061.64.64 0 0 0-.546-.348z',
  instagram: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077',
  facebook: 'M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07z',
  tiktok: 'M12.53.02C13.84 0 15.14.01 16.44 0c.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z',
  youtube: 'M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.2 3.6-6.2 3.6z',
  telefono: 'M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.02-.24c1.12.37 2.33.57 3.57.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1.02l-2.2 2.2z',
  correo: 'M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z',
  enlace: 'M3.9 12a3.1 3.1 0 0 1 3.1-3.1h4V7H7a5 5 0 0 0 0 10h4v-1.9H7A3.1 3.1 0 0 1 3.9 12zM8 13h8v-2H8v2zm9-6h-4v1.9h4a3.1 3.1 0 0 1 0 6.2h-4V17h4a5 5 0 0 0 0-10z',
};
const NOMBRE = { whatsapp: 'WhatsApp', maps: 'Google Maps', waze: 'Waze', instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', telefono: 'Llamar', correo: 'Correo', enlace: 'Enlace' };
const CLASE = { whatsapp: 'b-wa', maps: 'b-maps', waze: 'b-waze', instagram: 'b-ig', facebook: 'b-fb', tiktok: 'b-tt', youtube: 'b-yt', telefono: 'b-tel', correo: 'b-mail', enlace: 'b-link' };
export const TIPOS_FLOT = Object.keys(NOMBRE);

export function flotantesOk(x) {
  if (!x || typeof x !== 'object') return undefined;
  const items = (Array.isArray(x.items) ? x.items : []).slice(0, 8).map((i) => ({ tipo: TIPOS_FLOT.includes(i?.tipo) ? i.tipo : '', valor: T(i?.valor, 400), texto: T(i?.texto, 40), mensaje: T(i?.mensaje, 300) }))
    .filter((i) => i.tipo && i.valor);
  for (const i of items) {
    if (i.tipo === 'whatsapp' || i.tipo === 'telefono') { i.valor = i.valor.replace(/[^\d+]/g, '').slice(0, 16); if (i.valor.replace(/\D/g, '').length < 7) throw new HttpError(400, `${NOMBRE[i.tipo]}: escribe el número con indicativo`); }
    else if (i.tipo === 'correo') { if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(i.valor)) throw new HttpError(400, 'Correo no válido'); }
    else if (!/^https:\/\//i.test(i.valor)) throw new HttpError(400, `${NOMBRE[i.tipo]}: el enlace debe empezar por https://`);
  }
  return { activo: !!x.activo && items.length > 0, lado: x.lado === 'izquierda' ? 'izquierda' : 'derecha', items };
}

// Traductor de Google (GTranslate) como botón flotante: avisos.idiomas_boton = { activo, idiomas: ['en','fr',…] }
export function idiomasBotonOk(x) {
  if (!x || typeof x !== 'object') return undefined;
  const idiomas = (Array.isArray(x.idiomas) ? x.idiomas : []).filter((l) => /^[a-z]{2}(-[A-Z]{2})?$/.test(l)).slice(0, 20);
  const color = (c) => (/^#[0-9a-fA-F]{6}$/.test(c || '') ? c : undefined);
  return { activo: !!x.activo && idiomas.length > 0, principal: /^[a-z]{2}$/.test(x.principal || '') ? x.principal : 'es', idiomas, fondo: color(x.fondo), texto: color(x.texto), resalte: color(x.resalte) };
}

const escA = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
export function flotantesHtml(config = {}) {
  const a = config.avisos || {}, f = a.flotantes, out = [];
  if (f?.activo) {
    const items = f.items.map((i) => {
      const url = i.tipo === 'whatsapp' ? `https://wa.me/${i.valor.replace(/\D/g, '')}${i.mensaje ? `?text=${encodeURIComponent(i.mensaje)}` : ''}` : i.tipo === 'telefono' ? `tel:${i.valor}` : i.tipo === 'correo' ? `mailto:${i.valor}` : i.valor;
      const nom = i.texto || NOMBRE[i.tipo], ext = /^https:/.test(url) ? ' target="_blank" rel="noopener"' : '';
      return `<a class="${CLASE[i.tipo]}" href="${escA(url)}"${ext} aria-label="${escA(nom)}"><svg class="ic f" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${ICONOS[i.tipo]}"/></svg><span>${escA(nom)}</span></a>`;
    });
    // Si el CSS del sitio ya les da forma (.float o .dw-flot), no va el estilo base de Diwilo (dw-flot--auto)
    const css = config.partes?.css || '', propio = /\.(float(?![\w-])|dw-flot\b)/.test(css);
    out.push(`<nav class="${/\.float(?![\w-])/.test(css) ? 'float ' : ''}dw-flot dw-flot--${f.lado}${propio ? '' : ' dw-flot--auto'}" aria-label="Contacto rápido">\n${items.join('\n')}\n</nav>`);
  }
  const g = a.idiomas_boton;
  if (g?.activo) {
    const ajustes = { default_language: g.principal, languages: [...new Set([g.principal, ...g.idiomas])], url_structure: 'none', flag_style: '2d', flag_size: 32, wrapper_selector: '.dw-idioma .gtranslate_wrapper', alt_flags: { en: 'usa', es: 'colombia' }, switcher_open_direction: 'top', switcher_horizontal_position: 'inline' };
    if (g.fondo) Object.assign(ajustes, { switcher_border_color: g.fondo, switcher_background_color: g.fondo, switcher_background_shadow_color: g.fondo, switcher_background_hover_color: g.fondo, dropdown_background_color: g.fondo });
    if (g.texto) Object.assign(ajustes, { switcher_text_color: g.texto, switcher_arrow_color: g.texto, dropdown_text_color: g.texto });
    if (g.resalte) ajustes.dropdown_hover_color = g.resalte;
    const auto = /\.dw-idioma\b/.test(config.partes?.css || '') ? '' : ' dw-idioma--auto';
    out.push(`<div class="dw-idioma${auto}"><div class="gtranslate_wrapper"></div></div>\n<script>window.gtranslateSettings=${JSON.stringify(ajustes)};</script>\n<script src="https://cdn.gtranslate.net/widgets/latest/dwf.js" defer></script>`);
  }
  return out.join('\n');
}
// Estilo base con :where() (sin peso): el CSS del sitio lo cambia sin pelear
export const FLOT_CSS = `:where(.dw-flot--auto){position:fixed;bottom:18px;right:16px;z-index:150;display:grid;gap:10px}:where(.dw-flot--auto.dw-flot--izquierda){right:auto;left:16px}
:where(.dw-flot--auto) a{position:relative;display:grid;place-items:center;width:50px;height:50px;border-radius:50%;color:#fff;background:#1f2937;box-shadow:0 6px 18px rgba(0,0,0,.25);text-decoration:none;transition:transform .2s}:where(.dw-flot--auto) a:hover{transform:scale(1.08)}
:where(.dw-flot--auto) svg{width:24px;height:24px}:where(.dw-flot--auto) span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
:where(.dw-flot--auto) a:where(.b-wa){background:#25d366}:where(.dw-flot--auto) a:where(.b-ig){background:linear-gradient(45deg,#f9a03b,#e1306c 55%,#8a3ab9)}:where(.dw-flot--auto) a:where(.b-fb){background:#1877f2}:where(.dw-flot--auto) a:where(.b-tt){background:#111}:where(.dw-flot--auto) a:where(.b-yt){background:#f00}:where(.dw-flot--auto) a:where(.b-mail){background:#54595f}:where(.dw-flot--auto) a:where(.b-waze){background:#33ccff}:where(.dw-flot--auto) a:where(.b-maps){background:#fff;color:#ea4335}
:where(.dw-idioma--auto){position:fixed;bottom:18px;left:16px;z-index:149}
@media (max-width:700px){:where(.dw-flot--auto){bottom:84px;gap:8px}:where(.dw-flot--auto) a{width:44px;height:44px}}`;
