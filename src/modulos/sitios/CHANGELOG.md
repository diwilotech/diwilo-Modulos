# Sitios web — cambios

## 1.14.1 — 2026-12-19
- «Guardar» queda en la barra inferior fija común a todas las apps (`public/m/guardar.js`); en Páginas se quitó el texto largo.

## 1.14.0 — 2026-12-19
- Para crear el sitio primero se completa Marca: la pantalla muestra qué falta y lleva a llenarlo (restaurar una copia sigue disponible).
- Pestaña **«Páginas»**: solo páginas y secciones del inicio; el estilo pasó a Marca y se toma al leer el sitio.
- **Avisos creados y apagados** en todos los sitios con los datos de Marca (barra, ventana, botones flotantes, idiomas); prender uno conserva su texto.
- Estado, páginas, versión y «Ver el sitio» en la cabecera, en todas las pestañas.
- En Ver, Editar y Mapa de calor los enlaces de la vista no cambian de página (daban error).

## 1.13.0 — 2026-12-19
- **Cada dato en un solo lugar**: nombre, qué hace el negocio, contenido real, referencias, contacto, imagen al compartir, ícono y lo de Google pasan a **Marca** (migración 0059). El sitio los toma al leerse. La pestaña queda como «Páginas y estilo».
- **Dirección y dominio** los maneja Diwilo desde su panel (Negocios → Sitio web); la app responde 403. Se quitaron `GET /sitios/todos` y la herramienta `sitios.dominio_conectar`.
- Sitios por partes: la imagen al compartir, el ícono, la verificación y los datos para Google de Marca salen en vivo en cada página (`conSeo`); antes no salían.
- **Listo para agentes de IA** (`agentes.js`, pruebas de isitagentready.com), en vivo y sin volver a publicar: robots.txt con bots de IA y Content-Signal, llms.txt, páginas en Markdown, cabecera Link, buscador `/.well-known/search`, MCP de solo lectura `/mcp`, catálogos en `/.well-known`, `auth.md` y WebMCP.

## 1.12.0 — 2026-12-19
- **Pie común en 3 partes** (copyright, frase de Diwilo y, en letra muy pequeña, Política de privacidad y Términos de uso), igual en todas las páginas; en celular, una debajo de la otra.
- **Todos los sitios tienen `/privacidad` y `/terminos`** (`legal.js`), con el diseño del sitio y sin volver a publicar. Traen un texto base con los datos de contacto del negocio y se editan en la pestaña nueva **Uso de imagen** (`config.legal`). Un enlace propio (`politica_url`, `terminos_url`) o una página con esa dirección mandan sobre el texto.
- El formulario de contacto y el aviso de cookies siempre enlazan la política (en las páginas, al volver a publicar).

## 1.11.4 — 2026-12-19
- Sitios por partes: toman EN VIVO los colores y letras de Marca (`conColores`): al entregar cada página y el blog se ponen `--mc-p`, `--mc-s`, `--mc-bg`, `--mc-ink`, `--mc-sf`, `--mc-mu`, `--mc-h` y `--mc-b`; el estilo del sitio los usa con respaldo, `var(--mc-p,#1e8a3b)`. Si la letra elegida no está en el sitio, se carga sola.
- Aviso de cookies, barra y ventana emergente: ya salen también en `/s/<sitio>/` (en la dirección de Diwilo el navegador no deja guardar datos y el aviso fallaba).
- Botones flotantes: nuevo tipo YouTube; cada botón vuelve a salir con el color de su red; una clase como `.float-icon` del sitio ya no apaga el estilo base.

## 1.11.3 — 2026-12-18
- El pie común es igual en todos los sitios: un solo bloque al final (copyright, frase de Diwilo y enlaces legales si existen); lo que el pie del sitio traía de eso pasa a ese bloque.

## 1.11.2 — 2026-12-18
- Blog de un sitio hecho a mano: portada propia arriba de la lista (`config.blog.portada_html`, HTML sin código, `__BASE__` = raíz).

## 1.11.1 — 2026-12-18
- Blog de los sitios hechos a mano: toma fondo, texto y acentos de Marca → Color y letra (`marcaBlog`), y sus márgenes funcionan también con `partes.prefijo` (`cssPrefijo`). El filtro de categorías solo sale si hay más de una.

