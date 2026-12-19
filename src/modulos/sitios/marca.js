// El sitio usa la MARCA del negocio (módulo Marca = fuente única): paleta (principal, acento, fondo, texto), letras de títulos y textos, logo, tono y lema.
// Se aplica AL LEER el sitio (vista previa, publicación, exportación, copia y blog vivo), SIEMPRE (salvo sitios con marco propio):
// no se copia nada, así que un cambio en Marca se ve en el sitio (el blog al instante; las páginas al volver a publicar).
// El logo de Marca se sirve como la imagen virtual img/_marca.png (horizontal si existe; si no, el logo de la app).
import { brandOf, TEMAS } from '../../lib/marca.js';

export const LOGO_MARCA = 'img/_marca.png';
const GOOGLE = { inter: 'Inter', poppins: 'Poppins', montserrat: 'Montserrat', nunito: 'Nunito', lora: 'Lora', space: 'Space Grotesk', opensans: 'Open Sans' };
// Tono de Marca → [tono del sitio, trato]
const TONO = { cercano: ['cercano', 'tu'], formal: ['formal', 'usted'], amable: ['calido', 'tu'], directo: ['directo', 'tu'], divertido: ['juvenil', 'tu'] };
const obj = (v) => { if (v && typeof v === 'object') return v; try { return JSON.parse(v || '{}') || {}; } catch { return {}; } };

// Lo que el sitio toma de Marca (también lo muestra la pantalla)
export async function marcaParaSitio(env, businessId) {
  const b = await brandOf(env, businessId), t = TEMAS[b.color_efectivo] || TEMAS.violeta;
  const lg = await env.DB.prepare("SELECT (SELECT 1 FROM mc_logos WHERE business_id = ?1 AND tipo = 'horizontal') h, (SELECT logo IS NOT NULL FROM mc_marca WHERE business_id = ?1) a").bind(businessId).first();
  const [tono, trato] = TONO[b.tono] || TONO.cercano;
  // El contacto sale de la tarjeta de presentación del negocio (Marketing), si existe
  const card = await env.DB.prepare('SELECT phone, whatsapp, email FROM mk_cards WHERE business_id = ? ORDER BY predeterminada DESC, id LIMIT 1').bind(businessId).first().catch(() => null);
  const contacto = card ? Object.fromEntries([['telefono', card.phone], ['whatsapp', String(card.whatsapp || '').replace(/\D/g, '')], ['correo', card.email]].filter(([, v]) => v)) : null;
  // Paleta y letras: las que se eligieron en Marca → Colores y letras; si no, del color de la app y la tipografía
  const w = b.web || {}, base = GOOGLE[b.tipografia] || 'Inter';
  return { color: b.color_efectivo, color_nombre: t.nombre, p: w.p || t.ui, s: w.s || t.card[0], bg: w.bg || null, ink: w.ink || null, sf: w.sf || null, mu: w.mu || null,
    fuente: w.b || base, fuente_h: w.h || w.b || base, tipografia: b.tipografia, propia: !!b.web,
    tono, trato, tono_marca: b.tono, lema: b.lema, descripcion: b.descripcion, logo: !!(lg?.h || lg?.a), contacto };
}

// El sitio con su marca. Respeta la forma de entrada: diseno/config como texto (fila de la BD) o como objeto (sitioCompleto).
export async function conMarca(env, s) {
  if (!s) return s;
  const texto = typeof s.diseno === 'string', d = obj(s.diseno), c = obj(s.config);
  // La marca es OBLIGATORIA (todo negocio tiene Marca). Los sitios con marco propio (diwilo.com) dibujan su cabecera y su pie,
  // pero igual toman de Marca el logo, el tono y el contacto (su frase queda la suya: es la descripción de sus páginas en Google)
  const marco = !!c.marco?.head;
  const m = await marcaParaSitio(env, s.business_id).catch(() => null);
  if (!m) return s;
  const col = Object.fromEntries(['p', 's', 'bg', 'ink', 'sf', 'mu'].filter((k) => m[k]).map((k) => [k, m[k]]));
  const diseno = { ...d, usa_marca: true, colores: { ...(d.colores || {}), ...col }, fuentes: { ...(d.fuentes || {}), h: m.fuente_h, b: m.fuente, hw: m.fuente_h === 'Lora' ? 600 : 700 } };
  const config = { ...c, ...(m.logo ? { logo: LOGO_MARCA } : {}), brief: { ...(c.brief || {}), tono: m.tono, trato: m.trato }, ...(m.contacto ? { contacto: { ...(c.contacto || {}), ...m.contacto } } : {}) };
  return { ...s, frase: (marco ? s.frase || m.lema : m.lema || s.frase) || '', diseno: texto ? JSON.stringify(diseno) : diseno, config: texto ? JSON.stringify(config) : config, marca: m, contacto_sitio: c.contacto || {} };   // contacto_sitio: el escrito en el sitio, sin lo de la tarjeta (puede ser un correo personal)
}

// Sitios por partes: los colores y letras de Marca EN VIVO, al entregar la página (sin volver a publicar). Su estilo los toma con
// var(--mc-p, #respaldo): --mc-p principal, --mc-s acento, --mc-bg fondo, --mc-ink texto, --mc-sf superficie, --mc-mu texto tenue, --mc-h y --mc-b letras.
// Solo si el negocio eligió colores propios en Marca; si no, valen los de respaldo del sitio.
const HEX = /^#[0-9a-f]{3,8}$/i, LETRA = /^[A-Za-z0-9 ]{2,60}$/;
export function conColores(html, s) {
  const m = s?.marca, h = String(html), fin = h.indexOf('</head>');
  if (!m?.propia || fin < 0 || !obj(s.config).partes) return h;
  const v = ['p', 's', 'bg', 'ink', 'sf', 'mu'].filter((k) => HEX.test(m[k] || '')).map((k) => `--mc-${k}:${m[k]}`);
  const letras = [['h', m.fuente_h], ['b', m.fuente]].filter(([, f]) => LETRA.test(f || ''));
  for (const [k, f] of letras) v.push(`--mc-${k}:"${f}"`);
  // Se piden a Google solo las letras que el sitio usa de Marca y que su propio head no trae
  const head = h.slice(0, fin), faltan = [...new Set(letras.filter(([k]) => head.includes(`var(--mc-${k}`)).map(([, f]) => f))].filter((f) => !head.includes(`family=${f.replace(/ /g, '+')}`));
  const link = faltan.length ? `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${faltan.map((f) => `family=${f.replace(/ /g, '+')}:wght@400;500;600;700`).join('&')}&display=swap">\n` : '';
  return `${head}${link}<style id="dw-marca">:root{${v.join(';')}}</style>\n${h.slice(fin)}`;
}

// La imagen del logo de Marca ({ mime, data_url } o null)
export async function logoMarca(env, businessId) {
  const r = await env.DB.prepare("SELECT data_url FROM mc_logos WHERE business_id = ? AND tipo = 'horizontal'").bind(businessId).first()
    || await env.DB.prepare('SELECT logo AS data_url FROM mc_marca WHERE business_id = ? AND logo IS NOT NULL').bind(businessId).first();
  if (!r?.data_url) return null;
  return { mime: /^data:([^;,]+)/.exec(r.data_url)?.[1] || 'image/png', data_url: r.data_url };
}
