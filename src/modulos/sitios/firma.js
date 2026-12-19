// Pie común de TODOS los sitios (regla del usuario), siempre igual y al final: «Copyright © <año> <negocio>», la frase de Diwilo y los enlaces legales SOLO si existen.
// Se pone al entregar la página (sirve sin volver a publicar). El copyright, la frase y los enlaces legales que el pie del sitio ya traiga se quitan de donde estén
// y quedan en este bloque, para que no se repitan ni se vean distintos en cada sitio.
import { esc, href } from './render.js';

export const FRASE = 'Diseñado y automatizado por DIWILO IA Automation. Engineering the future.';
const FRASE_HTML = 'Diseñado y automatizado por <a href="https://diwilo.com" target="_blank" rel="noopener" style="color:inherit">DIWILO IA Automation</a>. Engineering the future.';

const LEGAL = /privacidad|politica|terminos|derechos-de-autor|aviso-legal/i;
const enlace = (u, t) => `<a href="${u}" style="color:inherit">${t}</a>`;

export function bloqueFirma(nombre, enlaces = []) {
  const anio = new Date(Date.now() - 18000000).getUTCFullYear();
  return `<div class="dw-firma" style="grid-column:1/-1;width:100%;box-sizing:border-box;margin:0;padding:20px;text-align:center;font-size:14px;line-height:1.8;color:inherit">Copyright © ${anio} ${esc(nombre || '')}<br>${FRASE_HTML}${enlaces.length ? `<br>${enlaces.join(' · ')}` : ''}</div>`;
}

export function conFirma(html, nombre, config = {}) {
  const h = String(html), fin = h.lastIndexOf('</footer>'), ini = fin < 0 ? -1 : h.lastIndexOf('<footer', fin);
  const en = ini < 0 ? h.lastIndexOf('</body>') : fin;
  if (en < 0) return h;
  const links = new Map();   // dirección → enlace (los de la configuración primero)
  for (const [u, t] of [[config.politica_url, 'Política de privacidad'], [config.terminos_url, 'Términos de uso']]) if (u && href(u) !== '#') links.set(href(u), enlace(href(u), t));
  const previa = /<div class="dw-firma"[\s\S]*?<\/div>/g;   // si ya pasó por aquí, se rehace con sus mismos enlaces
  if (ini >= 0) for (const b of h.slice(ini, fin).match(previa) || []) for (const a of b.matchAll(/<a href="([^"]+)"[^>]*>([^<]*)<\/a>/g)) if (LEGAL.test(a[1]) && !links.has(a[1])) links.set(a[1], enlace(a[1], a[2]));
  let pie = ini < 0 ? '' : h.slice(ini, fin).replace(previa, '').replace(/<span data-year[^>]*>(\d{4})<\/span>/g, '$1');
  // Renglones sueltos (p, small, span) con el copyright, la frase o solo enlaces legales
  pie = pie.replace(/<(p|small|span)\b[^>]*>((?:(?!<\/?(?:p|small|span|div|ul|section|nav)\b)[\s\S])*?)<\/\1>/gi, (todo, _, x) => {
    if (/(?:copyright|©|&copy;)[^<]{0,12}20\d\d/i.test(x) || /DIWILO IA Automation/i.test(x)) return '';
    const as = [...x.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)];
    if (!as.length || !as.every((a) => LEGAL.test(a[1])) || x.replace(/<a\b[\s\S]*?<\/a>/gi, '').replace(/[\s·|,-]/g, '')) return todo;
    for (const a of as) if (!links.has(a[1])) links.set(a[1], enlace(a[1], a[2].replace(/<[^>]+>/g, '').trim()));
    return '';
  }).replace(/<div\b[^>]*>\s*<\/div>/g, (d) => (/class="[^"]*(bottom|ftr-l|legal|copy)/i.test(d) ? '' : d));
  pie += bloqueFirma(nombre, [...links.values()]);
  return ini < 0 ? h.slice(0, en) + pie + h.slice(en) : h.slice(0, ini) + pie + h.slice(fin);
}
