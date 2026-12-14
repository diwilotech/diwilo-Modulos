// Genera src/modulos/sitios/recursos.js (CSS y JS del sitio como cadenas) desde src/modulos/sitios/recursos/*.
// Los Workers no leen archivos: por eso se empaquetan en un módulo JS. Correr después de editar algo en recursos/.
import { readFileSync, writeFileSync } from 'node:fs';
const d = 'src/modulos/sitios', r = (f) => readFileSync(`${d}/recursos/${f}`, 'utf8');
const out = `// GENERADO por scripts/sitios-recursos.mjs desde ./recursos/*. No editar a mano.
export const ANIMACIONES_CSS = ${JSON.stringify(r('animaciones.css'))};
export const ANIMACIONES_JS = ${JSON.stringify(r('animaciones.js'))};
export const TRATAMIENTOS_CSS = ${JSON.stringify(r('tratamientos.css'))};
`;
writeFileSync(`${d}/recursos.js`, out);
console.log('recursos.js listo', Math.round(out.length / 1024), 'KB');
