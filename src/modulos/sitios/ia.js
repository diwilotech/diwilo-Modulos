// Herramientas de IA del módulo Sitios web (MCP, IA Diwilo, agentes y chat de administrador). Mismas reglas de la API: negocio, validaciones y bitácora.
// Así se crean los sitios: la persona (o Claude) elige el diseño del catálogo, escribe el contenido por secciones y publica.
import { api, sitioCompleto, cambiarDiseno, cambiarConfig, guardarPagina, borrarPagina, vista, exportar, publicar, despublicar, resumen, listarImagenes, analitica, medios } from './api.js';
import { revisarSeo, IDIOMAS } from './extras.js';
import { listarMensajes } from './formulario.js';
import { all } from '../../lib/crud.js';
import { catalogoPublico, normalizarDiseno } from './diseno.js';
import { SECCION_TIPOS } from './render.js';
import { FORMATO, TONOS, TRATOS } from './formato.js';
import { HttpError } from '../../lib/http.js';
import { BLOQUES } from './kit.js';
import { listarEntradas, verEntrada, guardarEntrada, resumenBlog } from './blog.js';
import { estadoDominio, conectarDominio } from './dominios.js';

const S = (props, required = []) => ({ type: 'object', properties: props, ...(required.length ? { required } : {}), additionalProperties: false });
const str = (description) => ({ type: 'string', ...(description ? { description } : {}) });
const num = (description) => ({ type: 'number', ...(description ? { description } : {}) });
const arr = (description, items = { type: 'string' }) => ({ type: 'array', items, description });
const obj = (description) => ({ type: 'object', description });

const pagUrl = (c, id, slug) => `${c.url?.origin || ''}/api/sitios/sitios/${id}/vista${slug ? `?pagina=${encodeURIComponent(slug)}` : ''}`;
const DISENO = { tipo: str('Id del tipo de sitio (catalogo_diseno → tipos)'), estilo: str('Id del estilo'), paleta: str('Id de la paleta'),
  colores: obj('Ajuste manual de colores #RRGGBB: { p: principal, s: acento, bg: fondo, ink: texto, sf: superficie, mu: texto apagado }'),
  fuentes: obj('{ titulos: "Nombre de Google Fonts", texto: "…", peso: 700, par: "id de par" }'), portada: str('Id de la portada (foto + texto)'),
  animaciones: arr('Ids de animaciones'), secciones: arr('Ids de secciones sugeridas para la portada del sitio'),
  ajustes: obj('{ densidad: compacta|normal|airy, botones: recto|suave|redondo|pildora, menu: fijo|transparente|lateral|hamburguesa|mega, construccion }'),
  brief: obj('Brief completo exportado por el selector del skill diwilo-sitio-web (reemplaza los campos sueltos de diseño)') };
const disenoDe = (a) => (a.brief && typeof a.brief === 'object' ? a.brief : { tipo: a.tipo, estilo: a.estilo, paleta: a.paleta, colores: a.colores, fuentes: a.fuentes && { titulos: a.fuentes.titulos, texto: a.fuentes.texto, peso: a.fuentes.peso, par: a.fuentes.par }, portada: a.portada, animaciones: a.animaciones, secciones: a.secciones, ajustes: a.ajustes && { densidad: a.ajustes.densidad, botones: a.ajustes.botones, menu: a.ajustes.menu, construccion: a.ajustes.construccion } });
const limpiar = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
const resumenSitio = (s) => ({ id: s.id, nombre: s.name, direccion: s.slug, estado: s.status, version_publicada: s.version || null, tipo: s.tipo, estilo: s.diseno?.estilo, paginas: s.paginas, actualizado: s.updated_at });

