// De la venta a la entrega: una oportunidad GANADA pasa a Proyectos; cuando el proyecto se termina, Marketing lo sabe
// (oportunidad «entregada», el contacto queda como cliente y una tarea para pedir el testimonio) y con un clic sale el
// borrador del caso de éxito en el blog del sitio web del negocio.
//   POST /api/marketing/deals/:id/proyecto      crea (o devuelve) el proyecto de la oportunidad ganada   (necesita Proyectos)
//   POST /api/marketing/deals/:id/caso-exito    borrador «Caso de éxito: …» en el blog del sitio        (necesita Sitio web)
// alTerminarProyecto(c, projectId) lo llama Proyectos al guardar un proyecto terminado (una sola vez por oportunidad).
import { json, HttpError } from '../../lib/http.js';
import { one, now, today, addDays } from '../../lib/crud.js';
import { audit } from '../../lib/audit.js';
import { orgUsa } from '../../lib/contexto.js';
import { guardarEntrada } from '../sitios/blog.js';

const MOD = 'marketing', B = '/api/marketing';
const T = (v, n = 200) => (v == null ? '' : String(v).trim().slice(0, n));

async function oportunidad(c) {
  const d = await one(c.env, 'SELECT * FROM mk_deals WHERE id = ? AND business_id = ?', Number(c.params.id), c.businessId);
  if (!d) throw new HttpError(404, 'Esa oportunidad no existe');
  return d;
}

export async function pasarAProyectos(c) {
  const d = await oportunidad(c);
  if (d.project_id && await one(c.env, 'SELECT 1 FROM pr_projects WHERE id = ? AND business_id = ?', d.project_id, c.businessId)) return { project_id: d.project_id, nuevo: false };
  if (!await orgUsa(c.env, c.businessId, 'proyectos')) throw new HttpError(409, 'Este negocio no tiene el módulo Proyectos');
  if (d.stage !== 'ganado') throw new HttpError(409, 'Primero marca la oportunidad como ganada');
  const k = d.contact_id ? await one(c.env, 'SELECT name, company, email, legal_name, tax_id FROM mk_contacts WHERE id = ? AND business_id = ?', d.contact_id, c.businessId) : null;
  const nombre = T(k?.company || k?.name || d.title, 200), t = now();
  const r = await c.env.DB.prepare(`INSERT INTO pr_projects (business_id, name, client, legal_name, tax_id, client_email, contact_id, status, notes, deal_id, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'activo', ?, ?, ?, ?)`).bind(c.businessId, nombre, nombre, k?.legal_name || null, k?.tax_id || null, k?.email || null, d.contact_id || null,
    T(`Viene de la oportunidad «${d.title}» de Marketing${d.value ? ` (valor ${Number(d.value).toLocaleString('es-CO')})` : ''}.${d.notes ? `\n\n${d.notes}` : ''}`, 5000), d.id, t, t).run();
  const pid = r.meta.last_row_id;
  await c.env.DB.prepare('UPDATE mk_deals SET project_id = ?, updated_at = ? WHERE id = ?').bind(pid, t, d.id).run();
  await audit(c, `Pasó la oportunidad «${d.title}» a Proyectos`, { modulo: MOD });
  return { project_id: pid, nuevo: true };
}

