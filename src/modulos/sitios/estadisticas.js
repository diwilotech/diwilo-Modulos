// Visitas de los sitios publicados: lo que envía el medidor (ANALITICA_JS de render.js, POST a «_e») y las estadísticas de «En vivo».
// Sin cookies ni datos personales: el visitante es una huella que cambia cada día (la IP no se guarda).
import { HttpError } from '../../lib/http.js';
import { all, one, now } from '../../lib/crud.js';

const DIA = 86400000, CO = 18000000;   // los días se cuentan en hora de Colombia
const T = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
export const PAGINA_EV = /^(?:[a-z0-9-]{1,40}\/){0,2}[a-z0-9][a-z0-9-]{0,140}\.html$/;
const MAX_EVENTOS_SITIO = 60000, ROBOT = /bot|crawl|spider|slurp|preview|headless/i;
const diasDe = (d, def) => Math.min(Math.max(Number(d) || def, 1), 90);

// { p: 'index.html', w: 'm'|'d', r?: 'google.com', u?: [fuente, medio, campaña], e: [['v'] | ['c', x 0..1, y px] | ['s', 0, % 0..100] | ['w', texto] | ['b', texto]] }
export function eventosValidos(texto) {
  let b; try { b = JSON.parse(String(texto || '').slice(0, 6000)); } catch { return null; }
  if (!b || !PAGINA_EV.test(b.p || '') || !['m', 'd'].includes(b.w) || !Array.isArray(b.e)) return null;
  const out = [];
  for (const e of b.e.slice(0, 20)) {
    if (!Array.isArray(e)) continue;
    if (e[0] === 'v') out.push(['v', null, null, null]);
    else if (e[0] === 'c' && Number(e[1]) >= 0 && Number(e[1]) <= 1 && Number(e[2]) >= 0 && Number(e[2]) < 100000) out.push(['c', Math.round(e[1] * 1000) / 1000, Math.round(e[2]), null]);
    else if (e[0] === 's' && Number(e[2]) >= 0 && Number(e[2]) <= 100) out.push(['s', null, Math.round(e[2]), null]);
    else if (e[0] === 'w' || e[0] === 'b') out.push([e[0], null, null, T(e[1], 60) || null]);
  }
  const ref = /^[a-z0-9.-]{3,100}$/i.test(b.r || '') ? b.r.toLowerCase().replace(/^www\./, '') : null;
  const u = Array.isArray(b.u) ? b.u.map((x) => T(x, 60)) : [];
  return out.length ? { pagina: b.p, equipo: b.w, ref, utm: u[0] || u[2] ? `${u[0] || '(sin fuente)'} / ${u[2] || u[1] || '-'}` : null, eventos: out } : null;
}

