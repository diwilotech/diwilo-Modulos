// Marca e IA (módulo compartido): la marca del negocio y las plantillas de su IA. Ver: todo el equipo; cambiar: propietario y administrador.
//   GET   /api/marca                      marca + opciones (temas, tipografías, tonos) + plantillas + plantillas de ejemplo
//   PUT   /api/marca                      { color, fondo, tipografia, tono, tono_notas, descripcion, lema, web, ficha } (solo lo que llega; web = paleta y letras; ficha = nombre, contenido real, contacto y Google)
//   GET   /api/marca/colores              solo los colores propios (principal, acento, fondo, texto): con ellos se pinta la app (/m/apariencia.js)
//   CRUD  /api/marca/plantillas           plantillas de la IA: canal 'chat' (asistente de la app) o 'mcp' (asistente externo)
//   GET   /api/marca/ia/contexto?canal=   el texto que recibe la IA: tono + plantillas activas del canal (chat | mcp | agente)
//   GET|PUT|DELETE /api/marca/logo        copia del logo del negocio ({ dataUrl }) para el kit (la app guarda el suyo para su menú)
//   GET|PUT|DELETE /api/marca/logos[/:tipo]  logos por uso: horizontal, vertical, icono, letras, oscuro ({ dataUrl })
//   GET|PUT /api/marca/estilo             la forma del sitio web: { estilo, portada, animaciones, ajustes: { dens, bot, menu } } (mc_marca.ficha.forma; el sitio la toma al leerse)
//   GET   /api/marca/kit                  el kit de marca completo (color, CSS, tipografía, tono y prompts listos) para webs, apps, chats y agentes
// El color 'app' sigue el color que el negocio elige en Apariencia de su app (lo envía cada llamada en ctx.business.tema).
// Las tarjetas públicas y los demás módulos leen la marca con brandOf() (src/lib/marca.js).
import { json, readJson, HttpError } from '../../lib/http.js';
import { crud, all, one, now } from '../../lib/crud.js';
import { audit } from '../../lib/audit.js';
import { CATALOGO } from '../sitios/catalogo.js';
import { normalizarDiseno, catalogoPublico } from '../sitios/diseno.js';
import { TEMAS, FUENTES, TONOS, LOGOS as TIPOS_LOGO, TIPOS_ORG, FICHA, CONTACTO, listaWeb, STARTERS, CANALES, COLORES, FONDOS, brandOf, tonoPrompt, kitOf, paleta, temaDe, fuenteDe } from '../../lib/marca.js';

const MOD = 'marca', B = '/api/marca';
const MAX_POR_CANAL = 20;
const LOGO = /^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/;

const revisar = (row) => {
  if (row.nombre && row.nombre.length > 80) throw new HttpError(400, 'El nombre es muy largo (máximo 80 letras)');
  if (row.instrucciones && row.instrucciones.length > 2000) throw new HttpError(400, 'Las instrucciones son muy largas (máximo 2000 letras)');
};

export const ENTITIES = {
  plantillas: {
    table: 'mc_plantillas', label: 'la plantilla de IA', title: 'nombre', search: ['nombre'], order: 'canal, created_at',
    fields: { nombre: 'text!', canal: CANALES, instrucciones: 'long!', activa: 'bool+' },
    leer: 'tenant', crear: 'manager', borrar: 'manager',
    async beforeCreate(c, row) {
      revisar(row);
      const n = (await one(c.env, 'SELECT COUNT(*) n FROM mc_plantillas WHERE business_id = ? AND canal = ?', c.businessId, row.canal)).n;
      if (n >= MAX_POR_CANAL) throw new HttpError(400, `Ya tienes ${MAX_POR_CANAL} plantillas para ese canal`);
    },
    beforeUpdate(c, row) { revisar(row); },
  },
};

const api = crud({ get() {}, post() {}, patch() {}, delete() {} }, { base: B, modulo: MOD, entities: ENTITIES }); // solo para list() desde las herramientas

