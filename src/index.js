// Diwilo Modulos — Worker central de los módulos horizontales (Finanzas, Marketing…) para todas las apps de Diwilo.
// No tiene dominio ni ruta pública: cada app lo llama por service binding con "entrypoint": "Modulos" (RPC).
// La app pone las pantallas (su shell, su tema, su login) y verifica sesión, negocio, rol y que el módulo esté activo;
// aquí viven los datos (D1, por «<app>:<negocio>»), la lógica, las herramientas de IA y el código de las páginas.
//
//   catalog()                         manifiestos de los módulos (la app arma su menú y Diwilo su catálogo)
//   call(ctx, { method, path, query, body })  API de un módulo (/api/<modulo>/…) -> { status, headers, body, audit }
//   tools() · tool(ctx, name, args)   herramientas de IA (las publica el MCP de cada app)
//   asset(path)                       código de las páginas (/m/<modulo>.js y .html) -> { status, type, body }
//   link(app, slug) · click(app, id)  links de rastreo públicos (/l/:slug en el dominio de la app)
//   validar(app, code, origin)        validación pública de documentos (/validar/:código en el dominio de la app)
//   tarjeta(app, rest, origin, opts)  tarjetas de presentación públicas (/c/… en el dominio de la app)
//   marca(app, businessId)            kit de marca de un negocio (color, CSS, tipografía, tono y prompts de IA) para otro Worker
//   chat(app, rest, opts)             chats de clientes públicos (/chat/<slug>… en el dominio de la app): página, widget.js y mensajes
//   whatsapp(app, rest, opts)         webhook de una bandeja de WhatsApp (/wa/<slug> en el dominio de la app): verificación de Meta y mensajes
//   mensajesRegistrar(app, negocio, datos)  deja en Mensajes un chat web atendido por otro sistema (chat del sitio de Diwilo)
//   mensajesResponder(app, negocio, datos)  un chat web le pasa el mensaje al agente de su bandeja en Mensajes y recibe la respuesta
//   whatsappNegocio(app, slug)        negocio dueño del webhook (la app verifica que esté activo con WhatsApp antes de llamar a whatsapp())
//   apiPublica(app, clave, path, query)  API pública del negocio con clave (/v1/… en el dominio de la app)
//   uso(app, businessId)              registros por módulo (Diwilo avisa antes de quitar un módulo)
//   purge(app, businessIds)           borra los datos de negocios que la app ya borró
// Tareas diarias (cron): gastos recurrentes de Finanzas y automatizaciones de Marketing de todos los negocios.
import { WorkerEntrypoint } from 'cloudflare:workers';
import { listar as listarCred, leer as leerCred, guardar as guardarCred, uso as usoCred } from './lib/credenciales.js';
import { Router } from './router.js';
import { HttpError } from './lib/http.js';
import { authorize, checkCtx, syncOrg, orgId, ctxDeOrg } from './lib/contexto.js';
import { MODULOS } from './modulos/index.js';
import { importarEquipo } from './modulos/nomina/api.js';
import { linkBySlug, countClick, registrarLead, marcarMatriculado } from './modulos/marketing/api.js';
import { publicCard } from './modulos/marketing/tarjetas.js';
import { validatePage } from './modulos/finanzas/api.js';
import { documentoPublico, archivoPublico } from './modulos/proyectos/api.js';
import { servirSitio, servirDominio } from './modulos/sitios/api.js';
import { kitOf } from './lib/marca.js';
import { REG, ejecutarHerramienta } from './lib/registro.js';
import { guiasDe } from './lib/guias.js';
import { manejarChat } from './modulos/ai/chat.js';
import { apiPublica } from './modulos/ai/publica.js';
import { manejarWhatsapp, registrarWeb, responder } from './modulos/whatsapp/webhook.js';
import { emitirInicio } from './lib/inicio.js';
import { empujarTablero, refrescarTablero, moduloDeRuta } from './lib/tablero.js';
import { servirMedia } from './modulos/whatsapp/media.js';
import { recibirCorreo, sincronizarCorreos } from './modulos/whatsapp/correo.js';
import { completarConexion, GoogleError, guardarCredenciales } from './modulos/whatsapp/google.js';

const router = new Router();
for (const m of MODULOS) m.api.routes(router);
const TOOLS = MODULOS.flatMap((m) => m.tools);
REG.tools = TOOLS;
REG.manifests = MODULOS.map((m) => m.manifest);
REG.tras = (env, ctx, modulo) => refrescarTablero(env, ctx, modulo);
const TABLA = /^[a-z][a-z0-9_]{1,40}$/;