// Proyecto terminado → la oportunidad queda entregada, el contacto pasa a cliente y se crea la tarea del testimonio (una vez)
export async function alTerminarProyecto(c, projectId) {
  const p = await one(c.env, 'SELECT id, name, status, deal_id, contact_id FROM pr_projects WHERE id = ? AND business_id = ?', projectId, c.businessId);
  if (!p || p.status !== 'terminado' || !p.deal_id) return null;
  const d = await one(c.env, 'SELECT id, title, contact_id, entregado_at FROM mk_deals WHERE id = ? AND business_id = ?', p.deal_id, c.businessId);
  if (!d || d.entregado_at) return null;
  const t = now(), contacto = d.contact_id || p.contact_id;
  await c.env.DB.prepare('UPDATE mk_deals SET entregado_at = ?, updated_at = ? WHERE id = ?').bind(t, t, d.id).run();
  if (contacto) await c.env.DB.prepare("UPDATE mk_contacts SET stage = 'cliente', updated_at = ? WHERE id = ? AND business_id = ? AND stage <> 'cliente'").bind(t, contacto, c.businessId).run();
  const k = contacto ? await one(c.env, 'SELECT name FROM mk_contacts WHERE id = ? AND business_id = ?', contacto, c.businessId) : null;
  await c.env.DB.prepare('INSERT INTO mk_tasks (business_id, title, due_date, contact_id, deal_id, notes, source, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(c.businessId, T(`Pedir testimonio a ${k?.name || p.name} (proyecto «${p.name}» terminado)`, 300), addDays(today(), 3), contacto || null, d.id,
      'Pídele 2 o 3 frases sobre cómo le fue y si se puede publicar con su nombre. Con eso, en la oportunidad usa «Caso de éxito para el blog».', `proyecto:${p.id}:testimonio`, t, t).run();
  return { deal_id: d.id };
}

export async function casoDeExito(c) {
  const d = await oportunidad(c);
  if (!d.entregado_at) throw new HttpError(409, 'El caso de éxito sale cuando el proyecto de esta oportunidad está terminado');
  if (!await orgUsa(c.env, c.businessId, 'sitios')) throw new HttpError(409, 'Este negocio no tiene Sitio web (el caso de éxito va a su blog)');
  const s = await one(c.env, "SELECT id FROM sw_sitios WHERE business_id = ? ORDER BY status = 'publicado' DESC, id LIMIT 1", c.businessId);
  if (!s) throw new HttpError(409, 'Primero crea el sitio web del negocio');
  if (d.caso_exito_id && await one(c.env, 'SELECT 1 FROM sw_entradas WHERE id = ? AND site_id = ?', d.caso_exito_id, s.id)) return { site_id: s.id, entrada_id: d.caso_exito_id, nuevo: false };
  const k = d.contact_id ? await one(c.env, 'SELECT name, company FROM mk_contacts WHERE id = ? AND business_id = ?', d.contact_id, c.businessId) : null;
  const p = d.project_id ? await one(c.env, 'SELECT name, notes FROM pr_projects WHERE id = ? AND business_id = ?', d.project_id, c.businessId) : null;
  const cliente = T(k?.company || k?.name || p?.name || d.title, 120);
  const content = `## El reto\n\n_Qué necesitaba ${cliente} y por qué nos buscó._\n\n## Lo que hicimos\n\n${T(d.title, 300)}.${d.notes ? `\n\n${T(d.notes, 3000)}` : ''}\n\n## El resultado\n\n_Cifras y cambios concretos: tiempos, ventas, clientes, ahorro._\n\n## En sus palabras\n\n> _Pega aquí el testimonio de ${cliente}._\n`;
  // c ya trae el negocio; guardarEntrada valida el sitio de ese mismo negocio
  const r = await guardarEntrada(c, s.id, { title: `Caso de éxito: ${cliente}`, content, category: 'Casos de éxito', tags: 'caso de éxito', status: 'borrador', excerpt: `Cómo trabajamos con ${cliente}.` });
  await c.env.DB.prepare('UPDATE mk_deals SET caso_exito_id = ?, updated_at = ? WHERE id = ?').bind(r.id, now(), d.id).run();
  await audit(c, `Creó el borrador del caso de éxito de «${d.title}» en el blog`, { modulo: MOD });
  return { site_id: s.id, entrada_id: r.id, nuevo: true };
}

export function rutasEntrega(r) {
  r.post(`${B}/deals/:id/proyecto`, `tenant:${MOD}`, async (c) => json(await pasarAProyectos(c)));
  r.post(`${B}/deals/:id/caso-exito`, `tenant:${MOD}`, async (c) => json(await casoDeExito(c)));
}