## 1.11.0 — 2026-12-18
- **Estadísticas completas para todos los sitios** (`estadisticas.js`, migración 0058): el mismo tablero de diwilo.com (en línea, visitas por día, tiempo real, páginas, de dónde llegan, campañas, países, dispositivos) sale del medidor del sitio. Sin cookies: el visitante es una huella que cambia cada día. La app que sirve `/s/` manda `ip` y `pais` en las opciones del RPC.
- Corregido: los sitios con HTML propio en `/s/<sitio>/` pedían el medidor en `/js/analitica.js` (no existía) y no contaban nada. Ahora sale de la raíz del sitio y se entrega siempre el actual, también en el blog, sin volver a publicar.
- Corregido: en «Editar» y «Mapa de calor» una portada con alto en `vh` crecía sin parar (se veía solo el fondo). «Editar» conserva su propio desplazamiento y el mapa usa medidas fijas (`altoFijo`).
- **Pie común** (`firma.js`) en todas las páginas: Copyright © año actual + negocio, frase de Diwilo y enlaces de política y términos (Avisos → Pie de página). No repite lo que el pie ya traiga.
- Avisos de diwilo.com: muestra sus dos botones flotantes reales (WhatsApp con número y mensaje, y chat de IA).
- «Ver y editar» también muestra el blog.

## 1.10.1 — 2026-12-18
- `partes.prefijo` ('a-', 'd-'…): las clases del sitio que chocan con Bootstrap (`btn`, `card`, `nav`, `container`, `row`, `h1`…) van con prefijo y el módulo se lo pone también al blog (`conPrefijo` en `kit.js`).
- El JS del sitio que espera `DOMContentLoaded` (como el de diwilo.com) corre igual dentro del sitio por partes; JS hasta 120 KB.

## 1.10.0 — 2026-12-18
- **Estándar de sitios** (`kit.js`): `config.partes.kit = 'bootstrap'` pone Bootstrap 5.3.8 y Bootstrap Icons 1.13.1 antes del estilo del sitio, su JS al final y el kit Diwilo (variables `--dw-*`, `btn-dw`, `dw-sec`, `dw-card`, `dw-hero`, `dw-reveal`, cifras `data-dw-count`). Catálogo de bloques (portada, texto y foto, tarjetas, cifras, galería, testimonios, preguntas, llamado, contacto, precios) para la IA: `sitios.bloques`; `sitios.partes` acepta `kit`.
- «Traer HTML» reconoce Bootstrap en el archivo y usa el estándar.
- El estilo base de flotantes ya no se repite en el head del sitio por partes.

## 1.9.1 — 2026-12-18
- Botones flotantes como **lista** en Avisos (agregar, ordenar, quitar; tipos: WhatsApp, Maps, Waze, Instagram, Facebook, TikTok, llamar, correo u otro enlace). El «Botón de WhatsApp» aparte entra a la lista. La IA los crea y ordena (`avisos.flotantes` en `sitios.config`).
- El estilo base de flotantes e idioma solo va cuando el CSS del sitio no les da forma (`dw-flot--auto`, `dw-idioma--auto`); antes chocaba con el del sitio (botones estirados, idioma a lo ancho).
- Botón de idiomas: colores opcionales (`fondo`, `texto`, `resalte`).
- Sitio por partes: el enlace del menú a la página actual sale con `aria-current="page"` (también en el blog).

## 1.9.0 — 2026-12-18
- **Sitio por partes** (`partes.js`): `config.partes` = encabezado, pie, estilo (css), JS del sitio y head, más `envoltura` y `clases` por página; cada página es una lista de **contenedores** (`tipo: 'contenedor'`, franjas de HTML con las clases del sitio). Encabezado, pie y contenedores se guardan SIN código (se quitan `<script>`, `on…=`, `javascript:` e iframes que no sean mapas o videos); el JS va una sola vez y corre al cargar la página. Al guardar las partes se arma el marco solo (publicación, blog y aislamiento siguen igual).
- **Ver y editar con clic** en contenedores, encabezado y pie: texto, foto (de Medios o enlace, con su texto alternativo) y enlace de la pieza tocada; subir, bajar, duplicar y quitar contenedores; «HTML» para el bloque completo. En la vista para editar no corre el JS del sitio.
- **Traer HTML** (Ver y editar): parte un .html en encabezado, pie, estilo y contenedores, y lo guarda en una página (nueva o existente).
- **Botones flotantes** en Avisos (`avisos.flotantes`: WhatsApp, Maps, Waze, Instagram, Facebook, TikTok, llamar, correo; lado) y **botón de idiomas** (`avisos.idiomas_boton`, traductor de Google). Estilo base con `:where()` para que el CSS del sitio lo cambie.
- IA: `sitios.contenedor` (agregar, reemplazar o quitar un contenedor) y `sitios.partes` (encabezado, pie, css, js, head).

