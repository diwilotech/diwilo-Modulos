# Sitios web — cambios

## 1.0.0 — Primera versión
- Sitios con diseño del catálogo (41 estilos, 30 paletas, 52 pares de fuentes de Google, 18 portadas con foto y texto, 44 animaciones, 22 secciones) y páginas hechas de secciones.
- Se crean y editan con herramientas de IA (`sitios.*`): catálogo, crear, diseño, configuración, guardar página, vista previa, exportar, publicar y despublicar.
- HTML seguro (todo se escapa, enlaces y mapas validados), vista previa en borrador, exportación de archivos y publicación con versiones.
- Pantalla `/staff/sitios.html` (Bootstrap simple): recoge el brief en pestañas (Datos, Logo y fotos, Colores y letra, Estilo, Tono y secciones) con un aviso de lo que hará la IA en cada paso; botón «Que la IA lo arme» (abre IA Diwilo o copia el pedido para Claude); Ver y editar (texto con un clic), mapa de calor, Visitas y Publicar con versiones. Indicador para el Inicio.
- Logo y fotos subidos al sitio (se reducen en el navegador), tono y trato de voz, visitas sin datos personales y mapa de calor de clics.
- RPC `Modulos.sitio(app, slug, ruta)` para que una app sirva `/s/<dirección>/` (la app debe reenviar la ruta; aún no lo hace ninguna).
- Catálogo y recursos copiados del skill `diwilo-sitio-web`: tras cambiarlos corre `node scripts/sitios-recursos.mjs`.
