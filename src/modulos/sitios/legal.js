// Política de privacidad y Términos de uso de TODOS los sitios (pestaña «Uso de imagen»). Cada sitio tiene /privacidad y /terminos sin crear páginas ni volver a publicar:
// se arman al entregar, con el encabezado, el pie y los colores del sitio. El texto es config.legal.{privacidad,terminos}.texto (Markdown); vacío = el texto base
// con los datos del negocio. Si el sitio tiene una página propia con esa dirección, manda la página; si config.politica_url / terminos_url tiene un enlace, manda el enlace.
import { esc } from './render.js';
import { renderMarkdown } from './md.js';
import { LEGALES, urlLegal } from './firma.js';
import { ctxPub, marcoCatalogo, documento, BLOG_CSS } from './blog.js';

const T = (v, n) => (v == null ? '' : String(v).trim().slice(0, n));
const MAX = 30000;
export const legalOk = (v) => (v && typeof v === 'object' ? Object.fromEntries(Object.keys(LEGALES).filter((k) => v[k] && typeof v[k] === 'object').map((k) => [k, { texto: T(v[k].texto, MAX), actualizado: Date.now() }])) : undefined);

const contactoDe = (k = {}) => [k.correo && `- **Correo:** [${k.correo}](mailto:${k.correo})`, k.telefono && `- **Teléfono:** ${k.telefono}`, k.whatsapp && `- **WhatsApp:** +${String(k.whatsapp).replace(/\D/g, '')}`, k.direccion && `- **Dirección:** ${k.direccion}`].filter(Boolean).join('\n')
  || '- Por los medios de contacto que aparecen en este sitio.';

const BASE = {
  privacidad: (n, contacto) => `En esta página te contamos qué datos recibe **${n}** cuando visitas este sitio web, para qué los usa y cómo puedes pedir que los corrija o los borre. Seguimos la Ley 1581 de 2012 de protección de datos personales de Colombia.

## Quién responde por tus datos
**${n}** es el responsable de los datos que nos entregas por este sitio. Puedes escribirnos por estos medios:

${contacto}

## Qué datos recibimos
- **Los que tú nos escribes:** nombre, correo, teléfono y tu mensaje, cuando usas un formulario, te suscribes o nos escribes por WhatsApp.
- **Visitas:** contamos las páginas vistas, el tipo de equipo y el país, sin nombre ni datos que digan quién eres.

## Para qué los usamos
- Responder tu mensaje y darte la información que pediste.
- Prestarte el servicio o coordinar la actividad que solicitaste.
- Enviarte novedades solo si te suscribiste. Puedes darte de baja cuando quieras.
- Mejorar este sitio.

No vendemos tus datos.

## Con quién se comparten
Usamos herramientas de otras empresas para que el sitio funcione: Diwilo (plataforma del sitio), Cloudflare (alojamiento) y, si los usas, servicios como Google, WhatsApp o YouTube, que tienen sus propias políticas. Algunas guardan información fuera de Colombia. También podemos entregar datos si una autoridad lo ordena.

## Tus derechos
Puedes conocer, actualizar, corregir o pedir que borremos tus datos, pedir prueba de la autorización que nos diste y retirarla. Escríbenos por los medios de arriba. Respondemos las consultas en máximo 10 días hábiles y los reclamos en máximo 15 días hábiles. Si no quedas conforme, puedes acudir a la Superintendencia de Industria y Comercio.

## Menores de edad
Si eres menor de edad, pide a tu mamá, papá o acudiente que nos escriba por ti.

## Cambios
Si cambiamos esta política, publicaremos la nueva versión en esta misma página.`,
  terminos: (n, contacto) => `Al usar este sitio web de **${n}** aceptas estas condiciones. Si no estás de acuerdo, por favor no lo uses.

## Uso del sitio
Puedes visitar el sitio, compartir sus enlaces y usar la información para fines personales. No está permitido usarlo para engañar a otras personas, dañar su funcionamiento o copiarlo para hacerse pasar por ${n}.

## Uso de imagen
- Las fotos, videos, textos, logos y diseños de este sitio son de **${n}** o de quienes nos autorizaron a usarlos. Para usarlos en otro lugar, pide permiso primero.
- Si apareces en una foto o un video de este sitio, o aparece un menor a tu cargo, y quieres que lo retiremos, escríbenos e indícanos en qué página está.

## Información del sitio
Procuramos que la información esté correcta y al día, pero puede cambiar. Confirma con nosotros precios, fechas, horarios y disponibilidad antes de tomar una decisión.

## Enlaces a otros sitios
Algunos enlaces llevan a páginas de terceros, como redes sociales o mapas. Cada una tiene sus propias condiciones y no respondemos por su contenido.

## Ley aplicable
Estas condiciones se rigen por las leyes de Colombia.

## Contacto
${contacto}`,
};
const cfgDe = (s) => { if (typeof s.config !== 'string') return s.config || {}; try { return JSON.parse(s.config) || {}; } catch { return {}; } };