// Paleta y letras del sitio web (y de lo que ven los clientes): colores #rrggbb y letras de Google Fonts. null = volver al color de la app.
const HEX = /^#[0-9a-f]{6}$/i, FUENTE = /^[A-Za-z0-9 ]{2,60}$/;
function limpiarWeb(w) {
  if (w === null) return null;
  if (!w || typeof w !== 'object') throw new HttpError(400, 'web debe ser { p, s, bg, ink, h, b }');
  const o = {};
  for (const [k, n] of [['p', 'Principal'], ['s', 'Acento'], ['bg', 'Fondo'], ['ink', 'Texto'], ['sf', 'Superficie'], ['mu', 'Texto tenue']]) {
    if (w[k] == null || w[k] === '') continue;
    if (!HEX.test(w[k])) throw new HttpError(400, `${n}: usa un color como #1a2b3c`);
    o[k] = w[k].toLowerCase();
  }
  for (const [k, n] of [['h', 'Letra de títulos'], ['b', 'Letra de textos']]) {
    if (w[k] == null || w[k] === '') continue;
    if (!FUENTE.test(String(w[k]).trim())) throw new HttpError(400, `${n}: escribe el nombre de una letra de Google Fonts`);
    o[k] = String(w[k]).trim();
  }
  for (const k of ['paleta', 'par']) if (w[k] && /^[a-z0-9-]{1,40}$/.test(w[k])) o[k] = w[k];
  return Object.keys(o).length ? o : null;
}
const OPC_WEB = {
  paletas: CATALOGO.paletas.map((p) => ({ id: p.id, nombre: p.n, ref: p.ref || '', p: p.p, s: p.s, bg: p.bg, ink: p.ink, sf: p.sf, mu: p.mu })),
  pares: CATALOGO.pares.map((p) => ({ id: p.id, nombre: p.n, h: p.h, b: p.b, ambiente: p.m || '' })),
  fuentes: [...new Set(Object.values(CATALOGO.fuentes).flat())],
  grupos: CATALOGO.fuentes,
};

const coloresDe = (w) => (w?.p ? Object.fromEntries(['p', 's', 'bg', 'ink', 'sf', 'mu'].filter((k) => w[k]).map((k) => [k, w[k]])) : null);

// Ficha del negocio: cambia solo los campos que llegan ('' = quitar). Con soloVacios no pisa lo que ya está escrito (crear o restaurar un sitio).
function limpiarFicha(x) {
  if (!x || typeof x !== 'object') throw new HttpError(400, 'ficha debe ser un objeto');
  const o = {};
  for (const [k, max] of Object.entries(FICHA)) if (x[k] !== undefined) o[k] = String(x[k] ?? '').trim().slice(0, max);
  if (o.whatsapp) o.whatsapp = o.whatsapp.replace(/\D/g, '').slice(0, 15);
  if (o.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.correo)) throw new HttpError(400, 'Ese correo no es válido');
  if (o.tipo && !TIPOS_ORG[o.tipo]) throw new HttpError(400, `Tipo no válido: ${Object.keys(TIPOS_ORG).join(', ')}`);
  if (o.google) { o.google = /content="([^"]+)"/.exec(o.google)?.[1] || o.google; if (!/^[A-Za-z0-9_-]{10,80}$/.test(o.google)) throw new HttpError(400, 'La verificación de Google es el código de Search Console (letras y números)'); }
  if (x.indexar !== undefined) o.indexar = x.indexar !== false;
  return o;
}
export async function guardarFicha(c, cambios, { soloVacios = false } = {}) {
  const nuevos = limpiarFicha(cambios), ficha = { ...(await brandOf(c.env, c.businessId)).ficha };
  for (const [k, v] of Object.entries(nuevos)) {
    if (soloVacios && ficha[k]) continue;
    if (v === '' || (k === 'indexar' && v)) delete ficha[k]; else ficha[k] = v;
  }
  const t = now();
  await c.env.DB.prepare(`INSERT INTO mc_marca (business_id, ficha, updated_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(business_id) DO UPDATE SET ficha = excluded.ficha, updated_by = excluded.updated_by, updated_at = excluded.updated_at`).bind(c.businessId, JSON.stringify(ficha), c.session?.email || null, t, t).run();
  await audit(c, 'Cambió los datos del negocio en Marca', { modulo: MOD, detalle: { campos: Object.keys(nuevos) } });
}