const asText = async (res) => ({ status: res.status, headers: Object.fromEntries([...res.headers].filter(([k]) => ['content-type', 'content-disposition', 'cache-control', 'location', 'content-security-policy'].includes(k))), body: /^(image|audio|video)\/|^application\/(pdf|octet-stream)/.test(res.headers.get('content-type') || '') ? new Uint8Array(await res.arrayBuffer()) : await res.text() });   // imágenes y binarios viajan como bytes (p. ej. fotos de Sitios web)
function fail(err) {
  if (err instanceof HttpError) return { status: err.status, headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ error: err.message, code: err.code }) };
  if (/UNIQUE/i.test(String(err?.message))) return { status: 409, headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ error: 'Ya existe un registro con ese mismo código o referencia' }) };
  console.error(err);
  return { status: 500, headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ error: 'Error interno de los módulos' }) };
}

// Módulos que comparten datos: una escritura en uno también recalcula el Inicio del otro (Tareas usa las tareas de Marketing)
const COMPARTEN = { tareas: ['marketing'], marketing: ['tareas'] };

const worker = {
  // Sin acceso desde internet: todo llega por RPC.
  fetch: () => new Response('Diwilo Modulos solo atiende a las apps de Diwilo por service binding.', { status: 404 }),
  // Correo (Mensajes): Cloudflare Email Routing entrega aquí los correos de las direcciones cuya regla apunta a este Worker
  async email(message, env, ctx) { await recibirCorreo(message, env, ctx); },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(sincronizarCorreos(env).catch((e) => console.error('correos gmail', e.message)));   // correos nuevos de Gmail (también se leen al abrir Mensajes)
    for (const m of MODULOS) if (typeof m.api.daily === 'function') ctx.waitUntil(m.api.daily(env).catch((e) => console.error(`tarea diaria ${m.manifest.id}`, e.message)));
  },
};
export default worker;

export class Modulos extends WorkerEntrypoint {
  // Tarea diaria llamada por Diwilo Admin (un solo cron en la cuenta para todas las apps: el plan gratis permite 5)
  diaria() {
    return worker.scheduled({ cron: 'diwilo-admin', scheduledTime: Date.now() }, this.env, this.ctx);
  }
  catalog() {
    return MODULOS.map(({ manifest }) => manifest);
  }