// Los dos textos de un sitio (para la pantalla y la página): { privacidad: { titulo, texto, base, propio, enlace, actualizado }, terminos: … }
export function legalesDe(s) {
  const c = cfgDe(s);
  return Object.fromEntries(Object.entries(LEGALES).map(([k, l]) => {
    const base = BASE[k](s.name, contactoDe(s.contacto_sitio)), x = c.legal?.[k];
    return [k, { titulo: l.titulo, texto: x?.texto || base, base, propio: !!x?.texto, enlace: c[l.config] || '', actualizado: x?.texto ? x.actualizado || null : null }];
  }));
}
export const cualLegal = (ruta) => { const m = /^(?:[a-z]{2}\/)?([a-z]+)(?:\.html)?$/.exec(ruta || ''); return m && Object.hasOwn(LEGALES, m[1]) ? m[1] : null; };

// La página en HTML (sin el pie común, que se pone después) o null si el sitio usa su propio enlace
export async function paginaLegal(env, s, tipo, { base = '__BASE__', host = '' } = {}) {
  const c = cfgDe(s); if (urlLegal(c[LEGALES[tipo].config])) return null;
  const X = ctxPub(env, { ...s, config: JSON.stringify(c), diseno: typeof s.diseno === 'string' ? s.diseno : JSON.stringify(s.diseno) }, { base, host });
  await marcoCatalogo(X);
  const l = legalesDe(s)[tipo], fecha = l.actualizado ? new Date(l.actualizado - 18000000).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
  const html = renderMarkdown(l.texto, { host: host || s.dominio || '' }).html;
  return documento(X, { titulo: `${l.titulo} · ${s.name}`, desc: `${l.titulo} de ${s.name}.`, ruta: `/${tipo}`, headExtra: '<style>main#main article ul,main#main article ol{margin:0 0 1.1em;padding-left:1.4em}main#main article ul{list-style:disc}</style>',
    cuerpo: `<main id="main" class="blog"><article class="container" style="max-width:820px;margin-inline:auto;padding:clamp(24px,5vw,56px) 20px clamp(40px,8vw,88px)"><h1 style="margin:0 0 .5em">${esc(l.titulo)}</h1>${fecha ? `<p><small>Actualizado el ${esc(fecha)}</small></p>` : ''}<div class="prose">${html}</div></article></main>` });
}
// Las dos páginas como archivos, para exportar o descargar la copia
export async function archivosLegales(env, s) {
  const out = {};
  for (const k of Object.keys(LEGALES)) {
    if (s.paginas?.some((p) => p.slug === k)) continue;
    const marco = !!cfgDe(s).marco?.head, h = await paginaLegal(env, s, k, { base: marco ? '__BASE__' : './' });
    if (h) out[`${k}.html`] = h.replace('<link rel="stylesheet" href="blog/blog.css">', () => `<style>${BLOG_CSS}</style>`).replace(/<script src="[^"]*blog\/blog\.js" defer><\/script>/, '');
  }
  return out;
}
