// Diseño de un sitio: valida y completa lo que llega (de Claude, del selector del skill o de la API) contra el catálogo
// y lo convierte en variables CSS (los «tokens»). Un solo estilo manda: lo que no se pide sale del estilo elegido.
import { CATALOGO as C } from './catalogo.js';
import { HttpError } from '../../lib/http.js';

const by = (lista, id) => lista.find((x) => x.id === id);
const HEX = /^#[0-9a-fA-F]{6}$/, FUENTE = /^[A-Za-z0-9][A-Za-z0-9 ]{1,38}$/;
export const ids = (lista) => lista.map((x) => x.id).join(', ');

export function lum(hex) {
  const v = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}
export const onColor = (hex) => (lum(hex) > 0.45 ? '#111111' : '#ffffff');

// El JSON que exporta el selector (estilo:{id}, paleta:{id,fondo…}, fuentes:{titulos,texto}, animaciones:[{id}]) se aplana al mismo formato de las herramientas
export function leerBrief(x = {}) {
  const idDe = (v) => (v && typeof v === 'object' ? v.id : v);
  const p = x.paleta && typeof x.paleta === 'object' ? x.paleta : null, f = x.fuentes || {};
  return {
    tipo: idDe(x.tipo ?? x.sitio?.tipo), estilo: idDe(x.estilo), paleta: idDe(x.paleta),
    colores: x.colores || (p && p.principal ? { bg: p.fondo, sf: p.superficie, ink: p.texto, mu: p.apagado, p: p.principal, s: p.acento } : undefined),
    fuentes: (f.titulos || f.texto || f.h || f.b || f.par) ? { h: f.h || f.titulos, b: f.b || f.texto, hw: f.hw || f.pesoTitulos || f.peso, par: f.par } : undefined,
    portada: idDe(x.portada), animaciones: Array.isArray(x.animaciones) ? x.animaciones.map(idDe) : undefined,
    secciones: Array.isArray(x.secciones) ? x.secciones.map(idDe) : undefined,
    ajustes: x.ajustes ? Object.fromEntries(Object.entries({ dens: x.ajustes.dens ?? x.ajustes.densidad, bot: x.ajustes.bot ?? x.ajustes.botones, menu: x.ajustes.menu, pila: x.ajustes.pila ?? x.ajustes.construccion }).filter(([, v]) => v != null && v !== '')) : undefined,
  };
}

// previo = diseño ya guardado (para editar solo una parte). Devuelve el diseño completo y válido.
export function normalizarDiseno(entrada = {}, previo = null) {
  const x = leerBrief(entrada), base = previo && Object.keys(previo).length ? previo : null;
  const estiloId = x.estilo ?? base?.estilo ?? 'corporativo', e = by(C.estilos, estiloId);
  if (!e) throw new HttpError(400, `Estilo no válido «${estiloId}». Opciones: ${ids(C.estilos)}`);
  const estiloCambio = !!base && x.estilo && x.estilo !== base.estilo;
  const usar = (nuevo, previoVal, porEstilo) => nuevo ?? (estiloCambio ? porEstilo : previoVal ?? porEstilo);

  const palId = usar(x.paleta, base?.paleta, e.pal), pal = by(C.paletas, palId);
  if (!pal) throw new HttpError(400, `Paleta no válida «${palId}». Opciones: ${ids(C.paletas)}`);
  const colores = { bg: pal.bg, sf: pal.sf, ink: pal.ink, mu: pal.mu, p: pal.p, s: pal.s };
  const ajuste = x.colores ?? (x.paleta ? null : (estiloCambio ? null : base?.colores_ajustados)) ?? null;
  if (ajuste) for (const k of Object.keys(colores)) if (ajuste[k] != null) { if (!HEX.test(ajuste[k])) throw new HttpError(400, `Color no válido en «${k}»: usa #RRGGBB`); colores[k] = ajuste[k].toLowerCase(); }

  const par = by(C.pares, usar(x.fuentes?.par, base?.par, e.par)) || by(C.pares, e.par);
  const pf = x.fuentes;
  const h = pf?.h ?? (estiloCambio || !base ? par.h : base.fuentes.h), b = pf?.b ?? (estiloCambio || !base ? par.b : base.fuentes.b);
  let hw = Number(pf?.hw ?? (estiloCambio || !base ? par.hw : base.fuentes.hw));
  for (const [k, v] of [['títulos', h], ['texto', b]]) if (!FUENTE.test(String(v))) throw new HttpError(400, `Fuente de ${k} no válida: usa el nombre exacto de Google Fonts`);
  if (!Number.isInteger(hw) || hw < 100 || hw > 900 || hw % 100) hw = par.hw;
  if (C.fuentes400.includes(h)) hw = 400;

  const portada = usar(x.portada, base?.portada, e.hero);
  if (!by(C.heroes, portada)) throw new HttpError(400, `Portada no válida «${portada}». Opciones: ${ids(C.heroes)}`);
  const animaciones = [...new Set(x.animaciones ?? base?.animaciones ?? ['fade-up', 'count', 'lift'])];
  for (const a of animaciones) if (!by(C.animaciones, a)) throw new HttpError(400, `Animación no válida «${a}». Opciones: ${ids(C.animaciones)}`);
  const tipo = x.tipo ?? base?.tipo ?? null;
  if (tipo && !by(C.tipos, tipo)) throw new HttpError(400, `Tipo de sitio no válido «${tipo}». Opciones: ${ids(C.tipos)}`);
  const secciones = x.secciones ?? base?.secciones ?? (tipo ? by(C.tipos, tipo).sec : ['hero', 'quienes', 'servicios', 'contacto', 'footer']);
  for (const s of secciones) if (!by(C.secciones, s)) throw new HttpError(400, `Sección no válida «${s}». Opciones: ${ids(C.secciones)}`);
  const aj = { dens: 'normal', bot: 'suave', menu: 'fijo', pila: 'wp-elementor', ...(base?.ajustes || {}), ...(x.ajustes || {}) };
  for (const [k, lista] of [['dens', C.extras.densidad], ['bot', C.extras.botones], ['menu', C.extras.menu], ['pila', C.extras.pila]]) if (!lista.some((o) => o[0] === aj[k])) throw new HttpError(400, `Ajuste «${k}» no válido: ${lista.map((o) => o[0]).join(', ')}`);

  const coloresAjustados = Object.keys(colores).some((k) => colores[k] !== pal[k]) ? { ...colores } : null;
  const usa_marca = typeof entrada.usa_marca === 'boolean' ? entrada.usa_marca : !!base?.usa_marca;   // color, letra, logo y tono salen de Marca (marca.js)
  return { usa_marca, tipo, estilo: e.id, paleta: pal.id, colores, colores_ajustados: coloresAjustados, par: par.id, fuentes: { h, b, hw }, portada, animaciones, secciones, ajustes: aj };
}

