// Pie común de TODOS los sitios (regla del usuario): «Copyright © <año> <negocio>», la frase de Diwilo y los enlaces legales que tenga el sitio.
// Se pone al entregar la página (sirve sin volver a publicar) y no repite lo que el pie del sitio ya traiga; el año siempre es el actual.
import { esc, href } from './render.js';

export const FRASE = 'Diseñado y automatizado por DIWILO IA Automation. Engineering the future.';
const FRASE_HTML = 'Diseñado y automatizado por <a href="https://diwilo.com" target="_blank" rel="noopener" style="color:inherit">DIWILO IA Automation</a>. Engineering the future.';

export function conFirma(html, nombre, config = {}) {
  const h = String(html), fin = h.lastIndexOf('</footer>'), ini = fin < 0 ? -1 : h.lastIndexOf('<footer', fin);
  const en = ini < 0 ? h.lastIndexOf('</body>') : fin;
  if (en < 0) return h;
  const anio = new Date(Date.now() - 18000000).getUTCFullYear();
  let pie = ini < 0 ? '' : h.slice(ini, fin).replace(/(?:Copyright\s*(?:©|&copy;)?|©|&copy;)\s*(<span[^>]*>)?\s*20\d\d/i, (_, sp) => `Copyright © ${sp || ''}${anio}`);
  const l = [];
  if (!/copyright|©|&copy;/i.test(pie)) l.push(`Copyright © ${anio} ${esc(nombre || '')}`);
  if (!/DIWILO IA Automation/i.test(pie)) l.push(FRASE_HTML);
  const legal = [[config.politica_url, 'Política de privacidad'], [config.terminos_url, 'Términos de uso']].filter(([u]) => u && href(u) !== '#' && !pie.includes(`href="${href(u)}"`)).map(([u, t]) => `<a href="${href(u)}" style="color:inherit">${t}</a>`);
  if (legal.length) l.push(legal.join(' · '));
  if (l.length) pie += `<div class="dw-firma" style="grid-column:1/-1;width:100%;box-sizing:border-box;padding:16px 20px;text-align:center;font-size:13px;line-height:1.7">${l.join('<br>')}</div>`;
  return ini < 0 ? h.slice(0, en) + pie + h.slice(en) : h.slice(0, ini) + pie + h.slice(fin);
}