export default [
  { name: 'sitios.resumen', modulo: 'sitios', rol: 'staff', tipo: 'lectura', description: 'Cuántos sitios hay, cuáles están publicados o en borrador y cuántas páginas tienen.', inputSchema: S({}), run: (c) => resumen(c) },
  { name: 'sitios.catalogo_diseno', modulo: 'sitios', rol: 'staff', tipo: 'lectura',
    description: 'Catálogo de diseño: tipos, estilos, paletas, pares de fuentes, portadas, animaciones y secciones. Sin `seccion` da los totales; con `seccion` la lista con ids.',
    inputSchema: S({ seccion: { type: 'string', enum: ['tipos', 'estilos', 'paletas', 'pares', 'portadas', 'animaciones', 'secciones', 'fuentes'] } }), run: (c, a) => catalogoPublico(a.seccion) },
  { name: 'sitios.formato_secciones', modulo: 'sitios', rol: 'staff', tipo: 'lectura',
    description: 'Formato exacto del contenido (`datos`) de cada tipo de sección que acepta guardar_pagina, con un ejemplo. Pásale `tipo` para ver una sola.',
    inputSchema: S({ tipo: { type: 'string', enum: SECCION_TIPOS } }), run: (c, a) => (a.tipo ? { [a.tipo]: FORMATO[a.tipo] } : FORMATO) },
  { name: 'sitios.listar_sitios', modulo: 'sitios', rol: 'staff', tipo: 'lectura', description: 'Sitios del negocio con su id, dirección, estado, estilo y número de páginas.',
    inputSchema: S({ texto: str('Nombre o dirección'), estado: { type: 'string', enum: ['borrador', 'publicado', 'archivado'] } }),
    run: async (c, a) => ({ sitios: (await api.list(c, 'sitios', new URLSearchParams({ q: a.texto || '', f_status: a.estado || '', limit: '100' }))).map(resumenSitio) }) },
  { name: 'sitios.ver_sitio', modulo: 'sitios', rol: 'staff', tipo: 'lectura', description: 'Un sitio completo: diseño, configuración, BRIEF de la persona (síguelo: contenido, páginas, tono y trato), imágenes y páginas con sus secciones.',
    inputSchema: S({ id: num() }, ['id']),
    run: async (c, a) => { const s = await sitioCompleto(c, Number(a.id)); return { id: s.id, nombre: s.name, direccion: s.slug, estado: s.status, version: s.version, frase: s.frase, diseno: s.diseno, config: s.config, brief: s.config.brief || null, imagenes: (await listarImagenes(c, s.id)).map((i) => `img/${i.nombre}`), paginas: s.paginas.map((p) => ({ slug: p.slug, titulo: p.title, secciones: p.secciones.map((x) => x.tipo) })), vista_previa: pagUrl(c, s.id) }; } },
  { name: 'sitios.crear_sitio', modulo: 'sitios', rol: 'staff', tipo: 'escritura',
    description: 'Crea un sitio en BORRADOR con el diseño del catálogo (confirma antes estilo, colores, fuentes, portada y animaciones; o pasa el `brief` del selector).',
    inputSchema: S({ nombre: str('Nombre del sitio'), direccion: str('Dirección pública en minúsculas y guiones; si no, sale del nombre'), frase: str('Frase corta de qué hace'), ...DISENO, config: obj('Logo, menú, pie, contacto: igual que configurar_sitio') }, ['nombre']),
    run: async (c, a) => { const r = await api.create(c, 'sitios', limpiar({ name: a.nombre, slug: a.direccion, frase: a.frase, ...disenoDe(a), config: a.config })); const s = await sitioCompleto(c, r.id); return { id: r.id, direccion: s.slug, estado: 'borrador', diseno: s.diseno, siguiente: 'Guarda la página «inicio» con sitios.guardar_pagina (formato en sitios.formato_secciones)' }; } },
  { name: 'sitios.editar_diseno', modulo: 'sitios', rol: 'staff', tipo: 'escritura',
    description: 'Cambia SOLO lo que pases del diseño (estilo, paleta, colores, fuentes, portada, animaciones, ajustes). Lo publicado no cambia hasta volver a publicar.',
    inputSchema: S({ id: num(), ...DISENO }, ['id']), run: async (c, a) => ({ id: a.id, diseno: await cambiarDiseno(c, Number(a.id), disenoDe(a)) }) },
  { name: 'sitios.configurar_sitio', modulo: 'sitios', rol: 'staff', tipo: 'escritura',
    description: 'Nombre, frase y configuración común: logo, menú (si no, sale de las páginas), botón del menú, pie (texto, redes, aviso legal), contacto y enlace a la política de tratamiento de datos.',
    inputSchema: S({ id: num(), nombre: str(), frase: str(), logo: str('URL https o ruta de la imagen'), menu: arr('Enlaces del menú', { type: 'object', properties: { texto: str(), href: str() } }), cta: obj('{ texto, href } botón al final del menú'),
      footer: obj('{ texto, legal, redes: [{ nombre, href }] }'), contacto: obj('{ correo, telefono, whatsapp, direccion, accion }'), politica_url: str('Enlace a la política de datos'), terminos_url: str('Enlace a los términos de uso'),
      legal: obj('{ privacidad: { texto }, terminos: { texto } } en Markdown: lo que sale en /privacidad y /terminos de este sitio (texto vacío = vuelve al texto base). No inventes datos legales: pregúntalos'),
      brief: obj(`Lo que pidió la persona: { contenido, paginas, referencias, notas, tono: ${TONOS.map((t) => t[0]).join('|')}, trato: ${TRATOS.map((t) => t[0]).join('|')} } (solo cambia lo que pases)`),
      seo: obj('{ indexar, imagen (para redes), favicon, google (código de verificación), tipo: Organization|LocalBusiness|NGO|… }'),
      avisos: obj('{ barra: {activo, texto, enlace, enlace_texto}, emergente: {activo, titulo, texto, imagen, boton_texto, boton_href, retraso, frecuencia: sesion|dia|semana|una|siempre, paginas: todas|inicio}, cookies: {activo, texto}, flotantes: {activo, lado, items: [{tipo: whatsapp|maps|waze|instagram|facebook|tiktok|youtube|telefono|correo|enlace, valor, texto, mensaje}]} en el orden que se ven, idiomas_boton: {activo, idiomas} }'),
      redirecciones: arr('Reemplaza la lista: [{ de: "/viejo", a: "/nuevo" o https://…, tipo: 301|302 }]', { type: 'object' }), formulario: obj('{ activo, gracias, etiqueta } del formulario de contacto (llega a Marketing)'),
      idiomas: obj(`{ principal, otros: [${Object.keys(IDIOMAS).join('|')}] }`), traducciones: obj('{ en: { frase, menu, cta, footer: {texto, legal}, avisos } } textos comunes traducidos') }, ['id']),
    run: async (c, a) => ({ id: a.id, config: await cambiarConfig(c, Number(a.id), limpiar({ logo: a.logo, menu: a.menu, cta: a.cta, footer: a.footer, contacto: a.contacto, politica_url: a.politica_url, terminos_url: a.terminos_url, legal: a.legal, brief: a.brief, seo: a.seo, avisos: a.avisos, redirecciones: a.redirecciones, formulario: a.formulario, idiomas: a.idiomas, traducciones: a.traducciones }), { nombre: a.nombre, frase: a.frase }) }) },
  { name: 'sitios.guardar_pagina', modulo: 'sitios', rol: 'staff', tipo: 'escritura',
    description: 'Crea o REEMPLAZA una página («inicio» = portada) con sus secciones { tipo, datos } (formato en formato_secciones). Solo contenido real del cliente.',
    inputSchema: S({ id: num(), slug: str('minúsculas y guiones; «inicio» es la principal'), titulo: str('Título de la página (sale en el menú)'), secciones: arr('Secciones en orden', { type: 'object', properties: { tipo: { type: 'string', enum: SECCION_TIPOS }, datos: { type: 'object' } }, required: ['tipo'] }), seo_title: str(), seo_desc: str('Descripción para buscadores, ≤160 caracteres'), orden: num('Posición en el menú'), idioma: str('Solo para guardar la TRADUCCIÓN (en, pt, fr…) de una página que ya existe; mismas secciones traducidas') }, ['id', 'slug', 'secciones']),
    run: async (c, a) => ({ ...(await guardarPagina(c, Number(a.id), a.slug, { titulo: a.titulo, secciones: a.secciones, seo_title: a.seo_title, seo_desc: a.seo_desc, orden: Number.isInteger(a.orden) ? a.orden : undefined, idioma: a.idioma || undefined })), vista_previa: `${pagUrl(c, Number(a.id), a.slug)}${a.idioma ? `&idioma=${a.idioma}` : ''}` }) },
  { name: 'sitios.contenedor', modulo: 'sitios', rol: 'staff', tipo: 'escritura',
    description: 'Sitio por partes: agrega, reemplaza o quita UN contenedor (franja HTML sin scripts, con las clases del CSS del sitio) en una página.',
    inputSchema: S({ id: num(), pagina: str('slug'), accion: { type: 'string', enum: ['agregar', 'reemplazar', 'quitar'] }, posicion: num('0 = primero; sin ella, al final'), html: str(), nombre: str() }, ['id', 'pagina', 'accion']),
    run: async (c, a) => {
      const s = await sitioCompleto(c, Number(a.id)), p = s.paginas.find((x) => x.slug === a.pagina), sc = [...(p?.secciones || [])];
      const i = Number.isInteger(a.posicion) ? Math.max(0, Math.min(a.posicion, sc.length)) : sc.length, nuevo = { tipo: 'contenedor', datos: { html: a.html || '', nombre: a.nombre || '' } };
      if (a.accion === 'agregar') sc.splice(i, 0, nuevo); else if (!sc[i]) throw new HttpError(400, 'No hay contenedor en esa posición'); else if (a.accion === 'quitar') sc.splice(i, 1); else sc[i] = nuevo;
      return { ...(await guardarPagina(c, Number(a.id), a.pagina, { titulo: p?.title || a.pagina, secciones: sc, seo_title: p?.seo_title, seo_desc: p?.seo_desc })), contenedores: sc.length };
    } },
  { name: 'sitios.partes', modulo: 'sitios', rol: 'admin', tipo: 'escritura', description: 'Sitio por partes: cambia encabezado, pie, css, js, head o kit (lo que no llega se conserva). Estándar: kit "bootstrap".',
    inputSchema: S({ id: num(), encabezado: str(), pie: str(), css: str(), js: str(), head: str(), kit: { type: 'string', enum: ['', 'bootstrap'] } }, ['id']),
    run: async (c, a) => { const s = await sitioCompleto(c, Number(a.id)), { id, ...cambios } = a; await cambiarConfig(c, Number(id), { partes: { ...(s.config.partes || {}), ...limpiar(cambios) } }); return { id, ok: true }; } },
  { name: 'sitios.bloques', modulo: 'sitios', rol: 'staff', tipo: 'lectura', description: 'Catálogo del estándar (Bootstrap 5.3.8 + kit dw-*): bloques HTML para armar contenedores.',
    inputSchema: S({ bloque: str('id; sin él, la lista') }), run: async (c, a) => (a.bloque ? BLOQUES.find((b) => b.id === a.bloque) || { error: 'No existe' } : { kit: 'bootstrap', variables: '--dw-p --dw-s --dw-ink --dw-bg --dw-r', marca: 'En el estilo del sitio usa los colores y letras de Marca en vivo con respaldo: var(--mc-p,#hex) principal, --mc-s acento, --mc-bg fondo, --mc-ink texto, --mc-sf superficie, --mc-mu tenue, --mc-h y --mc-b letras', bloques: BLOQUES.map(({ id, desc }) => ({ id, desc })) }) },
  { name: 'sitios.borrar_pagina', modulo: 'sitios', rol: 'admin', tipo: 'escritura', description: 'Borra una página del sitio (no se puede deshacer, pero lo ya publicado no cambia hasta volver a publicar). Pide confirmación a la persona antes.',
    inputSchema: S({ id: num(), slug: str() }, ['id', 'slug']), run: async (c, a) => borrarPagina(c, Number(a.id), a.slug) },
  { name: 'sitios.vista_previa', modulo: 'sitios', rol: 'staff', tipo: 'lectura', description: 'Enlace para ver una página del borrador en el navegador (con sesión) y, si pides `incluir_html`, su HTML completo para revisarlo.',
    inputSchema: S({ id: num(), pagina: str('slug; por defecto inicio'), incluir_html: { type: 'boolean' } }, ['id']),
    run: async (c, a) => { const html = await vista(c, Number(a.id), a.pagina); return { vista_previa: pagUrl(c, Number(a.id), a.pagina), bytes: html.length, ...(a.incluir_html ? { html } : {}) }; } },
  { name: 'sitios.listar_imagenes', modulo: 'sitios', rol: 'staff', tipo: 'lectura', description: 'Logos y fotos subidos al sitio; úsalos como `img/<nombre>` en logo, imagen, foto o src.',
    inputSchema: S({ id: num() }, ['id']), run: async (c, a) => ({ imagenes: (await listarImagenes(c, Number(a.id))).map((i) => ({ ruta: `img/${i.nombre}`, tipo: i.mime, kb: Math.round(i.bytes / 1024) })) }) },
  { name: 'sitios.visitas', modulo: 'sitios', rol: 'staff', tipo: 'lectura', description: 'Visitas, clics y hasta dónde bajan los visitantes en cada página del sitio publicado (sin datos personales), en los últimos días. Sirve para proponer mejoras.',
    inputSchema: S({ id: num(), dias: num('1 a 90, por defecto 30') }, ['id']), run: (c, a) => analitica(c, Number(a.id), a.dias) },
  { name: 'sitios.exportar', modulo: 'sitios', rol: 'staff', tipo: 'lectura', description: 'Archivos del sitio listos para publicar en cualquier hosting (HTML, css/, js/). Por defecto lista rutas y tamaños; con `incluir_contenido` entrega el texto de cada archivo (pesado).',
    inputSchema: S({ id: num(), incluir_contenido: { type: 'boolean' } }, ['id']),
    run: async (c, a) => { const f = await exportar(c, Number(a.id)); return a.incluir_contenido ? { archivos: f } : { archivos: Object.entries(f).map(([ruta, t]) => ({ ruta, bytes: t.length })) }; } },
  { name: 'sitios.publicar', modulo: 'sitios', rol: 'admin', tipo: 'escritura', description: 'Publica el sitio (guarda una versión; necesita «inicio»). Pide confirmación antes.',
    inputSchema: S({ id: num(), nota: str('Qué cambió en esta versión') }, ['id']), run: (c, a) => publicar(c, Number(a.id), a.nota) },
  { name: 'sitios.despublicar', modulo: 'sitios', rol: 'admin', tipo: 'escritura', description: 'Quita el sitio de línea (vuelve a borrador; no se borra nada).', inputSchema: S({ id: num() }, ['id']), run: (c, a) => despublicar(c, Number(a.id)) },
  // Blog y dominio (descripciones cortas: el prompt de IA Diwilo junta todos los módulos y el modelo gratis tiene tope de tokens)
  { name: 'sitios.blog_configurar', modulo: 'sitios', rol: 'admin', tipo: 'escritura', description: 'Activa/apaga el blog del sitio (sale «Blog» en el menú, en <sitio>/blog) y su nombre, intro y autor.',
    inputSchema: S({ id: num(), activo: { type: 'boolean' }, titulo: str(), intro: str(), autor: obj('{ nombre, foto, bio }'), suscripcion: { type: 'boolean', description: 'Cuadro para suscribirse por correo (Marketing)' } }, ['id', 'activo']),
    run: async (c, a) => { const s = await sitioCompleto(c, Number(a.id)); return { id: a.id, blog: (await cambiarConfig(c, Number(a.id), { blog: limpiar({ ...(s.config.blog || {}), activo: a.activo, titulo: a.titulo, intro: a.intro, autor: a.autor, suscripcion: a.suscripcion }) })).blog }; } },
  { name: 'sitios.blog_listar', modulo: 'sitios', rol: 'staff', tipo: 'lectura', description: 'Entradas del blog de un sitio (estado y lecturas) y sus totales.',
    inputSchema: S({ id: num(), texto: str(), estado: { type: 'string', enum: ['borrador', 'programada', 'publicada'] } }, ['id']),
    run: async (c, a) => ({ ...(await resumenBlog(c, Number(a.id))), entradas: (await listarEntradas(c, Number(a.id), { texto: a.texto || '', estado: a.estado || '' })).map((p) => ({ id: p.id, titulo: p.title, categoria: p.category, estado: p.estado, lecturas: p.views, me_gusta: p.likes })) }) },
  { name: 'sitios.blog_ver_entrada', modulo: 'sitios', rol: 'staff', tipo: 'lectura', description: 'Una entrada del blog completa (Markdown).',
    inputSchema: S({ id: num(), entrada: num() }, ['id', 'entrada']), run: (c, a) => verEntrada(c, Number(a.id), Number(a.entrada)) },
  { name: 'sitios.blog_guardar_entrada', modulo: 'sitios', rol: 'staff', tipo: 'escritura', description: 'Crea o edita (con `entrada`) una entrada en Markdown. Queda en borrador salvo estado «publicada» (fecha futura = programada).',
    inputSchema: S({ id: num(), entrada: num(), titulo: str(), contenido: str(), resumen: str(), categoria: str(), etiquetas: str(), estado: { type: 'string', enum: ['borrador', 'publicada'] }, fecha: str('AAAA-MM-DDTHH:MM') }, ['id', 'titulo']),
    run: async (c, a) => { const pr = a.entrada ? await verEntrada(c, Number(a.id), Number(a.entrada)) : {};
      return guardarEntrada(c, Number(a.id), limpiar({ id: a.entrada, title: a.titulo, content: a.contenido ?? pr.content, excerpt: a.resumen ?? pr.excerpt, category: a.categoria ?? pr.category, tags: a.etiquetas ?? pr.tags, author: pr.author,
        status: a.estado || pr.status || 'borrador', published_at: a.fecha ? Date.parse(a.fecha.length <= 16 ? `${a.fecha}:00-05:00` : a.fecha) : pr.published_at, featured: !!pr.featured, slug: pr.slug, seo_title: pr.seo_title, seo_desc: pr.seo_desc })); } },
  { name: 'sitios.revisar_seo', modulo: 'sitios', rol: 'staff', tipo: 'lectura', description: 'Revisión SEO del sitio: puntaje y lo que falta (títulos, descripciones, fotos sin alt, traducciones).',
    inputSchema: S({ id: num() }, ['id']),
    run: async (c, a) => { const s = await sitioCompleto(c, Number(a.id)); return revisarSeo(s, await all(c.env, 'SELECT title, excerpt, seo_desc, status, cover_data IS NOT NULL has_cover FROM sw_entradas WHERE site_id = ? AND business_id = ?', s.id, c.businessId)); } },
  { name: 'sitios.medios', modulo: 'sitios', rol: 'staff', tipo: 'lectura', description: 'Biblioteca de medios: fotos del sitio y del blog con su texto alternativo y dónde se usan.',
    inputSchema: S({ id: num() }, ['id']), run: (c, a) => medios(c, Number(a.id)) },
  { name: 'sitios.mensajes', modulo: 'sitios', rol: 'staff', tipo: 'lectura', description: 'Mensajes que llegaron por el formulario de contacto del sitio.',
    inputSchema: S({ id: num() }, ['id']), run: async (c, a) => { const r = await listarMensajes(c, Number(a.id), 50); return { mensajes: r.rows, llegan_a_marketing: r.marketing }; } },
  { name: 'sitios.dominio_estado', modulo: 'sitios', rol: 'staff', tipo: 'lectura', description: 'Dominio propio del sitio: si ya está activo y qué registros DNS faltan.',
    inputSchema: S({ id: num() }, ['id']), run: (c, a) => estadoDominio(c, Number(a.id)) },
  { name: 'sitios.dominio_conectar', modulo: 'sitios', rol: 'admin', tipo: 'escritura', description: 'Conecta un dominio propio (miclub.org) al sitio con Cloudflare.',
    inputSchema: S({ id: num(), dominio: str() }, ['id', 'dominio']), run: (c, a) => conectarDominio(c, Number(a.id), { dominio: a.dominio, www: true }) },
];
