// Pruebas del módulo Sitios web: sitio con diseño del catálogo, páginas por secciones, HTML seguro, vista previa, publicación con versiones,
// aislamiento entre negocios, permisos, módulo inactivo = 403 y herramientas de IA (MCP).
import { DatabaseSync } from 'node:sqlite';
import { readdirSync } from 'node:fs';

// Lo que solo hace Diwilo (dominio y dirección) y los dominios propios no pasan por la app: aquí se llaman las mismas funciones del módulo sobre la BD local
const SRC = `file://${process.env.DIWILO_MODULOS}/src`;
function baseLocal() {
  const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sqlite') && !x.startsWith('metadata'))) {
    const db = new DatabaseSync(`${dir}/${f}`);
    try { db.prepare('SELECT 1 FROM sw_sitios LIMIT 1').get(); } catch { db.close(); continue; }
    db.exec('PRAGMA busy_timeout = 5000');
    const st = (sql, a = []) => ({ bind: (...b) => st(sql, b), first: async () => db.prepare(sql).get(...a) ?? null, all: async () => ({ results: db.prepare(sql).all(...a) }), run: async () => { const r = db.prepare(sql).run(...a); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; } });
    return { prepare: (sql) => st(sql), batch: async (l) => { const o = []; for (const x of l) o.push(await x.run()); return o; } };
  }
  throw new Error('No encontré la base local de Diwilo Modulos');
}
async function diwiloDe(neg, ruta, method, body) {
  const { Router } = await import(`${SRC}/router.js`), { routes } = await import(`${SRC}/modulos/sitios/api.js`), r = new Router(); routes(r);
  const url = new URL(`http://x${ruta}`), m = r.match(method, url.pathname);
  try {
    const res = await m.route.handler({ req: new Request(url, { method, body: body && JSON.stringify(body) }), env: { DB: baseLocal() }, url, params: m.params, businessId: `cdacademia:${neg.id}`, role: 'owner', session: { user_id: 'diwilo:prueba' }, waitUntil: () => {} });
    return { status: res.status, data: await res.json() };
  } catch (e) { return { status: e.status || 500, data: { error: e.message } }; }
}

