// El sitio usa la MARCA del negocio (módulo Marca = fuente única): paleta (principal, acento, fondo, texto), letras de títulos y textos, logo, tono y lema.
// Se aplica AL LEER el sitio (vista previa, publicación, exportación, copia y blog vivo), SIEMPRE (salvo sitios con marco propio):
// no se copia nada, así que un cambio en Marca se ve en el sitio (el blog al instante; las páginas al volver a publicar).
// También salen de Marca el nombre, el contenido real, el contacto y lo que ve Google (tipo, verificación, imagen al compartir e ícono): el sitio no los guarda.
// Los logos de Marca se sirven como imágenes virtuales: img/_marca.png (horizontal; si no, el de la app), img/_icono.png e img/_compartir.png.
import { brandOf, TEMAS, CONTACTO } from '../../lib/marca.js';

export const LOGO_MARCA = 'img/_marca.png', IMAGENES_MARCA = { [LOGO_MARCA]: 'horizontal', 'img/_icono.png': 'icono', 'img/_compartir.png': 'compartir' };
const GOOGLE = { inter: 'Inter', poppins: 'Poppins', montserrat: 'Montserrat', nunito: 'Nunito', lora: 'Lora', space: 'Space Grotesk', opensans: 'Open Sans' };
// Tono de Marca → [tono del sitio, trato]
const TONO = { cercano: ['cercano', 'tu'], formal: ['formal', 'usted'], amable: ['calido', 'tu'], directo: ['directo', 'tu'], divertido: ['juvenil', 'tu'] };
const obj = (v) => { if (v && typeof v === 'object') return v; try { return JSON.parse(v || '{}') || {}; } catch { return {}; } };

// Lo que el sitio toma de Marca (también lo muestra la pantalla)
export async function marcaParaSitio(env, businessId) {
  const b = await brandOf(env, businessId), t = TEMAS[b.color_efectivo] || TEMAS.violeta;
  const hay = new Set((await env.DB.prepare('SELECT tipo FROM mc_logos WHERE business_id = ?').bind(businessId).all()).results.map((x) => x.tipo));
  const [tono, trato] = TONO[b.tono] || TONO.cercano;
  // Paleta y letras: las que se eligieron en Marca → Colores y letras; si no, del color de la app y la tipografía
  const w = b.web || {}, base = GOOGLE[b.tipografia] || 'Inter';
  return { color: b.color_efectivo, color_nombre: t.nombre, p: w.p || t.ui, s: w.s || t.card[0], bg: w.bg || null, ink: w.ink || null, sf: w.sf || null, mu: w.mu || null,
    fuente: w.b || base, fuente_h: w.h || w.b || base, tipografia: b.tipografia, propia: !!b.web,
    tono, trato, tono_marca: b.tono, lema: b.lema, descripcion: b.descripcion, logo: hay.has('horizontal') || b.tiene_logo, nombre: b.nombre,
    contenido: b.ficha.contenido || '', referencias: b.ficha.referencias || '', forma: b.ficha.forma || null, gusta: b.ficha.gusta || '', no_gusta: b.ficha.no_gusta || '', contacto: Object.fromEntries(CONTACTO.filter((k) => b.ficha[k]).map((k) => [k, b.ficha[k]])),
    seo: { indexar: b.ficha.indexar !== false, tipo: b.ficha.tipo || 'Organization', google: b.ficha.google || '', imagen: hay.has('compartir') ? 'img/_compartir.png' : '', favicon: hay.has('icono') ? 'img/_icono.png' : '' } };
}

