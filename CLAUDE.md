# Diwilo Modulos — guía rápida

Responde en español. Modo económico: sin capturas salvo que se pidan; de las pruebas mostrar solo el resumen.

## Qué es
Worker central `diwilo-modulos` con los módulos horizontales (Finanzas, Marketing + Tarjetas y Marca, Nómina Colombia, Proyectos, IA) para todas las apps Diwilo.
- Sin dominio público (`workers_dev: false`). Las apps lo usan por service binding `MODULOS` → entrypoint `Modulos` (RPC).
- D1 `diwilo-modulos-db` (id d4969edc-4280-438f-a19d-e5a1ac07c33c). Assets en `public/` (páginas `/m/<modulo>.{html,js}`).
- Datos por `business_id = "<app>:<negocio>"`. Diwilo propio = `diwilo:diwilo`; Academia = `cdacademia:<id>`.

## Mapa
- `src/index.js` clase `Modulos`: catalog, call(ctx,req), tools, tool, asset, link/click, validar, tarjeta, chat (chats públicos `/chat/…`), apiPublica (`/v1/…`), marca (kit), uso, purge.
- IA (`src/modulos/ai/`): `api.js` (chats, conversaciones, agentes, asistente, uso, claves), `chat.js` (chat público), `agentes.js` (bucle de herramientas), `publica.js` (`/v1`). Motor y tope diario en `src/lib/ia.js` (binding `AI`; Gemini si hay `GEMINI_API_KEY`). Las pruebas NO gastan IA: un mensaje que empieza por `[prueba]` responde sin llamar al modelo, y `[[GUION]]…[[/GUION]]` guioniza a un agente.
- Estándar de IA: `src/lib/guias.js` (guía de módulo v1 desde el bloque `mcp` del manifiesto) + `src/lib/registro.js` (`herramientasDe`, `ejecutarHerramienta`, `ctx.propias` con las herramientas propias de la app). Lo usan el MCP (vía RPC `guias`), el asistente y los agentes del módulo `ai`.
- Control total por IA: `src/modulos/{finanzas,marketing}/control.js` (junto a `ia.js`) llaman a las MISMAS rutas de la API con `llamar()` de `src/lib/interno.js` (mismos permisos, validaciones y bitácora); CRUD con `crudHerramientas`. Herramienta nueva = una línea `herramienta({... ruta: [MÉTODO, '/api/…/:param']})` + guía en `modulo.json`. Fuera de MCP: subir archivos y páginas/PDF.
- Nómina (`src/modulos/nomina/`): `calculo.js` = reglas de Colombia en funciones puras (parámetros por año, IBC, salud/pensión/FSP, retención art. 383, aportes con exoneración, provisiones, prima, cesantías, liquidación final); `api.js` corridas (borrador → aprobada → pagada) y, al pagar, egresos en Finanzas por `ref nomina:run:<id>:…` (SQL directo a `fin_movements`, solo si el negocio tiene Finanzas activo). Parámetros 2024-2026 en `PARAMS_LEY`: revisarlos cada enero.
- Módulos BASE (`"base": true`): `marca` e `ai`; las apps los mantienen siempre activos. `marca` tiene pantalla propia (`/m/marca.{html,js}`: Identidad, Logos, Color y letra, Tarjetas, Kit) en las apps que activan `window.DW_MARCA_PROPIA = 1` y suman pestañas con `window.DwMarcaTabs`; las demás siguen viéndola en Marketing → Tarjetas → Marca. Las tarjetas públicas (`/c/…`) y los links de rastreo (`/l/…`) no se mueven: se administran en Marketing.
- Mensajes (id `whatsapp`, `src/modulos/whatsapp/`): bandejas multicanal (WhatsApp, Instagram, Messenger; `canales.js` = Graph API, plantillas y verificador), chats con interruptor de IA (`wa_conversaciones`), agentes por bandeja, contactos en Marketing (`contactos.js`, sin duplicar por teléfono) y plantillas. `webhook.js` atiende a Meta (RPC `whatsapp()`; una sola URL `/wa/<slug>` por negocio enruta cada evento por id de número/página/cuenta); la app reenvía `/wa/*` tras comprobar con `whatsappNegocio()`; clave API y secreto van cifrados con `CLAVES_KEK` y nunca salen por la API. Los chats de IA (módulo `ai`, `chat.js`) y el chat del sitio de Diwilo se reflejan en Mensajes por `registrarWeb()` / RPC `mensajesRegistrar` (bandejas web con `ref` `ia:<id>` / `sitio`); país y dispositivo en `lugar.js`. Consumidoras con `/wa/` reenviado: Control de Academia, Control de Residentes y Diwilo Web Admin.
- Proyectos (`src/modulos/proyectos/`): proyectos/clientes y cotizaciones (`pr_projects`, `pr_quotes`, COT-0001); el PDF reutiliza `invoiceDocument` de Finanzas con `cot` (misma firma y datos de cobro de `fin_billing_profile`); `cobrarCotizacion` crea la cuenta de cobro en `fin_invoices` ligada por `project_id`. Depende de Finanzas.
- Sitios web (`src/modulos/sitios/`): sitios con diseño del catálogo (`catalogo.js`, copia del skill `diwilo-sitio-web`; `recursos.js` se GENERA con `node scripts/sitios-recursos.mjs`) y páginas por secciones (`sw_sitios`, `sw_paginas`, `sw_versiones`). `diseno.js` valida y arma tokens CSS; `render.js` produce el HTML (todo escapado, mismo código para vista previa, exportación y publicación); la pantalla (Bootstrap simple) RECOGE el brief (datos y contenido real, logo y fotos, colores y letra, estilo, tono y secciones) y la IA escribe las páginas con las herramientas `sitios.*` leyendo ese brief (pocos tokens); luego allí se ve, se corrige un texto con un clic, se mira el mapa de calor y se publica. `Modulos.sitio(app, slug, ruta)` entrega la versión publicada (la app debe reenviar `/s/*`).
- `src/lib/contexto.js` (ctx, orgs, permisos tenant/manager, 402 solo lectura), `src/lib/audit.js`.
- `src/modulos/<id>/{api.js, ia.js, modulo.json, CHANGELOG.md}`; Marketing además `tarjeta.js` (HTML público) y `tarjetas.js` (CRUD, predeterminada, publicCard).
- `migrations/000N_*.sql` (solo agregar, nunca editar una ya aplicada).