  async call(ctx, { method = 'GET', path, query = '', body = null } = {}) {
    try {
      checkCtx(ctx);
      if (!/^\/api\/[a-z]+(\/|$)/.test(path || '')) throw new HttpError(404, 'Ruta no encontrada');
      await syncOrg(this.env, ctx);
      const url = new URL(path + (query ? (query.startsWith('?') ? query : `?${query}`) : ''), ctx.origin || 'https://app.diwilo.com');
      const req = new Request(url, { method, headers: { 'content-type': 'application/json' }, body: method === 'GET' || method === 'HEAD' || body == null ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
      const { route, params } = router.match(method, url.pathname);
      const c = { req, env: this.env, ctx, url, params, waitUntil: (p) => this.ctx.waitUntil(p) };
      authorize(c, route.auth);
      const res = await route.handler(c);
      if (method !== 'GET' && method !== 'HEAD' && res.status < 400) { const m = moduloDeRuta(path); for (const x of m ? [m, ...(COMPARTEN[m] || [])] : []) this.ctx.waitUntil(refrescarTablero(this.env, ctx, x)); }   // el módulo empuja su estado al Inicio
      return { ...(await asText(res)), audit: c.auditLog || [] };
    } catch (err) { return { ...fail(err), audit: [] }; }
  }

  // Un módulo PROPIO de la app empuja su estado al Inicio (indicadores y alertas), igual que los centrales: { widgets: [{titulo, valor, detalle, icono, ruta}], alertas: [{id, nivel: mala|aviso|info, icono, texto, ruta}] }
  async empujarTablero(ctx, modulo, estado = {}) {
    checkCtx(ctx);
    if (!/^[a-z][a-z0-9_]{1,30}$/.test(modulo || '') || MODULOS.some((m) => m.manifest.id === modulo)) throw new HttpError(400, 'Módulo no válido: usa el id de un módulo propio de la app');
    await empujarTablero(this.env, orgId(ctx.app, ctx.business.id), modulo, estado || {});
    return { ok: true };
  }

  // Las apps anotan un movimiento de la figura del Inicio (p. ej. 'matricula.creada', 'pago.recibido'): solo el tipo, nunca datos de la persona.
  async inicioEvento(app, negocio, tipo) {
    if (!/^[a-z][a-z0-9]{1,30}$/.test(app || '') || !/^[A-Za-z0-9_-]{1,64}$/.test(negocio || '')) throw new HttpError(400, 'App o negocio no válido');
    await emitirInicio(this.env, orgId(app, negocio), String(tipo || ''));
    return { ok: true };
  }

  // Foto, video, audio o documento de un chat de Mensajes (la app ya comprobó sesión y módulo). Devuelve una Response con soporte de Range.
  async media(ctx, id, rango = null) {
    checkCtx(ctx);
    return servirMedia(this.env, { businessId: orgId(ctx.app, ctx.business.id) }, id, rango);
  }

  // Guías de uso de los módulos (estándar «guía de módulo v1») para el MCP de la app: las centrales y las propias que mande en ctx.propias
  guias(ctx) {
    checkCtx(ctx);
    return guiasDe(ctx, ctx.origin || '');
  }

  tools() {
    return TOOLS.map(({ name, description, inputSchema, rol, tipo, modulo }) => ({ name, description, inputSchema, rol, tipo, modulo }));
  }

  async tool(ctx, name, args = {}) {
    return ejecutarHerramienta(this.env, ctx, name, args);
  }

  async asset(path) {
    if (!/^\/m\/[a-z]+\.(js|html)$/.test(path || '')) return { status: 404, type: 'text/plain', body: 'No encontrado' };
    const res = await this.env.ASSETS.fetch(new Request(`https://modulos${path}`));
    return { status: res.status, type: path.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8', body: res.ok ? await res.text() : 'No encontrado' };
  }

  // Sitios web publicados: la app reenvía /s/<dirección>/… y aquí se entrega la última versión PUBLICADA → { status, headers, body }
  sitio(app, slug, ruta = '', opciones = {}) { return servirSitio(this.env, app, slug, ruta, opciones); }
  // Sitio por dominio propio (Host): opciones { method, body, query, accept, ua }. Lo llama el Worker que recibe los dominios (diwilo).
  sitioDominio(host, ruta = '', opciones = {}) { return servirDominio(this.env, host, ruta, opciones); }   // opciones: { method, body } (el medidor envía POST a «_e»)
  link(app, slug) { return linkBySlug(this.env, app, slug); }
  async click(app, id) { await countClick(this.env, app, id); return { ok: true }; }
  // Embudo de matrícula: la página pública de la app registra el interesado (lead del link) y, al matricular, lo pasa a cliente
  // Nómina: la app trae su equipo (empleados y honorarios del mes) sin duplicar
  nominaImportar(app, negocio, datos) { return importarEquipo(this.env, app, negocio, datos || {}); }
  lead(app, negocio, datos) { return registrarLead(this.env, app, negocio, datos || {}); }
  matriculado(app, negocio, datos) { return marcarMatriculado(this.env, app, negocio, datos || {}); }

  // RUT o certificación bancaria del negocio que emitió el documento: { status, mime, nombre, bytes }
  async archivoPublico(app, code, kind) { return archivoPublico(this.env, app, code, kind); }

  async validar(app, code, origin, documento = false) {
    if (documento) return documentoPublico(this.env, app, code, origin);
    const res = await validatePage(new Request(`${origin}/validar/${encodeURIComponent(code || '')}`), this.env, app);
    return asText(res);
  }

  tarjeta(app, rest, origin, opts = {}) {
    if (!/^[a-z][a-z0-9]{1,30}$/.test(app || '')) return { status: 404, headers: {}, body: 'No encontrado' };
    return publicCard(this.env, app, rest, origin, opts);
  }

  // Chat público de un negocio: la app lo llama desde /chat/<slug>… y entrega la respuesta tal cual. opts: { method, query, body, meta: { country, ua }, origin }
  chat(app, rest, opts = {}) {
    if (!/^[a-z][a-z0-9]{1,30}$/.test(app || '')) return { status: 404, headers: {}, body: 'No encontrado' };
    return manejarChat(this.env, { app, rest, ...opts, waitUntil: (p) => this.ctx.waitUntil(p) });
  }

  // Webhook de WhatsApp: la app lo llama desde /wa/<slug> con { method, query, body (texto crudo), sig (X-Hub-Signature-256) } y entrega la respuesta tal cual
  async whatsapp(app, rest, opts = {}) {
    if (!/^[a-z][a-z0-9]{1,30}$/.test(app || '')) return { status: 404, headers: {}, body: 'No encontrado' };
    const r = await manejarWhatsapp(this.env, { app, rest, ...opts, waitUntil: (p) => this.ctx.waitUntil(p) });
    if (r?.business_id && r.status < 400 && opts.method !== 'GET') this.#empujarMensajes(orgId(app, r.business_id));   // los chats nuevos cambian las alertas de Inicio
    return r;
  }

  // Mensajes recalcula su estado del Inicio cuando entra un chat (no pasa por una escritura de la API)
  #empujarMensajes(org) { this.ctx.waitUntil(ctxDeOrg(this.env, org, { role: 'admin' }).then((c) => c && refrescarTablero(this.env, c, 'whatsapp')).catch(() => {})); }

  // Un sistema de confianza (el chat del sitio de Diwilo, otra app) deja en Mensajes lo que pasó en un chat web: { ref, nombre, contacto, nombreContacto?, mensajes: [{ id, rol, contenido, ts }], pais?, dispositivo?, pagina? }
  async mensajesRegistrar(app, negocio, datos = {}) {
    if (!/^[a-z][a-z0-9]{1,30}$/.test(app || '') || !/^[A-Za-z0-9_-]{1,64}$/.test(negocio || '')) throw new HttpError(400, 'App o negocio no válido');
    if (!/^[a-z0-9:_-]{1,40}$/.test(datos.ref || '') || !/^[A-Za-z0-9_.:@+-]{1,120}$/.test(datos.contacto || '')) throw new HttpError(400, 'ref o contacto no válido');
    const mensajes = (Array.isArray(datos.mensajes) ? datos.mensajes : []).slice(0, 50).filter((m) => m && typeof m.contenido === 'string' && m.contenido.trim()).map((m) => ({ ...m, contenido: m.contenido.slice(0, 4000) }));
    const reg = await registrarWeb(this.env, { ...datos, mensajes, org: orgId(app, negocio) });
    if (reg?.ok) this.#empujarMensajes(orgId(app, negocio));
    return reg;
  }

  // El chat web de una app (el sitio de Diwilo) le pasa el mensaje de un visitante al agente de su bandeja en Mensajes y recibe la respuesta: { ok, respuesta, chat_id }.
  // Sin Mensajes activo, sin agente o con la IA apagada en ese chat, respuesta es null y quien llama responde como siempre.
  async mensajesResponder(app, negocio, datos = {}) {
    if (!/^[a-z][a-z0-9]{1,30}$/.test(app || '') || !/^[A-Za-z0-9_-]{1,64}$/.test(negocio || '')) throw new HttpError(400, 'App o negocio no válido');
    if (!/^[a-z0-9:_-]{1,40}$/.test(datos.ref || '') || !/^[A-Za-z0-9_.:@+-]{1,120}$/.test(datos.contacto || '')) throw new HttpError(400, 'ref o contacto no válido');
    const texto = String(datos.mensaje || '').trim().slice(0, 4000);
    if (!texto) throw new HttpError(400, 'Falta el mensaje');
    const org = orgId(app, negocio), t = Date.now();
    const reg = await registrarWeb(this.env, { ...datos, org, conAgente: true, mensajes: [{ id: datos.id || `${t}:u`, rol: 'user', contenido: texto, ts: t }] });
    if (!reg.ok) return { ok: false, motivo: reg.motivo };
    if (!reg.nuevo) return { ok: true, duplicado: true, respuesta: null, chat_id: reg.chat_id };
    const bandeja = await this.env.DB.prepare('SELECT * FROM wa_bandejas WHERE id = ?').bind(reg.bandeja_id).first(), conv = await this.env.DB.prepare('SELECT * FROM wa_conversaciones WHERE id = ?').bind(reg.chat_id).first();
    const respuesta = await responder(this.env, { bandeja, conv, entregar: false, contexto: String(datos.contexto || '').slice(0, 8000) });
    this.#empujarMensajes(org);
    return { ok: true, respuesta, chat_id: reg.chat_id };
  }

  // Credenciales de ingreso de la plataforma (Google, Facebook…): solo las usa Diwilo Admin → Credenciales y su «Iniciar con Google».
  credencialesListar() { return listarCred(this.env); }
  async credencialesGuardar(proveedor, entrada) {
    try {
      const c = leerCred(proveedor, entrada);
      if (proveedor === 'google') { const r = await guardarCredenciales(this.env, c); return { ok: true, cuentas_conservadas: !!r.cuentasConservadas }; }
      await guardarCred(this.env, proveedor, c); return { ok: true };
    } catch (e) { return { ok: false, error: e.message || 'No se pudo guardar' }; }
  }
  credencialesUso(proveedor) { return usoCred(this.env, proveedor); }

  // Vuelta de Google tras «Conectar con Google»: la app entrega aquí { query, redirect } y muestra la página que devuelve. { status, html }
  async googleCallback(query = '') {
    const p = new URLSearchParams(String(query).replace(/^\?/, ''));
    const pagina = (ok, texto) => ({ status: ok ? 200 : 400, html: `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Google · Mensajes</title><body style="font-family:system-ui,sans-serif;max-width:520px;margin:12vh auto;padding:0 20px;text-align:center"><h1 style="font-size:22px">${ok ? '✅ Google conectado' : '⚠️ No se pudo conectar'}</h1><p style="color:#555">${String(texto).replace(/[<>&]/g, '')}</p><p style="color:#555">Ya puedes cerrar esta pestaña y volver a Mensajes.</p><script>try{window.opener&&window.opener.postMessage({dw:'google'},'*')}catch(e){}${ok ? 'setTimeout(function(){try{window.close()}catch(e){}},2500)' : ''}</script></body>` });
    if (p.get('error')) return pagina(false, p.get('error') === 'access_denied' ? 'Cancelaste la autorización de Google.' : `Google respondió: ${p.get('error')}`);
    try { const r = await completarConexion(this.env, { code: p.get('code'), state: p.get('state') }); return pagina(true, `Conectaste ${r.email || 'tu cuenta'}. Ya puedes responder correos por Gmail y agendar citas con Meet.`); }
    catch (e) { return pagina(false, e instanceof GoogleError ? e.message : 'Error al conectar con Google'); }
  }

  // A qué negocio pertenece el webhook (la app comprueba que siga activo y con WhatsApp antes de entregarle el mensaje)
  async whatsappNegocio(app, slug) {
    if (!/^[a-z][a-z0-9]{1,30}$/.test(app || '') || !/^[a-f0-9]{24}$/.test(slug || '')) return null;
    const b = await this.env.DB.prepare('SELECT business_id FROM wa_bandejas WHERE slug = ? AND business_id LIKE ?').bind(slug, `${app}:%`).first();
    return b ? b.business_id.slice(app.length + 1) : null;
  }

  apiPublica(app, clave, path, query = '') {
    if (!/^[a-z][a-z0-9]{1,30}$/.test(app || '')) return { status: 404, headers: {}, body: 'No encontrado' };
    return apiPublica(this.env, { app, clave, path, query });
  }

  // Kit de marca de un negocio para otra pieza de Diwilo (un generador de webs o apps, un agente…): se llama por service binding.
  async marca(app, businessId) {
    if (!/^[a-z][a-z0-9]{1,30}$/.test(app || '') || !/^[A-Za-z0-9_-]{1,64}$/.test(businessId || '')) throw new HttpError(400, 'App o negocio no válido');
    const org = orgId(app, businessId);
    const o = await this.env.DB.prepare('SELECT name FROM orgs WHERE id = ?').bind(org).first();
    return kitOf(this.env, org, o?.name || null, { logo: true });
  }

  async uso(app, businessId) {
    const org = orgId(app, businessId), out = {};
    for (const { manifest } of MODULOS) {
      let n = 0;
      for (const t of (manifest.tablas || []).filter((x) => TABLA.test(x))) n += (await this.env.DB.prepare(`SELECT COUNT(*) n FROM ${t} WHERE business_id = ?`).bind(org).first().catch(() => ({ n: 0 }))).n;
      out[manifest.id] = n;
    }
    return out;
  }

  async purge(app, businessIds = []) {
    let borrados = 0;
    for (const id of businessIds) {
      const org = orgId(app, id);
      for (const { manifest } of MODULOS) for (const t of (manifest.tablas || []).filter((x) => TABLA.test(x))) {
        await this.env.DB.prepare(`DELETE FROM ${t} WHERE business_id = ?`).bind(org).run().catch(() => {});
      }
      await this.env.DB.prepare('DELETE FROM orgs WHERE id = ?').bind(org).run();
      borrados++;
    }
    return { borrados };
  }
}