// La forma del sitio (estilo, portada, espacio, botones, menú y animaciones). Vive en Marca: existe antes que el sitio.
const formaDe = (d) => ({ estilo: d.estilo, portada: d.portada, animaciones: d.animaciones || [], ajustes: { dens: d.ajustes?.dens, bot: d.ajustes?.bot, menu: d.ajustes?.menu } });
export async function guardarForma(c, x, { soloVacios = false } = {}) {
  const ficha = { ...(await brandOf(c.env, c.businessId)).ficha };
  if (soloVacios && ficha.forma) return ficha.forma;
  ficha.forma = formaDe(normalizarDiseno({ estilo: x.estilo, portada: x.portada, animaciones: x.animaciones, ajustes: x.ajustes }, ficha.forma ? normalizarDiseno(ficha.forma) : null));
  const t = now();
  await c.env.DB.prepare(`INSERT INTO mc_marca (business_id, ficha, updated_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(business_id) DO UPDATE SET ficha = excluded.ficha, updated_by = excluded.updated_by, updated_at = excluded.updated_at`).bind(c.businessId, JSON.stringify(ficha), c.session?.email || null, t, t).run();
  await audit(c, 'Cambió el estilo del sitio en Marca', { modulo: MOD });
  return ficha.forma;
}
// El sitio del negocio, si ya lo tiene: su forma de antes y si es un diseño a la medida (por partes o con marco propio)
async function sitioDe(c) {
  const s = await one(c.env, 'SELECT diseno, config FROM sw_sitios WHERE business_id = ? LIMIT 1', c.businessId);
  if (!s) return null;
  const j = (v) => { try { return JSON.parse(v || '{}') || {}; } catch { return {}; } }, cf = j(s.config);
  return { diseno: j(s.diseno), a_la_medida: !!(cf.partes || cf.marco?.head) };
}

export async function saveMarca(c, b) {
  const cur = await brandOf(c.env, c.businessId);
  const next = { color: cur.color, fondo: cur.fondo, tipografia: cur.tipografia, tono: cur.tono, tono_notas: cur.tono_notas, descripcion: cur.descripcion, lema: cur.lema };
  if (b.color !== undefined) { if (!COLORES.includes(b.color)) throw new HttpError(400, 'Color no válido'); next.color = b.color; }
  if (b.fondo !== undefined) { if (!FONDOS[b.fondo]) throw new HttpError(400, 'Fondo no válido (negro, blanco o igual que la app)'); next.fondo = b.fondo; }
  if (b.tipografia !== undefined) { if (!FUENTES[b.tipografia]) throw new HttpError(400, 'Tipografía no válida'); next.tipografia = b.tipografia; }
  if (b.tono !== undefined) { if (!TONOS[b.tono]) throw new HttpError(400, 'Tono no válido'); next.tono = b.tono; }
  if (b.tono_notas !== undefined) next.tono_notas = String(b.tono_notas || '').trim().slice(0, 500);
  if (b.descripcion !== undefined) next.descripcion = String(b.descripcion || '').trim().slice(0, 600);
  if (b.lema !== undefined) next.lema = String(b.lema || '').trim().slice(0, 80);
  const web = b.web === undefined ? undefined : limpiarWeb(b.web);
  if (b.ficha !== undefined) await guardarFicha(c, b.ficha);
  const t = now();
  await c.env.DB.prepare(`INSERT INTO mc_marca (business_id, color, fondo, tipografia, tono, tono_notas, descripcion, lema, updated_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(business_id) DO UPDATE SET color = excluded.color, fondo = excluded.fondo, tipografia = excluded.tipografia, tono = excluded.tono, tono_notas = excluded.tono_notas, descripcion = excluded.descripcion, lema = excluded.lema, updated_by = excluded.updated_by, updated_at = excluded.updated_at`)
    .bind(c.businessId, next.color, next.fondo, next.tipografia, next.tono, next.tono_notas || null, next.descripcion || null, next.lema || null, c.session?.email || null, t, t).run();
  if (web !== undefined) await c.env.DB.prepare('UPDATE mc_marca SET web = ? WHERE business_id = ?').bind(web ? JSON.stringify(web) : null, c.businessId).run();
  await audit(c, 'Cambió la marca del negocio', { modulo: MOD, detalle: { ...next, ...(web !== undefined ? { web } : {}) } });
  return brandOf(c.env, c.businessId);
}

// Lo que recibe la IA: el tono y las plantillas activas del canal.
export async function contexto(c, canal) {
  if (!CANALES.includes(canal)) throw new HttpError(400, 'Canal no válido (chat, mcp o agente)');
  const b = await brandOf(c.env, c.businessId);
  const plantillas = await all(c.env, 'SELECT id, nombre, instrucciones FROM mc_plantillas WHERE business_id = ? AND canal = ? AND activa = 1 ORDER BY created_at', c.businessId, canal);
  return {
    canal, tono: b.tono, plantillas: plantillas.map(({ id, nombre }) => ({ id, nombre })),
    prompt: [tonoPrompt(b), ...plantillas.map((p) => `## ${p.nombre}\n${p.instrucciones}`)].join('\n\n'),
  };
}

