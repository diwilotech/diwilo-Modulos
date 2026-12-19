-- Marca 3.0: los datos del negocio viven UNA sola vez, en Marca. Antes estaban repartidos en sw_sitios.config (brief, contacto y seo).
-- ficha = JSON { nombre, contenido, referencias, correo, telefono, whatsapp, direccion, tipo, google, indexar }; lo que falte no se guarda.
-- La imagen al compartir es un logo más (mc_logos tipo 'compartir') y el ícono de la pestaña es el logo 'icono'.
ALTER TABLE mc_marca ADD COLUMN ficha TEXT;
INSERT OR IGNORE INTO mc_marca (business_id, created_at, updated_at) SELECT business_id, created_at, updated_at FROM sw_sitios;
UPDATE mc_marca SET ficha = (SELECT json_patch('{}', json_object(
    'nombre', CASE WHEN s.name <> COALESCE((SELECT o.name FROM orgs o WHERE o.id = s.business_id), '') THEN s.name END,
    'contenido', json_extract(s.config, '$.brief.contenido'), 'referencias', json_extract(s.config, '$.brief.referencias'),
    'correo', json_extract(s.config, '$.contacto.correo'), 'telefono', json_extract(s.config, '$.contacto.telefono'),
    'whatsapp', json_extract(s.config, '$.contacto.whatsapp'), 'direccion', json_extract(s.config, '$.contacto.direccion'),
    'tipo', json_extract(s.config, '$.seo.tipo'), 'google', NULLIF(json_extract(s.config, '$.seo.google'), ''),
    'indexar', CASE WHEN json_extract(s.config, '$.seo.indexar') = 0 THEN json('false') END))
  FROM sw_sitios s WHERE s.business_id = mc_marca.business_id)
WHERE business_id IN (SELECT business_id FROM sw_sitios);
INSERT OR IGNORE INTO mc_logos (business_id, tipo, data_url, updated_at)
  SELECT s.business_id, 'compartir', i.data_url, i.updated_at FROM sw_sitios s JOIN sw_imagenes i ON i.site_id = s.id AND 'img/' || i.nombre = json_extract(s.config, '$.seo.imagen');
INSERT OR IGNORE INTO mc_logos (business_id, tipo, data_url, updated_at)
  SELECT s.business_id, 'icono', i.data_url, i.updated_at FROM sw_sitios s JOIN sw_imagenes i ON i.site_id = s.id AND 'img/' || i.nombre = json_extract(s.config, '$.seo.favicon');
UPDATE sw_sitios SET config = json_remove(config, '$.seo', '$.brief.contenido', '$.brief.referencias', '$.brief.tono', '$.brief.trato',
  '$.contacto.correo', '$.contacto.telefono', '$.contacto.whatsapp', '$.contacto.direccion');
