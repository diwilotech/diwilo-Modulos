-- Módulo central Tareas (v1). Amplía mk_tasks (la tabla de tareas que ya usa Marketing) en lugar de crear otra:
-- las tareas de Marketing, Mensajes y las automatizaciones siguen igual y aparecen solas en Tareas.
-- Solo AGREGA columnas con valor por defecto (compatible con todo lo que ya lee o escribe mk_tasks).
-- OJO: este archivo está en migraciones-pendientes/ a propósito. Antes de unir el PR, muévelo a migrations/
-- (el build de Workers aplica migrations/ en la base remota en cada build de CI).
ALTER TABLE mk_tasks ADD COLUMN status TEXT NOT NULL DEFAULT 'por_hacer';   -- por_hacer | en_curso | revision | detenida | hecha | descartada
ALTER TABLE mk_tasks ADD COLUMN priority TEXT NOT NULL DEFAULT 'media';     -- alta | media | baja
ALTER TABLE mk_tasks ADD COLUMN due_time TEXT;                              -- HH:MM (hora de Colombia), opcional
ALTER TABLE mk_tasks ADD COLUMN assignee_kind TEXT NOT NULL DEFAULT 'persona'; -- persona | agente (un agente de IA la trabaja)
ALTER TABLE mk_tasks ADD COLUMN steps TEXT;                                 -- JSON [{ texto, hecho }]
ALTER TABLE mk_tasks ADD COLUMN ref TEXT;                                   -- de dónde viene: whatsapp:chat:5, marketing:deal:12, proyectos:quote:3…
ALTER TABLE mk_tasks ADD COLUMN modulo TEXT;                                -- módulo que la creó (marketing, whatsapp, tareas…)
ALTER TABLE mk_tasks ADD COLUMN waiting_on TEXT;                            -- detenida: a quién se espera
ALTER TABLE mk_tasks ADD COLUMN blocked_reason TEXT;                        -- detenida: por qué
ALTER TABLE mk_tasks ADD COLUMN question TEXT;                              -- revisión: lo que hay que decidir
ALTER TABLE mk_tasks ADD COLUMN options TEXT;                               -- JSON ["Sí", "No"]: respuestas posibles
ALTER TABLE mk_tasks ADD COLUMN answer TEXT;                                -- la respuesta que se dio
ALTER TABLE mk_tasks ADD COLUMN suggested INTEGER NOT NULL DEFAULT 0;       -- 1 = sugerida (por la IA o un agente): espera que alguien la acepte
ALTER TABLE mk_tasks ADD COLUMN repeat TEXT;                                -- diaria | semanal | mensual: al terminarla se crea la siguiente
ALTER TABLE mk_tasks ADD COLUMN tags TEXT;                                  -- etiquetas separadas por coma
UPDATE mk_tasks SET status = 'hecha' WHERE done = 1;
UPDATE mk_tasks SET modulo = 'marketing' WHERE modulo IS NULL;
CREATE INDEX IF NOT EXISTS mk_tasks_estado ON mk_tasks (business_id, status, due_date);
CREATE INDEX IF NOT EXISTS mk_tasks_ref ON mk_tasks (business_id, ref);
