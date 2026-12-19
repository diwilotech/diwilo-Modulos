# Marca e IA — cambios

## 3.1.0 — 2026-12-19
- **Estilo del sitio** (pestaña nueva, `GET|PUT /api/marca/estilo`, `mc_marca.ficha.forma`): estilo, portada, bordes y botones, espacio, menú y animaciones. Antes estaba en Sitio web.
- Identidad: ejemplo largo en «Contenido real», «Referencias» del mismo tamaño (12.000 letras) y campos nuevos «Qué te gusta» y «Qué no te gusta». «Así la ve la IA» muestra todo y cambia al escribir.
- El logo aparece siempre: si la app no tiene, se usa el ícono o el vertical de Marca, y la app lo copia para su menú (`GET /api/marca/logo` → `efectivo`).
- «Usar en otros lados» usa los 4 colores propios en la muestra, el CSS, los prompts y el JSON. `GET /api/marca` trae `lista_web`: lo que falta para crear el sitio.

## 3.0.1 — 2026-12-19
- Los colores se editan en **HEX** con un selector propio (código y barras de color, intensidad y claridad); ya no se abre el del navegador, que mostraba RGB. «Personalizado» muestra el código de cada color.

## 3.0.0 — 2026-12-19
- **Los datos del negocio viven aquí** (`mc_marca.ficha`): nombre, contenido real, referencias para la IA, contacto, tipo de organización, verificación de Google e indexar. `PUT /api/marca` acepta `ficha`; el logo nuevo `compartir` es la imagen al compartir y `icono` es el de la pestaña.
- Arreglo: «Usar en otros lados» se quedaba en blanco desde la 2.11.

## 2.13.0 — 2026-12-19
- **Letras como los colores**: a la izquierda «Tus 2 letras» (Títulos y Textos; se toca la que se quiere cambiar) y al lado todas las letras del catálogo, cada una con su forma, con buscador, tipos y combinaciones listas. Cualquier otra letra de Google Fonts se escribe en el buscador y se comprueba que exista.
- **Personalizado**: cada uno de sus 4 colores se toca para cambiarlo. El link de Color Hunt queda debajo de «Tus 4 colores».
- `opciones.web.grupos`: las letras del catálogo por tipo.

## 2.12.0 — 2026-12-19
- **La app ya no toma el fondo ni el texto de la marca**: solo el color principal, en botones y en lo seleccionado. Los menús (arriba, lateral y el de abajo en celular) son siempre oscuros con íconos blancos (`diwilo.css` de cada app). Los otros 3 colores son del sitio, las tarjetas y el chat.
- **Personalizado**, al final de las paletas: link a Color Hunt y un campo para pegar el link de la paleta (o 4 códigos); cada color va solo a su lugar y el texto siempre queda legible.

## 2.11.0 — 2026-12-18
- **Colores y letras en una sola pantalla**: «Colores de marca» (4 franjas una bajo otra: principal, acento, fondo y texto) con paletas para escoger de 2 en 2, «Letras» (una sola elección para sitio, tarjetas, chat y documentos), «Fondo de tarjetas y chat» y «Tono», con vista en vivo al lado. Salen «Color de tu app», «Paleta y letras» y «Letra de tus tarjetas».
- Los 4 colores (`mc_marca.web`) ahora también pintan la app, las tarjetas, el chat y los documentos (`temaDe`, `fuenteDe` en `src/lib/marca.js`). Sin colores propios, todo sigue el tema de la app como antes. Al elegir colores se guarda además el tema más parecido (`/api/settings/apariencia`) para las pantallas que solo conocen temas.
- El modo claro/oscuro sale de Marca: es un botón doble en la barra de arriba, junto al usuario (`/m/apariencia.js`, lo cargan los shells). Propietario y administrador lo guardan para el negocio; el personal, solo en su navegador.
- `GET /api/marca/colores`: los 4 colores, sin el catálogo.

## 2.10.0 — 2026-12-18
- Resumen: «Qué le falta a tu marca» en dos usos (Para tu sitio web · Para publicidad, redes y mensajes), cada punto con su botón «Organizar», avance «Marca completada» y una lectura en palabras de para qué ya cumple. Sin «Tarjetas más vistas» (sus vistas están en Sitio web → Tarjetas).
- Las tarjetas de presentación tienen su propio archivo `/m/tarjetas.js`; Marca y Sitio web lo cargan.

## 2.9.1 — 2026-12-18
- Color y letra sin la vista «Tu tarjeta de negocio · en vivo» (las tarjetas se editan en Sitio web → Tarjetas).

