// Sitio listo para agentes de IA (pruebas de isitagentready.com). Todo se arma EN VIVO al entregar, igual para todos los sitios y sin volver a publicar:
//   robots.txt con reglas para bots de IA y Content-Signal · llms.txt · cada página en Markdown («/pagina.md» o Accept: text/markdown) · cabecera Link
//   /.well-known/search?q= (buscador del sitio) · /mcp (MCP de solo lectura: buscar, leer_pagina, contacto) con su tarjeta
//   /.well-known/{api-catalog, ai-catalog.json, agent-skills/…, mcp/server-card.json} · /auth.md (no hace falta registrarse) · WebMCP en el medidor (render.js)
// Solo se anuncia lo que de verdad existe. Los escáneres miran la raíz del dominio: en /s/<sitio>/ funciona igual, pero la nota se saca con dominio propio.
import { now } from '../../lib/crud.js';

const MD = 'text/markdown; charset=utf-8', JS = 'application/json; charset=utf-8';
const listo = (body, tipo = MD, extra = {}) => ({ status: 200, headers: { 'content-type': tipo, 'cache-control': 'public, max-age=300', 'access-control-allow-origin': '*', 'x-content-type-options': 'nosniff',
  ...(tipo === MD ? { 'x-markdown-tokens': String(Math.ceil(body.length / 4)), vary: 'Accept' } : {}), ...extra }, body });
const json = (x, tipo = JS) => listo(JSON.stringify(x, null, 1), tipo);
export const quiereMd = (accept) => /(^|,)\s*text\/markdown(?!\s*;\s*q=0(\.0*)?\s*(,|$))/i.test(accept || '');

// ───────── robots.txt ─────────
// Se puede buscar y citar el sitio (también en respuestas de IA); no se ofrece para entrenar modelos.
const CITAN = ['OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended'], ENTRENAN = ['GPTBot', 'ClaudeBot', 'CCBot', 'Applebot-Extended'];
export function robotsTxt(config, dom) {
  if (config.seo?.indexar === false) return 'User-agent: *\nDisallow: /\n';
  const ua = (l) => l.map((x) => `User-agent: ${x}`).join('\n'), signal = 'Content-Signal: search=yes, ai-input=yes, ai-train=no';
  return `User-agent: *\n${signal}\nAllow: /\n\n# Buscadores y asistentes de IA\n${ua(CITAN)}\n${signal}\nAllow: /\n\n# Entrenamiento de modelos\n${ua(ENTRENAN)}\n${signal}\nDisallow: /\n${dom ? `\nSitemap: ${dom}/sitemap.xml\n` : ''}`;
}

