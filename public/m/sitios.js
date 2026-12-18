// Página del módulo Sitios web (Bootstrap simple). Aquí la persona RECOGE todo lo del sitio: datos y contenido real, logo y fotos,
// colores y letra, estilo, tono y secciones. La IA (Claude o el asistente de Diwilo, herramientas sitios.*) lee ese brief y escribe las páginas,
// así no gasta tokens preguntando ni diseñando desde cero. Después aquí se ve, se corrige un texto con un clic, se miden visitas y se publica.
DW.ready.then((me) => {
  if (!me.pageAllowed) return;
  const { api, esc, toast, confirm } = window.App;
  const { chip } = window.App.Crud;
  const B = '/api/sitios', RO = me.business.readOnly, ADMIN = !!me.canManage && !RO;
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = $('[data-view]'), acciones = $('[data-acciones]');
  const ESTADO = { borrador: ['soon', 'Borrador'], publicado: ['ok', 'Publicado'], archivado: ['free', 'Archivado'] };
  const fecha = (t) => (t ? new Date(t).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
  const opt = (v, t, sel) => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(t)}</option>`;
  const ia = (t) => `<div class="alert alert-info d-flex gap-2 small py-2 mb-3"><i class="bi bi-stars"></i><div>${t}</div></div>`;
  const campo = (lbl, html, col = 'col-md-6', ayuda = '') => `<div class="${col}"><label class="form-label small fw-semibold mb-1">${lbl}</label>${html}${ayuda ? `<div class="form-text">${ayuda}</div>` : ''}</div>`;
  const guardarBtn = (t = 'Guardar') => (RO ? '' : `<div class="mt-3"><button class="btn btn-primary" data-guardar><i class="bi bi-check2"></i> ${t}</button></div>`);
  let CAT = null;
  const catalogo = async () => CAT || (CAT = await api(`${B}/catalogo?seccion=todo`));
  const fuenteLink = (f) => { if (f && !document.querySelector(`link[data-gf="${CSS.escape(f)}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.gf = f; l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@400;700&display=swap`; document.head.appendChild(l); } };
  const pedidoIA = (s) => `Arma el sitio web «${s.name}» (id ${s.id}) del módulo Sitios web. Lee primero sitios.ver_sitio y sitios.listar_imagenes: ahí están el brief, el tono, el diseño y las fotos que dejé. Escribe las páginas con sitios.guardar_pagina usando solo ese contenido real; si falta algo, pregúntame en un solo mensaje.`;
  const pedirIA = async (s) => {
    const q = pedidoIA(s);
    if (window.DwIA?.ask) return window.DwIA.ask(q);
    try { await navigator.clipboard.writeText(q); toast('Pedido copiado: pégalo en Claude'); } catch (_) { toast('No se pudo copiar', false); }
  };

  // ───────── Lista ─────────
  async function lista() {
    acciones.innerHTML = RO ? '' : '<button class="btn btn-primary" data-nuevo><i class="bi bi-plus-lg"></i> Nuevo sitio</button>';
    let rows; try { rows = (await api(`${B}/sitios?limit=200`)).rows; } catch (x) { root.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    if (!rows.length) {
      root.innerHTML = `<div class="text-center text-body-secondary py-5"><i class="bi bi-window-stack display-5"></i><h2 class="h5 mt-3">Aún no hay sitios</h2>
        <p class="mb-3">Crea uno: llenas los datos, subes el logo y las fotos, eliges colores, letra y tono, y la IA arma las páginas.</p>
        ${RO ? '' : '<button class="btn btn-primary" data-nuevo><i class="bi bi-plus-lg"></i> Nuevo sitio</button>'}</div>`;
      return;
    }
    root.innerHTML = `<div class="row g-3">${rows.map((s) => { const c = s.diseno?.colores || {}; return `<div class="col-md-6 col-xl-4"><div class="card h-100"><div class="card-body d-flex flex-column gap-2">
      <div class="d-flex justify-content-between align-items-start gap-2"><h2 class="h6 mb-0">${esc(s.name)}</h2>${chip(...(ESTADO[s.status] || ['free', s.status]))}</div>
      <div class="small text-body-secondary">${esc(s.frase || '')}</div>
      <div class="d-flex align-items-center gap-1">${['p', 's', 'bg', 'ink'].map((k) => `<span class="d-inline-block rounded-circle border" style="width:16px;height:16px;background:${esc(c[k] || '#ccc')}"></span>`).join('')}
        <span class="small text-body-secondary ms-1">${esc(s.diseno?.fuentes?.h || '')}</span></div>
      <div class="small text-body-secondary">${s.paginas} ${s.paginas === 1 ? 'página' : 'páginas'} · ${s.dominio ? `<i class="bi bi-globe2"></i> ${esc(s.dominio)}` : `/s/${esc(s.slug)}/`}${s.version ? ` · v${s.version}` : ''}${s.config?.blog?.activo ? ' · <i class="bi bi-journal-text"></i> blog' : ''}</div>
      <div class="mt-auto pt-2"><button class="btn btn-sm btn-outline-primary" data-abrir="${s.id}"><i class="bi bi-pencil"></i> Abrir</button></div>
    </div></div></div>`; }).join('')}</div>`;
  }

  // ───────── Editor ─────────
  const PESTANAS = [['datos', 'bi-card-text', 'Datos'], ['marca', 'bi-image', 'Logo y fotos'], ['look', 'bi-palette', 'Colores y letra'], ['estilo', 'bi-grid-1x2', 'Estilo'],
    ['voz', 'bi-chat-quote', 'Tono y secciones'], ['ver', 'bi-eye', 'Ver y editar'], ['blog', 'bi-journal-text', 'Blog'], ['visitas', 'bi-graph-up', 'Visitas'], ['dominio', 'bi-globe2', 'Dominio'], ['publicar', 'bi-globe', 'Publicar']];

  async function editor(id, pestana = 'datos') {
    acciones.innerHTML = '';
    root.innerHTML = '<p class="text-body-secondary">Cargando…</p>';
    let s = null, C;
    try { C = await catalogo(); if (id) s = await api(`${B}/sitios/${id}`); } catch (x) { root.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    const nuevo = !s;
    root.innerHTML = `<div class="d-flex flex-wrap align-items-center gap-2 mb-3">
        <button class="btn btn-sm btn-outline-secondary" data-volver><i class="bi bi-arrow-left"></i> Sitios</button>
        <h2 class="h5 mb-0 me-auto">${nuevo ? 'Nuevo sitio' : `${esc(s.name)} ${chip(...(ESTADO[s.status] || ['free', s.status]))}`}</h2>
        ${nuevo || RO ? '' : '<button class="btn btn-sm btn-primary" data-ia><i class="bi bi-stars"></i> Que la IA lo arme</button>'}
      </div>
      <ul class="nav nav-tabs mb-3 flex-nowrap overflow-auto">${PESTANAS.map(([k, i, t]) => `<li class="nav-item"><button class="nav-link text-nowrap${k === pestana ? ' active' : ''}" data-tab="${k}" ${nuevo && k !== 'datos' ? 'disabled' : ''}><i class="bi ${i}"></i> ${t}</button></li>`).join('')}</ul>
      <div data-panel></div>`;
    const panel = $('[data-panel]', root);
    const ir = (k) => { $$('[data-tab]', root).forEach((b) => b.classList.toggle('active', b.dataset.tab === k)); PANELES[k](panel, s, C); };
    root.onclick = (e) => {
      if (e.target.closest('[data-volver]')) return lista();
      if (e.target.closest('[data-ia]')) return pedirIA(s);
      const t = e.target.closest('[data-tab]'); if (t && !t.disabled) ir(t.dataset.tab);
    };
    const recargar = async (k) => { s = await api(`${B}/sitios/${s.id}`); ir(k); };
    const PANELES = {
      datos: (el) => panelDatos(el, s, C, async (nuevoId) => (nuevo ? editor(nuevoId, 'marca') : recargar('datos'))),
      marca: (el) => panelMarca(el, s, () => recargar('marca')),
      look: (el) => panelLook(el, s, C, () => recargar('look')),
      estilo: (el) => panelEstilo(el, s, C, () => recargar('estilo')),
      voz: (el) => panelVoz(el, s, C, () => recargar('voz')),
      ver: (el) => panelVer(el, s),
      visitas: (el) => panelVisitas(el, s),
      blog: (el) => panelBlog(el, s, () => recargar('blog')),
      dominio: (el) => panelDominio(el, s),
      publicar: (el) => panelPublicar(el, s, () => recargar('publicar')),
    };
    ir(pestana);
  }

  const leer = (el) => Object.fromEntries($$('[name]', el).map((i) => [i.name, i.type === 'checkbox' ? i.checked : i.value.trim()]));
  const alGuardar = (el, fn) => { const b = $('[data-guardar]', el); if (b) b.onclick = async () => { b.disabled = true; try { await fn(); toast('Guardado'); } catch (x) { toast(x.message, false); } finally { b.disabled = false; } }; };

  // 1. Datos y contenido real
  function panelDatos(el, s, C, listo) {
    const b = s?.config?.brief || {}, k = s?.config?.contacto || {};
    el.innerHTML = `${ia('Con esto la IA escribe los textos de cada página. Pon datos reales (qué hacen, servicios, historia, horarios); lo que falte, la IA te lo pregunta en vez de inventarlo. Nada de esto es el diseño final.')}
      <div class="row g-3">
        ${campo('Nombre del sitio *', `<input class="form-control" name="name" maxlength="120" value="${esc(s?.name || '')}" required>`)}
        ${campo('Dirección', `<div class="input-group"><span class="input-group-text">/s/</span><input class="form-control" name="slug" maxlength="40" value="${esc(s?.slug || '')}" placeholder="sale del nombre"></div>`)}
        ${campo('Frase corta (qué hacen)', `<input class="form-control" name="frase" maxlength="200" value="${esc(s?.frase || '')}">`)}
        ${campo('Tipo de sitio', `<select class="form-select" name="tipo"><option value="">— Elegir —</option>${C.tipos.map((t) => opt(t.id, t.nombre, s?.diseno?.tipo)).join('')}</select>`)}
        ${campo('Contenido real', `<textarea class="form-control" name="contenido" rows="6" maxlength="4000" placeholder="Quiénes son, qué ofrecen, cifras, historia, equipo, precios…">${esc(b.contenido || '')}</textarea>`, 'col-12')}
        ${campo('Páginas que quiere', `<textarea class="form-control" name="paginas" rows="2" maxlength="4000" placeholder="Inicio, Nosotros, Servicios, Contacto">${esc(b.paginas || '')}</textarea>`)}
        ${campo('Sitios de referencia o notas', `<textarea class="form-control" name="referencias" rows="2" maxlength="4000" placeholder="Enlaces que le gustan, qué evitar">${esc(b.referencias || '')}</textarea>`)}
        ${campo('Correo', `<input class="form-control" name="correo" type="email" value="${esc(k.correo || '')}">`, 'col-md-3')}
        ${campo('Teléfono', `<input class="form-control" name="telefono" value="${esc(k.telefono || '')}">`, 'col-md-3')}
        ${campo('WhatsApp', `<input class="form-control" name="whatsapp" value="${esc(k.whatsapp || '')}" placeholder="57300…">`, 'col-md-3')}
        ${campo('Dirección física', `<input class="form-control" name="direccion" value="${esc(k.direccion || '')}">`, 'col-md-3')}
      </div>${guardarBtn(s ? 'Guardar' : 'Crear y seguir')}`;
    alGuardar(el, async () => {
      const v = leer(el);
      if (!v.name) throw new Error('Falta el nombre del sitio');
      const config = { brief: { contenido: v.contenido, paginas: v.paginas, referencias: v.referencias }, contacto: { correo: v.correo, telefono: v.telefono, whatsapp: v.whatsapp, direccion: v.direccion } };
      if (!s) { const r = await api(`${B}/sitios`, { method: 'POST', body: { name: v.name, slug: v.slug || undefined, frase: v.frase, ...(v.tipo ? { tipo: v.tipo } : {}), config } }); return listo(r.id); }
      await api(`${B}/sitios/${s.id}`, { method: 'PATCH', body: { name: v.name, frase: v.frase, ...(v.slug && v.slug !== s.slug ? { slug: v.slug } : {}) } });
      if (v.tipo && v.tipo !== s.diseno?.tipo) await api(`${B}/sitios/${s.id}/diseno`, { method: 'PUT', body: { tipo: v.tipo } });
      await api(`${B}/sitios/${s.id}/config`, { method: 'PUT', body: config });
      listo();
    });
  }

  // 2. Logo y fotos (se reducen en el navegador para no pasar de ~400 KB)
  const nombreArchivo = (n) => n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'imagen';
  const aDataUrl = (f) => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(f); });
  async function reducir(f) {
    const url = await aDataUrl(f);
    if (f.size <= 380000 || /svg|gif/.test(f.type)) return { url, ext: (f.type.split('/')[1] || 'png').replace('jpeg', 'jpg').replace('svg+xml', 'svg') };
    const im = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = url; });
    for (const lado of [1800, 1400, 1100, 800]) {
      const k = Math.min(1, lado / Math.max(im.width, im.height)), cv = document.createElement('canvas');
      cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      const out = cv.toDataURL('image/webp', 0.82); if (out.length * 0.75 <= 390000) return { url: out, ext: 'webp' };
    }
    throw new Error(`«${f.name}» es muy pesada; usa una más pequeña`);
  }
  async function panelMarca(el, s, listo) {
    let imgs = []; try { imgs = (await api(`${B}/sitios/${s.id}/imagenes`)).rows; } catch (x) { toast(x.message, false); }
    const logo = s.config?.logo || '';
    el.innerHTML = `${ia('Sube el logo y fotos reales (portada, equipo, lugar, eventos). La IA las ubica en el sitio; luego puedes cambiar cualquiera. Se reducen solas si pesan mucho.')}
      ${RO ? '' : `<label class="btn btn-outline-primary mb-3"><i class="bi bi-upload"></i> Subir imágenes<input type="file" accept="image/*" multiple hidden data-subir></label>`}
      ${imgs.length ? `<div class="row g-3">${imgs.map((i) => `<div class="col-6 col-md-3 col-xl-2"><div class="card h-100${logo === `img/${i.nombre}` ? ' border-primary' : ''}">
        <img src="${B}/sitios/${s.id}/img/${encodeURIComponent(i.nombre)}" class="card-img-top object-fit-contain bg-body-tertiary" style="height:110px" alt="${esc(i.nombre)}">
        <div class="card-body p-2 small"><div class="text-truncate" title="${esc(i.nombre)}">${esc(i.nombre)}</div><div class="text-body-secondary">${Math.round(i.bytes / 1024)} KB</div>
        ${RO ? '' : `<div class="d-flex gap-1 mt-1">${logo === `img/${i.nombre}` ? '<span class="badge text-bg-primary">Logo</span>' : `<button class="btn btn-sm btn-link p-0" data-logo="${esc(i.nombre)}">Usar como logo</button>`}
          ${ADMIN ? `<button class="btn btn-sm btn-link text-danger p-0 ms-auto" data-borrar="${esc(i.nombre)}" aria-label="Borrar"><i class="bi bi-trash"></i></button>` : ''}</div>`}
        </div></div></div>`).join('')}</div>` : '<p class="text-body-secondary">Aún no hay imágenes.</p>'}`;
    const inp = $('[data-subir]', el);
    if (inp) inp.onchange = async () => {
      for (const f of inp.files) {
        try { const { url, ext } = await reducir(f); await api(`${B}/sitios/${s.id}/imagenes/${nombreArchivo(f.name)}.${ext}`, { method: 'PUT', body: { dataUrl: url } }); }
        catch (x) { toast(x.message, false); }
      }
      toast('Imágenes subidas'); listo();
    };
    el.onclick = async (e) => {
      const l = e.target.closest('[data-logo]'), d = e.target.closest('[data-borrar]');
      try {
        if (l) { await api(`${B}/sitios/${s.id}/config`, { method: 'PUT', body: { logo: `img/${l.dataset.logo}` } }); toast('Logo listo'); listo(); }
        if (d && await confirm(`¿Borrar «${d.dataset.borrar}»?`)) { await api(`${B}/sitios/${s.id}/imagenes/${encodeURIComponent(d.dataset.borrar)}`, { method: 'DELETE' }); listo(); }
      } catch (x) { toast(x.message, false); }
    };
  }

  // 3. Colores y letra (con muestra en vivo)
  function panelLook(el, s, C, listo) {
    const d = s.diseno || {}, c = d.colores || {}, f = d.fuentes || {};
    const todas = Object.values(C.fuentes || {}).flat();
    el.innerHTML = `${ia('Colores y tipos de letra (de Google Fonts). La IA y el sitio los aplican en todo: títulos, botones, fondos. Puedes partir de una paleta y ajustar cada color.')}
      <div class="row g-3"><div class="col-lg-7"><div class="row g-3">
        ${campo('Paleta', `<select class="form-select" name="paleta">${C.paletas.map((p) => opt(p.id, `${p.nombre}${p.referencia ? ` · ${p.referencia}` : ''}`, d.paleta)).join('')}</select>`, 'col-12')}
        ${[['p', 'Principal'], ['s', 'Acento'], ['bg', 'Fondo'], ['ink', 'Texto']].map(([k, t]) => campo(t, `<input type="color" class="form-control form-control-color w-100" name="c_${k}" value="${esc(c[k] || '#000000')}">`, 'col-3')).join('')}
        ${campo('Par de fuentes', `<select class="form-select" name="par">${C.pares.map((p) => opt(p.id, `${p.nombre} — ${p.ambiente}`, d.par)).join('')}</select>`, 'col-12')}
        ${campo('Letra de títulos', `<input class="form-control" name="h" list="swFuentes" value="${esc(f.h || '')}">`)}
        ${campo('Letra de texto', `<input class="form-control" name="b" list="swFuentes" value="${esc(f.b || '')}">`)}
        <datalist id="swFuentes">${todas.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
      </div></div>
      <div class="col-lg-5"><div class="border rounded-3 p-4 h-100" data-muestra><div class="small text-uppercase fw-semibold mb-2" data-m-k>Muestra</div>
        <div class="fs-3 lh-sm mb-2" data-m-h>${esc(s.name)}</div><p class="mb-3" data-m-b>${esc(s.frase || 'Así se verá el texto del sitio.')}</p>
        <span class="btn" data-m-btn>Botón principal</span></div></div></div>${guardarBtn()}`;
    const pinta = () => {
      const v = leer(el), m = $('[data-muestra]', el); fuenteLink(v.h); fuenteLink(v.b);
      m.style.background = v.c_bg; m.style.color = v.c_ink;
      $('[data-m-h]', el).style.cssText = `font-family:'${v.h}';font-weight:700`; $('[data-m-b]', el).style.fontFamily = `'${v.b}'`;
      $('[data-m-k]', el).style.color = v.c_s; $('[data-m-btn]', el).style.cssText = `background:${v.c_p};color:#fff;font-family:'${v.b}'`;
    };
    el.oninput = (e) => {
      if (e.target.name === 'paleta') { const p = C.paletas.find((x) => x.id === e.target.value); if (p) { $('[name=c_p]', el).value = p.principal; $('[name=c_s]', el).value = p.acento; $('[name=c_bg]', el).value = p.fondo; } }
      if (e.target.name === 'par') { const p = C.pares.find((x) => x.id === e.target.value); if (p) { $('[name=h]', el).value = p.titulos; $('[name=b]', el).value = p.texto; } }
      pinta();
    };
    pinta();
    alGuardar(el, async () => {
      const v = leer(el);
      await api(`${B}/sitios/${s.id}/diseno`, { method: 'PUT', body: { paleta: v.paleta, colores: { p: v.c_p, s: v.c_s, bg: v.c_bg, ink: v.c_ink }, fuentes: { par: v.par, h: v.h, b: v.b } } });
      listo();
    });
  }

  // 4. Estilo, portada, animaciones y ajustes
  function panelEstilo(el, s, C, listo) {
    const d = s.diseno || {}, aj = d.ajustes || {}, an = new Set(d.animaciones || []);
    const desc = (lista, id) => esc(lista.find((x) => x.id === id)?.descripcion || '');
    const grupos = {}; for (const a of C.animaciones) (grupos[a.categoria] ||= []).push(a);
    const sel = (n, lista, v) => `<select class="form-select" name="${n}">${lista.map(([id, t]) => opt(id, t, v)).join('')}</select>`;
    el.innerHTML = `${ia('El estilo define la forma: bordes, espacios, tarjetas y la portada (cómo van la foto y el texto). Cambiar el estilo trae sus colores y letra; después los ajustas en «Colores y letra».')}
      <div class="row g-3">
        ${campo('Estilo', `<select class="form-select" name="estilo">${C.estilos.map((e) => opt(e.id, `${e.nombre}${e.referencia ? ` · ${e.referencia}` : ''}`, d.estilo)).join('')}</select>`, 'col-md-6', `<span data-d-estilo>${desc(C.estilos, d.estilo)}</span>`)}
        ${campo('Portada (foto + texto)', `<select class="form-select" name="portada">${C.portadas.map((p) => opt(p.id, p.nombre, d.portada)).join('')}</select>`, 'col-md-6', `<span data-d-portada>${desc(C.portadas, d.portada)}</span>`)}
        ${campo('Espacio', sel('dens', C.ajustes.densidad, aj.dens), 'col-md-4')}
        ${campo('Botones', sel('bot', C.ajustes.botones, aj.bot), 'col-md-4')}
        ${campo('Menú', sel('menu', C.ajustes.menu, aj.menu), 'col-md-4')}
        <div class="col-12"><label class="form-label small fw-semibold mb-1">Animaciones</label>
          <div class="accordion" id="swAnim">${Object.entries(grupos).map(([g, l], i) => `<div class="accordion-item"><h3 class="accordion-header"><button class="accordion-button collapsed py-2 small" type="button" data-bs-toggle="collapse" data-bs-target="#swA${i}">${esc(g)} <span class="badge text-bg-light ms-2" data-n="${i}">${l.filter((a) => an.has(a.id)).length || ''}</span></button></h3>
            <div id="swA${i}" class="accordion-collapse collapse" data-bs-parent="#swAnim"><div class="accordion-body row g-1 small">${l.map((a) => `<div class="col-md-6"><label class="form-check"><input class="form-check-input" type="checkbox" data-anim="${esc(a.id)}"${an.has(a.id) ? ' checked' : ''}> ${esc(a.nombre)} <span class="text-body-secondary">— ${esc(a.descripcion)}</span></label></div>`).join('')}</div></div></div>`).join('')}</div>
        </div>
      </div>${guardarBtn()}`;
    el.onchange = (e) => {
      if (e.target.name === 'estilo') $('[data-d-estilo]', el).textContent = C.estilos.find((x) => x.id === e.target.value)?.descripcion || '';
      if (e.target.name === 'portada') $('[data-d-portada]', el).textContent = C.portadas.find((x) => x.id === e.target.value)?.descripcion || '';
    };
    alGuardar(el, async () => {
      const v = leer(el), animaciones = $$('[data-anim]', el).filter((i) => i.checked).map((i) => i.dataset.anim);
      await api(`${B}/sitios/${s.id}/diseno`, { method: 'PUT', body: { ...(v.estilo !== d.estilo ? { estilo: v.estilo } : {}), portada: v.portada, animaciones, ajustes: { dens: v.dens, bot: v.bot, menu: v.menu } } });
      listo();
    });
  }

  // 5. Tono (cómo le habla a la persona) y secciones
  function panelVoz(el, s, C, listo) {
    const b = s.config?.brief || {}, sec = new Set(s.diseno?.secciones || []);
    el.innerHTML = `${ia('El tono es cómo le habla el sitio a quien lo visita. La IA escribe todos los textos con ese tono y arma la portada con las secciones que marques, en ese orden.')}
      <div class="row g-3">
        ${campo('Tono', `<select class="form-select" name="tono"><option value="">— Elegir —</option>${C.tonos.map(([v, t]) => opt(v, t, b.tono)).join('')}</select>`, 'col-md-4')}
        ${campo('Trato', `<select class="form-select" name="trato"><option value="">— Elegir —</option>${C.tratos.map(([v, t]) => opt(v, t, b.trato)).join('')}</select>`, 'col-md-4')}
        ${campo('Notas para la IA', `<input class="form-control" name="notas" maxlength="4000" value="${esc(b.notas || '')}" placeholder="Ej.: nada de tecnicismos, frases cortas">`, 'col-md-4')}
        <div class="col-12"><label class="form-label small fw-semibold mb-1">Secciones de la portada</label><div class="row g-1 small">
          ${C.secciones.map((x) => `<div class="col-md-4 col-xl-3"><label class="form-check"><input class="form-check-input" type="checkbox" data-sec="${esc(x.id)}"${sec.has(x.id) ? ' checked' : ''}> ${esc(x.nombre)}</label></div>`).join('')}
        </div></div>
      </div>${guardarBtn()}`;
    alGuardar(el, async () => {
      const v = leer(el), secciones = $$('[data-sec]', el).filter((i) => i.checked).map((i) => i.dataset.sec);
      if (!secciones.length) throw new Error('Marca al menos una sección');
      await api(`${B}/sitios/${s.id}/config`, { method: 'PUT', body: { brief: { ...(v.tono ? { tono: v.tono } : {}), ...(v.trato ? { trato: v.trato } : {}), notas: v.notas } } });
      await api(`${B}/sitios/${s.id}/diseno`, { method: 'PUT', body: { secciones } });
      listo();
    });
  }

  // 6. Ver y editar con un clic · mapa de calor
  // Textos editables de una página: [{ s: índice de sección, t: texto, p: "índice|ruta.en.datos" }]
  function textos(secciones) {
    const out = [];
    const anda = (v, ruta, i) => {
      if (typeof v === 'string') { if (v.trim() && !/^(https?:|img\/|bi-|mailto:|tel:|#|[a-z0-9-]+\.html$)/.test(v)) out.push({ s: i, t: v, p: `${i}|${ruta.join('.')}` }); }
      else if (Array.isArray(v)) v.forEach((x, j) => anda(x, [...ruta, j], i));
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!['href', 'imagen', 'foto', 'src', 'logo', 'video', 'embed', 'accion', 'icono'].includes(k)) anda(x, [...ruta, k], i);
    };
    secciones.forEach((sc, i) => anda(sc.datos || {}, [], i));
    return out;
  }
  function panelVer(el, s) {
    if (!s.paginas.length) {
      el.innerHTML = `${ia('Todavía no hay páginas. Cuando tengas los datos, el logo y el tono listos, toca «Que la IA lo arme»: la IA lee todo lo que dejaste aquí y escribe las páginas.')}
        <div class="card"><div class="card-body"><div class="small text-body-secondary mb-2">O pégale esto a Claude:</div><pre class="small bg-body-tertiary p-2 rounded mb-2" style="white-space:pre-wrap">${esc(pedidoIA(s))}</pre>
        <button class="btn btn-sm btn-outline-secondary" data-copiar><i class="bi bi-clipboard"></i> Copiar</button></div></div>`;
      $('[data-copiar]', el).onclick = async () => { try { await navigator.clipboard.writeText(pedidoIA(s)); toast('Copiado'); } catch (_) { toast('No se pudo copiar', false); } };
      return;
    }
    let pag = s.paginas.find((p) => p.slug === 'inicio') || s.paginas[0], modo = RO ? '' : 'editar', sel = null;
    el.innerHTML = `${ia('Es el borrador. En «Editar» toca cualquier texto para cambiarlo; en «Mapa de calor» ves dónde hacen clic los visitantes (solo cuando ya está publicado). Para cambios grandes, pídeselos a la IA.')}
      <div class="d-flex flex-wrap gap-2 align-items-center mb-2">
        <select class="form-select form-select-sm w-auto" data-pag>${s.paginas.map((p) => opt(p.slug, p.title || p.slug, pag.slug)).join('')}</select>
        <div class="btn-group btn-group-sm">${[['', 'Ver'], ...(RO ? [] : [['editar', 'Editar']]), ['calor', 'Mapa de calor']].map(([m, t]) => `<button class="btn btn-outline-primary${m === modo ? ' active' : ''}" data-modo="${m}">${t}</button>`).join('')}</div>
        <select class="form-select form-select-sm w-auto" data-equipo hidden><option value="d">Computador</option><option value="m">Celular</option></select>
        <button class="btn btn-sm btn-link ms-auto" data-nueva><i class="bi bi-box-arrow-up-right"></i> Abrir aparte</button>
      </div>
      <div class="card mb-2" data-edicion hidden><div class="card-body p-2 d-flex gap-2 align-items-start"><textarea class="form-control form-control-sm" rows="2" data-texto></textarea>
        <button class="btn btn-sm btn-primary" data-ok>Guardar</button><button class="btn btn-sm btn-outline-secondary" data-cancelar>Cancelar</button></div></div>
      <div class="position-relative border rounded overflow-hidden"><iframe title="Vista previa" class="w-100 d-block" style="height:70vh;border:0" data-frame></iframe><div class="position-absolute top-0 start-0 w-100" style="pointer-events:none" data-calor></div></div>`;
    const fr = $('[data-frame]', el), cap = $('[data-calor]', el), ed = $('[data-edicion]', el), ta = $('[data-texto]', el), eq = $('[data-equipo]', el);
    const url = () => `${B}/sitios/${s.id}/vista?pagina=${encodeURIComponent(pag.slug)}${modo ? `&modo=${modo}` : ''}`;
    const carga = () => { ed.hidden = true; cap.innerHTML = ''; eq.hidden = modo !== 'calor'; fr.style.height = '70vh'; fr.src = url(); };
    const calor = async () => {
      let r; try { r = await api(`${B}/sitios/${s.id}/calor?pagina=${encodeURIComponent(pag.slug === 'inicio' ? 'index.html' : `${pag.slug}.html`)}&equipo=${eq.value}`); } catch (x) { toast(x.message, false); return; }
      const max = Math.max(1, ...r.puntos.map((p) => p.n));
      cap.style.height = fr.style.height;
      cap.innerHTML = r.puntos.length ? r.puntos.map((p) => { const t = 24 + 40 * (p.n / max); return `<span class="position-absolute rounded-circle" style="left:calc(${p.x * 100}% - ${t / 2}px);top:${p.y - t / 2}px;width:${t}px;height:${t}px;background:radial-gradient(rgba(255,40,0,${0.35 + 0.5 * p.n / max}),transparent 70%)"></span>`; }).join('')
        : '<div class="position-absolute top-0 start-0 m-2 badge text-bg-light">Aún no hay clics registrados en esta página</div>';
    };
    const onMsg = (e) => {
      if (e.origin !== location.origin || e.source !== fr.contentWindow || !document.body.contains(fr)) return;
      const d = e.data || {};
      if (d.t === 'alto' && modo) fr.style.height = `${Math.max(400, d.h)}px`;
      if (d.t === 'listo') { if (modo === 'editar') fr.contentWindow.postMessage({ t: 'mapa', items: textos(pag.secciones) }, location.origin); if (modo === 'calor') calor(); }
      if (d.t === 'click' && modo === 'editar') {
        if (!d.ed && pag.secciones[d.sec]?.tipo === 'html' && !RO) { sel = `${d.sec}|html`; ta.value = pag.secciones[d.sec].datos.html || ''; ta.rows = 14; ta.classList.add('font-monospace'); ed.hidden = false; ta.focus(); fr.contentWindow.postMessage({ t: 'sel', sec: d.sec }, location.origin); return; }
        ta.rows = 2; ta.classList.remove('font-monospace');
        if (!d.ed) { toast('Para cambiar esa parte (fotos, enlaces, orden) pídeselo a la IA'); return; }
        sel = d.ed; const [i, ruta] = sel.split('|'); let v = pag.secciones[+i].datos; for (const k of ruta.split('.')) v = v?.[k];
        ta.value = v ?? ''; ed.hidden = false; ta.focus(); fr.contentWindow.postMessage({ t: 'sel', sec: +i, ed: sel }, location.origin);
      }
    };
    window.addEventListener('message', onMsg);
    el.onclick = async (e) => {
      const m = e.target.closest('[data-modo]');
      if (m) { modo = m.dataset.modo; $$('[data-modo]', el).forEach((b) => b.classList.toggle('active', b === m)); return carga(); }
      if (e.target.closest('[data-nueva]')) return window.open(`${B}/sitios/${s.id}/vista?pagina=${encodeURIComponent(pag.slug)}`, '_blank', 'noopener');
      if (e.target.closest('[data-cancelar]')) { ed.hidden = true; return; }
      if (e.target.closest('[data-ok]') && sel) {
        const [i, ruta] = sel.split('|'), secciones = structuredClone(pag.secciones), ks = ruta.split('.');
        let o = secciones[+i].datos; for (const k of ks.slice(0, -1)) o = o[k]; o[ks.at(-1)] = ruta === 'html' ? ta.value : ta.value.trim();
        try {
          await api(`${B}/sitios/${s.id}/paginas/${encodeURIComponent(pag.slug)}`, { method: 'PUT', body: { titulo: pag.title, secciones, seo_title: pag.seo_title || undefined, seo_desc: pag.seo_desc || undefined, orden: pag.orden } });
          pag.secciones = secciones; toast('Texto cambiado'); carga();
        } catch (x) { toast(x.message, false); }
      }
    };
    $('[data-pag]', el).onchange = (e) => { pag = s.paginas.find((p) => p.slug === e.target.value); carga(); };
    eq.onchange = calor;
    carga();
  }


  // Blog del sitio: una función más del sitio (como en WordPress). Se ve vivo en <sitio>/blog, sin volver a publicar.
  async function panelBlog(el, s, listo) {
    const b = s.config.blog || {}, a = b.autor || {};
    el.innerHTML = `${ia('El blog vive dentro del sitio: al activarlo sale «Blog» en el menú y cada entrada publicada aparece de una vez en <b>/blog</b> con el diseño del sitio (no hace falta volver a publicar el sitio). La IA puede escribir borradores (sitios.blog_guardar_entrada).')}
      <div class="card mb-3"><div class="card-body"><div class="row g-2 align-items-end">
        <div class="col-12"><div class="form-check form-switch"><input class="form-check-input" type="checkbox" id="bAct" name="activo"${b.activo ? ' checked' : ''}${RO ? ' disabled' : ''}><label class="form-check-label fw-semibold" for="bAct">Blog activo</label></div></div>
        ${campo('Nombre del blog', `<input class="form-control" name="titulo" value="${esc(b.titulo || '')}" placeholder="Blog de ${esc(s.name)}">`, 'col-md-4')}
        ${campo('Introducción', `<input class="form-control" name="intro" value="${esc(b.intro || '')}" placeholder="De qué escribimos">`, 'col-md-8')}
        ${campo('Autor por defecto', `<input class="form-control" name="autor_nombre" value="${esc(a.nombre || '')}">`, 'col-md-4')}
        ${campo('Foto del autor (https o /ruta)', `<input class="form-control" name="autor_foto" value="${esc(a.foto || '')}">`, 'col-md-4')}
        ${campo('Bio corta', `<input class="form-control" name="autor_bio" value="${esc(a.bio || '')}">`, 'col-md-4')}
      </div>${guardarBtn('Guardar blog')}</div></div>
      <div class="d-flex flex-wrap gap-2 align-items-center mb-2"><h3 class="h6 mb-0 me-auto">Entradas</h3>
        <select class="form-select form-select-sm w-auto" data-fest><option value="">Todas</option><option value="publicada">Publicadas</option><option value="programada">Programadas</option><option value="borrador">Borradores</option></select>
        <input class="form-control form-control-sm w-auto" type="search" placeholder="Buscar…" data-fq>
        ${RO ? '' : '<button class="btn btn-sm btn-primary" data-nueva-e><i class="bi bi-plus-lg"></i> Nueva entrada</button>'}</div>
      <div data-lista-e><p class="text-body-secondary">Cargando…</p></div>`;
    alGuardar(el, async () => { const v = leer(el); await api(`${B}/sitios/${s.id}/config`, { method: 'PUT', body: { blog: { ...b, activo: v.activo, titulo: v.titulo, intro: v.intro, autor: { nombre: v.autor_nombre, foto: v.autor_foto, bio: v.autor_bio } } } }); listo(); });
    const EST = { publicada: ['ok', 'Publicada'], programada: ['soon', 'Programada'], borrador: ['free', 'Borrador'] };
    const pintar = async () => {
      const box = $('[data-lista-e]', el), qs = new URLSearchParams({ estado: $('[data-fest]', el).value, q: $('[data-fq]', el).value.trim() });
      let rows; try { rows = (await api(`${B}/sitios/${s.id}/entradas?${qs}`)).rows; } catch (x) { box.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
      box.innerHTML = rows.length ? `<div class="table-responsive"><table class="table table-sm align-middle"><thead><tr><th></th><th>Título</th><th>Estado</th><th>Categoría</th><th>Fecha</th><th class="text-end">Lecturas</th></tr></thead><tbody>
        ${rows.map((p) => `<tr role="button" data-e="${p.id}"><td style="width:64px">${p.cover_url ? `<img src="${esc(p.cover_url)}" alt="" class="rounded" style="width:56px;height:36px;object-fit:cover">` : '<i class="bi bi-journal-text text-body-secondary fs-4"></i>'}</td>
          <td class="fw-semibold">${esc(p.title)}${p.featured ? ' <i class="bi bi-star-fill text-warning small"></i>' : ''}</td><td>${chip(...(EST[p.estado] || ['free', p.estado]))}</td><td class="small">${esc(p.category || '')}</td><td class="small">${fecha(p.published_at || p.updated_at)}</td><td class="text-end">${p.views}</td></tr>`).join('')}</tbody></table></div>`
        : `<div class="text-center text-body-secondary py-4"><i class="bi bi-journal-text fs-2"></i><p class="mb-0">${b.activo ? 'Aún no hay entradas.' : 'Activa el blog y escribe la primera entrada (o pídesela a la IA).'}</p></div>`;
    };
    el.onclick = (e) => { if (e.target.closest('[data-nueva-e]')) return editorEntrada(el, s, null, () => panelBlog(el, s, listo)); const r = e.target.closest('[data-e]'); if (r) editorEntrada(el, s, +r.dataset.e, () => panelBlog(el, s, listo)); };
    $('[data-fest]', el).onchange = pintar; let tq; $('[data-fq]', el).oninput = () => { clearTimeout(tq); tq = setTimeout(pintar, 300); };
    pintar();
  }

  // Portada de marca: en Diwilo Admin la misma de las entradas anteriores (/admin/cover.js); en las apps, una con los colores del sitio
  async function portadaMarca(s, p) {
    try { const m = await import('/admin/cover.js'); return await m.composeCover({ title: p.title, category: p.category || '', tags: p.tags || '' }); } catch (_) { /* no es el panel de Diwilo */ }
    const c = s.diseno?.colores || {}, cv = document.createElement('canvas'); cv.width = 1600; cv.height = 900; const g = cv.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 1600, 900); gr.addColorStop(0, c.p || '#1f2a44'); gr.addColorStop(1, c.s || '#4f7cff'); g.fillStyle = gr; g.fillRect(0, 0, 1600, 900);
    g.fillStyle = 'rgba(255,255,255,.9)'; g.font = `700 32px ${s.diseno?.fuentes?.b || 'sans-serif'}`; g.fillText((p.category || s.name).toUpperCase(), 110, 170);
    g.font = `800 84px ${s.diseno?.fuentes?.h || 'sans-serif'}`; const pal = String(p.title || '').split(/\s+/), lineas = []; let l = '';
    for (const w of pal) { if (g.measureText(`${l} ${w}`).width > 1380 && l) { lineas.push(l); l = w; } else l = l ? `${l} ${w}` : w; } if (l) lineas.push(l);
    lineas.slice(0, 5).forEach((t, i) => g.fillText(t, 110, 300 + i * 100)); g.font = `600 30px ${s.diseno?.fuentes?.b || 'sans-serif'}`; g.fillText(s.name, 110, 820);
    return cv.toDataURL('image/webp', 0.85);
  }

  async function editorEntrada(el, s, eid, volver) {
    let p = { title: '', slug: '', excerpt: '', content: '', category: '', tags: '', author: '', status: 'borrador', featured: 0, published_at: null, seo_title: '', seo_desc: '' }, cover;
    if (eid) try { p = await api(`${B}/sitios/${s.id}/entradas/${eid}`); } catch (x) { toast(x.message, false); return; }
    const local = (ms) => (ms ? new Date(ms - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');
    el.innerHTML = `<div class="d-flex flex-wrap gap-2 align-items-center mb-3"><button class="btn btn-sm btn-outline-secondary" data-volver-e><i class="bi bi-arrow-left"></i> Entradas</button>
        <h3 class="h6 mb-0 me-auto">${eid ? 'Editar entrada' : 'Nueva entrada'}</h3>
        ${eid ? '<button class="btn btn-sm btn-outline-primary" data-vista-e><i class="bi bi-eye"></i> Vista previa</button>' : ''}
        ${RO ? '' : '<button class="btn btn-sm btn-outline-primary" data-ia-e><i class="bi bi-stars"></i> Pedir a la IA</button>'}</div>
      <div class="row g-3">
        <div class="col-lg-8"><div class="row g-2">
          ${campo('Título', `<input class="form-control form-control-lg" name="title" value="${esc(p.title)}" required>`, 'col-12')}
          ${campo('Resumen', `<textarea class="form-control" name="excerpt" rows="2">${esc(p.excerpt || '')}</textarea>`, 'col-12', 'Sale en las tarjetas y en Google.')}
          <div class="col-12"><div class="d-flex align-items-center gap-2 mb-1"><label class="form-label small fw-semibold mb-0 me-auto">Contenido (Markdown: ## títulos, **negrita**, listas, [enlace](url), tablas)</label>
            ${RO ? '' : '<label class="btn btn-sm btn-outline-secondary mb-0"><i class="bi bi-image"></i> Insertar foto<input type="file" accept="image/*" hidden data-foto-e></label>'}</div>
            <textarea class="form-control font-monospace" name="content" rows="22">${esc(p.content || '')}</textarea></div>
        </div></div>
        <div class="col-lg-4"><div class="row g-2">
          ${campo('Estado', `<select class="form-select" name="status">${opt('borrador', 'Borrador', p.status)}${opt('publicada', 'Publicada', p.status)}</select>`, 'col-6')}
          ${campo('Fecha de publicación', `<input class="form-control" type="datetime-local" name="published_at" value="${local(p.published_at)}">`, 'col-6', 'Futura = programada')}
          <div class="col-12"><div class="form-check"><input class="form-check-input" type="checkbox" name="featured" id="eFeat"${p.featured ? ' checked' : ''}><label class="form-check-label" for="eFeat">Destacada (va primero en el blog)</label></div></div>
          ${campo('Categoría', `<input class="form-control" name="category" value="${esc(p.category || '')}">`, 'col-6')}
          ${campo('Etiquetas', `<input class="form-control" name="tags" value="${esc(p.tags || '')}" placeholder="a, b, c">`, 'col-6')}
          ${campo('Autor', `<input class="form-control" name="author" value="${esc(p.author || '')}" placeholder="${esc(s.config.blog?.autor?.nombre || '')}">`, 'col-6')}
          ${campo('Dirección', `<input class="form-control" name="slug" value="${esc(p.slug || '')}" placeholder="sale del título">`, 'col-6')}
          <div class="col-12"><label class="form-label small fw-semibold mb-1">Portada</label><div class="border rounded p-2 text-center" data-cov>${p.cover_url ? `<img src="${esc(p.cover_url)}" class="img-fluid rounded" alt="">` : '<span class="small text-body-secondary">Sin portada</span>'}</div>
            ${RO ? '' : `<div class="d-flex flex-wrap gap-1 mt-1"><label class="btn btn-sm btn-outline-secondary mb-0">Subir<input type="file" accept="image/*" hidden data-cov-f></label><button class="btn btn-sm btn-outline-secondary" data-cov-m>Portada de marca</button><button class="btn btn-sm btn-link text-danger" data-cov-x>Quitar</button></div>`}</div>
          ${campo('Título SEO', `<input class="form-control" name="seo_title" value="${esc(p.seo_title || '')}">`, 'col-12')}
          ${campo('Descripción SEO', `<textarea class="form-control" name="seo_desc" rows="2">${esc(p.seo_desc || '')}</textarea>`, 'col-12')}
        </div></div>
      </div>
      ${RO ? '' : `<div class="d-flex gap-2 mt-3"><button class="btn btn-primary" data-guardar-e><i class="bi bi-check2"></i> Guardar</button>${eid && ADMIN ? '<button class="btn btn-outline-danger ms-auto" data-borrar-e><i class="bi bi-trash"></i> Borrar</button>' : ''}</div>`}`;
    const verCov = (u) => { $('[data-cov]', el).innerHTML = u ? `<img src="${esc(u)}" class="img-fluid rounded" alt="">` : '<span class="small text-body-secondary">Sin portada</span>'; };
    const ta = $('[name=content]', el);
    el.onclick = async (e) => {
      try {
        if (e.target.closest('[data-volver-e]')) return volver();
        if (e.target.closest('[data-vista-e]')) return window.open(`${B}/sitios/${s.id}/entradas/${eid}/vista`, '_blank', 'noopener');
        if (e.target.closest('[data-ia-e]')) { const v = leer(el); const q = `En el blog del sitio «${s.name}» (id ${s.id}) ${eid ? `mejora la entrada id ${eid} «${v.title}»` : `escribe un borrador${v.title ? ` titulado «${v.title}»` : ''}`} con sitios.blog_guardar_entrada. Usa solo datos reales; déjala en borrador.`; if (window.DwIA?.ask) return window.DwIA.ask(q); await navigator.clipboard.writeText(q); return toast('Pedido copiado: pégalo en Claude'); }
        if (e.target.closest('[data-cov-m]')) { cover = await portadaMarca(s, leer(el)); verCov(cover); return toast('Portada lista: guarda para conservarla'); }
        if (e.target.closest('[data-cov-x]')) { cover = ''; verCov(''); return; }
        if (e.target.closest('[data-borrar-e]')) { if (!await confirm(`¿Borrar «${p.title}»? No se puede deshacer.`)) return; await api(`${B}/sitios/${s.id}/entradas/${eid}`, { method: 'DELETE' }); toast('Borrada'); return volver(); }
        const g = e.target.closest('[data-guardar-e]');
        if (g) {
          const v = leer(el); if (!v.title) return toast('Falta el título', false);
          g.disabled = true;
          const r = await api(`${B}/sitios/${s.id}/entradas`, { method: 'POST', body: { ...v, id: eid || undefined, content: ta.value, featured: v.featured, published_at: v.published_at ? Date.parse(v.published_at) : null, ...(cover !== undefined ? { cover } : {}) } });
          toast(r.estado === 'publicada' ? 'Publicada' : r.estado === 'programada' ? 'Programada' : 'Borrador guardado');
          return editorEntrada(el, s, r.id, volver);
        }
      } catch (x) { toast(x.message, false); $$('[data-guardar-e]', el).forEach((b) => { b.disabled = false; }); }
    };
    el.onchange = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      try {
        const { url } = await reducir(f);
        if (e.target.matches('[data-cov-f]')) { cover = url; verCov(url); }
        if (e.target.matches('[data-foto-e]')) { const r = await api(`${B}/sitios/${s.id}/blog/imagenes`, { method: 'POST', body: { data: url, entrada_id: eid || undefined } }); const pos = ta.selectionStart || ta.value.length; ta.setRangeText(`\n![${f.name.replace(/\.[a-z]+$/i, '')}](${r.url})\n`, pos, pos, 'end'); toast('Foto insertada'); }
      } catch (x) { toast(x.message, false); }
      e.target.value = '';
    };
  }

  // Dominio propio: se conecta con Cloudflare. Si el dominio está en la cuenta de Diwilo queda solo; si no, se muestran los registros DNS a poner.
  async function panelDominio(el, s) {
    el.innerHTML = '<p class="text-body-secondary">Cargando…</p>';
    let d; try { d = await api(`${B}/sitios/${s.id}/dominio`); } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    const EST = { activo: ['ok', 'Activo'], pendiente: ['soon', 'Pendiente'], sin_dominio: ['free', 'Sin dominio'] };
    const regs = (d.registros || []).map((r) => `<tr><td><code>${esc(r.tipo)}</code></td><td><code class="user-select-all">${esc(r.nombre)}</code></td><td><code class="user-select-all text-break">${esc(r.valor)}</code></td><td class="small text-body-secondary">${esc(r.nota || '')}</td></tr>`).join('');
    el.innerHTML = `${ia(`Pon el sitio en su propio dominio (miclub.org). Si el dominio está en Cloudflare de Diwilo, queda listo solo; si lo compraste en otro lado, aquí te decimos qué registro poner en tu DNS (un <b>CNAME</b> hacia <b>${esc(d.destino_cname)}</b>).${d.publicado ? '' : ' Recuerda publicar el sitio para que se vea.'}`)}
      <div class="card mb-3"><div class="card-body">
        <div class="d-flex flex-wrap gap-2 align-items-center mb-2"><b class="me-auto">${d.dominio ? esc(d.dominio) : 'Sin dominio'}</b>${chip(...(EST[d.estado] || ['free', d.estado]))}</div>
        ${d.nota ? `<p class="small text-body-secondary mb-2">${esc(d.nota)}</p>` : ''}
        ${d.errores?.length ? `<div class="alert alert-warning small py-2">${d.errores.map(esc).join('<br>')}</div>` : ''}
        ${regs ? `<div class="table-responsive"><table class="table table-sm"><thead><tr><th>Tipo</th><th>Nombre</th><th>Valor</th><th></th></tr></thead><tbody>${regs}</tbody></table></div>` : ''}
        ${ADMIN ? `<div class="row g-2 align-items-end mt-1">${campo('Dominio', `<input class="form-control" name="dominio" value="${esc(d.dominio || '')}" placeholder="miclub.org">`, 'col-md-6')}
          <div class="col-auto"><button class="btn btn-primary" data-conectar><i class="bi bi-link-45deg"></i> ${d.dominio ? 'Volver a conectar' : 'Conectar'}</button></div>
          ${d.dominio ? '<div class="col-auto"><button class="btn btn-outline-secondary" data-revisar><i class="bi bi-arrow-repeat"></i> Revisar</button></div><div class="col-auto"><button class="btn btn-outline-danger" data-quitar>Quitar</button></div>' : ''}</div>` : '<p class="small text-body-secondary mb-0">Solo el administrador cambia el dominio.</p>'}
        ${d.cloudflare ? '' : '<p class="small text-warning-emphasis mt-2 mb-0"><i class="bi bi-exclamation-triangle"></i> Cloudflare aún no está conectado en Diwilo: el dominio queda guardado y se activa cuando se conecte.</p>'}
      </div></div>
      <div data-cf></div>`;
    el.onclick = async (e) => {
      try {
        if (e.target.closest('[data-revisar]')) return panelDominio(el, s);
        if (e.target.closest('[data-conectar]')) { const v = $('[name=dominio]', el).value.trim(); if (!v) return toast('Escribe el dominio', false); await api(`${B}/sitios/${s.id}/dominio`, { method: 'PUT', body: { dominio: v } }); toast('Dominio guardado'); return panelDominio(el, s); }
        if (e.target.closest('[data-quitar]')) { if (!await confirm(`¿Quitar ${d.dominio} de este sitio? El sitio sigue en su dirección /s/${s.slug}/.`)) return; await api(`${B}/sitios/${s.id}/dominio`, { method: 'DELETE' }); toast('Dominio quitado'); return panelDominio(el, s); }
      } catch (x) { toast(x.message, false); }
    };
    if (ADMIN) panelCloudflare($('[data-cf]', el));   // solo responde en Diwilo Admin (403 en las apps: no se muestra)
  }

  // Solo Diwilo Admin: conexión con Cloudflare, destino de los dominios externos y DNS de los dominios de la cuenta
  async function panelCloudflare(box) {
    let k; try { k = await api(`${B}/cloudflare`); } catch (_) { box.innerHTML = ''; return; }
    if (!k.token) {
      box.innerHTML = `<div class="card border-warning"><div class="card-body small"><h3 class="h6"><i class="bi bi-cloud"></i> Conectar Cloudflare (una sola vez)</h3>
        <ol class="mb-0"><li>En Cloudflare → Mi perfil → API Tokens → <b>Create Token</b> → «Custom token» con: <i>Zone · Zone · Read</i>, <i>Zone · DNS · Edit</i>, <i>Zone · Workers Routes · Edit</i>, <i>Zone · SSL and Certificates · Edit</i> (todas las zonas) y <i>Account · Workers Scripts · Edit</i>.</li>
        <li>Guárdalo en Diwilo Modulos: <code class="user-select-all">npx wrangler secret put CF_API_TOKEN</code> (o pídeselo a Claude).</li>
        <li>Vuelve aquí y toca «Preparar dominios externos».</li></ol></div></div>`;
      return;
    }
    box.innerHTML = `<div class="card"><div class="card-body"><div class="d-flex flex-wrap gap-2 align-items-center mb-2"><h3 class="h6 mb-0 me-auto"><i class="bi bi-cloud-check"></i> Cloudflare ${k.listo ? 'conectado' : `(${esc(k.token_estado || '')})`}</h3>
        <span class="small text-body-secondary">Destino de dominios externos: <code>${esc(k.destino_cname)}</code> ${esc(k.destino?.status || '')}</span><button class="btn btn-sm btn-outline-secondary" data-prep>Preparar dominios externos</button></div>
      <div class="d-flex gap-2 align-items-center mb-2"><label class="small fw-semibold">DNS de</label><select class="form-select form-select-sm w-auto" data-zona><option value="">Elige un dominio…</option></select></div>
      <div data-dns></div></div></div>`;
    const zs = await api(`${B}/cloudflare/zonas`).then((r) => r.rows).catch((x) => { toast(x.message, false); return []; });
    $('[data-zona]', box).insertAdjacentHTML('beforeend', zs.map((z) => `<option value="${esc(z.id)}">${esc(z.nombre)} (${esc(z.estado)})</option>`).join(''));
    const dns = async () => {
      const z = $('[data-zona]', box).value, out = $('[data-dns]', box); if (!z) { out.innerHTML = ''; return; }
      let rows; try { rows = (await api(`${B}/cloudflare/zonas/${z}/dns`)).rows; } catch (x) { out.innerHTML = `<p class="text-danger small">${esc(x.message)}</p>`; return; }
      out.innerHTML = `<div class="table-responsive"><table class="table table-sm align-middle small"><thead><tr><th>Tipo</th><th>Nombre</th><th>Valor</th><th>Proxy</th><th></th></tr></thead><tbody>
        ${rows.map((r) => `<tr><td><code>${esc(r.tipo)}</code></td><td>${esc(r.nombre)}</td><td class="text-break">${esc(r.valor)}${r.prioridad != null ? ` <span class="text-body-secondary">(${r.prioridad})</span>` : ''}</td><td>${r.proxy ? '<i class="bi bi-cloud-fill text-warning"></i>' : ''}</td><td class="text-end"><button class="btn btn-sm btn-link text-danger p-0" data-del-r="${esc(r.id)}" data-n="${esc(`${r.tipo} ${r.nombre}`)}"><i class="bi bi-trash"></i></button></td></tr>`).join('')}
        <tr><td><select class="form-select form-select-sm" data-n-t>${['A', 'AAAA', 'CNAME', 'TXT', 'MX', 'CAA', 'SRV', 'NS'].map((t) => `<option>${t}</option>`).join('')}</select></td><td><input class="form-control form-control-sm" data-n-n placeholder="www"></td><td><input class="form-control form-control-sm" data-n-v placeholder="valor"></td>
          <td><input class="form-check-input" type="checkbox" data-n-p checked title="Proxy de Cloudflare"></td><td><button class="btn btn-sm btn-primary" data-add-r>Agregar</button></td></tr></tbody></table></div>`;
    };
    $('[data-zona]', box).onchange = dns;
    box.onclick = async (e) => {
      const z = $('[data-zona]', box).value;
      try {
        if (e.target.closest('[data-prep]')) { const r = await api(`${B}/cloudflare/preparar`, { method: 'POST', body: {} }); toast(`Listo: ${r.destino} (${r.fallback})`); return panelCloudflare(box); }
        if (e.target.closest('[data-add-r]')) { await api(`${B}/cloudflare/zonas/${z}/dns`, { method: 'POST', body: { tipo: $('[data-n-t]', box).value, nombre: $('[data-n-n]', box).value, valor: $('[data-n-v]', box).value, proxy: $('[data-n-p]', box).checked } }); toast('Registro creado'); return dns(); }
        const del = e.target.closest('[data-del-r]');
        if (del) { if (!await confirm(`¿Borrar el registro ${del.dataset.n}? Si lo usa un sitio o el correo, dejará de funcionar.`)) return; await api(`${B}/cloudflare/zonas/${z}/dns/${del.dataset.delR}`, { method: 'DELETE' }); toast('Registro borrado'); return dns(); }
      } catch (x) { toast(x.message, false); }
    };
  }

  // 7. Visitas (sin datos personales)
  async function panelVisitas(el, s) {
    el.innerHTML = '<p class="text-body-secondary">Cargando…</p>';
    let a; try { a = await api(`${B}/sitios/${s.id}/analitica?dias=30`); } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    const tarjeta = (t, v) => `<div class="col-6 col-md-3"><div class="card"><div class="card-body py-2"><div class="small text-body-secondary">${t}</div><div class="fs-4 fw-semibold">${v}</div></div></div></div>`;
    el.innerHTML = `${ia('Visitas de los últimos 30 días del sitio publicado, sin cookies ni datos personales. La IA puede leerlas (sitios.visitas) para sugerirte mejoras.')}
      <div class="row g-2 mb-3">${tarjeta('Vistas', a.vistas)}${tarjeta('Clics', a.clics)}${tarjeta('Desde celular', `${a.movil_pct}%`)}${tarjeta('Páginas con visitas', a.paginas.length)}</div>
      ${a.paginas.length ? `<div class="table-responsive"><table class="table table-sm align-middle"><thead><tr><th>Página</th><th class="text-end">Vistas</th><th class="text-end">Clics</th><th class="text-end">Bajan hasta</th></tr></thead><tbody>
        ${a.paginas.map((p) => `<tr><td>${esc(p.pagina)}</td><td class="text-end">${p.vistas}</td><td class="text-end">${p.clics}</td><td class="text-end">${p.hasta_donde_bajan_pct == null ? '—' : `${p.hasta_donde_bajan_pct}%`}</td></tr>`).join('')}</tbody></table></div>`
        : `<p class="text-body-secondary">${s.status === 'publicado' ? 'Aún no hay visitas.' : 'Las visitas se cuentan cuando el sitio está publicado.'}</p>`}`;
  }

  // 8. Publicar, versiones y borrar
  async function panelPublicar(el, s, listo) {
    let d; try { d = await api(`${B}/sitios/${s.id}/detalle`); } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    const tieneInicio = d.paginas.some((p) => p.slug === 'inicio');
    el.innerHTML = `${ia('Publicar guarda una versión fija de todas las páginas y la deja en línea en su dirección. Lo que cambies después queda en borrador hasta volver a publicar.')}
      <div class="card mb-3"><div class="card-body d-flex flex-wrap gap-3 align-items-center">
        <div class="me-auto"><div class="fw-semibold">/s/${esc(d.slug)}/ ${chip(...(ESTADO[d.status] || ['free', d.status]))}</div>
          <div class="small text-body-secondary">${d.paginas.length} ${d.paginas.length === 1 ? 'página' : 'páginas'}${tieneInicio ? '' : ' · falta la página «inicio»'}</div></div>
        ${ADMIN ? `${d.status === 'publicado' ? '<button class="btn btn-outline-secondary" data-pub="0">Despublicar</button>' : ''}
          <button class="btn btn-primary" data-pub="1" ${tieneInicio ? '' : 'disabled'}><i class="bi bi-globe"></i> ${d.status === 'publicado' ? 'Publicar cambios' : 'Publicar'}</button>` : '<span class="small text-body-secondary">Solo el administrador publica.</span>'}
      </div></div>
      <h3 class="h6">Versiones</h3>
      ${d.versiones.length ? `<ul class="list-group mb-3">${d.versiones.map((v) => `<li class="list-group-item small d-flex gap-2"><b>v${v.version}</b><span>${fecha(v.created_at)}</span><span class="text-body-secondary">${esc(v.nota || '')}</span></li>`).join('')}</ul>` : '<p class="small text-body-secondary">Aún no se ha publicado.</p>'}
      ${ADMIN ? '<button class="btn btn-sm btn-outline-danger" data-del><i class="bi bi-trash"></i> Borrar sitio</button>' : ''}`;
    el.onclick = async (e) => {
      const p = e.target.closest('[data-pub]');
      try {
        if (p) {
          const pub = p.dataset.pub === '1';
          if (!await confirm(pub ? `¿Publicar «${d.name}» en /s/${d.slug}/? Quedará visible para todos.` : `¿Quitar «${d.name}» de línea? No se borra nada.`)) return;
          await api(`${B}/sitios/${s.id}/${pub ? 'publicar' : 'despublicar'}`, { method: 'POST', body: {} }); toast(pub ? 'Publicado' : 'Pasó a borrador'); listo();
        } else if (e.target.closest('[data-del]')) {
          if (!await confirm(`¿Borrar «${d.name}» con todas sus páginas, fotos y versiones? No se puede deshacer.`)) return;
          await api(`${B}/sitios/${s.id}`, { method: 'DELETE' }); toast('Borrado'); lista();
        }
      } catch (x) { toast(x.message, false); }
    };
  }

  document.addEventListener('click', (e) => {
    if (!root.isConnected) return;
    if (e.target.closest('[data-nuevo]')) editor(null);
    const a = e.target.closest('[data-abrir]'); if (a) editor(+a.dataset.abrir);
  });
  lista();
});