const sombra = (sh) => (sh === 'soft' ? '0 10px 26px rgba(10,20,40,.13)' : sh === 'hard' ? '5px 5px 0 var(--ink)' : sh === 'glow' ? '0 0 0 1px color-mix(in srgb,var(--p) 45%,transparent),0 8px 34px color-mix(in srgb,var(--p) 40%,transparent)' : 'none');
const RADIO_BOTON = { recto: 0, suave: 8, redondo: 16, pildora: 999 };

// Bloque :root con todas las variables del sitio
export function tokensCss(d) {
  const e = by(C.estilos, d.estilo), c = d.colores, sp = { compacta: 56, normal: 88, airy: 124 }[d.ajustes.dens] * (e.dens === 'airy' && d.ajustes.dens === 'normal' ? 1.3 : 1);
  return `:root{--bg:${c.bg};--surface:${c.sf};--ink:${c.ink};--muted:${c.mu};--p:${c.p};--s:${c.s};--on-p:${onColor(c.p)};--on-s:${onColor(c.s)};` +
    `--fh:'${d.fuentes.h}',system-ui,sans-serif;--fb:'${d.fuentes.b}',system-ui,sans-serif;--hw:${d.fuentes.hw};--ht:${e.ht ? 'uppercase' : 'none'};` +
    `--r:${e.r}px;--r-btn:${RADIO_BOTON[d.ajustes.bot]}px;--bw:${e.b}px;--sombra:${sombra(e.sh)};--sp:${Math.round(sp)}px}`;
}
export const fontsUrl = (d) => 'https://fonts.googleapis.com/css2?' + [...new Set([d.fuentes.h, d.fuentes.b])].map((f) => `family=${f.replace(/ /g, '+')}${C.fuentes400.includes(f) ? '' : ':wght@400;600;700;800'}`).join('&') + '&display=swap';
export const estiloDe = (d) => by(C.estilos, d.estilo);

// Lo que ve la IA al elegir: sin el HTML de las portadas
export function catalogoPublico(seccion) {
  const t = {
    tipos: () => C.tipos.map(({ id, n, d, ref, est, sec }) => ({ id, nombre: n, descripcion: d, referencia: ref, estilos_sugeridos: est, secciones_tipicas: sec })),
    estilos: () => C.estilos.map(({ id, n, d, ref, pal, par, hero, tx, al }) => ({ id, nombre: n, descripcion: d, ...(ref ? { referencia: ref } : {}), paleta: pal, fuentes: par, portada: hero, textura: tx, alineacion: al })),
    paletas: () => C.paletas.map(({ id, n, ref, p, s, bg, dark }) => ({ id, nombre: n, ...(ref ? { referencia: ref } : {}), principal: p, acento: s, fondo: bg, oscura: !!dark })),
    pares: () => C.pares.map(({ id, n, h, b, m }) => ({ id, nombre: n, titulos: h, texto: b, ambiente: m })),
    portadas: () => C.heroes.map(({ id, n, d, uso }) => ({ id, nombre: n, descripcion: d, va_bien_en: uso })),
    animaciones: () => C.animaciones.map(({ id, n, c, t, d }) => ({ id, nombre: n, categoria: C.animCats[c], tipo: t, descripcion: d })),
    secciones: () => C.secciones.map(({ id, n, d }) => ({ id, nombre: n, descripcion: d })),
    fuentes: () => C.fuentes,
  };
  if (seccion === 'todo') return { ...Object.fromEntries(Object.entries(t).map(([k, f]) => [k, f()])), ajustes: C.extras };
  if (seccion) { if (!t[seccion]) throw new HttpError(400, `Sección del catálogo no válida: ${Object.keys(t).join(', ')}`); return { [seccion]: t[seccion]() }; }
  return Object.fromEntries(Object.entries(t).filter(([k]) => k !== 'fuentes').map(([k, f]) => [k, f().length]));
}
