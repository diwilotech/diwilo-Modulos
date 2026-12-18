-- Marca = fuente única del sitio web: paleta completa (principal, acento, fondo, texto, superficie y tenue) y las dos letras
-- (títulos y textos, de Google Fonts). JSON { paleta, p, s, bg, ink, sf, mu, par, h, b }; NULL = se calculan del color de la app.
ALTER TABLE mc_marca ADD COLUMN web TEXT;
