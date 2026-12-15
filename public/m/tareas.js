// Página del módulo Tareas: la vista de hoy (lo vencido, lo de hoy, lo que espera una decisión), el tablero por estado (arrastrar cambia el estado) y la lista.
DW.ready.then((me) => {
  if (!me.pageAllowed) return;
  const { api, esc, toast, confirm, modal } = window.App;
  const C = window.App.Crud, { day, chip } = C;
  const B = '/api/tareas', RO = me.business.readOnly;
  const $ = (s, el = document) => el.querySelector(s);
  const EST = { por_hacer: ['free', 'Por hacer', '#94a3b8'], en_curso: ['soon', 'En curso', '#60A5FA'], revision: ['soon', 'En revisión', '#FBBF24'], detenida: ['bad', 'Detenida', '#FB7185'], hecha: ['ok', 'Hecha', '#34D399'], descartada: ['free', 'Descartada', '#cbd5e1'] };
  const PRI = { alta: ['bad', 'Alta'], media: ['free', 'Media'], baja: ['free', 'Baja'] };
  const ORIGEN = { marketing: 'Marketing', whatsapp: 'Mensajes', proyectos: 'Proyectos', finanzas: 'Finanzas', mcp: 'IA', tareas: '' };
  const VIEWS = [['hoy', 'Hoy', 'bi-sun'], ['tablero', 'Tablero', 'bi-kanban'], ['lista', 'Lista', 'bi-list-check']];
  let view = (location.hash || '#hoy').slice(1);
  if (!VIEWS.some(([k]) => k === view)) view = 'hoy';
  const root = $('[data-view]');
  const hide = (d) => bootstrap.Modal.getInstance(d)?.hide();
  const hoyCo = () => C.todayCo();

  const origen = (t) => { const m = (t.ref || '').split(':')[0] || t.modulo || ''; return ORIGEN[m] ?? m; };
  const cuando = (t) => (t.due_date ? `${t.vencida ? chip('bad', day(t.due_date)) : day(t.due_date)}${t.due_time ? ` · ${esc(t.due_time)}` : ''}` : '');
  const detalle = (t) => [cuando(t), t.assignee && `<i class="bi ${t.assignee_kind === 'agente' ? 'bi-robot' : 'bi-person'}"></i> ${esc(t.assignee)}`, origen(t) && `<span class="badge text-bg-light">${esc(origen(t))}</span>`,
    t.repeat && `<i class="bi bi-arrow-repeat" title="Se repite"></i> ${esc(t.repeat)}`, t.steps?.length && `${t.steps.filter((p) => p.hecho).length}/${t.steps.length} pasos`].filter(Boolean).join(' · ');

  // Formulario de una tarea (nueva o existente)
  function editar(row, cambio) {
    const v = { priority: 'media', assignee_kind: 'persona', due_date: hoyCo(), ...(row || {}) }, nueva = !row?.id;
    const opt = (o, sel) => Object.entries(o).map(([k, [, l]]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(l)}</option>`).join('');
    const { el: d } = modal(`<form novalidate>
      <div class="modal-header border-0 pb-0"><h2 class="modal-title h5">${nueva ? 'Nueva tarea' : 'Tarea'}</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button></div>
      <div class="modal-body"><div class="row g-2">
        <div class="col-12"><label class="form-label small mb-1">Qué hay que hacer</label><input class="form-control" name="title" required value="${esc(v.title || '')}" placeholder="Llamar a…, Enviar…, Revisar…"></div>
        ${nueva ? '' : `<div class="col-sm-6"><label class="form-label small mb-1">Estado</label><select class="form-select" name="status">${opt(EST, v.status)}</select></div>`}
        <div class="col-sm-${nueva ? 4 : 6}"><label class="form-label small mb-1">Prioridad</label><select class="form-select" name="priority">${opt(PRI, v.priority)}</select></div>
        <div class="col-sm-${nueva ? 4 : 6}"><label class="form-label small mb-1">Para</label><input class="form-control" type="date" name="due_date" value="${esc(v.due_date || '')}"></div>
        <div class="col-sm-${nueva ? 4 : 6}"><label class="form-label small mb-1">Hora</label><input class="form-control" type="time" name="due_time" value="${esc(v.due_time || '')}"></div>
        <div class="col-sm-8"><label class="form-label small mb-1">Responsable</label><input class="form-control" name="assignee" value="${esc(v.assignee || '')}"></div>
        <div class="col-sm-4"><label class="form-label small mb-1">Es</label><select class="form-select" name="assignee_kind"><option value="persona">Una persona</option><option value="agente" ${v.assignee_kind === 'agente' ? 'selected' : ''}>Un agente de IA</option></select></div>
        <div class="col-12"><label class="form-label small mb-1">Pasos <span class="text-body-secondary">· uno por línea, opcional</span></label><textarea class="form-control" name="steps" rows="3">${esc((v.steps || []).map((p) => p.texto).join('\n'))}</textarea></div>
        <div class="col-sm-6"><label class="form-label small mb-1">Se repite</label><select class="form-select" name="repeat">${[['', 'No'], ['diaria', 'Cada día'], ['semanal', 'Cada semana'], ['mensual', 'Cada mes']].map(([k, l]) => `<option value="${k}" ${k === (v.repeat || '') ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="col-sm-6"><label class="form-label small mb-1">Etiquetas</label><input class="form-control" name="tags" value="${esc(v.tags || '')}" placeholder="cliente, urgente"></div>
        <div class="col-12"><label class="form-label small mb-1">Notas</label><textarea class="form-control" name="notes" rows="2">${esc(v.notes || '')}</textarea></div></div>
        ${v.waiting_on || v.blocked_reason ? `<p class="small mt-2 mb-0"><i class="bi bi-pause-circle me-1"></i>${esc([v.waiting_on && `Espera a ${v.waiting_on}`, v.blocked_reason].filter(Boolean).join(': '))}</p>` : ''}
        ${v.question ? `<p class="small mt-2 mb-0"><i class="bi bi-question-circle me-1"></i>${esc(v.question)}${v.answer ? ` → <b>${esc(v.answer)}</b>` : ''}</p>` : ''}
        <div class="small text-danger mt-2" data-err></div></div>
      <div class="modal-footer border-0 pt-0 justify-content-between"><span>${!nueva && !RO ? '<button type="button" class="btn btn-sm btn-outline-danger" data-del><i class="bi bi-trash me-1"></i>Borrar</button>' : ''}</span>
        <span><button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancelar</button> ${RO ? '' : '<button class="btn btn-primary">Guardar</button>'}</span></div></form>`);
    const f = $('form', d);
    const viejos = new Map((v.steps || []).map((p) => [p.texto, p.hecho]));
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const x = Object.fromEntries(new FormData(f));
      x.steps = String(x.steps || '').split('\n').map((s) => s.trim()).filter(Boolean).map((texto) => ({ texto, hecho: !!viejos.get(texto) }));
      try {
        if (nueva) await api(`${B}/tareas`, { method: 'POST', body: x });
        else {
          const { status, ...resto } = x;
          await api(`${B}/tareas/${v.id}`, { method: 'PATCH', body: resto });
          if (status && status !== v.status) await moverA(v, status, true);
        }
        hide(d); toast(nueva ? 'Tarea creada' : 'Tarea guardada'); cambio?.();
      } catch (x2) { $('[data-err]', d).textContent = x2.message; }
    });
    $('[data-del]', d)?.addEventListener('click', async () => {
      if (!await confirm('¿Borrar esta tarea? Si solo no se va a hacer, mejor márcala como descartada.')) return;
      try { await api(`${B}/tareas/${v.id}`, { method: 'DELETE' }); hide(d); toast('Tarea borrada'); cambio?.(); } catch (x) { $('[data-err]', d).textContent = x.message; }
    });
  }

  // Cambiar de estado: detenida pide a quién se espera; en revisión pide la pregunta
  async function moverA(t, estado, lanzar = false) {
    let body = { estado };
    if (estado === 'detenida' || estado === 'revision') {
      const datos = await new Promise((ok) => {
        const det = estado === 'detenida';
        const { el: d } = modal(`<form novalidate><div class="modal-header border-0 pb-0"><h2 class="modal-title h5">${det ? '¿Qué la detiene?' : '¿Qué hay que decidir?'}</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button></div>
          <div class="modal-body">${det ? `<label class="form-label small mb-1">A quién se espera</label><input class="form-control mb-2" name="esperando" placeholder="El cliente, el proveedor…"><label class="form-label small mb-1">Por qué</label><input class="form-control" name="motivo">`
            : `<label class="form-label small mb-1">La pregunta</label><input class="form-control mb-2" name="pregunta" required><label class="form-label small mb-1">Respuestas posibles <span class="text-body-secondary">· separadas por coma, opcional</span></label><input class="form-control" name="opciones" placeholder="Sí, No">`}</div>
          <div class="modal-footer border-0 pt-0"><button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancelar</button> <button class="btn btn-primary">Listo</button></div></form>`);
        let dado = null;
        $('form', d).addEventListener('submit', (e) => { e.preventDefault(); dado = Object.fromEntries(new FormData(e.target)); hide(d); });
        d.addEventListener('hidden.bs.modal', () => ok(dado), { once: true });
      });
      if (!datos) return false;
      if (estado === 'revision') {
        try { await api(`${B}/tareas/${t.id}/preguntar`, { method: 'POST', body: { pregunta: datos.pregunta, opciones: String(datos.opciones || '').split(',').map((s) => s.trim()).filter(Boolean) } }); toast('La tarea espera una decisión'); return true; }
        catch (x) { if (lanzar) throw x; toast(x.message, false); return false; }
      }
      body = { estado, esperando: datos.esperando, motivo: datos.motivo };
    }
    try { await api(`${B}/tareas/${t.id}/mover`, { method: 'POST', body }); toast(`Pasó a ${EST[estado][1].toLowerCase()}`); return true; }
    catch (x) { if (lanzar) throw x; toast(x.message, false); return false; }
  }

  // Hoy: lo que pide atención, en orden
  async function hoy(el) {
    el.innerHTML = '<p class="text-body-secondary">Cargando…</p>';
    let h; try { h = await api(`${B}/hoy`); } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    const fila = (t) => `<div class="d-flex align-items-start gap-2 py-2 border-bottom" data-id="${t.id}">
      ${RO || t.suggested ? '' : `<input class="form-check-input mt-1" type="checkbox" data-act="hecha" aria-label="Marcar como hecha">`}
      <div class="flex-grow-1"><a href="#" data-act="abrir" class="text-decoration-none fw-semibold">${esc(t.title)}</a> ${t.priority === 'alta' ? chip(...PRI.alta) : ''}
        <div class="small text-body-secondary">${detalle(t)}</div>
        ${t.status === 'revision' ? `<div class="mt-1"><div class="small"><i class="bi bi-question-circle me-1"></i>${esc(t.question || '')}</div>${RO ? '' : `<div class="d-flex flex-wrap gap-1 mt-1">${(t.options || []).map((o) => `<button class="btn btn-sm btn-outline-primary" data-act="resp" data-r="${esc(o)}">${esc(o)}</button>`).join('')}<button class="btn btn-sm btn-light" data-act="otra">Otra respuesta</button></div>`}</div>` : ''}
        ${t.status === 'detenida' ? `<div class="small mt-1"><i class="bi bi-pause-circle me-1"></i>${esc([t.waiting_on && `Espera a ${t.waiting_on}`, t.blocked_reason].filter(Boolean).join(': '))}</div>` : ''}
        ${t.suggested && !RO ? '<div class="d-flex gap-1 mt-1"><button class="btn btn-sm btn-primary" data-act="aceptar">Aceptar</button><button class="btn btn-sm btn-light" data-act="descartar">Descartar</button></div>' : ''}</div></div>`;
    const bloque = (titulo, icono, lista, vacio) => (lista.length || vacio ? `<div class="mb-4"><h2 class="h6 text-uppercase text-body-secondary mb-1"><i class="bi ${icono} me-1"></i>${titulo} <span class="badge text-bg-light">${lista.length}</span></h2>${lista.length ? lista.map(fila).join('') : `<p class="small text-body-secondary">${vacio}</p>`}</div>` : '');
    const todo = [...h.revision, ...h.vencidas, ...h.hoy, ...h.proximas, ...h.detenidas, ...h.sugeridas, ...h.sin_fecha];
    if (!todo.length) { el.innerHTML = `<div class="text-center py-5"><i class="bi bi-emoji-smile fs-1 text-body-secondary"></i><p class="mt-2 mb-3">No tienes tareas pendientes.</p>${RO ? '' : '<button class="btn btn-primary" data-nueva>Nueva tarea</button>'}</div>`; $('[data-nueva]', el)?.addEventListener('click', () => editar(null, () => hoy(el))); return; }
    el.innerHTML = bloque('Esperan una decisión tuya', 'bi-question-circle', h.revision) + bloque('Vencidas', 'bi-alarm', h.vencidas) + bloque('Hoy', 'bi-sun', h.hoy, 'Nada para hoy.')
      + bloque('Próximos 7 días', 'bi-calendar-week', h.proximas) + bloque('Detenidas', 'bi-pause-circle', h.detenidas) + bloque('Sugeridas', 'bi-lightbulb', h.sugeridas) + bloque('Sin fecha', 'bi-inbox', h.sin_fecha);
    const de = (id) => todo.find((t) => t.id === +id);
    el.onclick = async (e) => {
      const b = e.target.closest('[data-act]'), id = e.target.closest('[data-id]')?.dataset.id; if (!b || !id) return;
      const t = de(id), a = b.dataset.act;
      if (a === 'abrir') { e.preventDefault(); return editar(t, () => hoy(el)); }
      try {
        if (a === 'hecha') { await api(`${B}/tareas/${id}/mover`, { method: 'POST', body: { estado: 'hecha' } }); toast(t.repeat ? 'Hecha: ya quedó la siguiente' : 'Tarea hecha'); }
        else if (a === 'resp' || a === 'otra') {
          const r = a === 'resp' ? b.dataset.r : prompt('Tu respuesta');
          if (!r) return;
          await api(`${B}/tareas/${id}/responder`, { method: 'POST', body: { respuesta: r } }); toast('Respuesta guardada');
        } else if (a === 'aceptar') { await api(`${B}/tareas/${id}/aceptar`, { method: 'POST', body: {} }); toast('Tarea aceptada'); }
        else if (a === 'descartar') { await api(`${B}/tareas/${id}/mover`, { method: 'POST', body: { estado: 'descartada' } }); toast('Sugerencia descartada'); }
        hoy(el);
      } catch (x) { toast(x.message, false); }
    };
  }

  // Tablero: una columna por estado; arrastrar una tarjeta cambia su estado (las hechas, solo las de las últimas 2 semanas)
  async function tablero(el) {
    const V = window.DwViz; if (!V) { el.innerHTML = '<p class="text-danger">No se pudo cargar el tablero.</p>'; return; }
    V.esqueleto(el, 2);
    let rows; try { rows = (await api(`${B}/tareas?limit=500`)).rows; } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    const desde = Date.now() - 14 * 86400000;
    rows = rows.filter((t) => t.status !== 'descartada' && (t.status !== 'hecha' || (t.done_at || t.updated_at) >= desde) && !t.suggested);
    if (!rows.length) { V.vacio(el, { icono: 'bi-kanban', titulo: 'Aún no hay tareas', texto: 'Crea una o pídesela a la IA: «crea una tarea para…».', accion: RO ? null : { texto: 'Nueva tarea', hacer: () => editar(null, () => tablero(el)) } }); return; }
    const COL = ['por_hacer', 'en_curso', 'revision', 'detenida', 'hecha'];
    const pinta = () => V.kanban(el, { columnas: COL.map((id) => ({ id, color: EST[id][2], titulo: EST[id][1], items: rows.filter((t) => t.status === id).map((t) => ({ id: t.id, titulo: t.title, detalle: [t.due_date && day(t.due_date), t.assignee, origen(t)].filter(Boolean).join(' · '), etiqueta: t.priority === 'alta' ? 'Alta' : t.vencida ? 'Vencida' : '' })) })),
      abrir: (id) => { const t = rows.find((x) => x.id === +id); if (t) editar(t, () => tablero(el)); },
      mover: RO ? undefined : async (id, de, a) => { const t = rows.find((x) => x.id === +id); if (t && await moverA(t, a)) t.status = a; pinta(); } });
    pinta();
  }

  // Lista: todas, con búsqueda y filtro por estado
  function lista(el) {
    el.innerHTML = '<div data-t></div>';
    const t = C.table({ el: $('[data-t]', el), base: B, entity: 'tareas', title: 'tarea', newText: RO ? '' : 'Nueva tarea', fields: [], empty: 'Sin tareas. Crea una o pídesela a la IA.', emptyIcon: 'bi-check2-square',
      filters: [{ k: 'status', options: [['', 'Todas'], ...Object.entries(EST).map(([k, [, l]]) => [k, l])] }],
      onEdit: (row, changed) => editar(row, changed),
      columns: [{ label: 'Tarea', main: true, html: (r) => `<span class="${r.done ? 'text-decoration-line-through text-body-secondary' : ''}">${esc(r.title)}</span>${r.suggested ? ' <span class="badge text-bg-light">sugerida</span>' : ''}` },
        { label: 'Estado', html: (r) => chip(EST[r.status]?.[0] || 'free', EST[r.status]?.[1] || r.status) }, { label: 'Prioridad', html: (r) => chip(...(PRI[r.priority] || PRI.media)) },
        { label: 'Para', html: (r) => cuando(r) || '—' }, { label: 'Responsable', html: (r) => esc(r.assignee || '—') }, { label: 'Origen', html: (r) => esc(origen(r) || '—') }] });
    t.load();
  }

  const cabecera = async () => {
    $('[data-acciones]').innerHTML = RO ? '' : '<button class="btn btn-primary btn-sm" data-nueva><i class="bi bi-plus-lg me-1"></i>Nueva tarea</button>';
    $('[data-nueva]')?.addEventListener('click', () => editar(null, render));
    const s = await api(`${B}/summary`).catch(() => null);
    $('[data-seg]').insertAdjacentHTML('beforebegin', s ? `<p class="text-body-secondary small mb-2">${s.abiertas} abiertas · ${s.vencidas} vencidas · ${s.revision} esperan una decisión · ${s.hechas_semana} hechas esta semana</p>` : '');
  };

  function render() { root.innerHTML = ''; ({ hoy, tablero, lista })[view](root); }
  function segBtn(el, items, onPick, initial) {
    if (!document.getElementById('dw-pill-css')) document.head.insertAdjacentHTML('beforeend', '<style id="dw-pill-css">.dw-segb.dw-pill{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px;padding:0 0 2px;list-style:none}.dw-segb.dw-pill .btn{flex:none;display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:999px;border:1px solid var(--bs-border-color);background:transparent;color:inherit;font-size:.9rem;font-weight:500;white-space:nowrap}.dw-segb.dw-pill .btn:hover{background:var(--bs-tertiary-bg)}.dw-segb.dw-pill .btn.active{background:var(--dw-p);border-color:var(--dw-p);color:#fff}@media(max-width:767.98px){.dw-segb.dw-pill{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.dw-segb.dw-pill::-webkit-scrollbar{display:none}}</style>');
    el.className = 'dw-segb dw-pill'; el.hidden = false;
    el.innerHTML = items.map(([k, l, ic]) => `<button type="button" class="btn ${k === initial ? 'active' : ''}" data-k="${k}">${ic ? `<i class="bi ${ic}"></i>` : ''}${esc(l)}</button>`).join('');
    el.onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; el.querySelectorAll('.btn').forEach((x) => x.classList.toggle('active', x === b)); onPick(b.dataset.k); };
  }
  segBtn($('[data-seg]'), VIEWS, (k) => { view = k; location.hash = view; render(); }, view);
  const kit = new Promise((ok) => { if (window.DwViz) return ok(); const j = document.createElement('script'); j.src = `${location.pathname.startsWith('/admin/m/') ? '/admin/m/' : '/m/'}dwviz.js`; j.onload = j.onerror = () => ok(); document.head.appendChild(j); });
  Promise.all([cabecera(), kit]).then(render);
});
