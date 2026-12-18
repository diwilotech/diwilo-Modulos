-- Marketing → Proyectos → caso de éxito: la oportunidad ganada pasa a Proyectos y, al terminar el proyecto, vuelve a Marketing como «entregada».
ALTER TABLE pr_projects ADD COLUMN deal_id INTEGER;        -- la oportunidad de Marketing de la que salió
ALTER TABLE mk_deals ADD COLUMN project_id INTEGER;        -- su proyecto en Proyectos
ALTER TABLE mk_deals ADD COLUMN entregado_at INTEGER;      -- cuándo se terminó ese proyecto
ALTER TABLE mk_deals ADD COLUMN caso_exito_id INTEGER;     -- entrada del blog (borrador) con el caso de éxito