// ───────── HTML → Markdown ─────────
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', copy: '©', middot: '·', mdash: '—', ndash: '–', hellip: '…', laquo: '«', raquo: '»', iexcl: '¡', iquest: '¿' };
const des = (t) => String(t).replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (m, d, x, n) => { const c = d ? +d : x ? parseInt(x, 16) : 0; return c ? (c < 0x110000 ? String.fromCodePoint(c) : '') : ENT[n.toLowerCase()] ?? m; });
const plano = (h) => des(String(h).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const atributo = (tag, n) => des((new RegExp(`\\s${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(tag) || []).slice(1).find((x) => x != null) || '');
export const datosDe = (html) => ({ titulo: plano((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1] || ''), desc: atributo((/<meta\s[^>]*name="description"[^>]*>/i.exec(html) || [''])[0], 'content') });
export function aMarkdown(html) {
  let h = (/<body[^>]*>([\s\S]*)<\/body>/i.exec(html) || [, String(html)])[1].replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|svg|noscript|template|iframe|form|button|select)\b[\s\S]*?<\/\1>/gi, ' ');
  const main = /<main\b[^>]*>([\s\S]*)<\/main>/i.exec(h);
  h = main && plano(main[1]).length > 80 ? main[1] : h.replace(/<(header|nav|footer)\b[\s\S]*?<\/\1>/gi, ' ');
  return des(h.replace(/\s+/g, ' ')
    .replace(/<img\b[^>]*>/gi, (t) => { const a = atributo(t, 'alt'), s = atributo(t, 'src'); return a && s && !s.startsWith('data:') ? `![${a}](${s})` : ''; })
    .replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, n, t) => `\n\n${'#'.repeat(+n)} ${plano(t)}\n\n`)
    .replace(/<a\b[^>]*>([\s\S]*?)<\/a>/gi, (t, x) => { const u = atributo(t.slice(0, t.indexOf('>') + 1), 'href'), v = x.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); return v && u && !/^(#|javascript:)/i.test(u) ? ` [${v}](${u}) ` : ` ${v} `; })
    .replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, e, t) => (plano(t) ? `**${t.trim()}**` : ''))
    .replace(/<li\b[^>]*>/gi, '\n- ').replace(/<br\s*\/?>/gi, '\n').replace(/<\/?(p|div|section|article|ul|ol|table|tr|blockquote|figure|dl|dt|dd|hr)\b[^>]*>/gi, '\n\n').replace(/<[^>]+>/g, ' '))
    .split('\n').map((l) => l.replace(/[ \t]+/g, ' ').trim()).filter((l) => l !== '-').join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
// Una página ya lista (HTML final) como respuesta Markdown
export function paginaMd(html, { url, raiz, seo = {} }) {
  const d = datosDe(html), y = (v) => JSON.stringify(v);
  return listo(`---\ntitle: ${y(d.titulo)}\n${d.desc ? `description: ${y(d.desc)}\n` : ''}url: ${y(url)}\nagent:\n  instructions: ${y(INSTRUCCION)}\n  endpoint: ${y(`${raiz}.well-known/search?q={query}`)}\n  method: "GET"\n---\n\n${aMarkdown(String(html).replaceAll('__BASE__', raiz))}\n`, MD, seo.indexar === false ? { 'x-robots-tag': 'noindex' } : {});
}
const INSTRUCCION = 'Usa este buscador para encontrar contenido del sitio en vez de recorrer página por página. Responde en Markdown.';
// Cabecera Link de las páginas HTML. base: raíz del sitio (/ o /s/<sitio>/)
export const enlacesAgentes = (base, md) => [`<${base}.well-known/api-catalog>; rel="api-catalog"`, `<${base}llms.txt>; rel="describedby"; type="text/plain"`, `<${base}.well-known/mcp/server-card.json>; rel="describedby"; type="application/json"`,
  `<${base}.well-known/agent-skills/index.json>; rel="describedby"; type="application/json"`, `<${base}${md}>; rel="alternate"; type="text/markdown"`].join(', ');

// ───────── Contenido del sitio (páginas publicadas y blog) ─────────
// Páginas en el idioma principal. ruta = dirección corta («», «servicios», «blog/mi-entrada»)
const paginasDe = (files) => Object.keys(files).filter((k) => /^[^/]+\.html$/.test(k) && k !== '404.html').sort((a, b) => (b === 'index.html') - (a === 'index.html'))
  .map((k) => ({ ruta: k === 'index.html' ? '' : k.slice(0, -5), html: files[k], ...datosDe(files[k]) }));
const entradasDe = async (env, s, config, conTexto) => (!config.blog?.activo ? [] : (await env.DB.prepare(`SELECT slug, title, excerpt${conTexto ? ', content' : ''} FROM sw_entradas WHERE site_id = ? AND status = 'publicada' AND published_at <= ? ORDER BY published_at DESC LIMIT ${conTexto ? 200 : 50}`).bind(s.id, now()).all()).results)
  .map((e) => ({ ruta: `blog/${e.slug}`, titulo: e.title, desc: e.excerpt || '', md: e.content || '' }));
const mdDe = (p) => `${p.ruta || 'index'}.md`;
const sinTildes = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

async function buscar(X, q) {
  const palabras = [...new Set(sinTildes(q).match(/[a-z0-9]{2,}/g) || [])].filter((w, _, l) => w.length > 3 || l.length < 3).slice(0, 8);
  const todo = [...X.paginas().map((p) => ({ ...p, md: aMarkdown(p.html) })), ...await entradasDe(X.env, X.s, X.config, true)];
  const hallados = todo.map((p) => {
    const limpio = p.md.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[#*>\s]+/g, ' ').trim(), t = sinTildes(limpio), cab = sinTildes(`${p.titulo} ${p.desc} ${p.ruta}`);
    const puntos = palabras.reduce((n, w) => n + (cab.includes(w) ? 10 : 0) + Math.min(5, t.split(w).length - 1), 0);
    const donde = palabras.map((w) => t.indexOf(w)).filter((i) => i >= 0), en = donde.length ? Math.max(0, Math.min(...donde) - 100) : 0;
    return { ...p, puntos, trozo: limpio.slice(en).replace(/^\S*\s/, en ? '' : '$&').slice(0, 320).replace(/\s\S*$/, '') };
  }).filter((p) => p.puntos).sort((a, b) => b.puntos - a.puntos).slice(0, 8);
  return `# Search results\n\nConsulta: ${String(q).slice(0, 200).replace(/\s+/g, ' ')} · ${hallados.length} ${hallados.length === 1 ? 'resultado' : 'resultados'} en ${X.s.name}\n\n${hallados.map((p) => `## [${p.titulo || X.s.name}](${X.raiz}${p.ruta})\n\n${p.desc ? `${p.desc}\n\n` : ''}${p.trozo}…\n`).join('\n') || `Nada con esas palabras. Mira las páginas en ${X.raiz}llms.txt\n`}\n## Contacto\n\n${contacto(X)}\n`;
}
const contacto = (X) => { const k = X.config.contacto || {}; return [['Correo', k.correo], ['Teléfono', k.telefono], ['WhatsApp', k.whatsapp], ['Dirección', k.direccion]].filter(([, v]) => v).map(([n, v]) => `- ${n}: ${v}`).join('\n') || '- El sitio no publica datos de contacto.'; };

async function llms(X) {
  const ents = await entradasDe(X.env, X.s, X.config), fila = (p) => `- [${p.titulo || X.s.name}](${X.raiz}${mdDe(p)})${p.desc ? `: ${p.desc}` : ''}`;
  return `# ${X.s.name}\n\n> ${X.s.marca?.descripcion || X.s.frase || `Sitio web de ${X.s.name}`}\n\n## Páginas\n${X.paginas().map(fila).join('\n')}\n${ents.length ? `\n## Blog\n${ents.map(fila).join('\n')}\n` : ''}\n## Para agentes\n- [Buscador](${X.raiz}.well-known/search?q=contacto): cambia «contacto» por lo que buscas\n- [Servidor MCP](${X.raiz}.well-known/mcp/server-card.json): solo lectura, sin registro\n\n## Contacto\n${contacto(X)}\n`;
}
const habilidad = (X) => `---\nname: consultar-sitio\ndescription: ${JSON.stringify(`Buscar información publicada por ${X.s.name} en su sitio web y saber cómo contactarlo.`)}\n---\n\n# Consultar el sitio de ${X.s.name}\n\n1. Busca: \`GET ${X.raiz}.well-known/search?q=<lo que necesitas>\` (responde en Markdown).\n2. Lee una página completa agregando \`.md\` a su dirección; la lista está en ${X.raiz}llms.txt\n3. O usa el servidor MCP \`${X.raiz}mcp\` (herramientas \`buscar\`, \`leer_pagina\` y \`contacto\`). No necesita registro ni clave.\n\nCita siempre la dirección de la página. Si algo no está publicado, dilo y pasa el contacto; no lo inventes.\n\n## Contacto\n\n${contacto(X)}\n`;
const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');

// ───────── MCP de solo lectura (HTTP sin sesión) ─────────
const TOOLS = [
  { name: 'buscar', description: 'Busca en las páginas y el blog del sitio.', inputSchema: { type: 'object', properties: { consulta: { type: 'string', description: 'Palabras o pregunta' } }, required: ['consulta'] } },
  { name: 'leer_pagina', description: 'Devuelve una página del sitio en Markdown.', inputSchema: { type: 'object', properties: { pagina: { type: 'string', description: 'Dirección corta, por ejemplo: inicio, servicios o blog/mi-entrada' } }, required: ['pagina'] } },
  { name: 'contacto', description: 'Datos de contacto públicos del negocio.', inputSchema: { type: 'object', properties: {} } },
].map((t) => ({ ...t, annotations: { readOnlyHint: true, openWorldHint: false } }));
async function mcp(X, cuerpo) {
  let m; try { m = JSON.parse(cuerpo); } catch { m = null; }
  const fallo = (code, message) => json({ jsonrpc: '2.0', id: m?.id ?? null, error: { code, message } }), ok = (result) => ({ ...json({ jsonrpc: '2.0', id: m.id, result }) });
  if (!m || Array.isArray(m) || typeof m.method !== 'string') return fallo(-32600, 'Solicitud no válida');
  if (m.id == null) return { status: 202, headers: { 'access-control-allow-origin': '*' }, body: '' };
  if (m.method === 'initialize') return ok({ protocolVersion: ['2024-11-05', '2025-03-26', '2025-06-18'].includes(m.params?.protocolVersion) ? m.params.protocolVersion : '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: X.s.slug, title: X.s.name, version: '1.0.0' } });
  if (m.method === 'ping') return ok({});
  if (m.method === 'tools/list') return ok({ tools: TOOLS });
  if (m.method !== 'tools/call') return fallo(-32601, 'Método no disponible');
  const a = m.params?.arguments || {}, texto = (text, isError = false) => ok({ content: [{ type: 'text', text }], isError });
  if (m.params?.name === 'contacto') return texto(contacto(X));
  if (m.params?.name === 'buscar') return texto(await buscar(X, a.consulta || ''));
  if (m.params?.name === 'leer_pagina') {
    const r = String(a.pagina || '').replace(/^\/+|(\.html|\.md)?\/*$/g, '').replace(/^(inicio|index)$/, ''), p = X.paginas().find((x) => x.ruta === r);
    if (p) return texto(`# ${p.titulo}\n\n${aMarkdown(p.html.replaceAll('__BASE__', X.raiz))}`);
    const e = (await entradasDe(X.env, X.s, X.config, true)).find((x) => x.ruta === r);
    return e ? texto(`# ${e.titulo}\n\n${e.md}`) : texto(`Esa página no existe. Hay: ${X.paginas().map((x) => x.ruta || 'inicio').join(', ')}`, true);
  }
  return fallo(-32602, 'Herramienta no disponible');
}

// Las rutas para agentes; null si la ruta no es de aquí. files: archivos publicados; raiz: dirección completa del sitio
export const esDeAgentes = (r) => r === 'llms.txt' || r === 'auth.md' || r === 'mcp' || r.startsWith('.well-known/');
export async function rutaAgentes(env, s, config, r, { raiz, dom, files, query = '', method, body }) {
  const X = { env, s, config, raiz, paginas: () => paginasDe(files) };
  if (r === 'mcp') return method === 'POST' ? mcp(X, body) : { status: method === 'OPTIONS' ? 200 : 405, headers: { allow: 'POST', 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type, accept, mcp-protocol-version' }, body: '' };
  if (method !== 'GET') return null;
  if (r === 'llms.txt') return listo(await llms(X), 'text/plain; charset=utf-8');
  if (r === 'auth.md') return listo(`# auth.md de ${s.name}\n\nPara agentes de IA que consultan este sitio.\n\n## Registro\n\nNo hace falta: todo lo publicado es de lectura libre y no se entregan credenciales.\n\n- Método admitido: anónimo (sin registro).\n- Buscador: \`GET ${raiz}.well-known/search?q=<consulta>\`\n- Servidor MCP: \`POST ${raiz}mcp\`, sin cabecera de autorización.\n\n## Uso de credenciales\n\nNo envíes claves ni datos personales: este sitio no los usa para responder.\n\n## Agent registration (English)\n\nThis document is for AI agents.\n\n- Registration method: \`anonymous\`. No registration is needed for the endpoints \`${raiz}mcp\` and \`${raiz}.well-known/search\`.\n- Credential use: none. No credentials are issued or required.\n`);
  const w = r.slice('.well-known/'.length);
  if (w === 'search') {
    const q = (new URLSearchParams(query).get('q') || '').trim().slice(0, 200);
    return q ? listo(await buscar(X, q), MD, { 'accept-query': '"application/x-www-form-urlencoded"' }) : { ...listo('# Search results\n\nFalta la consulta: agrega ?q=palabras\n'), status: 400 };
  }
  if (w === 'agent-skills/consultar-sitio/SKILL.md') return listo(habilidad(X));
  if (w === 'agent-skills/index.json') return json({ $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json', skills: [{ name: 'consultar-sitio', type: 'skill-md', description: `Buscar información publicada por ${s.name} en su sitio web y saber cómo contactarlo.`, url: `${raiz}.well-known/agent-skills/consultar-sitio/SKILL.md`, digest: `sha256:${await sha(habilidad(X))}` }] });
  if (w === 'mcp/server-card.json') return json({ $schema: 'https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json', serverInfo: { name: s.slug, title: s.name, version: '1.0.0' }, description: `Consulta el sitio web de ${s.name} (solo lectura).`, websiteUrl: raiz, transport: { type: 'streamable-http', endpoint: `${raiz}mcp` }, capabilities: { tools: true, resources: false, prompts: false }, tools: TOOLS.map(({ name, description }) => ({ name, description })), authentication: { required: false } });
  if (w === 'api-catalog') return json({ linkset: [{ anchor: raiz, 'service-desc': [{ href: `${raiz}.well-known/mcp/server-card.json`, type: 'application/json' }], 'service-doc': [{ href: `${raiz}llms.txt`, type: 'text/plain' }], item: [{ href: `${raiz}.well-known/search`, type: 'text/markdown' }, { href: `${raiz}mcp`, type: 'application/json' }] }] }, 'application/linkset+json; charset=utf-8');
  if (w === 'ai-catalog.json' && dom) {
    const h = dom.replace(/^https:\/\//, ''), e = (id, displayName, type, url, q) => ({ identifier: `urn:air:${h}:${id}`, displayName, type, url: `${raiz}${url}`, representativeQueries: q });
    return json({ specVersion: '1.0', host: { displayName: s.name, identifier: `did:web:${h}`, url: dom }, entries: [
      e('mcp:sitio', `Servidor MCP de ${s.name}`, 'application/mcp-server-card+json', '.well-known/mcp/server-card.json', [`información de ${s.name}`, `contactar a ${s.name}`]),
      e('skills:index', `Habilidades de ${s.name}`, 'application/json', '.well-known/agent-skills/index.json', [`cómo consultar el sitio de ${s.name}`, `datos de contacto de ${s.name}`]),
      e('docs:llms', 'Resumen del sitio', 'text/markdown', 'llms.txt', [`qué es ${s.name}`, `qué hace ${s.name}`])] });
  }
  return null;
}
