// La marca de un negocio: color, tipografía y tono de conversación. Una sola fuente para todo lo que el negocio muestra
// al público (tarjetas, recibos, mensajes) y para la IA (chat y MCP). Se guarda por negocio en mc_marca.
//   color 'app' = el color de la app del negocio (orgs.tema, que envía cada llamada); si cambia en Apariencia, cambia aquí.
import { one } from './crud.js';

// Los 9 temas de las apps. ui = color de la interfaz (--dw-p); card = [principal, claro, brillo rgb] para fondos oscuros.
export const TEMAS = {
  violeta: { nombre: 'Violeta', ui: '#6d28d9', card: ['#8f45f2', '#c99bfa', '168,85,247'] },
  azul: { nombre: 'Azul', ui: '#1d4ed8', card: ['#2f6fed', '#93c5fd', '59,130,246'] },
  indigo: { nombre: 'Índigo', ui: '#4338ca', card: ['#6366f1', '#a5b4fc', '99,102,241'] },
  rosa: { nombre: 'Rosa', ui: '#be185d', card: ['#db2777', '#f9a8d4', '236,72,153'] },
  rojo: { nombre: 'Rojo', ui: '#b91c1c', card: ['#dc2626', '#fca5a5', '239,68,68'] },
  naranja: { nombre: 'Naranja', ui: '#c2410c', card: ['#ea580c', '#fdba74', '249,115,22'] },
  verde: { nombre: 'Verde', ui: '#15803d', card: ['#0f9f6e', '#6ee7b7', '16,185,129'] },
  turquesa: { nombre: 'Turquesa', ui: '#0f766e', card: ['#0d9488', '#5eead4', '20,184,166'] },
  grafito: { nombre: 'Grafito', ui: '#374151', card: ['#64748b', '#cbd5e1', '100,116,139'] },
  // Colores de marca de Rotary: solo los ofrecen las apps que los listan en `apps`
  rotaract: { nombre: 'Rotaract (arándano)', ui: '#d41367', card: ['#d41367', '#f49ac1', '212,19,103'], apps: ['cdrotaract'] },
  rotary: { nombre: 'Rotary (azul real)', ui: '#17458f', card: ['#17458f', '#8fb3e8', '23,69,143'], apps: ['cdrotaract'] },
};

// Tipografías (lista cerrada: se leen bien y cargan rápido). google = parámetro family de Google Fonts.
export const FUENTES = {
  inter: { nombre: 'Inter', familia: "Inter, system-ui, sans-serif", google: 'Inter:wght@400;500;600' },
  poppins: { nombre: 'Poppins', familia: "Poppins, system-ui, sans-serif", google: 'Poppins:wght@400;500;600' },
  montserrat: { nombre: 'Montserrat', familia: "Montserrat, system-ui, sans-serif", google: 'Montserrat:wght@400;500;600' },
  nunito: { nombre: 'Nunito', familia: "Nunito, system-ui, sans-serif", google: 'Nunito:wght@400;600;700' },
  lora: { nombre: 'Lora (con serifa)', familia: "Lora, Georgia, serif", google: 'Lora:wght@400;500;600' },
  space: { nombre: 'Space Grotesk', familia: "'Space Grotesk', system-ui, sans-serif", google: 'Space+Grotesk:wght@400;500;600' },
  opensans: { nombre: 'Open Sans (como Rotary)', familia: "'Open Sans', Arial, sans-serif", google: 'Open+Sans:wght@400;600;700' },
};

// Tonos de conversación: `regla` es lo que se le pide a la IA; `ejemplo` lo ve el negocio en la vista previa.
export const TONOS = {
  cercano: { nombre: 'Cercano', regla: 'Habla de tú, con calidez y frases cortas, como una persona del equipo que conoce al cliente. Sin tecnicismos.', ejemplo: '¡Hola! Con gusto te ayudo. ¿Qué día te queda mejor?' },
  formal: { nombre: 'Formal', regla: 'Trata de usted, con cortesía y precisión. Frases completas, sin emojis ni coloquialismos.', ejemplo: 'Buenos días. Con mucho gusto le colaboro. ¿Qué fecha le resulta conveniente?' },
  amable: { nombre: 'Amable', regla: 'Sé paciente y empático: reconoce lo que la persona siente, explica con calma y ofrece ayuda concreta.', ejemplo: 'Entiendo, gracias por avisarnos. Vamos a resolverlo juntos; ¿me cuentas qué pasó?' },
  directo: { nombre: 'Directo', regla: 'Ve al punto: responde primero lo que se pregunta, en pocas líneas y con el siguiente paso claro.', ejemplo: 'Tu cita queda el jueves a las 3 p. m. Responde “sí” para confirmar.' },
  divertido: { nombre: 'Divertido', regla: 'Usa un humor ligero y positivo, con algún emoji, sin perder claridad ni respeto.', ejemplo: '¡Listo! 🎉 Tu pedido ya va en camino. ¡Que lo disfrutes!' },
};

