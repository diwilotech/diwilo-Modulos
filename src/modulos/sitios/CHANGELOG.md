# Sitios web — cambios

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
