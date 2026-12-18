# IA (`ai`) — cambios

## 1.13.1 — Lista de herramientas que cabe
- IA Diwilo junta las herramientas de todos los módulos: si la lista pasa de 30.000 letras, cada descripción queda en su primera frase (y más corta si hace falta), para no pasar el tope de 24.000 tokens del modelo gratis. Con Academia bajó de ~72.000 a ~50.000 letras.

## 1.13.0 — Generar con IA para las apps
- `POST /api/ai/generar { instrucciones, pedido, max?, fuente? }` → `{ texto }`: las apps piden un texto (p. ej. CD Rotaract genera encuestas) por el mismo motor (`llamarIA`): proveedor de la plataforma, tope diario y consumo del negocio. Admite el modo `[prueba]` / `[[GUION]]`.

## 1.12.0 — IA proactiva
- «Lo de hoy» (`GET /api/ai/proactivo`, `proactivo.js`, sin gastar IA): junta las alertas que cada módulo empujó al Inicio, los pendientes de los módulos propios de la app (`ctx.propias.pendientes()`, opcional) y las propuestas de los agentes que esperan aprobación. Cada aviso lleva la `pregunta` para que la IA lo atienda.
- Botón «IA Diwilo» (`/m/iafab.js`): contador de lo urgente, un aviso corto una vez al día y, al abrir, la IA empieza por los pendientes: tocar uno le pide que lo atienda (o abre su módulo). `window.DwIA.avisos()` y `.refrescar()`.
- Asistente y agentes de módulo: además de contestar avisan lo que vieron («Ojo:»), proponen la acción y el paso que sigue; el asistente conoce los avisos del día. Los agentes sin Estrategia buscan lo vencido, lo parado y las oportunidades.
- `POST /api/ai/asistente` ahora devuelve `siguientes` (el botón ya los esperaba y no llegaban).
- Las alertas de `empujarTablero` aceptan `pregunta` (opcional).

## 1.11.0 — Tablero de IA
- Vista «Tablero»: costo diario y proyección, tokens contra el tope, quién gasta, conversaciones y ejecuciones de 14 días, y cada agente con lo que trabajó esta semana y sus errores (`GET /api/ai/tablero`).

## 1.10.2 — Gemini: respaldo entre modelos y error claro
- Si Google rechaza el modelo elegido (cuota o límite de ese modelo), se prueban los demás Gemini antes de pasar a Workers AI.
- Si todo falla, el mensaje dice el error real de Gemini en vez de culpar solo a la cuota de Workers AI.

## 1.10.1 — Gemini: elegir modelo y errores visibles
- «Modelo de IA»: el modelo de Claude y el de Gemini se escogen de una lista (3.6, 3.8, 3.5, 2.5…).
- Gemini 3.x ya no recibe `temperature` (Google la rechaza) y los fallos de Google se registran y salen en «Probar».

## 1.10.0 — Un agente por módulo, con «Estrategia»
- Cada módulo activo (central o propio de la app) tiene siempre su agente (`ia_agentes.modulo`, `auto = 1`): se crea y se mantiene solo (`asegurarAgentesDeModulo`, antes de listar agentes, del asistente y del Inicio). La persona solo escribe su **Estrategia** (el campo `instrucciones`) y lo activa o pausa; no se borra ni cuenta para el tope de 20 agentes. Los agentes libres no cambian.
- IA Diwilo respeta las Estrategias (bloque ESTRATEGIAS en su prompt, `estrategiasDe`) y puede gestionarlas con la herramienta `ai.gestionar_agente_modulo` (Estrategia, activo, programación, autonomía; siempre como propuesta que la persona aprueba).
- `POST /api/ai/agentes/:id/chat`: conversar con el agente de un módulo (solo sus herramientas, su Estrategia y un resumen de sus últimas ejecuciones; lo que cambie datos queda como propuesta). Componente `/m/agentemod.js` (`DwAgenteMod.montar`): cabecera de cada módulo con el agente, estadísticas en líneas pequeñas y el chat; reemplaza las tarjetas de estadísticas.
- Migración `0042_agente_modulo_y_tablero.sql`. `crud.js` admite `beforeList(c)`.

## 1.9.0 — Historial del asistente
- IA Diwilo guarda cada conversación del equipo (pregunta, respuesta, herramientas usadas y lo que la persona aprobó o descartó) en IA → IA Diwilo → «Conversaciones del equipo» (solo propietario/administrador).
- Botón «Analizar errores»: la IA revisa la conversación (cifras dudosas, herramientas con error, propuestas fallidas, preguntas sin respuesta) y guarda el análisis.
- Migración `0041_ia_asistente_historial.sql`; `window.DwIA.open()` abre el chat flotante.

## 1.8.1 · 2026-10-26
- **Aprobar en la misma ventana**: al ejecutar un agente, sus propuestas (p. ej. cada video) salen como tarjetas con su escena, duración y formato y los botones **Aprobar / Descartar** (y «Aprobar todas»); al aprobar se crea al instante y el botón final dice «Listo». Ya no hay que ir al historial. El texto del agente se ve con formato (negritas, listas, separadores) y el paso a paso queda plegado.
- Arreglo: cuando el modelo dejaba saltos de línea sin escapar dentro de su respuesta JSON, se mostraba el JSON crudo y cortado a 1500 letras. Ahora se repara (y la respuesta final admite hasta 8000 letras).