## Estándares de Inicio y agentes (para todo módulo, central o propio)
- **Inicio no busca, recibe**: cada módulo EMPUJA su estado (`dashboard_estado`: widgets + alertas) con `empujarTablero(env, businessId, modulo, {widgets, alertas})` (`src/lib/tablero.js`). Los centrales lo recalculan solos tras cada escritura (`refrescarTablero`, enganchado en `Modulos.call` y `ejecutarHerramienta`) y en el cron diario; módulo central nuevo = su cálculo de alertas en `ALERTAS` de `tablero.js` y sus `widgets` en el manifiesto. Los módulos PROPIOS de una app llaman al RPC `MODULOS.empujarTablero(ctx, modulo, estado)` cuando cambia algo (y en su cron diario).
- **Un agente por módulo**: `asegurarAgentesDeModulo` (en `ai/agentes.js`) crea y refresca el agente `auto = 1` de cada módulo con herramientas; lo único editable es su Estrategia (`instrucciones`). `estrategiasDe` las entrega a IA Diwilo, que además las gestiona con `ai.gestionar_agente_modulo`. Un módulo nuevo solo necesita sus herramientas de IA (bloque `mcp`): el agente aparece solo.

- **IA proactiva** (`ai/proactivo.js`, `GET /api/ai/proactivo`, sin gastar IA): «lo de hoy» = alertas de `dashboard_estado` + pendientes propios de la app (`ctx.propias.pendientes()` → `[{id, nivel, icono, texto, ruta, pregunta}]`, lo arma cada app en su `pendientes.js` junto a `propiasDe`) + propuestas de agentes por aprobar. Lo muestra `/m/iafab.js` (contador, aviso diario, lista al abrir) y el asistente lo recibe en su prompt. Alerta nueva de un módulo central: súmale su `pregunta` en `PREGUNTAS`.

## Profundidad y lo visual
- Todo módulo cumple `~/.claude/skills/diwilo-nueva-app/profundidad.md` (7 niveles: tablero, ficha 360, kanban, acciones entre módulos, salida PDF/CSV, IA que actúa, estados vacíos/celular). Kit común `public/m/dwviz.js` (`DwViz.kpi/kpis` = tarjeta estándar de cifras, tamaños s/m y gris si inactiva, reglas en la skill `tarjetas.md`; linea/barras/ranking/dona/embudo/avance/kanban/linea_de_tiempo/vacio/esqueleto`; `linea/barras/dona` y `DwViz.chart(host, config)` dibujan con Chart.js 4.4.7 del CDN con el tema, respaldo SVG `*_svg`): cárgalo con `<script src="/m/dwviz.js">` y úsalo en vez de gráficas propias. Estado de cada módulo y oleadas en `AUDITORIA.md`.

## Comandos
- `npm test` → debe decir "Todo bien" (usa `../Control de Academia` como app base).
- Publicar: `CI=1 npx wrangler d1 migrations apply diwilo-modulos-db --remote < /dev/null && npx wrangler deploy`.

## Reglas
- Cambios compatibles: agregar rutas/campos opcionales; no renombrar ni borrar lo que una app usa.
- Subir versión en `modulo.json` y anotar en `CHANGELOG.md`.
- Publicar o escribir en producción solo con confirmación del usuario.
- Apps consumidoras: Control de Academia (`src/lib/central.js`), Diwilo Web Admin (`worker/src/central.js`).
