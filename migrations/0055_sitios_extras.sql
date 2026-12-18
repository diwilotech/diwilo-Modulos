-- Sitios web 1.2: «me gusta» del blog, biblioteca de medios (texto alternativo), páginas en varios idiomas,
-- mensajes del formulario de contacto y suscripciones (las administra Marketing).
ALTER TABLE sw_entradas ADD COLUMN likes INTEGER NOT NULL DEFAULT 0;
ALTER TABLE sw_imagenes ADD COLUMN alt TEXT;                     -- texto alternativo por defecto de la foto (accesibilidad y SEO)
ALTER TABLE sw_blog_imagenes ADD COLUMN alt TEXT;
ALTER TABLE sw_blog_imagenes ADD COLUMN nombre TEXT;             -- nombre del archivo original
ALTER TABLE sw_paginas ADD COLUMN traducciones TEXT;             -- JSON { "en": { titulo, secciones, seo_title, seo_desc } }

-- Lo que llega por el formulario de contacto del sitio (además del lead en Marketing, si el negocio lo usa)
CREATE TABLE IF NOT EXISTS sw_mensajes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id TEXT NOT NULL,
  site_id INTEGER NOT NULL,
  nombre TEXT NOT NULL,
  correo TEXT, telefono TEXT,
  mensaje TEXT,
  pagina TEXT,
  contact_id INTEGER,                                            -- contacto de Marketing que se creó o actualizó
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sw_mensajes_sitio ON sw_mensajes (site_id, created_at);
CREATE INDEX IF NOT EXISTS sw_mensajes_negocio ON sw_mensajes (business_id, created_at);

-- Suscripciones por correo (Marketing): el blog de un sitio, un boletín… `origen` = blog:<id del sitio>
CREATE TABLE IF NOT EXISTS mk_suscripciones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id TEXT NOT NULL,
  contact_id INTEGER,
  email TEXT NOT NULL,
  nombre TEXT,
  origen TEXT NOT NULL,
  origen_nombre TEXT,
  estado TEXT NOT NULL DEFAULT 'activa',                         -- activa | baja
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS mk_suscripciones_unica ON mk_suscripciones (business_id, origen, email);
CREATE INDEX IF NOT EXISTS mk_suscripciones_negocio ON mk_suscripciones (business_id, estado, origen);
