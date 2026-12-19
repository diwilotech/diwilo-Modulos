-- Estadísticas completas de cada sitio (como las de diwilo.com): visitantes, país, de dónde llegan, campaña y botón tocado.
-- visitante = huella que cambia cada día (no se guarda la IP ni sirve para seguir a nadie). tipo suma: w = clic en WhatsApp, b = clic en botón o enlace.
ALTER TABLE sw_eventos ADD COLUMN visitante TEXT;
ALTER TABLE sw_eventos ADD COLUMN pais TEXT;
ALTER TABLE sw_eventos ADD COLUMN ref TEXT;
ALTER TABLE sw_eventos ADD COLUMN utm TEXT;
ALTER TABLE sw_eventos ADD COLUMN etiqueta TEXT;
CREATE INDEX IF NOT EXISTS sw_eventos_tiempo ON sw_eventos (site_id, ts);