// Avisos que todo sitio trae creados y APAGADOS, con textos del negocio, para activarlos cuando se quiera. Un bloque ya escrito se respeta.
export function conAvisos(a, m) {
  const x = a || {}, k = m.contacto || {}, wa = String(k.whatsapp || '').replace(/\D/g, ''), link = wa.length >= 8 ? `https://wa.me/${wa}` : k.correo ? `mailto:${k.correo}` : '', n = m.nombre || 'nuestro sitio';
  const items = [wa.length >= 8 && { tipo: 'whatsapp', valor: wa, texto: '', mensaje: `Hola, vengo del sitio web de ${n}. Quiero más información.` }, String(k.telefono || '').replace(/\D/g, '').length >= 7 && { tipo: 'telefono', valor: String(k.telefono).replace(/[^\d+]/g, '').slice(0, 16), texto: '', mensaje: '' },
    k.correo && { tipo: 'correo', valor: k.correo, texto: '', mensaje: '' }, k.direccion && { tipo: 'maps', valor: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(k.direccion)}`, texto: '', mensaje: '' }].filter(Boolean);
  const o = { ...x };
  if (!x.barra?.texto) o.barra = { enlace: link, enlace_texto: link ? 'Escríbenos' : '', ...quitaVacios(x.barra), activo: !!x.barra?.activo, texto: `Te damos la bienvenida a ${n}.`.slice(0, 200) };
  if (!x.emergente?.titulo && !x.emergente?.texto && !x.emergente?.imagen) o.emergente = { imagen: '', boton_texto: link ? 'Escríbenos' : '', boton_href: link, retraso: 3, frecuencia: 'dia', paginas: 'todas', ...quitaVacios(x.emergente), activo: !!x.emergente?.activo, titulo: 'Te damos la bienvenida', texto: 'Cuéntanos qué necesitas y con gusto te ayudamos.' };
  if (!x.flotantes?.items?.length && !x.whatsapp?.activo && !x.whatsapp?.numero && items.length) o.flotantes = { lado: x.flotantes?.lado || 'derecha', activo: !!x.flotantes?.activo, items };
  if (!x.idiomas_boton?.idiomas?.length) o.idiomas_boton = { principal: 'es', ...quitaVacios(x.idiomas_boton), activo: !!x.idiomas_boton?.activo, idiomas: ['en', 'fr', 'de', 'it', 'pt'] };
  return o;
}
const quitaVacios = (b) => Object.fromEntries(Object.entries(b || {}).filter(([, v]) => v !== '' && v != null));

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
  const fo = m.forma || {};   // la forma (estilo, portada, espacio, botones, menú, animaciones) también sale de Marca
  const diseno = { ...d, ...(m.forma ? { estilo: fo.estilo, portada: fo.portada, animaciones: fo.animaciones, ajustes: { ...(d.ajustes || {}), ...fo.ajustes } } : {}), usa_marca: true, colores: { ...(d.colores || {}), ...col }, fuentes: { ...(d.fuentes || {}), h: m.fuente_h, b: m.fuente, hw: m.fuente_h === 'Lora' ? 600 : 700 } };
  const config = { ...c, ...(m.logo ? { logo: LOGO_MARCA } : {}), brief: { ...c.brief, contenido: m.contenido, referencias: m.referencias, gusta: m.gusta, no_gusta: m.no_gusta, tono: m.tono, trato: m.trato }, contacto: { ...c.contacto, ...m.contacto }, seo: m.seo, avisos: conAvisos(c.avisos, m) };
  return { ...s, name: m.nombre || s.name, frase: (marco ? s.frase || m.lema : m.lema || s.frase) || '', diseno: texto ? JSON.stringify(diseno) : diseno, config: texto ? JSON.stringify(config) : config, marca: m };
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

// Una imagen de Marca por su ruta virtual ({ mime, data_url } o null)
export async function imagenMarca(env, businessId, ruta) {
  const tipo = IMAGENES_MARCA[ruta]; if (!tipo) return null;
  const r = await env.DB.prepare('SELECT data_url FROM mc_logos WHERE business_id = ? AND tipo = ?').bind(businessId, tipo).first()
    || (tipo === 'horizontal' ? await env.DB.prepare('SELECT logo AS data_url FROM mc_marca WHERE business_id = ? AND logo IS NOT NULL').bind(businessId).first() : null);
  return r?.data_url ? { mime: /^data:([^;,]+)/.exec(r.data_url)?.[1] || 'image/png', data_url: r.data_url } : null;
}
// Las que usa este sitio, para exportarlo o descargar su copia: { ruta: data_url }
export async function imagenesDeMarca(env, businessId) {
  const out = {};
  for (const ruta of Object.keys(IMAGENES_MARCA)) { const im = await imagenMarca(env, businessId, ruta); if (im) out[ruta] = im.data_url; }
  return out;
}
