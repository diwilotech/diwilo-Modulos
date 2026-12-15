// Pruebas del módulo Tareas: estados, detenida/revisión/respuesta, sugeridas, repetición, la vista de hoy, convivencia con Marketing, aislamiento y herramientas de IA.
export default async function ({ check, newBusiness, mcp }) {
  const A = await newBusiness('Tareas A', { login: true });
  const B = await newBusiness('Tareas B', { login: true });
  const hoy = new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10);
  const dia = (n) => new Date(Date.parse(hoy + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
  const T = '/api/tareas', M = '/api/marketing';

  // Crear: por defecto queda por hacer, prioridad media y del módulo Tareas
  const t1 = await A.app(`${T}/tareas`, { method: 'POST', body: { title: 'Llamar al cliente', due_date: dia(-2), priority: 'alta', steps: ['Buscar el número', 'Llamar'] } });
  check('Tareas: crea una tarea', t1.status === 201 && t1.data.id > 0, JSON.stringify(t1.data));
  const g1 = (await A.app(`${T}/tareas/${t1.data.id}`)).data;
  check('Tareas: estado, prioridad, pasos y vencida', g1.status === 'por_hacer' && g1.priority === 'alta' && g1.steps.length === 2 && g1.steps[0].hecho === false && g1.vencida === true && g1.modulo === 'tareas', JSON.stringify(g1).slice(0, 300));
  check('Tareas: rechaza un estado o una hora que no existen', (await A.app(`${T}/tareas`, { method: 'POST', body: { title: 'x', status: 'rara' } })).status === 400 && (await A.app(`${T}/tareas`, { method: 'POST', body: { title: 'x', due_time: '25:99' } })).status === 400);

  // Detenida pide a quién se espera; revisión guarda la pregunta y la respuesta
  check('Tareas: detenerla sin decir por qué se rechaza', (await A.app(`${T}/tareas/${t1.data.id}/mover`, { method: 'POST', body: { estado: 'detenida' } })).status === 400);
  const det = await A.app(`${T}/tareas/${t1.data.id}/mover`, { method: 'POST', body: { estado: 'detenida', esperando: 'El cliente' } });
  check('Tareas: detenida con a quién se espera', det.status === 200 && det.data.status === 'detenida' && det.data.waiting_on === 'El cliente');
  const t2 = await A.app(`${T}/tareas`, { method: 'POST', body: { title: 'Elegir el diseño de la landing', due_date: hoy } });
  const pre = await A.app(`${T}/tareas/${t2.data.id}/preguntar`, { method: 'POST', body: { pregunta: '¿Qué diseño usamos?', opciones: ['Claro', 'Oscuro'] } });
  check('Tareas: en revisión con su pregunta y opciones', pre.status === 200 && pre.data.status === 'revision' && pre.data.options.join() === 'Claro,Oscuro');
  const res = await A.app(`${T}/tareas/${t2.data.id}/responder`, { method: 'POST', body: { respuesta: 'Oscuro' } });
  check('Tareas: responder la devuelve a en curso', res.status === 200 && res.data.status === 'en_curso' && res.data.answer === 'Oscuro');
  check('Tareas: no se responde una tarea que no está en revisión', (await A.app(`${T}/tareas/${t2.data.id}/responder`, { method: 'POST', body: { respuesta: 'x' } })).status === 409);

  // Sugeridas: no cuentan como abiertas hasta aceptarlas
  const t3 = await A.app(`${T}/tareas`, { method: 'POST', body: { title: 'Revisar campañas', suggested: true } });
  let h = (await A.app(`${T}/hoy`)).data;
  check('Tareas: la vista de hoy separa vencidas, de hoy, detenidas y sugeridas', h.detenidas.some((t) => t.id === t1.data.id) && h.hoy.some((t) => t.id === t2.data.id) && h.sugeridas.some((t) => t.id === t3.data.id) && !h.sin_fecha.some((t) => t.id === t3.data.id), JSON.stringify(h.conteo));
  await A.app(`${T}/tareas/${t3.data.id}/aceptar`, { method: 'POST', body: {} });
  h = (await A.app(`${T}/hoy`)).data;
  check('Tareas: aceptar una sugerida la vuelve del equipo', !h.sugeridas.length && h.sin_fecha.some((t) => t.id === t3.data.id));

  // Repetición: al terminarla nace la siguiente
  const t4 = await A.app(`${T}/tareas`, { method: 'POST', body: { title: 'Revisar el inventario', due_date: hoy, repeat: 'semanal', steps: [{ texto: 'Contar', hecho: true }] } });
  await A.app(`${T}/tareas/${t4.data.id}/mover`, { method: 'POST', body: { estado: 'hecha' } });
  const sig = (await A.app(`${T}/tareas?q=inventario`)).data.rows;
  check('Tareas: una tarea semanal hecha crea la de la otra semana con los pasos sin marcar', sig.length === 2 && sig.some((t) => t.status === 'hecha' && t.done) && sig.some((t) => t.status === 'por_hacer' && t.due_date === dia(7) && t.steps[0].hecho === false), JSON.stringify(sig.map((t) => [t.status, t.due_date])));

  // Convivencia con Marketing: misma tabla, sin romper sus rutas
  const mt = await A.app(`${M}/tasks`, { method: 'POST', body: { title: 'Tarea desde Marketing', due_date: hoy } });
  const enTareas = (await A.app(`${T}/tareas?f_modulo=marketing`)).data.rows;
  check('Tareas: las tareas de Marketing aparecen en Tareas', mt.status === 201 && enTareas.some((t) => t.id === mt.data.id && t.status === 'por_hacer'));
  await A.app(`${M}/tasks/${mt.data.id}`, { method: 'PATCH', body: { done: true } });
  check('Tareas: marcarla hecha en Marketing mueve su estado', (await A.app(`${T}/tareas/${mt.data.id}`)).data.status === 'hecha');
  await A.app(`${T}/tareas/${t2.data.id}/mover`, { method: 'POST', body: { estado: 'descartada' } });
  const mk = (await A.app(`${M}/tasks?f_done=0`)).data.rows;
  check('Tareas: Marketing no cuenta como abiertas las descartadas ni las hechas', !mk.some((t) => t.id === t2.data.id || t.id === mt.data.id) && mk.some((t) => t.id === t1.data.id));

  // Resumen para el Inicio
  const s = (await A.app(`${T}/summary`)).data;
  check('Tareas: el resumen cuenta abiertas, detenidas y hechas de la semana', s.titulo === 'Tareas' && s.detenidas === 1 && s.hechas_semana >= 2 && s.abiertas >= 3, JSON.stringify(s));

  // IA (MCP)
  const tk = (await A.app('/api/ia/tokens', { method: 'POST', body: { name: 'Prueba tareas' } })).data.token;
  const IA = async (name, args) => (await mcp(tk, { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })).data.result;
  const ih = await IA('tareas_hoy', {});
  check('Tareas: la IA lee la vista de hoy', ih?.structuredContent?.detenidas?.some((t) => t.id === t1.data.id && t.esperando === 'El cliente'), JSON.stringify(ih).slice(0, 300));
  const ic = await IA('tareas_crear', { titulo: 'Idea de la IA', sugerida: true });
  check('Tareas: la IA crea una tarea sugerida', !ic?.isError && (await A.app(`${T}/hoy`)).data.sugeridas.some((t) => t.title === 'Idea de la IA'), JSON.stringify(ic).slice(0, 300));
  check('Tareas: la IA no crea tareas en otro negocio', (await B.app(`${T}/tareas`)).data.rows.length === 0);

  // Aislamiento entre negocios
  check('Tareas: otro negocio no ve ni toca mis tareas', (await B.app(`${T}/tareas/${t1.data.id}`)).status === 404 && (await B.app(`${T}/tareas/${t1.data.id}/mover`, { method: 'POST', body: { estado: 'hecha' } })).status === 404
    && (await B.app(`${T}/tareas/${t1.data.id}`, { method: 'DELETE' })).status === 404 && (await B.app(`${T}/hoy`)).data.conteo.abiertas === 0 && (await B.app(`${T}/summary`)).data.abiertas === 0);
  check('Tareas: el negocio A conserva su tarea', (await A.app(`${T}/tareas/${t1.data.id}`)).data.status === 'detenida');
}
