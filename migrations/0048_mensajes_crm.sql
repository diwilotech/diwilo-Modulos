-- Mensajes 3.16.0: responsable humano del chat, etiquetas y notas internas (como en un CRM de conversaciones)
ALTER TABLE wa_conversaciones ADD COLUMN responsable TEXT;          -- correo de la persona del equipo a cargo del chat
ALTER TABLE wa_conversaciones ADD COLUMN responsable_nombre TEXT;
ALTER TABLE wa_conversaciones ADD COLUMN etiquetas TEXT;            -- JSON ["vip","cotización"]

CREATE TABLE IF NOT EXISTS wa_notas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id TEXT NOT NULL,
  conversacion_id INTEGER NOT NULL,
  ts INTEGER NOT NULL,
  autor TEXT, autor_nombre TEXT,
  texto TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS wa_notas_chat ON wa_notas (business_id, conversacion_id, ts);