## 2.9.0 — 2026-12-18
- «Paleta y letras» en Color y letra: principal, acento, fondo y texto (o partir de una de las paletas del catálogo de sitios), par de letras y letra de títulos y de textos (Google Fonts), con muestra en vivo. Se guarda en `mc_marca.web` (migración 0057) por `PUT /api/marca { web }` (`web: null` = volver al color de la app). El sitio web los toma solo.
- «Fondo» y «Tipografía» quedan como «Fondo de tus tarjetas» y «Letra de tus tarjetas y del chat».

## 2.8.0 · 2026-12-18 — Las tarjetas pasan a Sitio web
- Si el negocio tiene Sitio web, la pestaña «Tarjetas» sale de Marca y vive en Sitio web (el mismo editor: `window.DwTarjetas.montar`). Sin Sitio web sigue aquí.
- Marca es la fuente única del sitio: su color, letra, logo y tono se usan en el sitio web del negocio.
- En el menú queda junto a Marketing, Sitio web, Blog y Medios (orden 74).

## 2.7.1 · 2026-11-24 — Vuelven las listas del resumen
- Debajo de la portada regresan «Qué le falta a tu marca» (con su avance) y «Tarjetas más vistas».

## 2.7.0 · 2026-11-24 — Resumen como portada de la marca
- «Resumen» sin estadísticas ni números: portada con el color de la marca, el logo de la app, el nombre, el lema, la descripción («Quiénes somos») y el logo horizontal. Si falta alguno, se avisa con etiquetas suaves.

## 2.6.0 · 2026-11-23 — Resumen con la marca a la vista
- «Resumen» ya no abre con tarjetas de estadísticas: muestra el logo completo, el logo de la app, el nombre, el lema y la descripción. Siguen «Qué le falta a tu marca» y «Tarjetas más vistas».
- Arreglo: el resumen no contaba los logos subidos (leía `rows` en vez de `logos`).

## 2.5.0 · 2026-11-24 — Colores de Rotary
- Temas «Rotaract (arándano)» y «Rotary (azul real)», solo para las apps que los listan (`apps` en TEMAS; hoy CD Rotaract).
- Tipografía «Open Sans (como Rotary)», sustituta libre de Frutiger.

## 2.4.0 — Resumen de la marca
- Pestaña «Resumen»: qué tan completa está la marca (logo, lema, tono, color, plantillas, tarjeta) y las tarjetas más vistas.

## 2.3.0 · 2026-10-26
- **Identidad y Logos juntos**: una sola pestaña con el nombre de la marca, la descripción y el lema, y las 6 tarjetas de logo (el cuadrado de la app —que antes estaba en Color y letra— más horizontal, vertical, solo ícono, solo letras y para fondo oscuro). Cada tarjeta explica para qué sirve y, mientras no se sube el logo, muestra un dibujo de ejemplo de qué va ahí. La pestaña «Logos» desaparece; «Color y letra» ya no pide logo.
- Dentro de Diwilo Admin el logo cuadrado también se puede subir (queda la copia del módulo para el kit).

## 2.2.0 · 2026-10-24
- **Tarjetas y marca salen de Marketing y viven aquí:** la pestaña **Tarjetas** trae la lista, el editor en vivo (foto, color, chat de IA, enlace, QR) y las vistas de cada tarjeta. En Marketing se quitó «Tarjetas y marca»; sus enlaces viejos (`#tarjetas`, `#marca`, `#kit`) llevan a la pantalla Marca.
- **Links de rastreo de las tarjetas:** cada tarjeta lista los links de campaña que llevan a ella (`GET /api/marketing/cards/rastreo`) con sus vistas. Se crean en Marketing → Campañas: al crear un link se puede elegir una tarjeta como destino (`/l/<slug>` → `/c/<tarjeta>`), así se cuentan las vistas por plataforma y la tarjeta suma además su propia vista.
- La pantalla Marca ya no depende de que la app la active: siempre es una pantalla. Los datos, las rutas `/api/marketing/cards` y las páginas públicas `/c/…` no cambian.

## 2.1.0 · 2026-10-23
- **Pantalla propia en el menú** (`/staff/marca.html`): Identidad · Logos · Color y letra · Tarjetas · Usar en otros lados. Cada app la activa con `window.DW_MARCA_PROPIA = 1`;
  las que no, siguen mandando a Marketing → Tarjetas → Marca como antes. La app puede sumar pestañas propias con `window.DwMarcaTabs.push({ id, label, icon, mount(host, { me, can }) })`.