// Plantillas de ejemplo para empezar (no se guardan hasta que el negocio las elija).
export const STARTERS = {
  chat: [
    { nombre: 'Atención al cliente', instrucciones: 'Responde las dudas de los clientes sobre el negocio. Si no sabes algo o no está en el sistema, dilo con honestidad y ofrece que una persona del equipo le responderá. Nunca inventes precios, horarios ni promesas.' },
    { nombre: 'Ventas y cotizaciones', instrucciones: 'Ayuda a elegir el producto o servicio adecuado, resume las opciones con los precios reales que tengas y termina siempre con un siguiente paso claro: agendar, pagar o escribir por WhatsApp.' },
    { nombre: 'Recordatorio de pagos', instrucciones: 'Cuando recuerdes un pago pendiente, sé respetuoso y breve: di el valor y la fecha, ofrece las formas de pago disponibles y agradece. No amenaces ni menciones cobro jurídico.' },
  ],
  mcp: [
    { nombre: 'Informe semanal del negocio', instrucciones: 'Cada lunes resume lo de la semana (ingresos, gastos, leads y tareas pendientes) en una página y termina con 3 recomendaciones concretas. Guarda el informe cuando termines.' },
    { nombre: 'Escribir con la voz del negocio', instrucciones: 'Cuando redactes mensajes, correos o publicaciones para clientes, usa el tono de la guía de marca. No prometas descuentos ni plazos que no estén en el sistema.' },
    { nombre: 'Confirmar antes de cambiar datos', instrucciones: 'Antes de crear, editar o borrar registros, explica en una frase qué vas a hacer y pide confirmación a la persona. Nunca borres datos sin que lo pida de forma explícita.' },
  ],
  agente: [
    { nombre: 'Seguimiento de leads', instrucciones: 'Cada día revisa los leads nuevos que no tienen contacto. Por cada uno crea una tarea para contactarlo hoy con un título concreto y, si puedes, deja redactado el primer mensaje en el tono de la marca. No contactes a nadie sin que una persona lo apruebe.' },
    { nombre: 'Recordatorios y cobros', instrucciones: 'Cada mañana busca lo que vence en los próximos 3 días y prepara los recordatorios para los clientes, con el valor y la fecha. Déjalos como borrador para aprobación; nunca los envíes solo.' },
    { nombre: 'Publicaciones de la semana', instrucciones: 'Cada lunes propón 3 ideas de publicación para redes con el tono de la marca, cada una con texto corto y una idea de imagen. Guárdalas como informe para que el equipo elija.' },
  ],
};

// Logos por uso (además del logo único de la app): se suben en Marca → Logos.
export const LOGOS = { horizontal: 'Horizontal (ícono y nombre)', vertical: 'Vertical (ícono arriba)', icono: 'Solo ícono', letras: 'Solo letras', oscuro: 'Para fondo oscuro', compartir: 'Imagen al compartir (WhatsApp y redes)' };

// Qué es el negocio para Google (datos estructurados de su sitio)
export const TIPOS_ORG = { Organization: 'Empresa u organización', LocalBusiness: 'Negocio local', NGO: 'Fundación u ONG', EducationalOrganization: 'Educación', ProfessionalService: 'Servicios profesionales',
  Restaurant: 'Restaurante', Store: 'Tienda', MedicalBusiness: 'Salud', SportsClub: 'Club deportivo', LodgingBusiness: 'Hospedaje' };

