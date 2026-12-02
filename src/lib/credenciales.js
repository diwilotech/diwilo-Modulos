// Credenciales de ingreso de la plataforma por proveedor (tabla plataforma_credenciales, migración 0051).
// Solo las maneja Diwilo Admin (RPC); el secreto se guarda cifrado con CLAVES_KEK y solo sale descifrado por credencialesUso.
import { one, all, now } from './crud.js';
import { cifrarClave, descifrarClave } from './ia.js';

export const PROVEEDORES = {
  google: { nombre: 'Google', id: /^[\w.-]+\.apps\.googleusercontent\.com$/, ayuda: 'client_id termina en .apps.googleusercontent.com' },
  facebook: { nombre: 'Facebook', id: /^\d{6,20}$/, ayuda: 'el ID de la app de Meta son solo números' },
};
export class CredError extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }

// Acepta el JSON de Google Cloud («web» o «installed») o { client_id, client_secret } sueltos
export function leer(proveedor, entrada) {
  const p = PROVEEDORES[proveedor];
  if (!p) throw new CredError('Proveedor no válido');
  let d = entrada;
  if (typeof d === 'string') { try { d = JSON.parse(d); } catch { throw new CredError('El archivo no es un JSON válido'); } }
  const o = d?.web || d?.installed || d;
  const id = String(o?.client_id || o?.app_id || '').trim(), secreto = String(o?.client_secret || o?.app_secret || '').trim();
  if (!p.id.test(id)) throw new CredError(`No encontré el ID de ${p.nombre} (${p.ayuda})`);
  if (secreto.length < 10 || /\s/.test(secreto)) throw new CredError(`No encontré la clave secreta de ${p.nombre}`);
  return { client_id: id, client_secret: secreto };
}

export const fila = (env, proveedor) => one(env, 'SELECT * FROM plataforma_credenciales WHERE proveedor = ?', proveedor);

export async function guardar(env, proveedor, { client_id, client_secret }) {
  if (!env.CLAVES_KEK) throw new CredError('Falta configurar CLAVES_KEK en Diwilo Modulos para guardar claves de forma segura', 500);
  const previo = await fila(env, proveedor), t = now();
  await env.DB.prepare(`INSERT INTO plataforma_credenciales (proveedor, client_id, secreto_cifrado, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT (proveedor) DO UPDATE SET client_id = excluded.client_id, secreto_cifrado = excluded.secreto_cifrado, updated_at = excluded.updated_at`)
    .bind(proveedor, client_id, await cifrarClave(env, client_secret), t).run();
  return { mismoCliente: !!previo && previo.client_id === client_id };
}

export async function listar(env) {
  const rows = await all(env, 'SELECT proveedor, client_id, updated_at FROM plataforma_credenciales');
  return Object.entries(PROVEEDORES).map(([k, p]) => {
    const r = rows.find((x) => x.proveedor === k);
    return { proveedor: k, nombre: p.nombre, configurado: !!r, client_id: r ? `${r.client_id.slice(0, 12)}…${r.client_id.slice(-24)}` : null, updated_at: r?.updated_at || null };
  });
}

// Para usarlas (Diwilo Admin al hacer el ingreso; Mensajes al conectar cuentas): { client_id, client_secret } o null
export async function uso(env, proveedor) {
  const r = await fila(env, proveedor);
  return r ? { client_id: r.client_id, client_secret: await descifrarClave(env, r.secreto_cifrado) } : null;
}