## 1.8.0 · 2026-10-26
- **Agentes que terminan el trabajo**: el agente recibe la orden de hacer su trabajo completo (sin presentarse ni cerrar tras leer) y su respuesta final puede ser larga (3000 tokens en vez de 900, que cortaba el JSON). El agente de videos se quedaba en «Soy tu agente…» tras leer la marca.
- **IA Diwilo**: «Qué puede hacer» ahora son secciones plegables por módulo; se quita la tarjeta del modelo; los flujos son 4 genéricos (2 consultas y 2 acciones) que sirven en cualquier app. Una llamada menos a la API al abrir la pantalla.
- **Consumo**: tarjetas en una cuadrícula de 12 columnas (gráfico + quién gasta, topes + protecciones) sin huecos; las protecciones van en columnas.

## 1.7.1 · 2026-10-26
- La clave de Higgsfield tiene su propia tarjeta «Video (Higgsfield)» en Modelo de IA (antes iba mezclada con las de Claude y Gemini).

## 1.7.0 · 2026-10-26
- **Clave de Higgsfield** en «Modelo de IA» → Claves de IA (formato `id:secreto`, cifrada igual que las de Claude y Gemini). Diwilo Web Admin la pide por `claves-uso` para crear videos; no entra en el orden de modelos de lenguaje.
- **Plantillas con herramientas propias**: `GET /api/ai/starters` suma agentes cuya `requiere` (herramientas que la app entrega en `ctx.propias`) se cumple. Hoy: **Agente de blog** y **Agente de videos para redes** (solo en Diwilo Admin). La plantilla elegida trae también herramientas, horario y permiso.
- Los agentes de `diwilo:diwilo` no corren en el cron de este Worker: los dispara Diwilo Web Admin (sus herramientas de blog y videos viven allá).

## 1.6.1 · 2026-10-23
- Las claves de Gemini del formato nuevo de Google (`AQ.…`) también se aceptan, además de las `AIza…`.

## 1.6.0 · 2026-10-23
- **Claves de IA desde Diwilo Admin**: en «Modelo de IA» se pegan las claves de Claude y Gemini, varias por proveedor (la primera es la principal y las otras, respaldo si falla o llega al límite). Se guardan cifradas (AES-GCM) en `ia_claves_prov`; hace falta crear UNA vez el secreto maestro `CLAVES_KEK`. Se pueden probar y quitar una a una. Los secretos `ANTHROPIC_API_KEY`/`GEMINI_API_KEY` de Cloudflare siguen valiendo como última opción. Diwilo Web Admin las pide por `GET /api/ai/proveedor/claves-uso` (solo llamada del sistema, nunca una persona).
- Migración `0021_ia_claves_proveedor.sql`.

## 1.4.3 · 2026-10-23
- **Chat del sitio diwilo.com en Diwilo Admin**: dentro de «Chats y conversaciones» (solo en el panel de Diwilo) vuelven las conversaciones del chat del sitio, con su detalle y borrado, y su configuración (chat activo e instrucciones del asistente). Los datos nunca se borraron: viven en la base del panel.

## 1.4.2 · 2026-10-23
- **IA Diwilo en celulares**: el botón flotante es un círculo con el logo y la ventana sube desde abajo con altura segura (la anterior medía el 100 % con la barra del navegador y el botón de cerrar quedaba oculto). Cierra con un botón de 40 px o tocando fuera; texto de 16 px para que el iPhone no haga zoom.

## 1.4.1 · 2026-10-23
- Las secciones quedan: **Agentes · IA Diwilo · Consumo · Chats y conversaciones · Conexiones y API** (y Modelo de IA solo en Diwilo Admin). Los chats con sus ajustes y sus conversaciones van en el mismo lugar; se quitan Plantillas y Bitácora de esta pantalla.
- Las plantillas para empezar un agente vienen de `GET /api/ai/starters` (antes de la API de Marca, que no existe en todos los contextos y daba «método no permitido»).

## 1.4.0 · 2026-10-23
- **Diseño de «IA» de Diwilo Admin en el módulo** (igual en todas las apps): agentes en tarjetas con icono y chips, plantillas al empezar, IA Diwilo en cuatro tarjetas (abrir, qué puede hacer, modelo, flujos), y Consumo con indicadores, gráfico de 30 días, quién gasta, topes y protecciones.

## 1.3.1 · 2026-10-23
- **Igual que «IA» de Diwilo Admin**: «Ejecutar ahora» de un agente pide un pedido puntual opcional y muestra su paso a paso en vivo (queda al terminar); IA Diwilo muestra «Qué puede hacer» según las herramientas de los módulos activos. La sección **Modelo de IA** aparece dentro de Diwilo Admin (que ahora muestra esta misma página) y las conexiones funcionan sin tokens MCP.