// Ficha del negocio (mc_marca.ficha): campo → máximo de letras. Aquí y solo aquí viven su contacto y su contenido real; el sitio web, la IA y el kit los leen.
export const FICHA = { nombre: 120, contenido: 12000, referencias: 12000, gusta: 3000, no_gusta: 3000, correo: 200, telefono: 200, whatsapp: 20, direccion: 200, tipo: 40, google: 80 };
export const CONTACTO = ['correo', 'telefono', 'whatsapp', 'direccion'];
// Lo que Marca debe tener para crear el sitio web (Marca → Resumen y la pantalla de Sitio web usan esta misma lista).
// `logos` = tipos de mc_logos que hay. Cada punto: { id, texto, listo, tab (pestaña de Marca donde se llena), para }
export function listaWeb(b, logos = [], logoApp = false, conSitio = false) {
  const hay = (...t) => t.some((x) => logos.includes(x)), f = b.ficha || {}, app = logoApp || b.tiene_logo;
  return [
    ['logo', 'Logo', app || hay('horizontal', 'vertical', 'icono'), 'identidad', 'cabecera del sitio'], ['descripcion', 'Qué hace el negocio', b.descripcion, 'identidad', 'lo que muestra Google'],
    ['lema', 'Lema', b.lema, 'identidad', 'frase de la portada'], ['icono', 'Ícono', app || hay('icono'), 'identidad', 'pestaña del navegador'],
    ['colores', 'Colores y letras propios', b.web, 'marca', 'colores y letra de la web'], ['estilo', 'Estilo del sitio', f.forma || conSitio, 'estilo', 'bordes, espacio y portada'], ['contacto', 'Contacto', f.correo || f.whatsapp || f.telefono, 'identidad', 'teléfono, WhatsApp y correo del sitio'],
    ['contenido', 'Contenido real', f.contenido, 'identidad', 'con esto la IA escribe las páginas'], ['compartir', 'Imagen al compartir', hay('compartir'), 'identidad', 'lo que sale al mandar tu sitio por WhatsApp'],
  ].map(([id, texto, listo, tab, para]) => ({ id, texto, listo: !!listo, tab, para }));
}
const objeto = (t) => { try { const x = JSON.parse(t || 'null'); return x && typeof x === 'object' ? x : null; } catch { return null; } };

// chat = asistente de la app · mcp = asistente externo · agente = automatizaciones y agentes de IA
export const CANALES = ['chat', 'mcp', 'agente'];
export const COLORES = ['app', ...Object.keys(TEMAS)];
// Fondo de la marca: negro, blanco o igual que el modo (claro/oscuro) que la app tiene en Apariencia
export const FONDOS = { oscuro: 'Negro', claro: 'Blanco', app: 'Igual que mi app' };

// La marca efectiva de un negocio (org = «<app>:<id>»). Sin registro propio: color de la app, Inter y tono cercano.
export async function brandOf(env, org) {
  const row = await one(env, 'SELECT color, tipografia, tono, tono_notas, fondo, descripcion, lema, web, ficha, logo IS NOT NULL AS tiene_logo FROM mc_marca WHERE business_id = ?', org);
  const o = await one(env, 'SELECT name, tema, modo FROM orgs WHERE id = ?', org);
  const tema_app = TEMAS[o?.tema] ? o.tema : 'violeta';
  const color = COLORES.includes(row?.color) ? row.color : 'app';
  const fondo = FONDOS[row?.fondo] ? row.fondo : 'oscuro', modo_app = o?.modo === 'dark' ? 'oscuro' : 'claro';
  return {
    color, tema_app, color_efectivo: color === 'app' ? tema_app : color,
    fondo, modo_app, fondo_efectivo: fondo === 'app' ? modo_app : fondo,
    tipografia: FUENTES[row?.tipografia] ? row.tipografia : 'inter',
    tono: TONOS[row?.tono] ? row.tono : 'cercano', tono_notas: row?.tono_notas || '', tiene_logo: !!row?.tiene_logo,
    descripcion: row?.descripcion || '', lema: row?.lema || '',
    nombre: objeto(row?.ficha)?.nombre || o?.name || '', ficha: objeto(row?.ficha) || {},
    web: objeto(row?.web),   // paleta y letras del sitio (null = del color de la app)
  };
}

// Paleta de la marca: se CALCULA del color principal (el que guarda la app en Apariencia); aquí no se guarda nada.
//   50…900 = tonalidades del principal (500 es el principal) · fondo = fondo claro teñido · fondo_oscuro = fondo oscuro teñido
const mezcla = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
export function paleta(hex) {
  const claro = (t) => mezcla(hex, '#ffffff', t), oscuro = (t) => mezcla(hex, '#000000', t);
  return {
    50: claro(0.92), 100: claro(0.84), 200: claro(0.68), 300: claro(0.5), 400: claro(0.25), 500: hex,
    600: oscuro(0.12), 700: oscuro(0.28), 800: oscuro(0.45), 900: oscuro(0.62),
    fondo: claro(0.96), fondo_oscuro: mezcla('#0b0d14', hex, 0.14), texto: '#1f2937', texto_oscuro: '#e6e9f2',
  };
}

