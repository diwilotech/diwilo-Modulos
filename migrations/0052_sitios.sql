-- Sitios web: sitios creados desde Claude/IA con el catálogo de diseño (estilo, paleta, fuentes, portada, animaciones, secciones).
-- Todo con business_id. Sin llaves foráneas a tablas de las apps. `app` permite que el slug público sea único por app.
CREATE TABLE IF NOT EXISTS sw_sitios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id TEXT NOT NULL,
  app TEXT NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,                              -- dirección pública /s/<slug> (única por app)
  tipo TEXT,                                       -- id del tipo de sitio del catálogo (club, hospitalidad, saas…)
  frase TEXT,
  dominio TEXT,
  status TEXT NOT NULL DEFAULT 'borrador',         -- borrador | publicado | archivado
  diseno TEXT NOT NULL DEFAULT '{}',               -- JSON: estilo, paleta, colores, fuentes, portada, animaciones, secciones, ajustes
  config TEXT NOT NULL DEFAULT '{}',               -- JSON: logo, menú, pie, contacto, política de datos
  version INTEGER NOT NULL DEFAULT 0,              -- última versión publicada
  published_at INTEGER,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sw_sitios_business ON sw_sitios (business_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS sw_sitios_slug ON sw_sitios (app, slug);
CREATE TABLE IF NOT EXISTS sw_paginas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id TEXT NOT NULL,
  site_id INTEGER NOT NULL,
  slug TEXT NOT NULL,                              -- «inicio» = página principal
  title TEXT NOT NULL,
  orden INTEGER NOT NULL DEFAULT 0,
  seo_title TEXT, seo_desc TEXT,
  secciones TEXT NOT NULL DEFAULT '[]',            -- JSON [{ tipo, datos }]
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS sw_paginas_slug ON sw_paginas (site_id, slug);
CREATE INDEX IF NOT EXISTS sw_paginas_business ON sw_paginas (business_id, site_id);
-- Cada publicación guarda una copia de los archivos (la pública se sirve de aquí; editar no cambia lo publicado hasta volver a publicar)
CREATE TABLE IF NOT EXISTS sw_versiones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id TEXT NOT NULL,
  site_id INTEGER NOT NULL,
  version INTEGER NOT NULL,
  archivos TEXT NOT NULL,                          -- JSON { "index.html": "…", "css/sitio.css": "…" }
  nota TEXT,
  created_by TEXT,
  created_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS sw_versiones_v ON sw_versiones (site_id, version);

-- Logos y fotos que sube la persona (≤ ~400 KB cada una, 25 por sitio). Se sirven como img/<nombre> en la vista previa, la exportación y el sitio publicado.
CREATE TABLE IF NOT EXISTS sw_imagenes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id TEXT NOT NULL,
  site_id INTEGER NOT NULL,
  nombre TEXT NOT NULL,
  mime TEXT NOT NULL,
  data_url TEXT NOT NULL,
  bytes INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS sw_imagenes_sitio_nombre ON sw_imagenes (site_id, nombre);
CREATE INDEX IF NOT EXISTS sw_imagenes_negocio ON sw_imagenes (business_id, site_id);

-- Visitas, clics y scroll de los sitios publicados (sin cookies ni datos personales): alimentan las visitas y el mapa de calor.
-- tipo: v = visita, c = clic (x = fracción del ancho 0..1, y = píxeles desde arriba), s = hasta dónde bajó (y = porcentaje 0..100). equipo: m = móvil, d = escritorio.
CREATE TABLE IF NOT EXISTS sw_eventos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id TEXT NOT NULL,
  site_id INTEGER NOT NULL,
  pagina TEXT NOT NULL,
  equipo TEXT NOT NULL,
  tipo TEXT NOT NULL,
  x REAL,
  y INTEGER,
  ts INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sw_eventos_sitio ON sw_eventos (site_id, pagina, tipo, ts);
