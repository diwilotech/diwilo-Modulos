# Dashboard (`dashboard`) — cambios

## 1.8.0 · 2026-12-01 · El edificio real en la figura
- «Así funciona tu negocio» de propiedad horizontal dibuja el edificio del conjunto elegido en vez del bloque «Unidades»: una torre por torre (hasta 3), alta según sus pisos y con una ventana por unidad (ocupada, vacía o en mora). La app lo entrega con `window.DwInicioEdificio()` → `{ torres: [{ nombre, pisos: [[estado…]…] }] }`; sin él, la figura sigue igual.

## 1.7.0 · Inicio pasivo (los módulos empujan)
- Inicio deja de llamar en vivo a Finanzas, Marketing y Mensajes: lee `dashboard_estado`, donde cada módulo deja sus indicadores y alertas (`empujarTablero`, `src/lib/tablero.js`). Se recalcula tras cada escritura del módulo (API y herramientas de IA), cuando entra un chat en Mensajes y cada día en el cron. Un módulo central sin estado se calcula una vez al abrir Inicio (autocorrectivo; sirve de relleno al desplegar).
- RPC `Modulos.empujarTablero(ctx, modulo, { widgets, alertas })` para que una app empuje el estado de sus módulos PROPIOS. La respuesta de `GET /api/dashboard` no cambia: ningún frontend se toca.
- Inicio ya no se actualiza por tiempo (quitados el sondeo de la figura cada 30 s y el repintado cada 90 s): se pinta al abrirse y al volver a la pestaña tras 10 minutos.
- `GET /api/dashboard/agentes` trae `modulo` y `auto` de cada agente.

## 1.6.0 · 2026-10-29
- **Librerías comunes para todas las apps:** `/m/calendario.js` (`DwCalendario.semana`: el calendario de la semana de Cursos, por Mañana/Tarde/Noche más «Todo el día») y `/m/datatable.js` (tablas con orden, búsqueda y paginación para `table.dw-table`). Traen sus estilos: se cargan con un `<script>` en cualquier app o panel.
- **Inicio por módulos** (`/m/iniciomods.js`, Diwilo Admin o `window.DwInicioModulos = true`): IA grande + tarjetas de módulos con agente, indicadores, gráficas y tabla de próximos 45 días; calendario de la semana con tareas, cobros/pagos y Nómina. Opciones `DwSinFigura`, `DwSinComoVa`, `DwSinAgentes`.

## 1.5.0 · 2026-10-29
- **Agentes IA por módulo (reemplaza la franja de 1.4.0):** una tarjeta por módulo del negocio (centrales y de la app). Con agente muestra su actividad real de 7 días (ejecuciones, acciones hechas, por aprobar, errores, gráfico por día y lo último que hizo) y permite «Ejecutar ahora»; sin agente muestra **Crear agente**, que lo crea con las herramientas de ese módulo (propone, tú apruebas). Nada de datos de ejemplo. Nueva ruta `GET /api/dashboard/agentes`.
- Se quitó el bloque «Ir a» del Inicio (el menú ya lleva a cada módulo). `atajos` se sigue devolviendo por compatibilidad. Lo propio de cada app (p. ej. «Tu academia» con su calendario) no cambia.

## 1.3.0 · 2026-10-29
- **«Así funciona tu negocio»:** bloque del Inicio con la figura isométrica de la línea de negocio (educación, propiedad horizontal, servicios), con los números reales de cada etapa, nodos que abren su módulo y paquetes que viajan por la cinta cuando pasa algo (`GET /api/dashboard/figura`, tabla `inicio_eventos`, 30 días, solo el tipo del evento). Código en `/m/inicio.js`; las apps entregan valores propios con `window.DwInicioValores` y anotan movimientos con el RPC `inicioEvento`.
- Migración `0040_inicio_eventos.sql`.

## 1.2.0 · 2026-10-26
- **Apps con varias sedes** (conjuntos, edificios, sucursales; p. ej. Residentes): la app declara `window.DwDashboardAmbito = { etiqueta, plural, items(), actual(), elegir(id) }`. Aparece un selector junto al saludo; sin sede elegida el Inicio es el del **portafolio** (una tarjeta por sede con sus indicadores, más lo de toda la empresa: alertas, Finanzas, Marketing…); con una sede elegida se muestran sus indicadores propios (`mount(host, { me, sede })`). Los módulos centrales son de la empresa, no de cada sede. `ctx.sede` opcional se devuelve en `negocio.sede`.

## 1.1.1 · 2026-10-26
- **Se llama «Inicio»** en todas las apps y en Diwilo Admin.
- Arreglo: `dashboard.js` solo pinta en la pantalla de Inicio (`main[data-modulo=dashboard|inicio]`). Las apps arman todas sus páginas con el mismo shell, y el script pintaba el Inicio encima de Marca y de los demás módulos.

## 1.1.0 · 2026-10-26
- Las apps suman sus propios indicadores con `window.DwDashboard.push({ id, titulo, mount(host, { me }) })` (Academia: métricas, semana y últimos 6 meses). Se muestran entre los indicadores centrales y los accesos directos.

## 1.0.0 · 2026-10-26
- **Módulo base nuevo: el inicio de todas las apps.** `GET /api/dashboard` junta los indicadores (widgets) de los módulos centrales activos, calcula las alertas (tareas vencidas, contactos nuevos, cartera por cobrar y por pagar vencida, tope de IA, marca incompleta, suscripción vencida) y arma los accesos directos.
- Pantalla `/m/dashboard.{html,js}`: saludo con el logo y el nombre de la marca, alertas que se pueden ocultar y llevan a donde se resuelven, indicadores clicables, accesos directos, carga con esqueleto, actualización cada 90 s con la pestaña a la vista, cuadrícula que se adapta a celular y respeta «reducir movimiento».
- Las alertas se mandan a la campana del panel/app (`postMessage {dw:'avisos'}`); los enlaces cambian de pestaña dentro de Diwilo Admin (`{dw:'go'}`).
- Herramienta de IA `dashboard.resumen_del_dia`.
- Las apps suman sus indicadores propios en su Inicio; el módulo solo conoce los centrales.