## 1.8.0 — 2026-12-18
- HTML propio para cualquier negocio (antes solo Diwilo): `config.marco` (head hasta 120 KB, cabecera y pie hasta 60 KB, `clases` por página) y secciones `html`; el blog con marco acepta `lateral_html` y `cierre_html`. Páginas hasta ~250 KB.
- Aislado (`aislado.js`): en `/s/<sitio>/` (misma dirección que la app) y en la vista previa del panel, el HTML propio de un negocio va con CSP `sandbox` (origen opaco: su JS no toca la sesión ni las APIs del panel). En dominio propio y en diwilo.com no hace falta. En la vista aislada las fotos van dentro (data URL); el editor de la vista y la vista en vivo del blog funcionan aislados.
- `__BASE__` en el marco y las páginas = raíz del sitio (`/s/<sitio>/` o `/`): enlaces y fotos que sirven igual en las dos direcciones.
- Los POST públicos del sitio (formulario, medidor, me gusta) responden con CORS abierto (desde la página aislada el origen es `null`).
- Blog: las fotos dentro de una entrada usan la raíz del sitio (antes fallaban en `/s/<sitio>/`); en Markdown se aceptan enlaces relativos (`../hospedaje`); los sitios con marco de un negocio traen el CSS del blog del módulo y los íconos (colores con `--p`, `--ink`, `--muted`, `--surface`).
- Primer sitio traído así: Casa Almarita (CD Presencia).

## 1.7.0 — 2026-12-18
- Una sola pestaña «Contenido, estilo y SEO» con UN botón Guardar: 1. Datos, 2. Páginas (nombre + qué lleva = su descripción en Google, creadas y por crear), 3. Portada y tono, 4. Estilo, 5. Google y redes (revisión, imagen al compartir, ícono, verificación, redirecciones). Cada parte dice qué va a Google. Se quitaron las pestañas Datos y estilo, Páginas tono y secciones, y SEO (los enlaces viejos llevan aquí).
- Se quitó «Sitios de los negocios»: por ahora un solo sitio (Diwilo abre diwilo.com).
- Avisos de diwilo.com (marco propio): botón de WhatsApp (número y mensaje) y asistente de IA se encienden y configuran desde aquí (`avisos.chat.propio`); el sitio los lee de `window.DW_SITIO` (`marcoAvisos`). Hay que volver a publicar.
- Tarjetas: arriba, en pequeño, las vistas de cada tarjeta. El código de las tarjetas vive en `/m/tarjetas.js` (ya no dentro de marca.js).
- Blog: publicar o no con un interruptor en la misma tabla; la fecha va debajo de la categoría; cada entrada se abre en un modal grande con la vista en vivo a la derecha (`POST /sitios/:id/entradas/:eid/vista`, no guarda).

## 1.6.0 — 2026-12-18
- Sitio web como integración, sin repetir: el contacto (teléfono, WhatsApp, correo) sale de la tarjeta de presentación del negocio (Marketing) y en Datos solo queda la dirección física; los mensajes del formulario, con Marketing activo, se ven allí como leads (aquí solo cuántos y el enlace).
- Asistente de IA en «Avisos y formulario»: la burbuja de un chat del módulo IA (`config.avisos.chat` = { activo, slug, src }; solo `…/chat/<slug>/widget.js`); la CSP del sitio publicado permite ese origen y el botón de WhatsApp sube para no taparla.
- diwilo.com (marco propio) también toma de Marca el logo, el tono y el contacto; en Avisos se ve que ya trae su WhatsApp y su asistente de IA.