- **Identidad:** descripción de lo que hace el negocio (máx. 600) y lema (máx. 80). `PUT /api/marca { descripcion, lema }`; entran al kit (`identidad`), a la guía de marca y a todos los prompts de la IA («Qué hace el negocio: …»).
- **Logos por uso:** horizontal, vertical, solo ícono, solo letras y para fondo oscuro (`GET /api/marca/logos`, `PUT|DELETE /api/marca/logos/:tipo`). El kit los lista (`logos`) y con `?logo=1` incluye la imagen. El logo único de la app no cambia.
- **Tarjetas:** la pestaña muestra cada tarjeta con su enlace público `/c/<slug>` y sus visitas; las rutas `/c/…`, `/l/…` y el conteo de entradas no cambian y se siguen administrando en Marketing.
- Herramienta de IA nueva `marca.cambiar_identidad`. Migración `0022_marca_identidad.sql` (`mc_marca.descripcion`, `mc_marca.lema`, tabla `mc_logos`).

## 1.3.0 · 2026-10-17
- **Reemplaza a «Configuración» de las apps:** la pantalla trae Marca (color de la app, modo claro/oscuro, logo, fondo, tipografía y tono), Asistente IA
  (plantillas), Conexiones (tokens MCP) y Bitácora. Usa las rutas estándar de la app (`/api/settings/apariencia`, `/api/settings/logo`, `/api/ia/tokens`,
  `/api/settings/bitacora`), así que sirve igual en cualquier app de la Plantilla.
- **Módulo base** (`"base": true`): la app lo mantiene siempre activo, sin depender del plan.
- El color de la marca es siempre el de la app (se elige aquí y la app lo guarda); se quitó el «color propio».
- **Logo:** se sube aquí; la app lo guarda para su menú y el módulo guarda una copia para el kit (`GET|PUT|DELETE /api/marca/logo`, `logo` en el kit con `?logo=1`, y en el RPC `marca()`).
- Migración `0008_marca_fondo.sql` incluye `mc_marca.logo`.

## 1.2.0 · 2026-10-17
- **Fondo de la marca:** negro, blanco o «igual que mi app» (sigue el modo claro/oscuro que el negocio tiene en Apariencia). Por defecto negro, como siempre.
- La tarjeta pública se pinta con ese fondo (versión clara con textos, botones y hoja de instalación adaptados) y el kit de marca trae
  `fondo` y `--marca-fondo-actual` / `--marca-tinta-actual`, que el CSS ya usa en `body`.
- Migración `0008_marca_fondo.sql`: `mc_marca.fondo` y `orgs.modo` (la app envía `business.modo` en cada llamada).

## 1.1.0 · 2026-10-17
- **Paleta de la marca:** varias tonalidades del color (50 a 900, con el 500 como principal), un fondo claro y un fondo oscuro, y colores de texto.
  Se calculan del color principal —el que la app guarda en Apariencia— y no se guardan en el módulo: si la app cambia de color, la paleta cambia sola.
- El kit de marca (`color.paleta` y el CSS con `--marca-50` … `--marca-900`, `--marca-fondo`, `--marca-fondo-oscuro`) y la pestaña Marca muestran la paleta.
- La tarjeta pública usa el fondo oscuro de la paleta (antes un negro fijo).

## 1.0.0 · 2026-10-17
- **Marca del negocio:** color (por defecto «el color de mi app», que sigue a Apariencia; o uno de los 9 temas), tipografía (6 de lista
  cerrada) y tono de conversación (cercano, formal, amable, directo o divertido, con indicaciones propias).
- **Plantillas de la IA:** instrucciones para el chat del negocio (`canal: chat`) y para asistentes externos (`canal: mcp`), con
  plantillas de ejemplo para empezar. `GET /api/marca/ia/contexto?canal=` devuelve el texto que debe recibir la IA (tono + plantillas activas).
- **Tercer canal de plantillas, `agente`:** instrucciones para automatizaciones y agentes de IA (con ejemplos: seguimiento de leads, recordatorios y cobros, publicaciones).
- **Kit de marca** (color con CSS de variables, tipografía con su link de Google Fonts, tono y prompts listos para chat, MCP y agentes) para construir webs, apps, chats o agentes
  que se vean y hablen como el negocio. Cuatro entradas: la pestaña «Usar en otros lados» (copiar o descargar), `GET /api/marca/kit`, la herramienta MCP
  `marca.kit_de_marca` y el RPC `marca(app, businessId)` del Worker (para otro Worker de Diwilo, p. ej. un generador de webs o de agentes).
- **Herramientas de IA (MCP):** `marca.guia_de_marca` y `marca.kit_de_marca` (lectura), `marca.cambiar_tono` y `marca.crear_plantilla` (escritura, admin).
- Las tarjetas de Marketing leen la marca (color y tipografía) con `brandOf()`.
- Migración `0007_marca.sql`: `mc_marca`, `mc_plantillas`, `orgs.tema` y tarjetas predeterminadas con color «de la app».
