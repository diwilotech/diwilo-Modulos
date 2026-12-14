// Herramientas de IA del módulo Sitios web (MCP, IA Diwilo, agentes y chat de administrador). Mismas reglas de la API: negocio, validaciones y bitácora.
// Así se crean los sitios: la persona (o Claude) elige el diseño del catálogo, escribe el contenido por secciones y publica.
import { api, sitioCompleto, cambiarDiseno, cambiarConfig, guardarPagina, borrarPagina, vista, exportar, publicar, despublicar, resumen, listarImagenes, analitica } from './api.js';
import { catalogoPublico, normalizarDiseno } from './diseno.js';
import { SECCION_TIPOS } from './render.js';
import { FORMATO, TONOS, TRATOS } from './formato.js';
import { HttpError } from '../../lib/http.js';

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
    description: 'Catálogo de diseño para elegir ANTES de crear: tipos de sitio, 41 estilos, 30 paletas, 52 pares de fuentes de Google, 18 portadas (foto + texto), 44 animaciones y 22 secciones. Sin `seccion` devuelve cuántas opciones hay de cada una; con `seccion` devuelve la lista completa con ids.',
    inputSchema: S({ seccion: { type: 'string', enum: ['tipos', 'estilos', 'paletas', 'pares', 'portadas', 'animaciones', 'secciones', 'fuentes'] } }), run: (c, a) => catalogoPublico(a.seccion) },
  { name: 'sitios.formato_secciones', modulo: 'sitios', rol: 'staff', tipo: 'lectura',
    description: 'Formato exacto del contenido (`datos`) de cada tipo de sección que acepta guardar_pagina, con un ejemplo. Pásale `tipo` para ver una sola.',
    inputSchema: S({ tipo: { type: 'string', enum: SECCION_TIPOS } }), run: (c, a) => (a.tipo ? { [a.tipo]: FORMATO[a.tipo] } : FORMATO) },
  { name: 'sitios.listar_sitios', modulo: 'sitios', rol: 'staff', tipo: 'lectura', description: 'Sitios del negocio con su id, dirección, estado, estilo y número de páginas.',
    inputSchema: S({ texto: str('Nombre o dirección'), estado: { type: 'string', enum: ['borrador', 'publicado', 'archivado'] } }),
    run: async (c, a) => ({ sitios: (await api.list(c, 'sitios', new URLSearchParams({ q: a.texto || '', f_status: a.estado || '', limit: '100' }))).map(resumenSitio) }) },
  { name: 'sitios.ver_sitio', modulo: 'sitios', rol: 'staff', tipo: 'lectura', description: 'Un sitio completo: diseño, configuración (menú, pie, contacto), BRIEF de la persona (qué debe decir, páginas que quiere, referencias, tono y trato: léelo y síguelo al escribir), imágenes subidas (se usan como `img/<nombre>` en logo, imagen, foto o src), páginas con sus secciones y enlace a la vista previa.',
    inputSchema: S({ id: num() }, ['id']),
    run: async (c, a) => { const s = await sitioCompleto(c, Number(a.id)); return { id: s.id, nombre: s.name, direccion: s.slug, estado: s.status, version: s.version, frase: s.frase, diseno: s.diseno, config: s.config, brief: s.config.brief || null, imagenes: (await listarImagenes(c, s.id)).map((i) => `img/${i.nombre}`), paginas: s.paginas.map((p) => ({ slug: p.slug, titulo: p.title, secciones: p.secciones.map((x) => x.tipo) })), vista_previa: pagUrl(c, s.id) }; } },
  { name: 'sitios.crear_sitio', modulo: 'sitios', rol: 'staff', tipo: 'escritura',
    description: 'Crea un sitio en BORRADOR con el diseño elegido del catálogo (lo que no digas sale del estilo). Antes mira catalogo_diseno y confirma con la persona estilo, colores, fuentes, portada y animaciones; si ya trae el brief del selector del skill, pásalo en `brief`. Después guarda sus páginas con guardar_pagina.',
    inputSchema: S({ nombre: str('Nombre del sitio'), direccion: str('Dirección pública en minúsculas y guiones; si no, sale del nombre'), frase: str('Frase corta de qué hace'), ...DISENO, config: obj('Logo, menú, pie, contacto: igual que configurar_sitio') }, ['nombre']),
    run: async (c, a) => { const r = await api.create(c, 'sitios', limpiar({ name: a.nombre, slug: a.direccion, frase: a.frase, ...disenoDe(a), config: a.config })); const s = await sitioCompleto(c, r.id); return { id: r.id, direccion: s.slug, estado: 'borrador', diseno: s.diseno, siguiente: 'Guarda la página «inicio» con sitios.guardar_pagina (formato en sitios.formato_secciones)' }; } },
  { name: 'sitios.editar_diseno', modulo: 'sitios', rol: 'staff', tipo: 'escritura',
    description: 'Cambia SOLO lo que pases del diseño de un sitio (estilo, paleta, colores, fuentes, portada, animaciones, ajustes). Si cambias el estilo, las paletas, fuentes y portada que no pidas cambian a las del nuevo estilo. No cambia lo ya publicado hasta volver a publicar.',
    inputSchema: S({ id: num(), ...DISENO }, ['id']), run: async (c, a) => ({ id: a.id, diseno: await cambiarDiseno(c, Number(a.id), disenoDe(a)) }) },
  { name: 'sitios.configurar_sitio', modulo: 'sitios', rol: 'staff', tipo: 'escritura',
    description: 'Nombre, frase y configuración común: logo, menú (si no, sale de las páginas), botón del menú, pie (texto, redes, aviso legal), contacto y enlace a la política de tratamiento de datos.',
    inputSchema: S({ id: num(), nombre: str(), frase: str(), logo: str('URL https o ruta de la imagen'), menu: arr('Enlaces del menú', { type: 'object', properties: { texto: str(), href: str() } }), cta: obj('{ texto, href } botón al final del menú'),
      footer: obj('{ texto, legal, redes: [{ nombre, href }] }'), contacto: obj('{ correo, telefono, whatsapp, direccion, accion }'), politica_url: str('Enlace a la política de datos'),
      brief: obj(`Lo que pidió la persona: { contenido, paginas, referencias, notas, tono: ${TONOS.map((t) => t[0]).join('|')}, trato: ${TRATOS.map((t) => t[0]).join('|')} } (solo cambia lo que pases)`) }, ['id']),
    run: async (c, a) => ({ id: a.id, config: await cambiarConfig(c, Number(a.id), limpiar({ logo: a.logo, menu: a.menu, cta: a.cta, footer: a.footer, contacto: a.contacto, politica_url: a.politica_url, brief: a.brief }), { nombre: a.nombre, frase: a.frase }) }) },
  { name: 'sitios.guardar_pagina', modulo: 'sitios', rol: 'staff', tipo: 'escritura',
    description: 'Crea o REEMPLAZA una página del sitio con sus secciones (`slug` «inicio» = portada). Cada sección es { tipo, datos } y el formato de `datos` está en sitios.formato_secciones. Usa solo contenido real del cliente: lo que no se sabe, no se inventa (déjalo fuera o pídelo). La primera sección de «inicio» suele ser `hero`.',
    inputSchema: S({ id: num(), slug: str('minúsculas y guiones; «inicio» es la principal'), titulo: str('Título de la página (sale en el menú)'), secciones: arr('Secciones en orden', { type: 'object', properties: { tipo: { type: 'string', enum: SECCION_TIPOS }, datos: { type: 'object' } }, required: ['tipo'] }), seo_title: str(), seo_desc: str('Descripción para buscadores, ≤160 caracteres'), orden: num('Posición en el menú') }, ['id', 'slug', 'secciones']),
    run: async (c, a) => ({ ...(await guardarPagina(c, Number(a.id), a.slug, { titulo: a.titulo, secciones: a.secciones, seo_title: a.seo_title, seo_desc: a.seo_desc, orden: Number.isInteger(a.orden) ? a.orden : undefined })), vista_previa: pagUrl(c, Number(a.id), a.slug) }) },
  { name: 'sitios.borrar_pagina', modulo: 'sitios', rol: 'admin', tipo: 'escritura', description: 'Borra una página del sitio (no se puede deshacer, pero lo ya publicado no cambia hasta volver a publicar). Pide confirmación a la persona antes.',
    inputSchema: S({ id: num(), slug: str() }, ['id', 'slug']), run: async (c, a) => borrarPagina(c, Number(a.id), a.slug) },
  { name: 'sitios.vista_previa', modulo: 'sitios', rol: 'staff', tipo: 'lectura', description: 'Enlace para ver una página del borrador en el navegador (con sesión) y, si pides `incluir_html`, su HTML completo para revisarlo.',
    inputSchema: S({ id: num(), pagina: str('slug; por defecto inicio'), incluir_html: { type: 'boolean' } }, ['id']),
    run: async (c, a) => { const html = await vista(c, Number(a.id), a.pagina); return { vista_previa: pagUrl(c, Number(a.id), a.pagina), bytes: html.length, ...(a.incluir_html ? { html } : {}) }; } },
  { name: 'sitios.listar_imagenes', modulo: 'sitios', rol: 'staff', tipo: 'lectura', description: 'Logos y fotos que la persona subió al sitio. Úsalas por su ruta `img/<nombre>` en los campos logo, imagen, foto o src (por ejemplo el logo en configurar_sitio y la foto de la portada en el hero). Prefiérelas a imágenes externas.',
    inputSchema: S({ id: num() }, ['id']), run: async (c, a) => ({ imagenes: (await listarImagenes(c, Number(a.id))).map((i) => ({ ruta: `img/${i.nombre}`, tipo: i.mime, kb: Math.round(i.bytes / 1024) })) }) },
  { name: 'sitios.visitas', modulo: 'sitios', rol: 'staff', tipo: 'lectura', description: 'Visitas, clics y hasta dónde bajan los visitantes en cada página del sitio publicado (sin datos personales), en los últimos días. Sirve para proponer mejoras.',
    inputSchema: S({ id: num(), dias: num('1 a 90, por defecto 30') }, ['id']), run: (c, a) => analitica(c, Number(a.id), a.dias) },
  { name: 'sitios.exportar', modulo: 'sitios', rol: 'staff', tipo: 'lectura', description: 'Archivos del sitio listos para publicar en cualquier hosting (HTML, css/, js/). Por defecto lista rutas y tamaños; con `incluir_contenido` entrega el texto de cada archivo (pesado).',
    inputSchema: S({ id: num(), incluir_contenido: { type: 'boolean' } }, ['id']),
    run: async (c, a) => { const f = await exportar(c, Number(a.id)); return a.incluir_contenido ? { archivos: f } : { archivos: Object.entries(f).map(([ruta, t]) => ({ ruta, bytes: t.length })) }; } },
  { name: 'sitios.publicar', modulo: 'sitios', rol: 'admin', tipo: 'escritura', description: 'Publica el sitio: guarda una versión con todas sus páginas (necesita la página «inicio») y lo deja en línea en su dirección /s/<dirección>/. Pide confirmación a la persona antes de publicar.',
    inputSchema: S({ id: num(), nota: str('Qué cambió en esta versión') }, ['id']), run: (c, a) => publicar(c, Number(a.id), a.nota) },
  { name: 'sitios.despublicar', modulo: 'sitios', rol: 'admin', tipo: 'escritura', description: 'Quita el sitio de línea (vuelve a borrador; no se borra nada).', inputSchema: S({ id: num() }, ['id']), run: (c, a) => despublicar(c, Number(a.id)) },
];