export const guia = async (c) => {
  const b = await brandOf(c.env, c.businessId);
  return {
    negocio: b.ficha.nombre || c.ctx?.business?.name || null, contenido: b.ficha.contenido || null, referencias: b.ficha.referencias || null, le_gusta: b.ficha.gusta || null, no_le_gusta: b.ficha.no_gusta || null, contacto: Object.fromEntries(CONTACTO.filter((k) => b.ficha[k]).map((k) => [k, b.ficha[k]])), descripcion: b.descripcion || null, lema: b.lema || null, color: b.web?.p ? `principal ${b.web.p}${b.web.s ? `, acento ${b.web.s}` : ''}${b.web.bg ? `, fondo ${b.web.bg}` : ''}${b.web.ink ? `, texto ${b.web.ink}` : ''}` : temaDe(b).nombre, tipografia: fuenteDe(b).nombre, letra_titulos: b.web?.h || fuenteDe(b).nombre,
    tono: { id: b.tono, nombre: TONOS[b.tono].nombre, regla: TONOS[b.tono].regla, notas: b.tono_notas || null },
    plantillas: await all(c.env, "SELECT nombre, instrucciones FROM mc_plantillas WHERE business_id = ? AND canal = 'mcp' AND activa = 1 ORDER BY created_at", c.businessId),
    instruccion: 'Sigue este tono en todo texto que escribas para los clientes del negocio y aplica las plantillas activas.',
  };
};

export { api as plantillasApi };