// Colores propios de la marca (Marca → Colores de marca: principal, acento, fondo y texto). Mandan sobre el tema de la app.
const luz = (h) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
// El mismo color, oscurecido lo justo para que el texto blanco encima se lea (AA)
export function legible(hex) { let c = hex; for (let i = 0; i < 40 && contraste(c, '#ffffff') < 4.5; i++) c = mezcla(c, '#000000', 0.06); return c; }
// El tema efectivo { nombre, ui, card }: los colores propios si los hay; si no, el tema de la app
export function temaDe(b) {
  const p = b.color === 'app' ? b.web?.p : null;
  if (!p) return TEMAS[b.color_efectivo] || TEMAS.violeta;
  const ui = legible(p), s = b.web.s, claro = s && contraste(s, '#0b0d14') >= 7 ? s : mezcla(p, '#ffffff', 0.55);
  return { nombre: 'Colores de tu marca', ui, card: [ui, claro, rgbDe(p)], propio: true };
}
// La letra efectiva de tarjetas, chat y documentos: la de textos de Marca → Letras; si no se eligió, la tipografía de siempre
export function fuenteDe(b) {
  const n = b.web?.b || b.web?.h;
  if (!n) return { id: b.tipografia, ...FUENTES[b.tipografia] };
  const id = Object.keys(FUENTES).find((k) => FUENTES[k].nombre === n || FUENTES[k].google.split(':')[0].replace(/\+/g, ' ') === n);
  return id ? { id, ...FUENTES[id] } : { id: 'propia', nombre: n, familia: `'${n}', system-ui, sans-serif`, google: `${n.replace(/ /g, '+')}:wght@400;700` };
}

const rgbDe = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');

