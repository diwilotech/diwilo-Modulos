// Registro de los módulos horizontales. Para agregar uno: su carpeta en src/modulos/<id>/ (modulo.json, api.js, ia.js),
// su migración en migrations/, su página en public/m/<id>.html + .js, sus pruebas en tests/ y su línea aquí.
import * as finanzas from './finanzas/api.js';
import finanzasIa from './finanzas/ia.js';
import finanzasManifest from './finanzas/modulo.json';
import * as marketing from './marketing/api.js';
import marketingIa from './marketing/ia.js';
import marketingManifest from './marketing/modulo.json';
import * as nomina from './nomina/api.js';
import nominaIa from './nomina/ia.js';
import nominaManifest from './nomina/modulo.json';
import * as marca from './marca/api.js';
import marcaIa from './marca/ia.js';
import marcaManifest from './marca/modulo.json';
import * as ai from './ai/api.js';
import aiTools from './ai/ia.js';
import aiManifest from './ai/modulo.json';
import * as dashboard from './dashboard/api.js';
import dashboardTools from './dashboard/ia.js';
import dashboardManifest from './dashboard/modulo.json';
import * as whatsapp from './whatsapp/api.js';
import whatsappTools from './whatsapp/ia.js';
import whatsappManifest from './whatsapp/modulo.json';
import * as proyectos from './proyectos/api.js';
import proyectosIa from './proyectos/ia.js';
import proyectosManifest from './proyectos/modulo.json';
import * as tareas from './tareas/api.js';
import tareasIa from './tareas/ia.js';
import tareasManifest from './tareas/modulo.json';
import * as sitios from './sitios/api.js';
import sitiosIa from './sitios/ia.js';
import sitiosManifest from './sitios/modulo.json';
import * as blog from './blog/api.js';
import blogIa from './blog/ia.js';
import blogManifest from './blog/modulo.json';
import * as medios from './medios/api.js';
import mediosIa from './medios/ia.js';
import mediosManifest from './medios/modulo.json';

export const MODULOS = [
  { manifest: finanzasManifest, api: finanzas, tools: finanzasIa },
  { manifest: marketingManifest, api: marketing, tools: marketingIa },
  { manifest: nominaManifest, api: nomina, tools: nominaIa },
  { manifest: marcaManifest, api: marca, tools: marcaIa },
  { manifest: aiManifest, api: ai, tools: aiTools },
  { manifest: dashboardManifest, api: dashboard, tools: dashboardTools },
  { manifest: whatsappManifest, api: whatsapp, tools: whatsappTools },
  { manifest: proyectosManifest, api: proyectos, tools: proyectosIa },
  { manifest: tareasManifest, api: tareas, tools: tareasIa },
  { manifest: sitiosManifest, api: sitios, tools: sitiosIa },
  { manifest: blogManifest, api: blog, tools: blogIa },
  { manifest: mediosManifest, api: medios, tools: mediosIa },
];
