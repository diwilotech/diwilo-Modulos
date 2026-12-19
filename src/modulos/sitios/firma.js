// Pie común de TODOS los sitios (regla del usuario), siempre igual y al final, en 3 partes: «Copyright © <año> <negocio>», la frase de Diwilo y, en letra muy pequeña,
// dos renglones: Política de privacidad y Términos de uso (páginas de legal.js, siempre activas). En celular, una parte debajo de la otra.
// Se pone al entregar la página (sirve sin volver a publicar). El copyright, la frase y los enlaces legales que el pie del sitio ya traiga se quitan de donde estén
// y quedan en este bloque, para que no se repitan ni se vean distintos en cada sitio.
import { esc, href } from './render.js';

export const FRASE = 'Diseñado y automatizado por DIWILO IA Automation. Engineering the future.';
const FRASE_HTML = 'Diseñado y automatizado por <a href="https://diwilo.com" target="_blank" rel="noopener">DIWILO IA Automation</a>. Engineering the future.';

export const LEGALES = { privacidad: { titulo: 'Política de privacidad', config: 'politica_url' }, terminos: { titulo: 'Términos de uso', config: 'terminos_url' } };
const LEGAL = /privacidad|politica|terminos|derechos-de-autor|aviso-legal/i;
// Enlace propio del sitio para una de las dos páginas; un nombre suelto («privacidad») es una página del sitio
export const urlLegal = (u) => { const h = u ? href(u) : ''; return !h || h === '#' ? '' : /^[a-z0-9_-]+(\.html)?$/i.test(h) ? `__BASE__${h}` : h; };

// Un solo estilo para todos: va dentro del bloque para que funcione en cualquier sitio (con su propio CSS o sin él)
const CSS = `.dw-firma.dw-firma{grid-column:1/-1;width:100%;max-width:1320px;box-sizing:border-box;margin:0 auto;padding:18px 20px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px 28px;font-size:13px;line-height:1.5;text-align:center;color:inherit}
.dw-firma.dw-firma>span{display:block;margin:0;padding:0;font-size:13px;line-height:1.5;color:inherit;opacity:1}.dw-firma.dw-firma>span:first-of-type{text-align:left}.dw-firma.dw-firma>span.dw-legal{text-align:right;font-size:11px}
.dw-firma.dw-firma a{display:inline;margin:0;padding:0;font-size:inherit;font-weight:inherit;line-height:inherit;color:inherit;text-decoration:underline;text-underline-offset:2px}.dw-firma.dw-firma .dw-legal a{display:block;text-decoration:none}.dw-firma.dw-firma .dw-legal a:hover{text-decoration:underline}
@media(max-width:1440px) and (min-width:900px){.dw-firma.dw-firma{padding-right:92px}}
@media(max-width:899.98px){.dw-firma.dw-firma{grid-template-columns:1fr;padding:18px 64px 28px}.dw-firma.dw-firma>span:first-of-type,.dw-firma.dw-firma>span.dw-legal{text-align:center}.dw-firma.dw-firma .dw-legal a{padding:4px 0}}`.replace(/\n/g, '');

export function bloqueFirma(nombre, { privacidad = '__BASE__privacidad', terminos = '__BASE__terminos' } = {}) {
  const anio = new Date(Date.now() - 18000000).getUTCFullYear();
  return `<div class="dw-firma"><style>${CSS}</style><span>Copyright © ${anio} ${esc(nombre || '')}</span><span>${FRASE_HTML}</span><span class="dw-legal"><a href="${privacidad}">Política de privacidad</a><a href="${terminos}">Términos de uso</a></span></div>`;
}

// base = raíz del sitio (al exportar, '' o '../'); ext = '.html' en los archivos sueltos
export function conFirma(html, nombre, config = {}, { base = '__BASE__', ext = '' } = {}) {
  const h = String(html), fin = h.lastIndexOf('</footer>'), ini = fin < 0 ? -1 : h.lastIndexOf('<footer', fin);
  const en = ini < 0 ? h.lastIndexOf('</body>') : fin;
  if (en < 0) return h;
  const propios = {};   // enlaces legales que el pie del sitio ya traía
  const anota = (u) => { const k = /termin/i.test(u) ? 'terminos' : /privacidad|politica/i.test(u) ? 'privacidad' : null; if (k) propios[k] ||= u; };
  const previa = /<div class="dw-firma"[\s\S]*?<\/div>/g;   // si ya pasó por aquí, se rehace
  let pie = ini < 0 ? '' : h.slice(ini, fin).replace(previa, '').replace(/<span data-year[^>]*>(\d{4})<\/span>/g, '$1');
  // Renglones sueltos (p, small, span) con el copyright, la frase o solo enlaces legales
  pie = pie.replace(/<(p|small|span)\b[^>]*>((?:(?!<\/?(?:p|small|span|div|ul|section|nav)\b)[\s\S])*?)<\/\1>/gi, (todo, _, x) => {
    if (/(?:copyright|©|&copy;)[^<]{0,12}20\d\d/i.test(x) || /DIWILO IA Automation/i.test(x)) return '';
    const as = [...x.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)];
    if (!as.length || !as.every((a) => LEGAL.test(a[1])) || x.replace(/<a\b[\s\S]*?<\/a>/gi, '').replace(/[\s·|,-]/g, '')) return todo;
    for (const a of as) anota(a[1]);
    return '';
  }).replace(/<div\b[^>]*>\s*<\/div>/g, (d) => (/class="[^"]*(bottom|ftr-l|legal|copy)/i.test(d) ? '' : d));
  // Manda: el enlace escrito en el sitio; si no, el texto escrito en «Uso de imagen»; si no, el enlace que traía el pie; si no, el texto base
  const url = (k) => urlLegal(config[LEGALES[k].config]).replace('__BASE__', base) || (!config.legal?.[k]?.texto && propios[k]) || `${base}${k}${ext}`;
  pie += bloqueFirma(nombre, { privacidad: url('privacidad'), terminos: url('terminos') });
  return ini < 0 ? h.slice(0, en) + pie + h.slice(en) : h.slice(0, ini) + pie + h.slice(fin);
}