## 1.5.0 — 2026-12-18
- La marca es OBLIGATORIA: `conMarca` la aplica siempre (salvo sitios con marco propio, como diwilo.com) y `diseno.usa_marca` queda siempre en true; el lema de Marca manda sobre la frase del sitio. Sin «Usar la marca» ni colores propios en la pantalla.
- Datos y estilo más simple: sin «Frase corta» ni «Tipo de sitio»; espacio, botones, menú y animaciones van en «Más ajustes».
- Sitio web abre de una vez el sitio (también en el panel de Diwilo: diwilo.com); los sitios de los negocios pasan a la pestaña «Sitios de los negocios» (solo Diwilo).
- En vivo del sitio de Diwilo: las estadísticas de diwilo.com que tenía la pestaña «En vivo» del panel (en línea ahora, visitas, leads, chats, WhatsApp, links, visitas por día, actividad en tiempo real cada 10 s, páginas, de dónde llegan, campañas, países y dispositivos) con `/admin/api/stats` y `/admin/api/live`.

## 1.4.0 — 2026-12-18
- Pestañas reorganizadas: En vivo (estado, dirección y visitas), Ver y editar (con los idiomas adentro: selector de idioma en la vista y la configuración en «Idiomas del sitio»), Tarjetas, SEO, Avisos y formulario, Datos y estilo (en una sola pestaña), Páginas, tono y secciones (plan del menú: qué páginas tendrá, en qué orden y qué lleva cada una, con «Creada / Por crear» y «Que la IA cree las que faltan») y Publicar y dominio (juntas). Los enlaces viejos (#look, #voz, #idiomas, #visitas, #dominio) llevan a su pestaña nueva.
- Colores y letras salen de la pestaña: se eligen en Marca → Color y letra → «Paleta y letras». El sitio toma de Marca principal, acento, fondo, texto, superficie, texto tenue y las letras de títulos y textos (`marcaParaSitio` / `conMarca`).

## 1.3.0 — Un sitio por negocio, Marca como fuente única, Blog y Medios en el menú
- **Un sitio por negocio** (crear otro responde 409). La pantalla abre directo el sitio del negocio; si no tiene, invita a crearlo. Los negocios que ya tenían varios los siguen viendo en lista.
- **Diwilo ve todos los sitios**: `GET /api/sitios/todos` (solo `diwilo:diwilo`) con negocio, estado y contenido; «Abrir» entra al sitio en la organización del negocio (`/admin/m/sitios?org=…`).
- **Marca es la fuente única** (`marca.js`): con `diseno.usa_marca` (por defecto en los sitios nuevos) el color principal y el acento, la letra, el logo (imagen virtual `img/_marca.png`: el horizontal o el de la app) y el tono/trato salen de Marca AL LEER el sitio (vista previa, publicación, exportación, copia y blog vivo). Del sitio quedan el fondo y el texto. Se puede apagar («colores y letra propios»).
- **Blog y Medios** son módulos aparte (`blog`, `medios`) con su entrada en el menú (orden 72 y 73, entre Marketing y Marca); usan esta misma pantalla y la API del sitio. Dependen de `sitios`.
- **Tarjetas de presentación** pasan a una pestaña de Sitio web (el editor sigue en `marca.js`, expuesto como `DwTarjetas`).
- Pestañas del editor en píldoras con ícono, como Marca.
- Restaurar una copia: si el negocio ya tiene sitio, la copia lo REEMPLAZA (diseño, configuración, páginas, fotos y entradas; borra las páginas que no estén en la copia); si no, lo crea.
- Nombre en el menú: «Sitio web».

## 1.2.0 — Formulario, SEO, redirecciones, idiomas, avisos, medios, «me gusta», suscripciones y copia de seguridad
- **Formulario de contacto propio** (`formulario.js`, `sw_mensajes`): la sección «contacto» envía a `_f` (campo trampa, tope por hora, aceptación de la política si hay enlace). Se guarda el mensaje y, si el negocio usa Marketing, llega como lead (origen «Sitio web · …», etiqueta `sitio-web` o la de `config.formulario.etiqueta`). `GET /sitios/:id/mensajes`.
- **SEO por sitio** (`config.seo`, `extras.js`): canónica, Open Graph y tarjeta de X, ícono, verificación de Google, `noindex`, datos estructurados (Organization/LocalBusiness…) en el inicio, `robots.txt` y `sitemap.xml` vivos (con el blog). `GET /sitios/:id/seo` = revisión con puntaje.
- **Redirecciones 301/302** (`config.redirecciones`, hasta 200, comodín `/viejo/*`).
- **Varios idiomas** (`config.idiomas`, `config.traducciones`, `sw_paginas.traducciones`): cada página se traduce con `PUT …/paginas/:slug` + `idioma`; se publica en `<sitio>/en/…` con selector de idioma y `hreflang`. Los textos de las secciones (botones, formulario, avisos) salen en el idioma.
- **Avisos** (`config.avisos`): barra superior, ventana emergente (retraso, frecuencia, solo inicio), botón flotante de WhatsApp y **aviso de cookies activo en todos los sitios** (se apaga con `cookies.activo: false`).
- **Blog**: «me gusta» por entrada (`sw_entradas.likes`, `POST blog/<slug>/me-gusta`, sin datos personales) y **suscripción por correo** que guarda Marketing (`blog/suscribir`, `blog/baja`); al publicar una entrada Marketing deja lista la difusión a los suscriptores.
- **Biblioteca de medios**: texto alternativo de cada foto (`sw_imagenes.alt`, `sw_blog_imagenes.alt/nombre`) que se usa solo en el sitio, dónde se usa cada una; hasta 60 fotos por sitio. `GET /sitios/:id/medios`, `PUT …/medios/:tipo/:clave`, `DELETE …/blog/imagenes/:img`.
- **Copia de seguridad** (`copia.js`): `GET /sitios/:id/copia` descarga un .zip con el sitio listo para abrir, `sitio.json` (todo lo editable), el blog en Markdown con sus fotos y los mensajes en CSV. La pantalla restaura un .zip como sitio nuevo en borrador.
- IA: `sitios.revisar_seo`, `sitios.medios`, `sitios.mensajes`; `configurar_sitio` con seo, avisos, redirecciones, formulario, idiomas y traducciones; `guardar_pagina` con `idioma`.

## 1.1.0 — Blog y dominio propio
- El **blog** pasa a ser una función de cada sitio (como en WordPress): entradas en Markdown con portada, fotos, categorías, etiquetas, destacadas, programadas y lecturas (`sw_entradas`, `sw_blog_imagenes`). Se activa en la configuración (`config.blog`) y se sirve VIVO en `<sitio>/blog` (índice con buscador y categorías, artículo con índice de contenido, compartir y relacionados, `.md`, RSS, sitemap y `latest.json`) con la cabecera y el pie del sitio.
- **Dominio propio** con Cloudflare (`dominios.js`): dominios de la cuenta de Diwilo como Custom Domain del Worker `diwilo`; dominios externos con Cloudflare for SaaS (CNAME a `sitios.diwilo.com`). Estado con los registros DNS que faltan. Solo Diwilo: preparar el destino y manejar el DNS de las zonas de la cuenta.
- RPC `Modulos.sitioDominio(host, ruta, opciones)`: el Worker que recibe el dominio entrega el sitio publicado (y su blog).
- Sitios de Diwilo: **marco propio** (`config.marco`: head, cabecera y pie de diwilo.com) y sección `html` (HTML de confianza; solo la organización `diwilo:diwilo`). Rutas limpias (`/servicios`).
- Herramientas de IA `sitios.blog_*` y `sitios.dominio_*`. Pantalla: pestañas Blog y Dominio.

## 1.0.0 — Primera versión
- Sitios con diseño del catálogo (41 estilos, 30 paletas, 52 pares de fuentes de Google, 18 portadas con foto y texto, 44 animaciones, 22 secciones) y páginas hechas de secciones.
- Se crean y editan con herramientas de IA (`sitios.*`): catálogo, crear, diseño, configuración, guardar página, vista previa, exportar, publicar y despublicar.
- HTML seguro (todo se escapa, enlaces y mapas validados), vista previa en borrador, exportación de archivos y publicación con versiones.
- Pantalla `/staff/sitios.html` (Bootstrap simple): recoge el brief en pestañas (Datos, Logo y fotos, Colores y letra, Estilo, Tono y secciones) con un aviso de lo que hará la IA en cada paso; botón «Que la IA lo arme» (abre IA Diwilo o copia el pedido para Claude); Ver y editar (texto con un clic), mapa de calor, Visitas y Publicar con versiones. Indicador para el Inicio.
- Logo y fotos subidos al sitio (se reducen en el navegador), tono y trato de voz, visitas sin datos personales y mapa de calor de clics.
- RPC `Modulos.sitio(app, slug, ruta)` para que una app sirva `/s/<dirección>/` (la app debe reenviar la ruta; aún no lo hace ninguna).
- Catálogo y recursos copiados del skill `diwilo-sitio-web`: tras cambiarlos corre `node scripts/sitios-recursos.mjs`.
