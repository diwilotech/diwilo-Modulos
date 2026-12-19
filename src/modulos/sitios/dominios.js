// Dominio propio de un sitio, con la API de Cloudflare (secreto CF_API_TOKEN; vars CF_ACCOUNT_ID, CF_ZONA_SAAS, SITIOS_WORKER, SITIOS_CNAME).
// Dos casos:
//   · El dominio está en la cuenta de Cloudflare de Diwilo (p. ej. diwilo.com o uno transferido): se le pone como «Custom Domain» del Worker
//     que sirve los sitios (SITIOS_WORKER = «diwilo»). Cloudflare crea el DNS y el certificado solo.
//   · El dominio es de otra persona (otro registrador u otra cuenta): «Cloudflare for SaaS». Se crea el custom hostname en la zona de Diwilo
//     (CF_ZONA_SAAS) y una ruta del Worker; la persona solo pone un CNAME hacia SITIOS_CNAME (sitios.diwilo.com) en su DNS.
// El Worker «diwilo» recibe la visita, ve el Host y pide el sitio a Diwilo Modulos (RPC sitioDominio).
// Cambiarlo es solo de Diwilo: panel → Negocios → ficha del negocio → Sitio web.
//   GET    /api/sitios/sitios/:id/dominio            estado (y los registros DNS que faltan)
//   PUT    /api/sitios/sitios/:id/dominio            { dominio, www? } conecta
//   DELETE /api/sitios/sitios/:id/dominio            desconecta (no borra el sitio)
//   Solo Diwilo: GET /api/sitios/cloudflare (estado de la conexión) · POST /api/sitios/cloudflare/preparar (destino CNAME para dominios externos)
//                GET /api/sitios/cloudflare/zonas · GET|POST /api/sitios/cloudflare/zonas/:zona/dns · PATCH|DELETE /api/sitios/cloudflare/zonas/:zona/dns/:rec
import { json, readJson, HttpError } from '../../lib/http.js';
import { one, now } from '../../lib/crud.js';
import { audit } from '../../lib/audit.js';
import { esDiwilo } from '../../lib/contexto.js';

const MOD = 'sitios', B = '/api/sitios', DIWILO = 'diwilo:diwilo';
const API = 'https://api.cloudflare.com/client/v4';
const HOST = /^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const TIPOS_DNS = ['A', 'AAAA', 'CNAME', 'TXT', 'MX', 'NS', 'SRV', 'CAA'];
const parse = (s, d) => { try { return JSON.parse(s) ?? d; } catch { return d; } };
const idOf = (v) => { const n = Number(v); if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, 'Id no válido'); return n; };