export default async function ({ check, diwilo, newBusiness, newMember, mcp }) {
  const A = await newBusiness('Sitios A', { login: true });
  const B = await newBusiness('Sitios B', { login: true });
  const P = '/api/sitios', S = `${P}/sitios`;

  // Catálogo
  const cat = (await A.app(`${P}/catalogo`)).data;
  check('Sitios: el catálogo trae estilos, paletas, portadas y animaciones', cat.estilos >= 40 && cat.paletas >= 30 && cat.portadas >= 18 && cat.animaciones >= 40 && cat.secciones >= 20, JSON.stringify(cat).slice(0, 200));
  const estilos = (await A.app(`${P}/catalogo?seccion=estilos`)).data;
  check('Sitios: se puede pedir la lista de una sección', Array.isArray(estilos.estilos) && estilos.estilos.some((x) => x.id === 'corporativo'));

  // Crear: el diseño sale del catálogo y se valida
  const mal = await A.app(S, { method: 'POST', body: { name: 'Malo', estilo: 'no-existe' } });
  check('Sitios: un estilo que no existe se rechaza con las opciones', mal.status === 400 && /Opciones/.test(JSON.stringify(mal.data)), JSON.stringify(mal.data).slice(0, 200));
  check('Sitios: una dirección reservada se rechaza', (await A.app(S, { method: 'POST', body: { name: 'Admin', slug: 'admin' } })).status === 400);
  const c = await A.app(S, { method: 'POST', body: { name: 'Club Demo', frase: 'Servimos primero', tipo: 'club', estilo: 'corporativo', animaciones: ['fade-up', 'stagger', 'count', 'lift'] } });
  check('Sitios: crea un sitio en borrador con su dirección', c.status === 201 && c.data.id > 0, JSON.stringify(c.data));
  const id = c.data.id;
  const det = (await A.app(`${S}/${id}`)).data;
  check('Sitios: el diseño queda completo (colores, fuentes, portada)', det.status === 'borrador' && det.slug === 'club-demo' && /^#[0-9a-f]{6}$/i.test(det.diseno.colores?.p) && det.diseno.fuentes?.h && det.diseno.portada, JSON.stringify(det.diseno).slice(0, 250));
  check('Sitios: la dirección es única en la app', (await A.app(S, { method: 'POST', body: { name: 'Otro', slug: 'club-demo' } })).status === 409);
  const seg = await A.app(S, { method: 'POST', body: { name: 'Segundo sitio', slug: 'segundo-sitio' } });
  check('Sitios: cada negocio tiene un solo sitio web', seg.status === 409 && /uno solo/.test(seg.data.error || ''), JSON.stringify(seg.data));
  // Marca es la fuente única: el sitio nuevo toma color, letra, logo y tono de Marca al leerlo
  check('Sitios: el sitio nuevo usa la marca (color y letra de Marca)', det.diseno.usa_marca === true && det.marca?.fuente === 'Inter' && det.diseno.colores.p === det.marca.p && det.diseno.fuentes.h === 'Inter', JSON.stringify({ d: det.diseno, m: det.marca }).slice(0, 300));
  check('Sitios: cambiar Marca cambia el sitio', (await A.app('/api/marca', { method: 'PUT', body: { color: 'verde', tipografia: 'lora', tono: 'formal' } })).status === 200);
  const dm2 = (await A.app(`${S}/${id}`)).data;
  check('Sitios: el sitio toma el color, la letra y el tono nuevos de Marca', dm2.diseno.colores.p === '#15803d' && dm2.diseno.fuentes.h === 'Lora' && dm2.config.brief?.tono === 'formal' && dm2.config.brief?.trato === 'usted', JSON.stringify([dm2.diseno.colores, dm2.diseno.fuentes, dm2.config.brief]));
  const PNGm = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  await A.app('/api/marca/logo', { method: 'PUT', body: { dataUrl: PNGm } });
  const dm3 = (await A.app(`${S}/${id}`)).data, lgm = await A.app(`${S}/${id}/img/_marca.png`);
  check('Sitios: el logo del sitio es el de Marca', dm3.config.logo === 'img/_marca.png' && dm3.marca.logo === true && lgm.status === 200, JSON.stringify(dm3.config).slice(0, 200));
  // Marca = fuente única de la paleta y las letras del sitio (Color y letra → Paleta y letras)
  check('Sitios: Marca rechaza un color mal escrito', (await A.app('/api/marca', { method: 'PUT', body: { web: { p: 'rojo' } } })).status === 400);
  const mw = await A.app('/api/marca', { method: 'PUT', body: { web: { p: '#123456', s: '#ABCDEF', bg: '#fafafa', ink: '#111111', h: 'Playfair Display', b: 'Lato', paleta: 'rotary' } } });
  const dmw = (await A.app(`${S}/${id}`)).data, opw = (await A.app('/api/marca')).data;
  check('Sitios: la paleta y las letras de Marca llegan al sitio', mw.status === 200 && dmw.diseno.colores.p === '#123456' && dmw.diseno.colores.s === '#abcdef' && dmw.diseno.colores.bg === '#fafafa' && dmw.diseno.colores.ink === '#111111' && dmw.diseno.fuentes.h === 'Playfair Display' && dmw.diseno.fuentes.b === 'Lato', JSON.stringify([mw.status, dmw.diseno.colores, dmw.diseno.fuentes]));
  check('Sitios: Marca ofrece paletas, pares y letras para el sitio', opw.marca.web?.p === '#123456' && opw.opciones.web?.paletas?.length > 10 && opw.opciones.web?.pares?.length > 10 && opw.opciones.web?.fuentes?.includes('Lato'));
  await A.app('/api/marca', { method: 'PUT', body: { web: null } });
  const dmw2 = (await A.app(`${S}/${id}`)).data;
  check('Sitios: «Del color de mi app» vuelve a la paleta calculada', dmw2.diseno.colores.p === '#15803d' && dmw2.diseno.fuentes.h === 'Lora', JSON.stringify(dmw2.diseno.colores));
  const pr0 = await A.app(`${S}/${id}/diseno`, { method: 'PUT', body: { usa_marca: false } });
  const dm4 = (await A.app(`${S}/${id}`)).data;
  check('Sitios: la marca es obligatoria (apagarla no cambia nada) y el lema de Marca es la frase', pr0.status === 200 && dm4.diseno.usa_marca === true && dm4.marca && dm4.diseno.fuentes.h === 'Lora', JSON.stringify(dm4.diseno.fuentes));
  await A.app(`${S}/${id}/diseno`, { method: 'PUT', body: { usa_marca: true } });

  // Vista previa sin páginas
  check('Sitios: sin páginas no hay vista previa', (await A.app(`${S}/${id}/vista`)).status === 404);
  check('Sitios: no se publica sin la página inicio', (await A.app(`${S}/${id}/publicar`, { method: 'POST', body: {} })).status === 409);

  // Páginas
  check('Sitios: una sección con tipo inventado se rechaza', (await A.app(`${S}/${id}/paginas/inicio`, { method: 'PUT', body: { titulo: 'Inicio', secciones: [{ tipo: 'magia' }] } })).status === 400);
  const inicio = await A.app(`${S}/${id}/paginas/inicio`, { method: 'PUT', body: { titulo: 'Inicio', seo_desc: 'Club de servicio', secciones: [
    { tipo: 'hero', datos: { kicker: 'Desde 1928', titulo: 'Servir <script>alert(1)</script> primero', texto: 'Texto de prueba', boton: { texto: 'Conócenos', href: 'javascript:alert(2)' }, imagen: 'https://ejemplo.co/foto.jpg' } },
    { tipo: 'cifras', datos: { items: [{ valor: '94', sufijo: '+', etiqueta: 'años de servicio' }] } },
    { tipo: 'programas', datos: { titulo: 'Programas', items: [{ icono: 'bi-heart', titulo: 'Salud', texto: 'Jornadas', href: 'salud.html' }] } },
    { tipo: 'contacto', datos: { correo: 'club@ejemplo.co', whatsapp: '+57 300 123 4567' } }] } });
  check('Sitios: guarda la página inicio', inicio.status === 200 && inicio.data.creada === true && inicio.data.secciones === 4, JSON.stringify(inicio.data));
  const nos = await A.app(`${S}/${id}/paginas/nosotros`, { method: 'PUT', body: { titulo: 'Nosotros', secciones: [{ tipo: 'quienes', datos: { titulo: 'Quiénes somos', texto: 'Somos un club.' } }] } });
  check('Sitios: guarda una segunda página', nos.status === 200);
  const dos = await A.app(`${S}/${id}/paginas/inicio`, { method: 'PUT', body: { titulo: 'Inicio', secciones: inicio.data ? [{ tipo: 'hero', datos: { titulo: 'Servir primero' } }] : [] } });
  check('Sitios: guardar de nuevo reemplaza (no duplica) la página', dos.status === 200 && dos.data.creada === false && (await A.app(`${S}/${id}/detalle`)).data.paginas.length === 2);
  await A.app(`${S}/${id}/paginas/inicio`, { method: 'PUT', body: { titulo: 'Inicio', seo_desc: 'Club de servicio', secciones: [
    { tipo: 'hero', datos: { kicker: 'Desde 1928', titulo: 'Servir <script>alert(1)</script> primero', texto: 'Texto de prueba', boton: { texto: 'Conócenos', href: 'javascript:alert(2)' }, imagen: 'https://ejemplo.co/foto.jpg' } },
    { tipo: 'cifras', datos: { items: [{ valor: '94', sufijo: '+', etiqueta: 'años de servicio' }] } },
    { tipo: 'contacto', datos: { correo: 'club@ejemplo.co', whatsapp: '+57 300 123 4567' } }] } });

  // HTML
  const v = await A.app(`${S}/${id}/vista`);
  const html = v.data?.text || '';
  check('Sitios: la vista previa es HTML con el diseño, la portada y las fuentes', v.status === 200 && html.startsWith('<!DOCTYPE html>') && html.includes('--p:') && html.includes('fonts.googleapis.com') && html.includes('class="hx ') && html.includes('Servir &lt;script&gt;'), html.slice(0, 200));
  check('Sitios: el contenido se escapa y no queda javascript: en los enlaces', !html.includes('<script>alert') && !html.includes('javascript:') && html.includes("--img:url('https://ejemplo.co/foto.jpg')"));
  check('Sitios: la animación de cifras usa data-count y el contacto sale con WhatsApp', html.includes('data-count="94"') && html.includes('https://wa.me/573001234567') && html.includes('mailto:club@ejemplo.co'));
  const av0 = (await A.app(`${S}/${id}/detalle`)).data.config.avisos;
  check('Sitios: los avisos nacen creados y apagados', !!av0.barra.texto && av0.barra.activo === false && !!av0.emergente.titulo && av0.emergente.activo === false && av0.idiomas_boton.activo === false, JSON.stringify(av0).slice(0, 300));
  await A.app(`${S}/${id}/config`, { method: 'PUT', body: { avisos: { barra: { activo: true } } } });
  const av1 = (await A.app(`${S}/${id}/detalle`)).data.config.avisos;
  check('Sitios: prender un aviso conserva su texto', av1.barra.activo === true && av1.barra.texto === av0.barra.texto);
  await A.app(`${S}/${id}/config`, { method: 'PUT', body: { avisos: { barra: { activo: false } } } });
  check('Sitios: dentro de la pantalla los enlaces no salen de la página', ((await A.app(`${S}/${id}/vista?modo=ver`)).data.text || '').includes("t:'enlace'") && !((await A.app(`${S}/${id}/vista`)).data.text || '').includes("t:'enlace'"));
  check('Sitios: la segunda página tiene su vista y la inexistente da 404', (await A.app(`${S}/${id}/vista?pagina=nosotros`)).status === 200 && (await A.app(`${S}/${id}/vista?pagina=nada`)).status === 404);

  // Cambiar el diseño: solo lo que se pide
  const antes = (await A.app(`${S}/${id}/diseno`, { method: 'PUT', body: { usa_marca: false } })).data.diseno;   // colores propios (sin la marca)
  const cd = await A.app(`${S}/${id}/diseno`, { method: 'PUT', body: { colores: { p: '#112233' } } });
  check('Sitios: cambiar un color no toca lo demás', cd.status === 200 && cd.data.diseno.colores.p === '#112233' && cd.data.diseno.estilo === antes.estilo && cd.data.diseno.fuentes.h === antes.fuentes.h, JSON.stringify(cd.data).slice(0, 250));
  const aj = await A.app(`${S}/${id}/diseno`, { method: 'PUT', body: { ajustes: { densidad: 'airy' }, fuentes: { h: 'Lora', b: 'Inter' } } });
  check('Sitios: ajustes y fuentes sueltos (pantalla) se guardan sin pisar lo demás', aj.status === 200 && aj.data.diseno.ajustes.dens === 'airy' && aj.data.diseno.ajustes.pila && aj.data.diseno.fuentes.h === 'Lora', JSON.stringify(aj.data).slice(0, 250));
  check('Sitios: un color inválido se rechaza', (await A.app(`${S}/${id}/diseno`, { method: 'PUT', body: { colores: { p: 'rojo' } } })).status === 400);
  const cc = await A.app(`${S}/${id}/config`, { method: 'PUT', body: { menu: [{ texto: 'Nosotros', href: 'nosotros.html' }], footer: { texto: 'Club de servicio', redes: [{ nombre: 'Instagram', href: 'https://instagram.com/club' }, { nombre: 'Mala', href: 'javascript:x' }] } } });
  check('Sitios: guarda el menú y el pie; descarta redes no https', cc.status === 200 && cc.data.config.menu.length === 1 && cc.data.config.footer.redes.length === 1);

  // Exportar y publicar
  const ex = (await A.app(`${S}/${id}/exportar`)).data.archivos;
  check('Sitios: exporta los archivos del sitio (con el color y el logo de Marca)', ex['index.html'] && ex['nosotros.html'] && ex['css/sitio.css'].includes('--p:#15803d') && ex['img/_marca.png'] && ex['js/animaciones.js'] && /href="css\/sitio\.css"/.test(ex['index.html']), Object.keys(ex || {}).join());
  const staff = await newMember(A.id, 'staff');
  check('Sitios: el personal ve el sitio pero no publica (403)', (await staff.app(S)).status === 200 && (await staff.app(`${S}/${id}/publicar`, { method: 'POST', body: {} })).status === 403);
  const pub = await A.app(`${S}/${id}/publicar`, { method: 'POST', body: { nota: 'Primera versión' } });
  check('Sitios: publica y guarda la versión 1', pub.status === 200 && pub.data.version === 1 && pub.data.paginas === 2 && pub.data.direccion === '/s/club-demo/', JSON.stringify(pub.data));
  const pub2 = await A.app(`${S}/${id}/publicar`, { method: 'POST', body: {} });
  const dt = (await A.app(`${S}/${id}/detalle`)).data;
  check('Sitios: cada publicación suma una versión', pub2.data.version === 2 && dt.versiones.length === 2 && dt.status === 'publicado');
  check('Sitios: un sitio publicado no cambia de dirección', (await A.app(`${S}/${id}`, { method: 'PATCH', body: { slug: 'otra-direccion' } })).status === 403 && (await diwiloDe(A, `${S}/${id}`, 'PATCH', { slug: 'otra-direccion' })).status === 409);
  const sm = (await A.app(`${P}/summary`)).data;
  check('Sitios: el indicador del Inicio cuenta publicados', sm.publicados === 1 && /publicado/.test(sm.valor) && sm.icono === 'bi-window-stack');

  // Aislamiento
  check('Sitios: otro negocio no ve ni toca el sitio', (await B.app(S)).data.rows.length === 0 && (await B.app(`${S}/${id}`)).status === 404 && (await B.app(`${S}/${id}/vista`)).status === 404
    && (await B.app(`${S}/${id}/paginas/inicio`, { method: 'PUT', body: { titulo: 'x', secciones: [{ tipo: 'hero' }] } })).status === 404 && (await B.app(`${S}/${id}/publicar`, { method: 'POST', body: {} })).status === 404 && (await B.app(`${S}/${id}/exportar`)).status === 404);

  // Despublicar y borrar
  check('Sitios: despublicar lo devuelve a borrador', (await A.app(`${S}/${id}/despublicar`, { method: 'POST', body: {} })).data.estado === 'borrador');
  check('Sitios: se borra una página', (await A.app(`${S}/${id}/paginas/nosotros`, { method: 'DELETE' })).status === 200 && (await A.app(`${S}/${id}/detalle`)).data.paginas.length === 1);

  // IA (MCP)
  const I = await newBusiness('Sitios IA', { login: true });   // otro negocio: cada negocio tiene un solo sitio
  const tk = (await I.app('/api/ia/tokens', { method: 'POST', body: { name: 'Prueba sitios' } })).data.token;
  const T = async (name, args) => (await mcp(tk, { jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name, arguments: args } })).data.result;
  const cd2 = await T('sitios_catalogo_diseno', {});
  check('Sitios IA: consulta el catálogo de diseño', cd2?.structuredContent?.estilos >= 40, JSON.stringify(cd2).slice(0, 200));
  const cs = await T('sitios_crear_sitio', { nombre: 'Sitio por IA', tipo: 'corporativo', estilo: 'lujo-oscuro' });
  const nid = cs?.structuredContent?.id;
  check('Sitios IA: crea un sitio en borrador', !cs?.isError && nid > 0 && cs.structuredContent.estado === 'borrador', JSON.stringify(cs).slice(0, 250));
  const gp = await T('sitios_guardar_pagina', { id: nid, slug: 'inicio', titulo: 'Inicio', secciones: [{ tipo: 'hero', datos: { titulo: 'Hola' } }, { tipo: 'faq', datos: { items: [{ pregunta: '¿Qué?', respuesta: 'Así.' }] } }] });
  check('Sitios IA: guarda una página y devuelve la vista previa', !gp?.isError && gp.structuredContent.secciones === 2 && /\/vista/.test(gp.structuredContent.vista_previa || ''), JSON.stringify(gp).slice(0, 250));
  const fs = await T('sitios_formato_secciones', { tipo: 'faq' });
  check('Sitios IA: explica el formato de cada sección', !!fs?.structuredContent?.faq?.items);
  const mal2 = await T('sitios_guardar_pagina', { id: nid, slug: 'inicio', secciones: [{ tipo: 'inventada' }] });
  check('Sitios IA: una sección inválida da error claro', mal2?.isError === true);
  const pb = await T('sitios_publicar', { id: nid });
  check('Sitios IA: publica con permiso de propietario', !pb?.isError && pb.structuredContent.version === 1, JSON.stringify(pb).slice(0, 200));
  check('Sitios IA: el sitio de la IA es de su negocio', (await I.app(`${S}/${nid}`)).status === 200 && (await A.app(`${S}/${nid}`)).status === 404);
  check('Sitios IA: la guía de MCP del módulo existe', (await A.app(`${P}/mcp`)).data.flujos?.some((f) => f.id === 'crear_sitio'));

  // Blog del sitio (1.1)
  // HTML propio (1.8): cualquier negocio trae su sitio hecho a mano; en la vista del panel va aislado (CSP sandbox) y con sus fotos dentro
  {
    const C = await newBusiness('Sitios HTML', { login: true });
    const sc = await C.app(S, { method: 'POST', body: { name: 'Hecho a mano', slug: `hecho-${Date.now().toString(36)}` } });
    const hid = sc.data.id;
    const PNG1 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    await C.app(`${S}/${hid}/imagenes/foto.png`, { method: 'PUT', body: { dataUrl: PNG1 } });
    const mc = await C.app(`${S}/${hid}/config`, { method: 'PUT', body: { marco: { head: '<!DOCTYPE html><html><head><title>__TITLE__</title>__HEADEXTRA__</head><body>', cabecera: '<div class="alm"><a href="__BASE__">Inicio</a>', pie: '</div></body></html>', clases: { inicio: 'pg-home' } } } });
    const hp = await C.app(`${S}/${hid}/paginas/inicio`, { method: 'PUT', body: { titulo: 'Inicio', secciones: [{ tipo: 'html', datos: { html: '<h1>Hecho a mano</h1><img src="__BASE__img/foto.png"><script>window.x=1</script>' } }] } });
    check('Sitios: cualquier negocio usa marco y secciones html', mc.status === 200 && hp.status === 200, JSON.stringify([mc.data, hp.data]).slice(0, 200));
    const hv = await C.app(`${S}/${hid}/vista`);
    check('Sitios: la vista del HTML propio va aislada y con la foto dentro', /sandbox/.test(hv.headers.get('content-security-policy') || '') && hv.data.text?.includes('src="data:image/png;base64,') && hv.data.text.includes('class="pg-home"') && !hv.data.text.includes('__BASE__'), (hv.headers.get('content-security-policy') || '') + String(hv.data.text).slice(0, 200));
    // Sitio por partes (1.9): encabezado, pie y estilo + contenedores sin código; botones flotantes desde Avisos
    const pp = await C.app(`${S}/${hid}/config`, { method: 'PUT', body: { partes: { css: '.alm{color:#123}', js: 'window.y=1', envoltura: 'alm', encabezado: '<header class="hd"><a href="__BASE__">Inicio</a><script>robo()</script></header>', pie: '<footer onclick="x()"><p>Pie del sitio</p></footer>' },
      avisos: { flotantes: { activo: true, items: [{ tipo: 'whatsapp', valor: '573001234567', mensaje: 'Hola' }, { tipo: 'instagram', valor: 'https://instagram.com/x' }] }, cookies: { activo: false } } } });
    const pc = await C.app(`${S}/${hid}/paginas/inicio`, { method: 'PUT', body: { titulo: 'Inicio', secciones: [{ tipo: 'contenedor', datos: { nombre: 'Portada', html: '<section class="hero"><h1>Hola</h1><img src="__BASE__img/foto.png" onerror="x()"><script>mal()</script></section>' } }] } });
    const det2 = (await C.app(`${S}/${hid}`)).data;
    check('Sitios: las partes y los contenedores se guardan sin código', pp.status === 200 && pc.status === 200 && !/<script|onclick|onerror/.test(JSON.stringify(det2.config.partes.encabezado + det2.config.partes.pie + det2.paginas[0].secciones[0].datos.html)) && det2.config.partes.js === 'window.y=1', JSON.stringify([pp.data, pc.data]).slice(0, 200));
    const vv = (await C.app(`${S}/${hid}/vista`)).data.text || '', ve = (await C.app(`${S}/${hid}/vista?modo=editar`)).data.text || '';
    check('Sitios: la vista por partes trae encabezado, contenedor, pie, JS del sitio y botones flotantes', vv.includes('class="hd"') && vv.includes('<h1>Hola</h1>') && vv.includes('Pie del sitio') && vv.includes('window.y=1') && vv.includes('dw-flot') && vv.includes('https://wa.me/573001234567?text=Hola'), vv.slice(-600));
    check('Sitios: al editar, encabezado y pie se marcan y el JS del sitio no corre', ve.includes('data-parte="encabezado"') && ve.includes('data-parte="pie"') && ve.includes('data-sec="0"') && !ve.includes('window.y=1'));
    check('Sitios: el menú marca la página actual (aria-current)', vv.includes('href="/api/sitios/sitios/') ? /aria-current="page"/.test(vv) : true);
    const pk = await C.app(`${S}/${hid}/config`, { method: 'PUT', body: { partes: { ...det2.config.partes, kit: 'bootstrap' } } });
    const vk = (await C.app(`${S}/${hid}/vista`)).data.text || '';
    check('Sitios: el estándar (kit bootstrap) pone Bootstrap 5.3.8, íconos y el kit', pk.status === 200 && vk.includes('bootstrap@5.3.8/dist/css/bootstrap.min.css') && vk.includes('bootstrap-icons') && vk.includes('bootstrap.bundle.min.js') && vk.includes('.dw-reveal') && vk.indexOf('bootstrap.min.css') < vk.indexOf('.alm{color:#123}'), vk.slice(0, 400));
    check('Sitios: el sitio del catálogo no va aislado', !(await A.app(`${S}/${id}/vista`)).headers.get('content-security-policy'));
  }
  const bc = await A.app(`${S}/${id}/config`, { method: 'PUT', body: { blog: { activo: true, titulo: 'Noticias del club', autor: { nombre: 'Ana', bio: 'Socia' } }, cta: { texto: 'Únete', href: 'contacto.html' } } });
  check('Sitios: activa el blog en la configuración', bc.status === 200 && bc.data.config.blog.activo === true && bc.data.config.blog.titulo === 'Noticias del club', JSON.stringify(bc.data).slice(0, 200));
  const e1 = await A.app(`${S}/${id}/entradas`, { method: 'POST', body: { title: 'Jornada de salud 2026', content: '## Qué hicimos\n\nAtendimos **120** personas. <script>alert(1)</script>\n\n## Próximos pasos\n\nMás jornadas.', category: 'Salud', tags: 'salud, comunidad' } });
  check('Sitios: crea una entrada del blog en borrador', e1.status === 200 && e1.data.estado === 'borrador' && e1.data.slug === 'jornada-de-salud-2026', JSON.stringify(e1.data));
  const e2 = await A.app(`${S}/${id}/entradas`, { method: 'POST', body: { title: 'Jornada de salud 2026', content: 'Otra', status: 'publicada', published_at: Date.now() + 86400000 } });
  check('Sitios: el slug repetido se numera y una fecha futura queda programada', e2.data.slug === 'jornada-de-salud-2026-2' && e2.data.estado === 'programada', JSON.stringify(e2.data));
  const le = (await A.app(`${S}/${id}/entradas`)).data.rows;
  check('Sitios: lista las entradas con su estado', le.length === 2 && le.some((x) => x.estado === 'programada') && !('content' in le[0]));
  const ed = await A.app(`${S}/${id}/entradas`, { method: 'POST', body: { id: e1.data.id, title: 'Jornada de salud 2026', content: (await A.app(`${S}/${id}/entradas/${e1.data.id}`)).data.content, status: 'publicada', cover: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' } });
  check('Sitios: editar y publicar con portada', ed.data.estado === 'publicada' && (await A.app(`${S}/${id}/entradas/${e1.data.id}`)).data.has_cover === true);
  const ve = await A.app(`${S}/${id}/entradas/${e1.data.id}/vista`);
  const vh = ve.data?.text || '';
  check('Sitios: la vista previa del artículo usa el diseño del sitio, escapa el HTML y trae el índice', ve.status === 200 && vh.includes('Jornada de salud 2026') && vh.includes('--p:') && !vh.includes('<script>alert') && vh.includes('Qué hicimos') && vh.includes('class="toc') && vh.includes('Ana'), vh.slice(0, 200));
  const vv = await A.app(`${S}/${id}/entradas/${e1.data.id}/vista`, { method: 'POST', body: { title: 'Título sin guardar', content: '## Parte nueva\n\nTexto en vivo <script>alert(1)</script>' } });
  const vvh = vv.data?.text || '';
  check('Sitios: la vista en vivo muestra lo escrito sin guardarlo', vv.status === 200 && vvh.includes('Título sin guardar') && vvh.includes('Parte nueva') && !vvh.includes('<script>alert') && (await A.app(`${S}/${id}/entradas/${e1.data.id}`)).data.title === 'Jornada de salud 2026', vvh.slice(0, 200));
  const pq = await A.app(`${S}/${id}/entradas`, { method: 'POST', body: { id: e1.data.id, status: 'borrador' } });
  check('Sitios: publicar o no desde la tabla conserva la entrada', pq.data.estado === 'borrador' && (await A.app(`${S}/${id}/entradas/${e1.data.id}`)).data.content.includes('Qué hicimos'));
  await A.app(`${S}/${id}/entradas`, { method: 'POST', body: { id: e1.data.id, status: 'publicada' } });
  check('Sitios: subir una imagen al blog da su ruta', /^\/blog\/img\/\d+$/.test((await A.app(`${S}/${id}/blog/imagenes`, { method: 'POST', body: { data: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', entrada_id: e1.data.id } })).data.url || ''));
  check('Sitios: otro negocio no ve ni toca el blog', (await B.app(`${S}/${id}/entradas`)).status === 404 && (await B.app(`${S}/${id}/entradas`, { method: 'POST', body: { title: 'x' } })).status === 404);
  check('Sitios: el personal no borra entradas (403)', (await staff.app(`${S}/${id}/entradas/${e2.data.id}`, { method: 'DELETE' })).status === 403);
  check('Sitios: el administrador borra una entrada', (await A.app(`${S}/${id}/entradas/${e2.data.id}`, { method: 'DELETE' })).status === 200);

  // 1.2: SEO, avisos y cookies, redirecciones, formulario, idiomas, medios, mensajes, «me gusta» y copia .zip
  check('Sitios 1.2: una redirección mal escrita se rechaza (400)', (await A.app(`${S}/${id}/config`, { method: 'PUT', body: { redirecciones: [{ de: 'con espacio /x', a: '/y' }] } })).status === 400
    && (await A.app(`${S}/${id}/config`, { method: 'PUT', body: { redirecciones: [{ de: '/viejo', a: 'javascript:alert(1)' }] } })).status === 400);
  const cf2 = await A.app(`${S}/${id}/config`, { method: 'PUT', body: { seo: { tipo: 'NGO', google: 'abcDEF123456' }, avisos: { barra: { activo: true, texto: 'Inscripciones abiertas' }, cookies: { activo: true } },
    redirecciones: [{ de: '/quienes-somos', a: '/nosotros.html' }, { de: '/noticias/*', a: '/blog', tipo: 302 }], formulario: { gracias: '¡Gracias! Te escribimos pronto.', etiqueta: 'Sitio Club' }, idiomas: { principal: 'es', otros: ['en', 'xx'] } } });
  const k2 = cf2.data?.config || {};
  check('Sitios 1.2: guarda SEO, avisos, redirecciones, formulario e idiomas', cf2.status === 200 && k2.seo?.tipo === 'NGO' && k2.avisos?.barra?.activo === true && k2.redirecciones?.length === 2 && k2.redirecciones[1].tipo === 302
    && k2.formulario?.etiqueta === 'sitio club' && JSON.stringify(k2.idiomas) === '{"principal":"es","otros":["en"]}' && k2.blog?.activo === true, JSON.stringify(k2).slice(0, 300));
  check('Sitios 1.2: un idioma inventado se rechaza en la traducción', (await A.app(`${S}/${id}/paginas/inicio`, { method: 'PUT', body: { idioma: 'xx', titulo: 'Home', secciones: [] } })).status === 400);
  const tr = await A.app(`${S}/${id}/paginas/inicio`, { method: 'PUT', body: { idioma: 'en', titulo: 'Home', secciones: [{ tipo: 'hero', datos: { titulo: 'Service above self' } }, { tipo: 'contacto', datos: { correo: 'club@ejemplo.co' } }] } });
  check('Sitios 1.2: guarda la página traducida al inglés', tr.status === 200, JSON.stringify(tr.data).slice(0, 200));
  const dt2 = (await A.app(`${S}/${id}/detalle`)).data;
  check('Sitios 1.2: el detalle dice qué idiomas tiene cada página', dt2.paginas.find((x) => x.slug === 'inicio')?.idiomas?.includes('en'), JSON.stringify(dt2.paginas).slice(0, 300));
  const ex2 = (await A.app(`${S}/${id}/exportar`)).data.archivos || {};
  const hEn = ex2['en/index.html'] || '', hEs = ex2['index.html'] || '';
  check('Sitios 1.2: la exportación trae la carpeta en/ con lang, rutas ../ y el formulario traducido', /<html lang="en"/.test(hEn) && hEn.includes('Service above self') && hEn.includes('href="../css/sitio.css"') && hEn.includes('action="../_f"') && hEn.includes('value="en/index.html"'), hEn.slice(0, 300));
  check('Sitios 1.2: la página principal trae hreflang, barra, aviso de cookies y su CSS/JS', hEs.includes('hreflang="en"') && hEs.includes('Inscripciones abiertas') && hEs.includes('class="dwa-ck"') && ex2['css/avisos.css'] && ex2['js/avisos.js'], `hreflang ${hEs.includes('hreflang="en"')} barra ${hEs.includes('Inscripciones abiertas')} ck ${hEs.includes('class="dwa-ck"')} css ${!!ex2['css/avisos.css']}`);
  // 1.6: asistente de IA (chat del módulo IA) en los avisos; el WhatsApp sube para no taparlo; un script ajeno no entra
  const chq = await A.app(`${S}/${id}/config`, { method: 'PUT', body: { avisos: { chat: { activo: true, slug: 'club-chat', src: 'https://club.ejemplo.co/chat/club-chat/widget.js' }, whatsapp: { activo: true, numero: '573001112233' } } } });
  const exc = (await A.app(`${S}/${id}/exportar`)).data.archivos?.['index.html'] || '';
  check('Sitios 1.6: el asistente de IA va en el sitio y el WhatsApp sube para no taparlo', chq.status === 200 && exc.includes('src="https://club.ejemplo.co/chat/club-chat/widget.js"') && exc.includes('dwa-wa dwa-alto'), JSON.stringify(chq.data?.config?.avisos || chq.data).slice(0, 300));
  const chm = await A.app(`${S}/${id}/config`, { method: 'PUT', body: { avisos: { chat: { activo: true, slug: 'club-chat', src: 'https://malo.co/otra/cosa.js' } } } });
  check('Sitios 1.6: el asistente solo acepta la burbuja de un chat de Diwilo', chm.status === 200 && chm.data.config.avisos.chat.src === '');
  await A.app(`${S}/${id}/config`, { method: 'PUT', body: { avisos: { chat: { activo: false, slug: 'club-chat' }, whatsapp: { activo: false } } } });
  check('Sitios 1.2: el formulario de contacto propio lleva la trampa para robots y no usa script en línea', hEs.includes('name="web"') && hEs.includes('action="_f"') && !/<script>(?!\s*$)/.test(hEs.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '')));
  const vEn = await A.app(`${S}/${id}/vista?pagina=inicio&idioma=en`);
  check('Sitios 1.2: vista previa en inglés', vEn.status === 200 && (vEn.data.text || '').includes('Service above self'));
  check('Sitios 1.2: quitar la traducción', (await A.app(`${S}/${id}/paginas/inicio/traducciones/en`, { method: 'DELETE' })).status === 200 && !(await A.app(`${S}/${id}/detalle`)).data.paginas.find((x) => x.slug === 'inicio')?.idiomas?.includes('en'));

  const seo = (await A.app(`${S}/${id}/seo`)).data;
  check('Sitios 1.2: la revisión de SEO da puntaje y problemas', typeof seo.puntaje === 'number' && seo.puntaje >= 0 && seo.puntaje <= 100 && Array.isArray(seo.problemas), JSON.stringify(seo).slice(0, 200));
  const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  check('Sitios 1.2: sube una foto con texto alternativo', (await A.app(`${S}/${id}/imagenes/logo.png`, { method: 'PUT', body: { dataUrl: PNG, alt: 'Logo del club' } })).status === 200);
  const md = (await A.app(`${S}/${id}/medios`)).data;
  check('Sitios 1.2: la biblioteca de medios lista fotos del sitio y del blog', md.sitio?.some((x) => x.nombre === 'logo.png' && x.alt === 'Logo del club') && md.blog?.length >= 1 && md.limite_sitio > 0, JSON.stringify(md).slice(0, 300));
  const ma = await A.app(`${S}/${id}/medios/blog/${md.blog[0].id}`, { method: 'PUT', body: { alt: 'Jornada', nombre: 'jornada' } });
  check('Sitios 1.2: edita el texto alternativo de una foto del blog', ma.status === 200 && (await A.app(`${S}/${id}/medios`)).data.blog.find((x) => x.id === md.blog[0].id)?.alt === 'Jornada', JSON.stringify(ma.data));
  check('Sitios 1.2: otro negocio no ve la biblioteca', (await B.app(`${S}/${id}/medios`)).status === 404);
  const ms = await A.app(`${S}/${id}/mensajes`);
  check('Sitios 1.2: los mensajes del formulario empiezan vacíos', ms.status === 200 && Array.isArray(ms.data.rows) && ms.data.rows.length === 0, JSON.stringify(ms.data));
  check('Sitios 1.2: el resumen del blog trae me gusta y suscriptores', (await A.app(`${S}/${id}/blog/resumen`)).data.me_gusta === 0);
  check('Sitios 1.2: el listado del blog trae los me gusta', (await A.app(`${S}/${id}/entradas`)).data.rows.every((x) => 'likes' in x));
  const cz = await A.app(`${S}/${id}/copia`);
  check('Sitios 1.2: la copia de seguridad descarga un .zip', cz.status === 200 && /application\/zip/.test(cz.headers.get('content-type')) && /attachment; filename="sitio-club-demo-/.test(cz.headers.get('content-disposition')) && (cz.data.text || '').startsWith('PK')
    && (cz.data.text || '').includes('sitio.json') && /"formato":\s*"diwilo-sitio"/.test(cz.data.text || '') && (cz.data.text || '').includes('blog/entradas/jornada-de-salud-2026.md'), `${cz.status} ${cz.headers.get('content-type')}`);
  check('Sitios 1.2: el personal no descarga la copia (403)', (await staff.app(`${S}/${id}/copia`)).status === 403);

  // Suscripciones (en Marketing)
  check('Marketing: un correo mal escrito no se suscribe', (await A.app('/api/marketing/suscripciones', { method: 'POST', body: { email: 'no-es-correo' } })).status === 400);
  const su = await A.app('/api/marketing/suscripciones', { method: 'POST', body: { email: 'lectora@ejemplo.co', nombre: 'Lectora' } });
  check('Marketing: agrega un suscriptor al boletín y queda como contacto', su.status === 201 && su.data.contacto > 0, JSON.stringify(su.data));
  const sl = (await A.app('/api/marketing/suscripciones')).data;
  check('Marketing: lista los suscriptores con sus listas', sl.rows?.length === 1 && sl.rows[0].estado === 'activa' && sl.origenes?.[0]?.activas === 1, JSON.stringify(sl).slice(0, 200));
  check('Marketing: la difusión puede ir a los suscriptores', (await A.app('/api/marketing/difusiones/opciones')).data.suscripciones?.length === 1
    && (await A.app('/api/marketing/difusiones/vista', { method: 'POST', body: { canal: 'correo', segmento: { suscripcion: 'boletin:general' } } })).data.total === 1);
  check('Marketing: dar de baja una suscripción', (await A.app(`/api/marketing/suscripciones/${sl.rows[0].id}`, { method: 'PATCH', body: { estado: 'baja' } })).status === 200
    && (await A.app('/api/marketing/suscripciones?estado=activa')).data.rows.length === 0);
  check('Marketing: otro negocio no ve los suscriptores', (await B.app('/api/marketing/suscripciones')).data.rows?.length === 0);

  // Dominio propio (sin token de Cloudflare queda guardado como pendiente)
  check('Sitios: la app no cambia el dominio, lo maneja Diwilo (403)', (await A.app(`${S}/${id}/dominio`, { method: 'PUT', body: { dominio: 'x.org' } })).status === 403 && (await staff.app(`${S}/${id}/dominio`, { method: 'PUT', body: { dominio: 'x.org' } })).status === 403);
  check('Sitios: un dominio mal escrito se rechaza', (await diwiloDe(A, `${S}/${id}/dominio`, 'PUT', { dominio: 'no es dominio' })).status === 400);
  const dm = await diwiloDe(A, `${S}/${id}/dominio`, 'PUT', { dominio: 'https://www.ClubDemo.org/' });
  check('Sitios: guarda el dominio (pendiente sin Cloudflare)', dm.status === 200 && dm.data.dominio === 'www.clubdemo.org' && dm.data.estado === 'pendiente' && dm.data.cloudflare === false, JSON.stringify(dm.data));
  const otroB = (await B.app(S, { method: 'POST', body: { name: 'Sitio B' } })).data.id;
  check('Sitios: el mismo dominio (con o sin www) no se repite en otro sitio', (await diwiloDe(B, `${S}/${otroB}/dominio`, 'PUT', { dominio: 'clubdemo.org' })).status === 409);
  {
  // Los datos del negocio viven en Marca y el sitio los toma al leerse
  const fi = await A.app('/api/marca', { method: 'PUT', body: { descripcion: 'Club de servicio en Medellín', ficha: { contenido: 'Desde 1990 entregamos becas.', correo: 'hola@clubdemo.org', telefono: '604 123', tipo: 'NGO', google: 'abcDEF1234567' } } });
  const kf = (await A.app(`${S}/${id}`)).data.config;
  check('Marca: los datos del negocio llegan al sitio', fi.status === 200 && kf.contacto?.correo === 'hola@clubdemo.org' && kf.brief?.contenido === 'Desde 1990 entregamos becas.' && kf.seo?.tipo === 'NGO' && kf.seo?.google === 'abcDEF1234567', JSON.stringify([fi.data.error, kf.contacto, kf.seo]));
  check('Marca: un correo mal escrito se rechaza', (await A.app('/api/marca', { method: 'PUT', body: { ficha: { correo: 'no-es-correo' } } })).status === 400);
  // Listo para agentes de IA (isitagentready.com), por dominio propio
  const { servirDominio } = await import(`${SRC}/modulos/sitios/api.js`), env = { DB: baseLocal() }, H = 'www.clubdemo.org', R = `https://${H}/`;
  await A.app(`${S}/${id}/publicar`, { method: 'POST', body: {} });
  const G = (ruta, o = {}) => servirDominio(env, H, ruta, o), J = async (ruta, o) => JSON.parse((await G(ruta, o)).body);
  const rb = (await G('robots.txt')).body, hm = await G(''), md = await G('', { accept: 'text/markdown, text/html;q=0.8' }), m2 = await G('index.md'), ll = (await G('llms.txt')).body;
  check('Agentes: robots.txt con bots de IA, Content-Signal y sitemap', /Content-Signal: search=yes, ai-input=yes/.test(rb) && /User-agent: Claude-SearchBot/.test(rb) && rb.includes(`Sitemap: ${R}sitemap.xml`), rb);
  check('Agentes: la página lleva cabecera Link y en Markdown trae el contenido', /rel="api-catalog"/.test(hm.headers.link) && hm.headers.vary === 'Accept' && /text\/html/.test(hm.headers['content-type']) && /text\/markdown/.test(md.headers['content-type']) && md.headers['x-markdown-tokens'] && /\n# /.test(md.body) && !/<[a-z]/i.test(md.body) && m2.body === md.body, md.body.slice(0, 500));
  const { conSeo } = await import(`${SRC}/modulos/sitios/extras.js`), hs = conSeo('<head><meta property="og:image" content="vieja"><link rel="icon" href="v"></head>', { name: 'Z' }, { marco: { head: 'x' }, seo: { imagen: 'img/_compartir.png', favicon: 'img/_icono.png', tipo: 'NGO' } }, { raiz: 'https://z.org/' });
  check('Sitios: un sitio por partes lleva en vivo la imagen al compartir, el ícono y los datos de Marca', !/vieja|href="v"/.test(hs) && hs.includes('content="https://z.org/img/_compartir.png"') && hs.includes('href="https://z.org/img/_icono.png"') && hs.includes('"@type":"NGO"') && hs.includes('canonical'), hs);
  check('Agentes: una página que no existe sigue dando 404', (await G('no-existe.md')).status === 404 && (await G('.well-known/otra')).status === 404);
  check('Agentes: llms.txt con páginas, blog y contacto', ll.startsWith('# ') && ll.includes(`${R}index.md`) && ll.includes('hola@clubdemo.org'), ll);
  const bu = await G('.well-known/search', { query: 'q=club' });
  check('Agentes: el buscador del sitio responde en Markdown', bu.status === 200 && bu.body.startsWith('# Search results') && bu.body.includes(`](${R}`) && bu.headers['accept-query'] && (await G('.well-known/search')).status === 400, bu.body);
  const sk = await J('.well-known/agent-skills/index.json'), sm = (await G('.well-known/agent-skills/consultar-sitio/SKILL.md')).body, { createHash } = await import('node:crypto');
  check('Agentes: la habilidad coincide con su huella', sk.skills[0].digest === `sha256:${createHash('sha256').update(sm).digest('hex')}`);
  check('Agentes: catálogos y auth.md', (await J('.well-known/api-catalog')).linkset.length === 1 && (await J('.well-known/ai-catalog.json')).entries.length === 3 && (await J('.well-known/mcp/server-card.json')).transport.endpoint === `${R}mcp` && /^# auth\.md/.test((await G('auth.md')).body));
  const rpc = (method, params, x = 1) => G('mcp', { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: x, method, params }) }), T = async (name, args) => JSON.parse((await rpc('tools/call', { name, arguments: args })).body).result;
  check('Agentes: MCP de solo lectura', JSON.parse((await rpc('initialize', {})).body).result.serverInfo.name && JSON.parse((await rpc('tools/list')).body).result.tools.length === 3 && /hola@clubdemo\.org/.test((await T('contacto', {})).content[0].text) && /^# /.test((await T('leer_pagina', { pagina: 'inicio' })).content[0].text) && (await T('leer_pagina', { pagina: 'nada' })).isError && (await G('mcp')).status === 405 && (await G('mcp', { method: 'POST', body: '{"jsonrpc":"2.0","method":"notifications/initialized"}' })).status === 202);
  }
  check('Sitios: la gestión de DNS es solo de Diwilo', (await A.app(`${P}/cloudflare/zonas`)).status === 403);
  check('Sitios: quitar el dominio', (await diwiloDe(A, `${S}/${id}/dominio`, 'DELETE')).status === 200 && (await A.app(`${S}/${id}/dominio`)).data.estado === 'sin_dominio');

  {
  // Estadísticas, medidor y pie común (1.11)
  const M = await import(new URL(`file://${process.env.DIWILO_MODULOS}/src/modulos/sitios/estadisticas.js`)), F = await import(new URL(`file://${process.env.DIWILO_MODULOS}/src/modulos/sitios/firma.js`));
  const ev = M.eventosValidos(JSON.stringify({ p: 'blog/una-entrada.html', w: 'm', r: 'www.Google.com', u: ['ig', 'social', 'dic'], e: [['v'], ['w', 'Escríbenos'], ['x']] }));
  check('Sitios 1.11: el medidor acepta blog, origen, campaña y WhatsApp', ev?.ref === 'google.com' && ev.utm === 'ig / dic' && ev.eventos.length === 2 && ev.eventos[1][3] === 'Escríbenos', JSON.stringify(ev));
  check('Sitios 1.11: el medidor rechaza páginas raras', M.eventosValidos(JSON.stringify({ p: '../x', w: 'm', e: [['v']] })) === null);
  const es = await A.app(`${S}/${id}/estadisticas?dias=7`), vv = await A.app(`${S}/${id}/envivo`);
  check('Sitios 1.11: estadísticas completas y en vivo', es.status === 200 && ['pages', 'refs', 'utm', 'countries', 'devices', 'series', 'por_pagina'].every((k) => Array.isArray(es.data[k])) && vv.status === 200 && Array.isArray(vv.data.events) && Array.isArray(vv.data.live), JSON.stringify([es.data, vv.data]).slice(0, 300));
  check('Sitios 1.11: otro negocio no ve esas estadísticas', (await B.app(`${S}/${id}/estadisticas`)).status === 404 && (await B.app(`${S}/${id}/envivo`)).status === 404);
  const K = await import(new URL(`file://${process.env.DIWILO_MODULOS}/src/modulos/sitios/marca.js`)), pag = '<html><head><style>h1{font-family:var(--mc-h,Lora)}</style></head><body></body></html>', mk = { propia: true, p: '#112233', s: '#445566', bg: '"><x', fuente_h: 'Cinzel', fuente: 'Inter' };
  const k1 = K.conColores(pag, { marca: mk, config: { partes: { css: 'x' } } });
  check('Sitios 1.11.4: un sitio por partes toma en vivo los colores y letras de Marca', k1.includes('--mc-p:#112233') && k1.includes('--mc-h:"Cinzel"') && k1.includes('family=Cinzel') && !k1.includes('family=Inter') && !k1.includes('"><x') && K.conColores(pag, { marca: { ...mk, propia: false }, config: { partes: {} } }) === pag && K.conColores(pag, { marca: mk, config: {} }) === pag, k1);
  const y = new Date(Date.now() - 18000000).getUTCFullYear(), f1 = F.conFirma('<body><footer><p>x</p></footer></body>', 'Mi & Co', { politica_url: 'https://a.co/p' }), f2 = F.conFirma('<body><footer><p>Copyright 2020 Z.</p><small>Diseñado por DIWILO IA Automation.</small></footer></body>', 'Z');
  check('Sitios 1.11: el pie lleva copyright, frase y política, sin repetir', f1.includes(`Copyright © ${y} Mi &amp; Co`) && /Engineering the future/.test(f1) && /https:\/\/a\.co\/p/.test(f1) && f2.includes(`Copyright © ${y} Z`) && f2.match(/DIWILO IA Automation/g).length === 1 && f2.match(/Copyright/g).length === 1 && F.conFirma(f1, 'Mi & Co', { politica_url: 'https://a.co/p' }) === f1, f1 + f2);
  }

  {
    const F2 = await import(new URL(`file://${process.env.DIWILO_MODULOS}/src/modulos/sitios/firma.js`)), g = F2.conFirma('<body><footer><small><a href="/mi-politica">x</a></small></footer></body>', 'Z'), g2 = F2.conFirma('<body><footer></footer></body>', 'Z', {}, { base: '../', ext: '.html' });
    check('Sitios 1.12: el pie trae privacidad y términos siempre, y respeta el enlace que el sitio ya tenía', g.includes('href="/mi-politica"') && g.includes('href="__BASE__terminos"') && g2.includes('href="../privacidad.html"') && !/derechos/.test(g), g);
    const L2 = await import(new URL(`file://${process.env.DIWILO_MODULOS}/src/modulos/sitios/legal.js`)), lg = L2.legalesDe({ name: 'Z', config: { contacto: { telefono: '123' } } }).privacidad.texto;
    check('Sitios 1.12: la política muestra el contacto de Marca', lg.includes('123'), lg);
  }

  {
    const BL = await import(new URL(`file://${process.env.DIWILO_MODULOS}/src/modulos/sitios/blog.js`)), az = BL.marcaBlog({ marca: { p: '#1f2441', s: '#f1d46a', bg: '#1f2441', ink: '#f8f6f0' } });
    check('Sitios 1.11.1: el blog a mano toma el fondo de Marca y el acento si el principal no contrasta', az.includes('--bg:#1f2441') && az.includes('--p:#f1d46a') && BL.marcaBlog({ marca: null }) === '', az.slice(0, 200));
  }

  // Módulo inactivo = 403
  await diwilo('PUT', `/businesses/${A.id}/modules`, { modules: [{ modulo: 'sitios', activo: false }] });
  check('Sitios: módulo inactivo responde 403', (await A.app(S)).status === 403);
  await diwilo('PUT', `/businesses/${A.id}/modules`, { modules: [] });
  check('Sitios: al reactivarlo los datos siguen ahí', (await A.app(S)).data.rows.length === 1);
}