## 1.3.0 · 2026-10-23
- **Funciona con Claude (Anthropic)** además de Gemini y Workers AI, por la API de mensajes (tipo chat; modelo por defecto `claude-sonnet-5-5`). Necesita el secreto `ANTHROPIC_API_KEY`.
- **El modelo lo elige Diwilo Admin** (Integraciones e IA → Modelo de IA) y aplica a todas las apps: automático, Claude, Gemini o Workers AI, y el modelo de cada uno. Se guarda en `ia_plataforma` (migración 0016) y solo responde al negocio de Diwilo (`GET/PUT /api/ai/proveedor`, `POST /api/ai/proveedor/probar`); cualquier otro negocio recibe 403. Si el elegido falla, el respaldo es Gemini o Workers AI (Claude nunca es respaldo). El consumo cuenta a Claude con su propio precio estimado.

## 1.2.0 · 2026-10-23
- **Secciones en el orden de Diwilo Admin**: Agentes · IA Diwilo · Consumo · Conversaciones del chat · Ajustes del chat · Conexiones y API (MCP, claves, webhooks) · Plantillas · Bitácora. Abre en Agentes. Cada conversación se abre en una ventana (modal).
- **Paso a paso visible**: al preguntar, el botón flotante y la sección IA Diwilo muestran en vivo lo que el asistente va haciendo (qué módulo consulta o qué cambia) y la lista queda debajo de la respuesta. Se guarda en `ia_progreso` y la pantalla lo consulta cada segundo (`GET /api/ai/asistente/progreso`).
- **Flujos de trabajo entre módulos** (`src/lib/flujos.js`): lead → cuenta de cobro, cobranza con seguimiento, campaña con la voz de la marca, informe general, chat → contacto, y los de la academia (matricular y cobrar, cartera de estudiantes, clases y reposiciones). Solo salen los que el negocio puede hacer con sus módulos y su rol. Los usan el asistente, los agentes, las sugerencias y `GET /api/ai/guias` (`entre`).
- **Consumo como en «Integraciones e IA» de Diwilo Admin**: tokens de hoy y del mes, costo estimado en pesos y dólares, proyección del mes, cuota gratis de Cloudflare (neuronas), gráfico de 30 días y tabla «Quién gasta este mes» con tokens y costo por origen.
- **Topes por negocio** (los cambia el administrador en Consumo): tokens por día (por defecto 500.000; 0 = sin tope), tokens por ejecución de un agente (100.000) y dólar en pesos. Al llegar al tope diario la IA se pausa y los chats pasan a WhatsApp. Migración 0015 (`ia_ajustes`).
- **Agentes más seguros**: hasta 16 pasos, se detienen y entregan lo que alcanzaron al llegar a su tope de tokens, recortan los resultados viejos para no pagarlos otra vez, no corren dos veces a la vez (409) y las ejecuciones cortadas se cierran solas a los 15 minutos.

## 1.1.1 · 2026-10-20
- Las secciones de IA (Chats, Conversaciones, Asistente, Agentes, Plantillas, Consumo, Conexiones, Bitácora) se muestran como botones pequeños con ícono, como en «Integraciones e IA» de Diwilo Admin; en celular se desplazan de lado.

## 1.1.0 · 2026-10-20
- **Botón flotante «IA Diwilo»** para todas las apps: `/m/iafab.js` (igual al de Diwilo Admin). Cada app lo carga una vez en su panel con `<script src="/m/iafab.js"></script>` después de `shell.js`; usa el asistente del módulo (`/api/ai/asistente`), propone y pide «Confirmar» antes de cambiar datos, y sugiere los flujos de los módulos activos.

## 1.0.0 · 2026-10-17
- **Módulo general de IA** (base: siempre activo). Reúne todo lo de «Integraciones e IA» de Diwilo, por negocio:
  - **Chats de clientes:** varios por negocio, cada uno con su dirección `/chat/<slug>` en el dominio de la app, su saludo, instrucciones, WhatsApp de respaldo,
    webhook y tope diario. Se despliegan en tarjetas, webs y demás con `<script src="/chat/<slug>/widget.js">` o un iframe. Aplican el tono y las plantillas de la marca
    y, si se activa, guardan como lead en Marketing a quien deja sus datos.
  - **Conversaciones** guardadas y consultables; **ajustes** por chat.
  - **Asistente del negocio** (consulta y propone con las herramientas de los módulos activos) y **agentes** (manual, diario o semanal; proponen o ejecutan).
  - **Consumo** con tope diario por negocio (200 llamadas), **plantillas** de IA, **conexiones MCP**, **claves de API** (`/v1/conversaciones`, `/v1/contactos`) y **webhooks**.
  - Herramientas de IA: `ai.ver_chats`, `ai.ver_conversaciones`, `ai.leer_conversacion`, `ai.resumen_uso`, `ai.crear_chat`.
- Modo de prueba sin gastar IA: un mensaje que empieza por «[prueba]» responde sin llamar al modelo.
- Migración `0009_ia.sql`.