// El «kit de marca»: todo lo que otra pieza necesita para verse y hablar como el negocio (una web, otra app, un chat, un agente).
// Lo entregan la pantalla Marca e IA (copiar/descargar), GET /api/marca/kit, la herramienta MCP marca.kit_de_marca y el RPC marca().
export async function kitOf(env, org, nombre = null, { logo = false } = {}) {
  const b = await brandOf(env, org);
  const t = temaDe(b), f = fuenteDe(b), pal = paleta(t.ui), w = b.web || {};
  const { results } = await env.DB.prepare('SELECT canal, nombre, instrucciones FROM mc_plantillas WHERE business_id = ? AND activa = 1 ORDER BY created_at').bind(org).all();
  const lg = await one(env, 'SELECT logo FROM mc_marca WHERE business_id = ?', org);
  const { results: lgs } = await env.DB.prepare('SELECT tipo, data_url FROM mc_logos WHERE business_id = ? ORDER BY tipo').bind(org).all();
  const propios = b.color === 'app' && !!w.p, titulos = w.h || f.nombre;   // con colores propios todo el kit usa esos 4, sin tonos derivados
  const marca = { principal: w.p || t.ui, acento: w.s || t.card[0], fondo: w.bg || pal.fondo, texto: w.ink || pal.texto };
  const sobre = contraste(marca.principal, '#ffffff') >= 4.5 ? '#ffffff' : contraste(marca.principal, marca.texto) >= 4.5 ? marca.texto : '#000000';
  const googleUrl = `https://fonts.googleapis.com/css2?family=${f.google}${titulos !== f.nombre ? `&family=${titulos.replace(/ /g, '+')}:wght@400;700` : ''}&display=swap`;
  const visual = `Colores de la marca (usa solo estos 4): principal ${marca.principal} (botones y enlaces, con letra ${sobre} encima), acento ${marca.acento} (detalles), fondo ${marca.fondo}, texto ${marca.texto}. Letras: ${titulos} en títulos y ${f.nombre} en textos.`;
  const prompts = Object.fromEntries(CANALES.map((k) => [k, [tonoPrompt(b), visual, ...results.filter((r) => r.canal === k).map((r) => `## ${r.nombre}\n${r.instrucciones}`)].join('\n\n')]));
  return {
    version: 1, negocio: b.ficha.nombre || nombre,
    color: { id: b.color_efectivo, nombre: t.nombre, propios, sigue_a_la_app: b.color === 'app' && !propios, principal: t.ui, principal_rgb: rgbDe(t.ui), claro: t.card[1], brillo_rgb: t.card[2], texto_sobre_principal: '#ffffff', paleta: pal,
      marca: { ...marca, texto_sobre_principal: sobre } },
    fondo: propios ? { elegido: b.fondo, efectivo: b.fondo_efectivo, color: marca.fondo, tinta: marca.texto } : { elegido: b.fondo, efectivo: b.fondo_efectivo, color: b.fondo_efectivo === 'claro' ? pal.fondo : pal.fondo_oscuro, tinta: b.fondo_efectivo === 'claro' ? pal.texto : pal.texto_oscuro },
    tipografia: { id: f.id, titulos, nombre: f.nombre, familia: f.familia, google_url: googleUrl, html: `<link href="${googleUrl}" rel="stylesheet">` },
    css: propios ? `:root {
  --marca: ${marca.principal};          /* principal: botones y enlaces */
  --marca-sobre: ${sobre};    /* letra encima del principal */
  --marca-acento: ${marca.acento};   /* acento: detalles */
  --marca-fondo: ${marca.fondo};    /* fondo */
  --marca-tinta: ${marca.texto};    /* texto */
  --marca-rgb: ${rgbDe(marca.principal)};
  --marca-fuente: ${f.familia};
  --marca-fuente-titulos: '${titulos}', ${f.familia};
}
body { font-family: var(--marca-fuente); background: var(--marca-fondo); color: var(--marca-tinta); }
h1, h2, h3, h4 { font-family: var(--marca-fuente-titulos); }
a { color: var(--marca); }
.boton { background: var(--marca); color: var(--marca-sobre); }` : `:root{--marca-acento:${w.s || t.card[0]};--marca-sitio-fondo:${w.bg || pal.fondo};--marca-sitio-texto:${w.ink || pal.texto};--marca:${t.ui};--marca-rgb:${rgbDe(t.ui)};--marca-claro:${t.card[1]};--marca-texto:#ffffff;${[50, 100, 200, 300, 400, 500, 600, 700, 800, 900].map((n) => `--marca-${n}:${pal[n]}`).join(';')};--marca-fondo:${pal.fondo};--marca-fondo-oscuro:${pal.fondo_oscuro};--marca-tinta:${pal.texto};--marca-tinta-oscura:${pal.texto_oscuro};--marca-fondo-actual:${b.fondo_efectivo === 'claro' ? pal.fondo : pal.fondo_oscuro};--marca-tinta-actual:${b.fondo_efectivo === 'claro' ? pal.texto : pal.texto_oscuro};--marca-fuente:${f.familia}}\nbody{font-family:var(--marca-fuente);background:var(--marca-fondo-actual);color:var(--marca-tinta-actual)}`,
    tono: { id: b.tono, nombre: TONOS[b.tono].nombre, regla: TONOS[b.tono].regla, notas: b.tono_notas || null },
    logo: lg?.logo ? { disponible: true, formato: /^data:image\/([a-z+]+);/.exec(lg.logo)?.[1] || null, ...(logo ? { data_url: lg.logo } : { nota: 'Pídelo con ?logo=1 (API), en la pestaña «Usar en otros lados» o con el RPC marca()' }) } : null,
    identidad: { descripcion: b.descripcion || null, lema: b.lema || null, contenido: b.ficha.contenido || null, referencias: b.ficha.referencias || null, gusta: b.ficha.gusta || null, no_gusta: b.ficha.no_gusta || null, contacto: Object.fromEntries(CONTACTO.filter((k) => b.ficha[k]).map((k) => [k, b.ficha[k]])) },
    logos: lgs.map((l) => ({ tipo: l.tipo, nombre: LOGOS[l.tipo] || l.tipo, formato: /^data:image\/([a-z+]+);/.exec(l.data_url)?.[1] || null, ...(logo ? { data_url: l.data_url } : {}) })),
    prompts, plantillas: results,
  };
}

export const tonoPrompt = (b) => `Tono de conversación: ${TONOS[b.tono].nombre}. ${TONOS[b.tono].regla}${b.tono_notas ? ` Indicaciones del negocio sobre cómo hablar: ${b.tono_notas}` : ''}${b.descripcion ? `\nQué hace el negocio: ${b.descripcion}` : ''}${b.lema ? `\nLema: ${b.lema}` : ''}`;