let ZONA_SAAS = '';
export const conf = (env) => ({ token: env.CF_API_TOKEN || '', cuenta: env.CF_ACCOUNT_ID || '', zonaSaas: env.CF_ZONA_SAAS || ZONA_SAAS || '', worker: env.SITIOS_WORKER || 'diwilo', cname: env.SITIOS_CNAME || 'sitios.diwilo.com' });
// Id de la zona que recibe los dominios externos: CF_ZONA_SAAS o se busca por nombre (SITIOS_ZONA, diwilo.com) y se recuerda en esta instancia
async function conZonaSaas(env) {
  if (env.CF_ZONA_SAAS || ZONA_SAAS || !env.CF_API_TOKEN) return;
  const z = await cf(env, 'GET', `/zones?name=${encodeURIComponent(env.SITIOS_ZONA || 'diwilo.com')}`).catch(() => []);
  if (z?.[0]) ZONA_SAAS = z[0].id;
}
export function hostDe(v) {
  const h = String(v || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/?#].*$/, '').replace(/\.$/, '');
  if (!HOST.test(h)) throw new HttpError(400, 'Escribe un dominio válido, por ejemplo miclub.org o www.miclub.org');
  return h;
}
const apex = (h) => h.replace(/^www\./, '');

async function cf(env, method, path, body) {
  const k = conf(env);
  if (!k.token) throw new HttpError(409, 'Falta conectar Cloudflare: crea el token y guárdalo como secreto CF_API_TOKEN en Diwilo Modulos (ver la pestaña Dominio)');
  const r = await fetch(API + path, { method, headers: { authorization: `Bearer ${k.token}`, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.success === false) throw new HttpError(r.status === 404 ? 404 : 502, `Cloudflare: ${(d.errors || []).map((e) => e.message).join('; ') || r.status}`);
  return d.result;
}

// Zona de la cuenta que contiene el dominio (miclub.org para www.miclub.org); null si no está en la cuenta
async function zonaDe(env, h) {
  const partes = h.split('.');
  for (let i = 0; i < partes.length - 1; i++) {
    const nombre = partes.slice(i).join('.');
    const z = await cf(env, 'GET', `/zones?name=${encodeURIComponent(nombre)}${conf(env).cuenta ? `&account.id=${conf(env).cuenta}` : ''}`);
    if (z?.length) return z[0];
  }
  return null;
}

async function sitioDe(c, id) {
  const s = await one(c.env, 'SELECT id, name, slug, dominio, dominio_estado, status FROM sw_sitios WHERE id = ? AND business_id = ?', idOf(id), c.businessId);
  if (!s) throw new HttpError(404, 'Ese sitio no existe');
  return { ...s, est: parse(s.dominio_estado, {}) };
}
const guardar = (c, id, dominio, est) => c.env.DB.prepare('UPDATE sw_sitios SET dominio = ?, dominio_estado = ?, updated_at = ? WHERE id = ? AND business_id = ?')
  .bind(dominio, est ? JSON.stringify(est) : null, now(), id, c.businessId).run();

// Lo que la persona debe poner en el DNS de su dominio (dominios externos)
function registros(est, ch) {
  const k = est.cname, h = est.host, out = [];
  out.push({ tipo: 'CNAME', nombre: h, valor: k, nota: h.split('.').length === 2 ? 'Es el dominio raíz: si tu proveedor no deja CNAME en la raíz, usa ALIAS/ANAME o «CNAME flattening», o usa www.' : '' });
  if (ch?.ownership_verification?.name) out.push({ tipo: (ch.ownership_verification.type || 'txt').toUpperCase(), nombre: ch.ownership_verification.name, valor: ch.ownership_verification.value, nota: 'Prueba que el dominio es tuyo' });
  for (const v of ch?.ssl?.validation_records || []) if (v.txt_name) out.push({ tipo: 'TXT', nombre: v.txt_name, valor: v.txt_value, nota: 'Para el certificado (https)' });
  return out;
}

export async function estadoDominio(c, id) {
  await conZonaSaas(c.env);
  const s = await sitioDe(c, id), k = conf(c.env), base = { sitio: s.name, dominio: s.dominio || null, cloudflare: !!k.token, destino_cname: k.cname, publicado: s.status === 'publicado' };
  if (!s.dominio) return { ...base, estado: 'sin_dominio' };
  const est = s.est;
  if (!k.token || !est.modo || est.modo === 'pendiente') return { ...base, estado: 'pendiente', modo: est.modo || 'pendiente', nota: k.token ? 'Toca «Conectar» para terminar.' : 'Guardado. Falta conectar Cloudflare para activarlo.' };
  if (est.modo === 'cuenta') {
    const doms = await cf(c.env, 'GET', `/accounts/${k.cuenta}/workers/domains?service=${encodeURIComponent(k.worker)}`).catch(() => []);
    const activos = est.hosts.filter((h) => doms.some((d) => d.hostname === h));
    return { ...base, estado: activos.length === est.hosts.length ? 'activo' : 'pendiente', modo: 'cuenta', zona: est.zona, hosts: est.hosts, activos,
      nota: 'El dominio está en la cuenta de Cloudflare de Diwilo: el DNS y el certificado los maneja Cloudflare solo.' };
  }
  const ch = await cf(c.env, 'GET', `/zones/${k.zonaSaas}/custom_hostnames/${est.ch_id}`).catch((e) => ({ status: 'error', error: e.message }));
  const listo = ch.status === 'active' && ch.ssl?.status === 'active';
  return { ...base, estado: listo ? 'activo' : 'pendiente', modo: 'externo', host: est.host, estado_cloudflare: ch.status, certificado: ch.ssl?.status || null,
    errores: [...(ch.verification_errors || []), ...(ch.ssl?.validation_errors || []).map((e) => e.message)].filter(Boolean), registros: listo ? [] : registros(est, ch),
    nota: listo ? 'Activo con https.' : 'Pon estos registros en el DNS de tu dominio (donde lo compraste). Puede tardar de minutos a unas horas.' };
}

export async function conectarDominio(c, id, { dominio, www = true } = {}) {
  await conZonaSaas(c.env);
  const s = await sitioDe(c, id), h = hostDe(dominio), k = conf(c.env);
  const otro = await one(c.env, "SELECT id, name FROM sw_sitios WHERE (dominio = ? OR dominio = ?) AND id <> ?", h, apex(h) === h ? `www.${h}` : apex(h), s.id);
  if (otro) throw new HttpError(409, `Ese dominio ya está en otro sitio («${otro.name}»)`);
  if (s.dominio && s.dominio !== h) await quitarDominio(c, id, { silencioso: true });
  if (!k.token) { await guardar(c, s.id, h, { modo: 'pendiente', host: h, www }); await audit(c, `Guardó el dominio ${h} del sitio «${s.name}» (falta Cloudflare)`, { modulo: MOD }); return estadoDominio(c, id); }
  const z = await zonaDe(c.env, h);
  let est;
  if (z) {
    const hosts = [h, ...(www && h === z.name ? [`www.${h}`] : [])];
    for (const host of hosts) await cf(c.env, 'PUT', `/accounts/${k.cuenta}/workers/domains`, { environment: 'production', hostname: host, service: k.worker, zone_id: z.id });
    est = { modo: 'cuenta', zona: z.name, zona_id: z.id, hosts };
  } else {
    if (!k.zonaSaas) throw new HttpError(409, 'Falta CF_ZONA_SAAS (zona de diwilo.com) para recibir dominios externos');
    const ch = await cf(c.env, 'POST', `/zones/${k.zonaSaas}/custom_hostnames`, { hostname: h, ssl: { method: 'http', type: 'dv', settings: { min_tls_version: '1.2' } } });
    const ruta = await cf(c.env, 'POST', `/zones/${k.zonaSaas}/workers/routes`, { pattern: `${h}/*`, script: k.worker }).catch(() => null);
    est = { modo: 'externo', host: h, ch_id: ch.id, ruta_id: ruta?.id || null, cname: k.cname };
  }
  await guardar(c, s.id, h, est);
  await audit(c, `Conectó el dominio ${h} al sitio «${s.name}»`, { modulo: MOD });
  return estadoDominio(c, id);
}

export async function quitarDominio(c, id, { silencioso = false } = {}) {
  await conZonaSaas(c.env);
  const s = await sitioDe(c, id), k = conf(c.env), est = s.est;
  if (k.token && est.modo === 'cuenta') {
    const doms = await cf(c.env, 'GET', `/accounts/${k.cuenta}/workers/domains?service=${encodeURIComponent(k.worker)}`).catch(() => []);
    // diwilo.com y www.diwilo.com son del propio panel: nunca se desconectan desde aquí
    for (const d of doms.filter((x) => est.hosts.includes(x.hostname) && !/^(www\.)?diwilo\.com$/.test(x.hostname))) await cf(c.env, 'DELETE', `/accounts/${k.cuenta}/workers/domains/${d.id}`).catch(() => null);
  } else if (k.token && est.modo === 'externo') {
    if (est.ruta_id) await cf(c.env, 'DELETE', `/zones/${k.zonaSaas}/workers/routes/${est.ruta_id}`).catch(() => null);
    if (est.ch_id) await cf(c.env, 'DELETE', `/zones/${k.zonaSaas}/custom_hostnames/${est.ch_id}`).catch(() => null);
  }
  await guardar(c, s.id, null, null);
  if (!silencioso) await audit(c, `Quitó el dominio ${s.dominio || ''} del sitio «${s.name}»`, { modulo: MOD });
  return { ok: true };
}

// ───────── Solo Diwilo: conexión, destino de dominios externos y DNS de las zonas de la cuenta ─────────
const soloDiwilo = (c) => { if (c.businessId !== DIWILO) throw new HttpError(403, 'Solo desde Diwilo Admin'); };
export async function estadoCloudflare(c) {
  soloDiwilo(c);
  await conZonaSaas(c.env);
  const k = conf(c.env), out = { token: !!k.token, cuenta: !!k.cuenta, zona_saas: !!k.zonaSaas, worker: k.worker, destino_cname: k.cname };
  if (!k.token) return { ...out, listo: false };
  const tk = await cf(c.env, 'GET', '/user/tokens/verify').catch((e) => ({ status: e.message }));
  let saas = null;
  if (k.zonaSaas) saas = await cf(c.env, 'GET', `/zones/${k.zonaSaas}/custom_hostnames/fallback_origin`).catch((e) => ({ status: 'sin_configurar', error: e.message }));
  return { ...out, token_estado: tk.status, destino: saas, listo: tk.status === 'active' };
}
export async function prepararSaas(c) {
  soloDiwilo(c);
  await conZonaSaas(c.env);
  const k = conf(c.env);
  if (!k.zonaSaas) throw new HttpError(409, 'Falta CF_ZONA_SAAS');
  const regs = await cf(c.env, 'GET', `/zones/${k.zonaSaas}/dns_records?name=${encodeURIComponent(k.cname)}`);
  if (!regs.length) await cf(c.env, 'POST', `/zones/${k.zonaSaas}/dns_records`, { type: 'AAAA', name: k.cname, content: '100::', proxied: true, comment: 'Destino de los dominios propios de Sitios web' });
  const rutas = await cf(c.env, 'GET', `/zones/${k.zonaSaas}/workers/routes`);
  if (!rutas.some((r) => r.pattern === `${k.cname}/*`)) await cf(c.env, 'POST', `/zones/${k.zonaSaas}/workers/routes`, { pattern: `${k.cname}/*`, script: k.worker });
  const fo = await cf(c.env, 'PUT', `/zones/${k.zonaSaas}/custom_hostnames/fallback_origin`, { origin: k.cname });
  await audit(c, `Preparó ${k.cname} como destino de los dominios propios`, { modulo: MOD });
  return { ok: true, destino: k.cname, fallback: fo?.status || 'pendiente' };
}
export async function zonas(c) {
  soloDiwilo(c);
  const k = conf(c.env);
  return (await cf(c.env, 'GET', `/zones?per_page=50${k.cuenta ? `&account.id=${k.cuenta}` : ''}`)).map((z) => ({ id: z.id, nombre: z.name, estado: z.status, plan: z.plan?.name, ns: z.name_servers }));
}
const zonaOk = (v) => { if (!/^[a-f0-9]{32}$/.test(v || '')) throw new HttpError(400, 'Zona no válida'); return v; };
const recOk = (v) => { if (!/^[a-f0-9]{32}$/.test(v || '')) throw new HttpError(400, 'Registro no válido'); return v; };
function registroOk(b = {}) {
  const tipo = String(b.tipo || b.type || '').toUpperCase();
  if (!TIPOS_DNS.includes(tipo)) throw new HttpError(400, `Tipo no válido: ${TIPOS_DNS.join(', ')}`);
  const nombre = String(b.nombre || b.name || '').trim().slice(0, 253), valor = String(b.valor || b.content || '').trim().slice(0, 2048);
  if (!nombre || !valor) throw new HttpError(400, 'Falta el nombre o el valor');
  const o = { type: tipo, name: nombre, content: valor, ttl: Number(b.ttl) || 1 };
  if (['A', 'AAAA', 'CNAME'].includes(tipo)) o.proxied = b.proxied !== false && b.proxy !== false;
  if (tipo === 'MX') o.priority = Number(b.prioridad ?? b.priority) || 10;
  if (b.comentario) o.comment = String(b.comentario).slice(0, 100);
  return o;
}
const verRegistro = (r) => ({ id: r.id, tipo: r.type, nombre: r.name, valor: r.content, proxy: r.proxied, ttl: r.ttl, prioridad: r.priority, comentario: r.comment });
export async function dnsListar(c, zona) { soloDiwilo(c); return (await cf(c.env, 'GET', `/zones/${zonaOk(zona)}/dns_records?per_page=300`)).map(verRegistro); }
export async function dnsCrear(c, zona, b) { soloDiwilo(c); const r = await cf(c.env, 'POST', `/zones/${zonaOk(zona)}/dns_records`, registroOk(b)); await audit(c, `Creó el registro DNS ${r.type} ${r.name}`, { modulo: MOD }); return verRegistro(r); }
export async function dnsEditar(c, zona, rec, b) { soloDiwilo(c); const r = await cf(c.env, 'PATCH', `/zones/${zonaOk(zona)}/dns_records/${recOk(rec)}`, registroOk(b)); await audit(c, `Editó el registro DNS ${r.type} ${r.name}`, { modulo: MOD }); return verRegistro(r); }
export async function dnsBorrar(c, zona, rec) { soloDiwilo(c); await cf(c.env, 'DELETE', `/zones/${zonaOk(zona)}/dns_records/${recOk(rec)}`); await audit(c, `Borró un registro DNS de la zona ${zona}`, { modulo: MOD }); return { ok: true }; }

const deDiwilo = (c) => { if (!esDiwilo(c)) throw new HttpError(403, 'El dominio lo maneja Diwilo (Negocios)'); };
export function rutasDominios(r) {
  r.get(`${B}/sitios/:id/dominio`, `tenant:${MOD}`, async (c) => json(await estadoDominio(c, c.params.id)));
  r.put(`${B}/sitios/:id/dominio`, `manager:${MOD}`, async (c) => { deDiwilo(c); return json(await conectarDominio(c, c.params.id, await readJson(c.req))); });
  r.delete(`${B}/sitios/:id/dominio`, `manager:${MOD}`, async (c) => { deDiwilo(c); return json(await quitarDominio(c, c.params.id)); });
  r.get(`${B}/cloudflare`, `manager:${MOD}`, async (c) => json(await estadoCloudflare(c)));
  r.post(`${B}/cloudflare/preparar`, `manager:${MOD}`, async (c) => json(await prepararSaas(c)));
  r.get(`${B}/cloudflare/zonas`, `manager:${MOD}`, async (c) => json({ rows: await zonas(c) }));
  r.get(`${B}/cloudflare/zonas/:zona/dns`, `manager:${MOD}`, async (c) => json({ rows: await dnsListar(c, c.params.zona) }));
  r.post(`${B}/cloudflare/zonas/:zona/dns`, `manager:${MOD}`, async (c) => json(await dnsCrear(c, c.params.zona, await readJson(c.req))));
  r.patch(`${B}/cloudflare/zonas/:zona/dns/:rec`, `manager:${MOD}`, async (c) => json(await dnsEditar(c, c.params.zona, c.params.rec, await readJson(c.req))));
  r.delete(`${B}/cloudflare/zonas/:zona/dns/:rec`, `manager:${MOD}`, async (c) => json(await dnsBorrar(c, c.params.zona, c.params.rec)));
}