export function routes(r) {
  crud(r, { base: B, modulo: MOD, entities: ENTITIES });
  r.get(B, `tenant:${MOD}`, async (c) => {
    const marca = await brandOf(c.env, c.businessId);
    const tipos = (await all(c.env, 'SELECT tipo FROM mc_logos WHERE business_id = ?', c.businessId)).map((x) => x.tipo);
    return json({
      lista_web: listaWeb(marca, tipos, !!c.ctx?.business?.logo, !!(await sitioDe(c))),
      marca: { ...marca, tema_nombre: TEMAS[marca.tema_app].nombre, paleta: paleta(temaDe(marca).ui), fuente: fuenteDe(marca) },
      negocio: { nombre: marca.ficha.nombre || c.ctx?.business?.name || null, logo: c.ctx?.business?.logo || null },
      opciones: {
        temas: Object.entries(TEMAS).filter(([, t]) => !t.apps || t.apps.includes(c.ctx?.app)).map(([id, t]) => ({ id, nombre: t.nombre, color: t.ui, card: t.card[0], paleta: paleta(t.ui) })),
        fuentes: Object.entries(FUENTES).map(([id, f]) => ({ id, nombre: f.nombre, familia: f.familia, google: f.google })),
        fondos: Object.entries(FONDOS).map(([id, nombre]) => ({ id, nombre })),
        tonos: Object.entries(TONOS).map(([id, t]) => ({ id, nombre: t.nombre, ejemplo: t.ejemplo })),
        web: OPC_WEB, tipos: TIPOS_ORG,
      },
      plantillas: await api.list(c, 'plantillas'), starters: STARTERS, limite: MAX_POR_CANAL,
    });
  });
  r.put(B, `manager:${MOD}`, async (c) => json({ marca: await saveMarca(c, await readJson(c.req)) }));
  r.get(`${B}/estilo`, `tenant:${MOD}`, async (c) => {
    const f = (await brandOf(c.env, c.businessId)).ficha.forma, s = await sitioDe(c), t = catalogoPublico('todo');
    return json({ forma: formaDe(normalizarDiseno(f || (s?.diseno.estilo ? formaDe(s.diseno) : {}))), guardada: !!f, sitio: !!s, a_la_medida: !!s?.a_la_medida,
      opciones: { estilos: t.estilos, portadas: t.portadas, animaciones: t.animaciones, densidad: t.ajustes.densidad, botones: t.ajustes.botones, menu: t.ajustes.menu } });
  });
  r.put(`${B}/estilo`, `manager:${MOD}`, async (c) => json({ forma: await guardarForma(c, await readJson(c.req)) }));
  // Solo los 4 colores (lo pide /m/apariencia.js al abrir la app): { web: { p, s, bg, ink, sf, mu } | null }
  r.get(`${B}/colores`, `tenant:${MOD}`, async (c) => json({ web: coloresDe((await brandOf(c.env, c.businessId)).web) }));
  r.get(`${B}/kit`, `tenant:${MOD}`, async (c) => json(await kitOf(c.env, c.businessId, c.ctx?.business?.name || null, { logo: c.url.searchParams.get('logo') === '1' })));
  // data_url = el logo de la app; efectivo = el que se muestra si ese falta: el ícono, el vertical o el horizontal
  r.get(`${B}/logo`, `tenant:${MOD}`, async (c) => {
    const data_url = (await one(c.env, 'SELECT logo FROM mc_marca WHERE business_id = ?', c.businessId))?.logo || null;
    const otro = data_url ? null : await one(c.env, "SELECT tipo, data_url FROM mc_logos WHERE business_id = ? AND tipo IN ('icono','vertical','horizontal') ORDER BY CASE tipo WHEN 'icono' THEN 0 WHEN 'vertical' THEN 1 ELSE 2 END LIMIT 1", c.businessId);
    return json({ data_url, efectivo: data_url ? { tipo: 'app', data_url } : otro || null });
  });
  r.put(`${B}/logo`, `manager:${MOD}`, async (c) => {
    const url = String((await readJson(c.req)).dataUrl || '');
    if (!LOGO.test(url)) throw new HttpError(400, 'El logo debe ser una imagen PNG, JPG, WEBP o SVG');
    if (url.length > 420000) throw new HttpError(400, 'El logo pesa más de 300 KB');
    const t = now();
    await c.env.DB.prepare(`INSERT INTO mc_marca (business_id, logo, updated_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(business_id) DO UPDATE SET logo = excluded.logo, updated_by = excluded.updated_by, updated_at = excluded.updated_at`).bind(c.businessId, url, c.session?.email || null, t, t).run();
    await audit(c, 'Cambió el logo del negocio', { modulo: MOD });
    return json({ ok: true });
  });
  r.delete(`${B}/logo`, `manager:${MOD}`, async (c) => {
    await c.env.DB.prepare('UPDATE mc_marca SET logo = NULL, updated_at = ? WHERE business_id = ?').bind(now(), c.businessId).run();
    await audit(c, 'Quitó el logo del negocio', { modulo: MOD });
    return json({ ok: true });
  });
  // Logos por uso (horizontal, vertical, ícono, solo letras, fondo oscuro)
  r.get(`${B}/logos`, `tenant:${MOD}`, async (c) => {
    const rows = await all(c.env, 'SELECT tipo, data_url, updated_at FROM mc_logos WHERE business_id = ? ORDER BY tipo', c.businessId);
    return json({ tipos: Object.entries(TIPOS_LOGO).map(([id, nombre]) => ({ id, nombre })), logos: rows });
  });
  r.put(`${B}/logos/:tipo`, `manager:${MOD}`, async (c) => {
    if (!TIPOS_LOGO[c.params.tipo]) throw new HttpError(400, 'Tipo de logo no válido');
    const url = String((await readJson(c.req)).dataUrl || '');
    if (!LOGO.test(url)) throw new HttpError(400, 'El logo debe ser una imagen PNG, JPG, WEBP o SVG');
    if (url.length > 420000) throw new HttpError(400, 'El logo pesa más de 300 KB');
    await c.env.DB.prepare(`INSERT INTO mc_logos (business_id, tipo, data_url, updated_at) VALUES (?, ?, ?, ?)
      ON CONFLICT(business_id, tipo) DO UPDATE SET data_url = excluded.data_url, updated_at = excluded.updated_at`).bind(c.businessId, c.params.tipo, url, now()).run();
    await audit(c, `Cambió el logo «${TIPOS_LOGO[c.params.tipo]}» del negocio`, { modulo: MOD });
    return json({ ok: true });
  });
  r.delete(`${B}/logos/:tipo`, `manager:${MOD}`, async (c) => {
    if (!TIPOS_LOGO[c.params.tipo]) throw new HttpError(400, 'Tipo de logo no válido');
    await c.env.DB.prepare('DELETE FROM mc_logos WHERE business_id = ? AND tipo = ?').bind(c.businessId, c.params.tipo).run();
    await audit(c, `Quitó el logo «${TIPOS_LOGO[c.params.tipo]}» del negocio`, { modulo: MOD });
    return json({ ok: true });
  });
  r.get(`${B}/ia/contexto`, `tenant:${MOD}`, async (c) => json(await contexto(c, c.url.searchParams.get('canal') || 'chat')));
}
