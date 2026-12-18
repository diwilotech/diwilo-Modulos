-- Sitios web 1.1: el blog pasa a ser una función de cada sitio (como en WordPress) y cada sitio puede tener su dominio propio.
-- Entradas del blog del sitio (Markdown). La portada va aquí; las fotos dentro del texto en sw_blog_imagenes (/blog/img/<id>).
CREATE TABLE IF NOT EXISTS sw_entradas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id TEXT NOT NULL,
  site_id INTEGER NOT NULL,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  excerpt TEXT,                                    -- resumen corto (tarjetas y meta description)
  content TEXT NOT NULL DEFAULT '',                -- Markdown
  category TEXT,
  tags TEXT,                                       -- separadas por coma
  author TEXT,
  cover_data TEXT,                                 -- portada (data URL), se sirve en /blog/img/portada-<id>
  status TEXT NOT NULL DEFAULT 'borrador',         -- borrador | publicada (si published_at es futura, queda programada)
  featured INTEGER NOT NULL DEFAULT 0,
  published_at INTEGER,
  seo_title TEXT, seo_desc TEXT,
  views INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS sw_entradas_slug ON sw_entradas (site_id, slug);
CREATE INDEX IF NOT EXISTS sw_entradas_pub ON sw_entradas (site_id, status, published_at);
CREATE INDEX IF NOT EXISTS sw_entradas_negocio ON sw_entradas (business_id, site_id);

CREATE TABLE IF NOT EXISTS sw_blog_imagenes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id TEXT NOT NULL,
  site_id INTEGER NOT NULL,
  entrada_id INTEGER,
  data_url TEXT NOT NULL,
  bytes INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sw_blog_imagenes_sitio ON sw_blog_imagenes (site_id, id);

-- Dominio propio: estado de la conexión con Cloudflare (modo cuenta | externo, ids, verificación). Un dominio solo puede ser de un sitio.
ALTER TABLE sw_sitios ADD COLUMN dominio_estado TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS sw_sitios_dominio ON sw_sitios (dominio) WHERE dominio IS NOT NULL AND dominio <> '';
