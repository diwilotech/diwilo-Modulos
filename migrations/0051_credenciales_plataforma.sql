-- Credenciales de ingreso de Diwilo por proveedor (Google; luego Facebook…): una sola app OAuth para todo Diwilo.
-- Las administra Diwilo Admin → Credenciales (RPC credencialesGuardar). Las usan Mensajes (conectar Gmail/Calendar)
-- y el «Iniciar con Google» de las apps (Diwilo Admin las pide con credencialesUso). El secreto va cifrado con CLAVES_KEK.
CREATE TABLE IF NOT EXISTS plataforma_credenciales (
  proveedor TEXT PRIMARY KEY,
  client_id TEXT NOT NULL,
  secreto_cifrado TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
INSERT OR IGNORE INTO plataforma_credenciales (proveedor, client_id, secreto_cifrado, updated_at)
SELECT 'google', client_id, secreto_cifrado, updated_at FROM wa_google_plataforma WHERE id = 1;
