# Tareas — cambios

## 1.0.0 — Módulo central de Tareas
- Nuevo módulo central sobre la tabla `mk_tasks` (la de Marketing): las tareas que ya existen, las de las automatizaciones y las de Mensajes aparecen aquí sin copiarlas.
- Estados (por hacer, en curso, en revisión, detenida, hecha, descartada), prioridad, hora, responsable persona o agente, pasos, origen (`ref`), pregunta con opciones y respuesta, tareas sugeridas por aceptar y tareas que se repiten (diaria, semanal, mensual).
- Rutas `/api/tareas/tareas` (CRUD), `/mover`, `/preguntar`, `/responder`, `/aceptar`, `GET /api/tareas/hoy` y `GET /api/tareas/summary`.
- Herramientas de IA `tareas.*` y alerta en el Inicio (vencidas y en revisión).
- Página con vistas Hoy, Tablero (arrastrar cambia el estado) y Lista.
- Migración 0052 (solo agrega columnas a `mk_tasks`). Marketing sigue igual: marcar «hecha» allí también mueve el estado.