async function huella(env, siteId, ip, ua) {
  if (!ip) return null;
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${env.CLAVES_KEK || ''}|${Math.floor((now() - CO) / DIA)}|${siteId}|${ip}|${ua}`));
  return [...new Uint8Array(b)].slice(0, 8).map((x) => x.toString(16).padStart(2, '0')).join('');
}

// ip y pais los manda la app que sirve el sitio (handleSitio); si no llegan, se cuenta igual sin visitante ni país
export async function registrarEventos(env, s, texto, { ua = '', ip = '', pais = '' } = {}) {
  const ok = { status: 204, headers: { 'cache-control': 'no-store' }, body: '' }, v = eventosValidos(texto);
  if (!v) return { status: 400, headers: { 'content-type': 'text/plain; charset=utf-8' }, body: 'Datos no válidos' };
  if (ROBOT.test(ua)) return ok;
  const total = (await env.DB.prepare('SELECT COUNT(*) n FROM sw_eventos WHERE site_id = ?').bind(s.id).first()).n;
  if (total >= MAX_EVENTOS_SITIO) return ok;   // tope por sitio: no se llena la base
  const t = now(), vis = await huella(env, s.id, ip, ua), cc = /^[A-Z]{2}$/.test(pais || '') && pais !== 'XX' ? pais : null;
  const ins = env.DB.prepare('INSERT INTO sw_eventos (business_id, site_id, pagina, equipo, tipo, x, y, ts, visitante, pais, ref, utm, etiqueta) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  await env.DB.batch(v.eventos.map((e) => ins.bind(s.business_id, s.id, v.pagina, v.equipo, e[0], e[1], e[2], t, vis, cc, e[0] === 'v' ? v.ref : null, e[0] === 'v' ? v.utm : null, e[3])));
  if (Math.random() < 0.02) await env.DB.prepare('DELETE FROM sw_eventos WHERE site_id = ? AND ts < ?').bind(s.id, t - 90 * DIA).run();   // se guardan 90 días
  return ok;
}

const sitioDe = async (c, id) => { const s = await one(c.env, 'SELECT id FROM sw_sitios WHERE id = ? AND business_id = ?', id, c.businessId); if (!s) throw new HttpError(404, 'Ese sitio no existe'); return s; };

// Misma forma que /admin/api/stats de diwilo.com: la pantalla usa el mismo tablero
export async function estadisticas(c, id, dias = 7) {
  await sitioDe(c, id);
  const d = diasDe(dias, 7), desde = now() - d * DIA, W = 'site_id = ? AND business_id = ? AND ts >= ?', p = [id, c.businessId, desde];
  const grupo = (k, extra = '') => all(c.env, `SELECT ${k} k, COUNT(*) n FROM sw_eventos WHERE ${W} AND tipo = 'v' ${extra} GROUP BY k ORDER BY n DESC LIMIT 8`, ...p);
  const [kpi, men, vivo, serie, pages, refs, utm, countries, devices, porPagina] = await Promise.all([
    one(c.env, `SELECT SUM(tipo = 'v') views, COUNT(DISTINCT CASE WHEN tipo = 'v' THEN visitante END) visitors, SUM(tipo = 'w') whatsapp, SUM(tipo = 'b') botones FROM sw_eventos WHERE ${W}`, ...p),
    one(c.env, 'SELECT COUNT(*) n FROM sw_mensajes WHERE site_id = ? AND business_id = ? AND created_at >= ?', ...p),
    one(c.env, `SELECT COUNT(DISTINCT COALESCE(visitante, equipo)) n FROM sw_eventos WHERE ${W}`, id, c.businessId, now() - 300000),
    all(c.env, `SELECT ((ts - ${CO}) / ${DIA}) d, COUNT(*) views, COUNT(DISTINCT visitante) visitors FROM sw_eventos WHERE ${W} AND tipo = 'v' GROUP BY d ORDER BY d`, ...p),
    grupo('pagina'), grupo('ref', 'AND ref IS NOT NULL'), grupo('utm', 'AND utm IS NOT NULL'), grupo('pais', 'AND pais IS NOT NULL'), grupo("CASE equipo WHEN 'm' THEN 'Celular' ELSE 'Computador' END"),
    all(c.env, `SELECT pagina, SUM(tipo = 'v') vistas, SUM(tipo = 'c') clics, ROUND(AVG(CASE WHEN tipo = 's' THEN y END)) bajo FROM sw_eventos WHERE ${W} GROUP BY pagina ORDER BY vistas DESC LIMIT 30`, ...p),
  ]);
  return { days: d, live: vivo.n, kpi: { views: kpi.views || 0, visitors: kpi.visitors || 0, whatsapp: kpi.whatsapp || 0, botones: kpi.botones || 0, leads: men.n },
    series: serie.map((r) => ({ date: new Date(r.d * DIA).toISOString().slice(0, 10), views: r.views, visitors: r.visitors })), pages, refs, utm, countries, devices, por_pagina: porPagina };
}

// Últimos 30 minutos (misma forma que /admin/api/live)
export async function enVivo(c, id) {
  await sitioDe(c, id);
  const t = now(), TIPO = { v: 'pageview', w: 'click_whatsapp', b: 'cta' };
  const ev = await all(c.env, "SELECT ts, tipo, pagina, etiqueta, pais, equipo FROM sw_eventos WHERE site_id = ? AND business_id = ? AND ts >= ? AND tipo IN ('v', 'w', 'b') ORDER BY ts DESC LIMIT 60", id, c.businessId, t - 1800000);
  const men = await all(c.env, 'SELECT created_at ts, pagina FROM sw_mensajes WHERE site_id = ? AND business_id = ? AND created_at >= ? ORDER BY created_at DESC LIMIT 20', id, c.businessId, t - 1800000);
  const live = await all(c.env, 'SELECT COALESCE(visitante, equipo) v, MAX(ts) ts FROM sw_eventos WHERE site_id = ? AND business_id = ? AND ts >= ? GROUP BY v', id, c.businessId, t - 300000);
  const eq = { m: 'celular', d: 'computador' };
  return { now: t, live: live.map((x) => ({ ts: x.ts })),
    events: [...ev.map((e) => ({ ts: e.ts, type: TIPO[e.tipo], path: e.pagina, label: e.etiqueta, country: e.pais, device: eq[e.equipo] })), ...men.map((m) => ({ ts: m.ts, type: 'lead', path: m.pagina }))].sort((a, b) => b.ts - a.ts).slice(0, 60) };
}

// Resumen para la IA (sitios.visitas)
export async function analitica(c, id, dias = 30) {
  const e = await estadisticas(c, id, diasDe(dias, 30)), lista = (l) => l.map((x) => ({ nombre: x.k, vistas: x.n }));
  return { dias: e.days, vistas: e.kpi.views, visitantes: e.kpi.visitors, clics: e.por_pagina.reduce((a, x) => a + (x.clics || 0), 0), clics_whatsapp: e.kpi.whatsapp, mensajes: e.kpi.leads,
    movil_pct: e.kpi.views ? Math.round(((e.devices.find((x) => x.k === 'Celular')?.n || 0) / e.kpi.views) * 100) : 0,
    paginas: e.por_pagina.map((x) => ({ pagina: x.pagina, vistas: x.vistas || 0, clics: x.clics || 0, hasta_donde_bajan_pct: x.bajo ?? null })),
    por_dia: e.series.map((x) => ({ dia: x.date, vistas: x.views })), llegan_de: lista(e.refs), campanas: lista(e.utm), paises: lista(e.countries) };
}
export async function calor(c, id, pagina, equipo = 'd', dias = 30) {
  await sitioDe(c, id);
  const pg = String(pagina || 'index.html'), eq = equipo === 'm' ? 'm' : 'd', d = diasDe(dias, 30);
  if (!PAGINA_EV.test(pg)) throw new HttpError(400, 'Página no válida (ej. index.html)');
  const puntos = await all(c.env, `SELECT CAST(ROUND(x * 100) AS INTEGER) cx, (y / 20) * 20 cy, COUNT(*) n FROM sw_eventos WHERE site_id = ? AND business_id = ? AND pagina = ? AND equipo = ? AND tipo = 'c' AND ts >= ? GROUP BY cx, cy ORDER BY n DESC LIMIT 3000`, id, c.businessId, pg, eq, now() - d * DIA);
  return { pagina: pg, equipo: eq, dias: d, clics: puntos.reduce((a, p) => a + p.n, 0), puntos: puntos.map((p) => ({ x: p.cx / 100, y: p.cy, n: p.n })) };
}
