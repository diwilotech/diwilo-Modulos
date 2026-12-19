// Página del módulo Sitios web (Bootstrap simple). Aquí la persona RECOGE todo lo del sitio: datos y contenido real, logo y fotos,
// estilo, páginas, tono y secciones (los colores, las letras, el logo y el tono salen de Marca). La IA (Claude o el asistente de Diwilo, herramientas sitios.*) lee ese brief y escribe las páginas,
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

  // ───────── Inicio: un negocio = un sitio web (con su blog). Por ahora UN solo sitio: Diwilo abre diwilo.com ─────────
  // Blog y Medios son entradas propias del menú (módulos blog y medios) que usan esta misma pantalla: data-modulo del <main>.
  const MODO = document.querySelector('main[data-modulo]')?.dataset.modulo || 'sitios';
  const usa = (id) => (me.modules || []).some((m) => m.id === id);
  const EN_ADMIN = location.pathname.startsWith('/admin/m/'), DIWILO = EN_ADMIN && me.business?.id === 'diwilo', OTRO = EN_ADMIN && !DIWILO;
  const URL_MARCA = EN_ADMIN ? '/admin#marca' : '/staff/marca.html#marca', URL_SITIO = EN_ADMIN ? '/admin#sitios' : '/staff/sitios.html';
  const irMarca = (t = 'Cambiar en Marca') => `<a class="btn btn-sm btn-outline-primary" href="${URL_MARCA}" target="_top"><i class="bi bi-palette"></i> ${t}</a>`;
  const avisoOtro = () => (OTRO ? `<div class="alert alert-warning d-flex flex-wrap align-items-center gap-2 py-2"><i class="bi bi-building"></i><span class="me-auto">Estás viendo el sitio de <b>${esc(me.business.name || me.business.id)}</b> desde el panel de Diwilo.</span><a class="btn btn-sm btn-outline-secondary" href="/admin/m/sitios?org=diwilo">Volver a los sitios</a></div>` : '');
  let varios = false;
  // Pestañas en píldoras con ícono y palabra, iguales a las de Marca y los demás módulos
  function segBtn(el, items, onPick, initial) {
    if (!document.getElementById('dw-pill-css')) document.head.insertAdjacentHTML('beforeend', '<style id="dw-pill-css">.dw-segb.dw-pill{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px;padding:0 0 2px;list-style:none}.dw-segb.dw-pill .btn{flex:none;display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:999px;border:1px solid var(--bs-border-color);background:transparent;color:inherit;font-size:.9rem;font-weight:500;white-space:nowrap}.dw-segb.dw-pill .btn:hover{background:var(--bs-tertiary-bg)}.dw-segb.dw-pill .btn.active{background:var(--dw-p);border-color:var(--dw-p);color:#fff}@media(max-width:767.98px){.dw-segb.dw-pill{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.dw-segb.dw-pill::-webkit-scrollbar{display:none}}</style>');
    el.className = 'dw-segb dw-pill';
    el.innerHTML = items.map(([k, l, ic]) => `<button type="button" class="btn ${k === initial ? 'active' : ''}" data-k="${k}">${ic ? `<i class="bi ${ic}"></i>` : ''}${esc(l)}</button>`).join('');
    el.onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; el.querySelectorAll('.btn').forEach((x) => x.classList.toggle('active', x === b)); onPick(b.dataset.k); };
  }
  const restaurarInput = (t = 'Restaurar copia') => (ADMIN ? `<label class="btn btn-outline-secondary mb-0" title="Desde una copia (.zip) descargada antes"><i class="bi bi-upload"></i> ${t}<input type="file" accept=".zip,application/zip" hidden data-restaurar></label>` : '');
  const alRestaurar = (box, destino) => { const rz = $('[data-restaurar]', box); if (rz) rz.onchange = () => { const f = rz.files[0]; rz.value = ''; if (f) restaurarCopia(f, destino); }; };

  async function lista() {
    acciones.innerHTML = '';
    let rows; try { rows = (await api(`${B}/sitios?limit=200`)).rows; } catch (x) { root.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    varios = rows.length > 1;
    if (MODO !== 'sitios') return pantallaParte(rows);
    // Un negocio = un sitio: se abre de una vez (Diwilo abre diwilo.com)
    const suyo = rows.find((x) => x.slug === 'diwilo') || rows[0];
    if (suyo && (DIWILO || rows.length === 1)) return editor(suyo.id, pestanaInicial());
    if (!rows.length && !DIWILO) {
      root.innerHTML = `${avisoOtro()}<div class="text-center text-body-secondary py-5"><i class="bi bi-window-stack display-5"></i><h2 class="h5 mt-3">Crea el sitio web ${OTRO ? 'de este negocio' : 'de tu negocio'}</h2>
        <p class="mb-3">Llenas los datos y el contenido real, subes las fotos y la IA arma las páginas. El logo, los colores, la letra y el tono salen de <b>Marca</b>.<br>Cada negocio tiene un sitio, con su blog.</p>
        ${RO ? '' : `<div class="d-flex flex-wrap gap-2 justify-content-center"><button class="btn btn-primary" data-nuevo><i class="bi bi-plus-lg"></i> Crear el sitio web</button>${restaurarInput()}</div>`}</div>`;
      alRestaurar(root, null);
      return;
    }
    root.innerHTML = `${avisoOtro()}<h2 class="h6 mb-2">${DIWILO ? 'Sitio de Diwilo' : 'Sitios'}</h2><div class="row g-3">${rows.map((s) => { const c = s.diseno?.colores || {}; return `<div class="col-md-6 col-xl-4"><div class="card h-100"><div class="card-body d-flex flex-column gap-2">
      <div class="d-flex justify-content-between align-items-start gap-2"><h3 class="h6 mb-0">${esc(s.name)}</h3>${chip(...(ESTADO[s.status] || ['free', s.status]))}</div>
      <div class="small text-body-secondary">${esc(s.frase || '')}</div>
      <div class="d-flex align-items-center gap-1">${['p', 's', 'bg', 'ink'].map((k) => `<span class="d-inline-block rounded-circle border" style="width:16px;height:16px;background:${esc(c[k] || '#ccc')}"></span>`).join('')}
        <span class="small text-body-secondary ms-1">${esc(s.diseno?.fuentes?.h || '')}</span></div>
      <div class="small text-body-secondary">${s.paginas} ${s.paginas === 1 ? 'página' : 'páginas'} · ${s.dominio ? `<i class="bi bi-globe2"></i> ${esc(s.dominio)}` : `/s/${esc(s.slug)}/`}${s.version ? ` · v${s.version}` : ''}${s.config?.blog?.activo ? ' · <i class="bi bi-journal-text"></i> blog' : ''}</div>
      <div class="mt-auto pt-2"><button class="btn btn-sm btn-outline-primary" data-abrir="${s.id}"><i class="bi bi-pencil"></i> Abrir</button></div>
    </div></div></div>`; }).join('')}</div>`;
  }
  // Las entradas Blog y Medios del menú: la misma pantalla del sitio del negocio, solo esa parte
  async function pantallaParte(rows) {
    const mio = rows.find((x) => x.status === 'publicado') || rows[0];
    if (!mio) {
      root.innerHTML = `<div class="text-center text-body-secondary py-5"><i class="bi ${MODO === 'blog' ? 'bi-journal-text' : 'bi-images'} display-5"></i><h2 class="h5 mt-3">Primero crea el sitio web</h2>
        <p class="mb-3">${MODO === 'blog' ? 'El blog vive dentro del sitio web del negocio.' : 'Aquí aparecen las fotos del sitio web y de su blog.'}</p><a class="btn btn-primary" href="${URL_SITIO}" target="_top"><i class="bi bi-window-stack"></i> Ir a Sitio web</a></div>`;
      return;
    }
    let s; try { s = await api(`${B}/sitios/${mio.id}`); } catch (x) { root.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    const host = document.createElement('div'); root.replaceChildren(host);
    return MODO === 'blog' ? panelBlog(host, s, lista) : panelMedios(host, s, lista);
  }

  // ───────── Editor ─────────
  // En vivo y Ver y editar primero; luego «Contenido, estilo y SEO» (datos, páginas, portada y tono, estilo y Google en UNA pestaña con un solo Guardar),
  // avisos, tarjetas, medios, blog y publicar. Los colores y las letras salen de Marca → Colores y letras. Los idiomas van dentro de «Ver y editar».
  const PESTANAS = [['vivo', 'bi-broadcast', 'En vivo'], ['ver', 'bi-eye', 'Ver y editar'], ['contenido', 'bi-ui-checks-grid', 'Contenido, estilo y SEO'], ['avisos', 'bi-megaphone', 'Avisos y formulario'], ['uso', 'bi-shield-check', 'Uso de imagen'],
    ['tarjetas', 'bi-person-vcard', 'Tarjetas'], ['marca', 'bi-images', 'Medios'], ['blog', 'bi-journal-text', 'Blog'], ['publicar', 'bi-globe', 'Publicar y dominio']];
  // Enlaces viejos (#datos, #seo, #voz…) llevan a la pestaña donde quedó esa parte
  const ANTES = { datos: 'contenido', paginas: 'contenido', seo: 'contenido', look: 'contenido', estilo: 'contenido', voz: 'contenido', idiomas: 'ver', visitas: 'vivo', dominio: 'publicar', negocios: 'vivo' };
  // Blog y Medios salen de aquí cuando tienen su propia entrada en el menú; Tarjetas, si el negocio usa Marketing
  const pestanas = () => PESTANAS.filter(([k]) => !(k === 'blog' && usa('blog') && !OTRO) && !(k === 'marca' && usa('medios') && !OTRO) && !(k === 'tarjetas' && !usa('marketing')));
  const pestanaInicial = () => { const h = ANTES[location.hash.slice(1)] || location.hash.slice(1); return pestanas().some(([k]) => k === h) ? h : 'vivo'; };

  async function editor(id, pestana = 'contenido') {
    acciones.innerHTML = '';
    root.innerHTML = '<p class="text-body-secondary">Cargando…</p>';
    let s = null, C;
    try { C = await catalogo(); if (id) s = await api(`${B}/sitios/${id}`); } catch (x) { root.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    const nuevo = !s, items = nuevo ? [['contenido', 'Datos', 'bi-card-text']] : pestanas().map(([k, i, t]) => [k, t, i]);
    pestana = ANTES[pestana] || pestana;
    if (!items.some(([k]) => k === pestana)) pestana = nuevo ? 'contenido' : 'vivo';
    root.innerHTML = `${avisoOtro()}<div class="d-flex flex-wrap align-items-center gap-2 mb-3">
        ${varios || nuevo ? '<button class="btn btn-sm btn-outline-secondary" data-volver><i class="bi bi-arrow-left"></i> Volver</button>' : ''}
        <h2 class="h5 mb-0 me-auto">${nuevo ? 'Nuevo sitio web' : `${esc(s.name)} ${chip(...(ESTADO[s.status] || ['free', s.status]))}`}</h2>
        ${nuevo || RO ? '' : '<button class="btn btn-sm btn-primary" data-ia><i class="bi bi-stars"></i> Que la IA lo arme</button>'}
      </div>
      <div data-pills></div>
      <div data-panel></div>`;
    const panel = $('[data-panel]', root);
    const ir = (k) => { if (!nuevo && MODO === 'sitios') history.replaceState(null, '', `#${k}`); PANELES[k](panel, s, C); };
    segBtn($('[data-pills]', root), items, ir, pestana);
    root.onclick = (e) => {
      if (e.target.closest('[data-volver]')) return lista();
      if (e.target.closest('[data-ia]')) return pedirIA(s);
    };
    const recargar = async (k) => { s = await api(`${B}/sitios/${s.id}`); ir(k); };
    const PANELES = {
      vivo: (el) => panelVivo(el, s),
      ver: (el) => panelVer(el, s, () => recargar('ver')),
      tarjetas: (el) => panelTarjetas(el),
      uso: (el) => panelUso(el, s, () => recargar('uso')),
      avisos: (el) => panelAvisos(el, s, () => recargar('avisos')),
      contenido: (el) => (nuevo ? panelDatos(el, s, C, (nuevoId) => editor(nuevoId, 'contenido')) : panelContenido(el, s, C, () => recargar('contenido'))),
      marca: (el) => panelMedios(el, s, () => recargar('marca')),
      blog: (el) => panelBlog(el, s, () => recargar('blog')),
      publicar: (el) => partes(el, (b) => panelPublicar(b, s, () => recargar('publicar')), (b) => panelDominio(b, s)),
    };
    ir(pestana);
  }

  // Una pestaña con varias partes: cada parte en su caja (guarda y escucha clics por su cuenta)
  const partes = (el, ...fns) => { el.innerHTML = fns.map(() => '<div class="mb-4" data-parte></div>').join(''); $$('[data-parte]', el).forEach((box, i) => fns[i](box)); };
  const leer = (el) => Object.fromEntries($$('[name]', el).map((i) => [i.name, i.type === 'checkbox' ? i.checked : i.value.trim()]));
  const alGuardar = (el, fn) => { const b = $('[data-guardar]', el); if (b) b.onclick = async () => { b.disabled = true; try { await fn(); toast('Guardado'); } catch (x) { toast(x.message, false); } finally { b.disabled = false; } }; };

  // Crear el sitio: solo lo mínimo (lo demás se completa en «Contenido, estilo y SEO»)
  function panelDatos(el, s, C, listo) {
    const b = s?.config?.brief || {}, k = s?.config?.contacto || {};
    el.innerHTML = `<h3 class="h6"><i class="bi bi-card-text"></i> Datos</h3>${ia('Con esto la IA escribe los textos de cada página. El logo, los colores, las letras, el lema y la descripción del negocio salen de <b>Marca</b>; aquí va lo demás: servicios, historia, horarios y cómo contactarlos.')}
      <div class="row g-3">
        ${campo('Nombre del sitio *', `<input class="form-control" name="name" maxlength="120" value="${esc(s?.name || '')}" required>`)}
        ${campo('Dirección', `<div class="input-group"><span class="input-group-text">/s/</span><input class="form-control" name="slug" maxlength="40" value="${esc(s?.slug || '')}" placeholder="sale del nombre"></div>`)}
        ${campo('Contenido real', `<textarea class="form-control" name="contenido" rows="6" maxlength="4000" placeholder="Quiénes son, qué ofrecen, cifras, historia, equipo, precios…">${esc(b.contenido || '')}</textarea>`, 'col-12')}
        ${campo('Sitios de referencia o notas', `<textarea class="form-control" name="referencias" rows="2" maxlength="4000" placeholder="Enlaces que le gustan, qué evitar">${esc(b.referencias || '')}</textarea>`, 'col-12')}
        ${s?.marca?.contacto ? `<div class="col-md-9"><label class="form-label small fw-semibold mb-1">Contacto</label><div class="form-control-plaintext small py-1">${[k.telefono, k.whatsapp && `WhatsApp ${k.whatsapp}`, k.correo].filter(Boolean).map(esc).join(' · ') || '—'}
          <span class="text-body-secondary">· de tu tarjeta de presentación${usa('marketing') ? ' (pestaña Tarjetas)' : ''}</span></div></div>`
          : `${campo('Correo', `<input class="form-control" name="correo" type="email" value="${esc(k.correo || '')}">`, 'col-md-3')}
        ${campo('Teléfono', `<input class="form-control" name="telefono" value="${esc(k.telefono || '')}">`, 'col-md-3')}
        ${campo('WhatsApp', `<input class="form-control" name="whatsapp" value="${esc(k.whatsapp || '')}" placeholder="57300…">`, 'col-md-3')}`}
        ${campo('Dirección física', `<input class="form-control" name="direccion" value="${esc(k.direccion || '')}">`, 'col-md-3')}
      </div>${guardarBtn(s ? 'Guardar' : 'Crear y seguir')}`;
    alGuardar(el, async () => {
      const v = leer(el);
      if (!v.name) throw new Error('Falta el nombre del sitio');
      const config = { brief: { contenido: v.contenido, referencias: v.referencias }, contacto: s?.marca?.contacto ? { direccion: v.direccion } : { correo: v.correo, telefono: v.telefono, whatsapp: v.whatsapp, direccion: v.direccion } };
      if (!s) { const r = await api(`${B}/sitios`, { method: 'POST', body: { name: v.name, slug: v.slug || undefined, config } }); return listo(r.id); }
      await api(`${B}/sitios/${s.id}`, { method: 'PATCH', body: { name: v.name, ...(v.slug && v.slug !== s.slug ? { slug: v.slug } : {}) } });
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
  // Biblioteca de medios: fotos del sitio (img/…) y del blog, con su texto alternativo (se usa solo en el sitio) y dónde se usan
  async function panelMedios(el, s, listo) {
    let m; try { m = await api(`${B}/sitios/${s.id}/medios`); } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    const conMarca = !!s.diseno?.usa_marca, logo = conMarca ? '' : s.config?.logo || '', kb = (b) => `${Math.round((b || 0) / 1024)} KB`, usos = (u) => (u.length ? `<div class="text-body-secondary text-truncate" title="${esc(u.join(', '))}"><i class="bi bi-link-45deg"></i> ${esc(u.join(', '))}</div>` : '<div class="text-body-secondary">Sin usar</div>');
    el.innerHTML = `${ia('Todas las fotos del sitio en un solo lugar. Escribe a cada una una descripción corta (texto alternativo): la leen los lectores de pantalla y Google, y el sitio la usa sola. Se reducen solas si pesan mucho. Para usar una foto copia su ruta y pégala donde la necesites (o pídeselo a la IA).')}
      ${conMarca ? `<div class="alert alert-light border d-flex flex-wrap align-items-center gap-2 py-2"><i class="bi bi-patch-check"></i><span class="me-auto small">${s.marca?.logo ? 'El logo del sitio es el de <b>Marca</b> (el horizontal si lo subiste).' : 'El sitio usa el logo de <b>Marca</b>, pero aún no lo has subido.'}</span>${irMarca(s.marca?.logo ? 'Cambiar en Marca' : 'Subir en Marca')}</div>` : ''}
      <div class="d-flex flex-wrap gap-2 align-items-center mb-2"><h3 class="h6 mb-0 me-auto">Fotos del sitio <span class="text-body-secondary small fw-normal">${m.sitio.length} de ${m.limite_sitio}</span></h3>
        ${RO ? '' : '<label class="btn btn-sm btn-outline-primary mb-0"><i class="bi bi-upload"></i> Subir fotos<input type="file" accept="image/*" multiple hidden data-subir></label>'}</div>
      ${m.sitio.length ? `<div class="row g-3 mb-4">${m.sitio.map((i) => `<div class="col-6 col-md-4 col-xl-3"><div class="card h-100${logo === i.ruta ? ' border-primary' : ''}">
        <img src="${B}/sitios/${s.id}/img/${encodeURIComponent(i.nombre)}" class="card-img-top object-fit-contain bg-body-tertiary" style="height:120px" alt="${esc(i.alt || i.nombre)}" loading="lazy">
        <div class="card-body p-2 small d-flex flex-column gap-1"><div class="d-flex gap-1"><span class="text-truncate fw-semibold me-auto" title="${esc(i.nombre)}">${esc(i.nombre)}</span><span class="text-body-secondary">${kb(i.bytes)}</span></div>
          <input class="form-control form-control-sm" data-alt-s="${esc(i.nombre)}" value="${esc(i.alt || '')}" maxlength="200" placeholder="Describe la foto" aria-label="Texto alternativo"${RO ? ' disabled' : ''}>
          ${usos(i.usos)}
          ${RO ? '' : `<div class="d-flex gap-2 mt-auto">${conMarca ? '' : logo === i.ruta ? '<span class="badge text-bg-primary">Logo</span>' : `<button class="btn btn-sm btn-link p-0" data-logo="${esc(i.nombre)}">Usar como logo</button>`}
            <button class="btn btn-sm btn-link p-0" data-copiar="${esc(i.ruta)}" title="Copiar la ruta">Copiar ruta</button>
            ${ADMIN ? `<button class="btn btn-sm btn-link text-danger p-0 ms-auto" data-borrar="${esc(i.nombre)}" data-usos="${i.usos.length}" aria-label="Borrar"><i class="bi bi-trash"></i></button>` : ''}</div>`}
        </div></div></div>`).join('')}</div>` : '<p class="text-body-secondary mb-4">Aún no hay fotos. Sube el logo y fotos reales (portada, equipo, lugar, eventos).</p>'}
      <h3 class="h6">Fotos del blog <span class="text-body-secondary small fw-normal">${m.blog.length}</span></h3>
      ${m.blog.length ? `<div class="row g-3">${m.blog.map((i) => `<div class="col-6 col-md-4 col-xl-3"><div class="card h-100">
        <img src="${B}/sitios/${s.id}/blog/img/${i.id}" class="card-img-top object-fit-cover" style="height:120px" alt="${esc(i.alt || '')}" loading="lazy">
        <div class="card-body p-2 small d-flex flex-column gap-1"><div class="d-flex gap-1"><span class="text-truncate fw-semibold me-auto">${esc(i.nombre || `Foto ${i.id}`)}</span><span class="text-body-secondary">${kb(i.bytes * 0.75)}</span></div>
          <input class="form-control form-control-sm" data-alt-b="${i.id}" value="${esc(i.alt || '')}" maxlength="200" placeholder="Describe la foto" aria-label="Texto alternativo"${RO ? ' disabled' : ''}>
          ${usos(i.usos)}
          ${RO ? '' : `<div class="d-flex gap-2 mt-auto"><button class="btn btn-sm btn-link p-0" data-copiar="![${esc(i.alt || i.nombre || 'foto')}](${esc(i.ruta)})" title="Copiar para pegar en una entrada">Copiar para el blog</button>
            ${ADMIN ? `<button class="btn btn-sm btn-link text-danger p-0 ms-auto" data-borrar-b="${i.id}" data-usos="${i.usos.length}" aria-label="Borrar"><i class="bi bi-trash"></i></button>` : ''}</div>`}
        </div></div></div>`).join('')}</div>` : '<p class="small text-body-secondary">Las fotos que insertes en las entradas del blog aparecen aquí.</p>'}`;
    const inp = $('[data-subir]', el);
    if (inp) inp.onchange = async () => {
      for (const f of inp.files) {
        try { const { url, ext } = await reducir(f); await api(`${B}/sitios/${s.id}/imagenes/${nombreArchivo(f.name)}.${ext}`, { method: 'PUT', body: { dataUrl: url } }); }
        catch (x) { toast(x.message, false); }
      }
      toast('Fotos subidas'); listo();
    };
    el.onchange = async (e) => {
      const a = e.target.closest('[data-alt-s],[data-alt-b]'); if (!a) return;
      try { await api(`${B}/sitios/${s.id}/medios/${a.dataset.altS ? 'sitio' : 'blog'}/${encodeURIComponent(a.dataset.altS || a.dataset.altB)}`, { method: 'PUT', body: { alt: a.value.trim() } }); toast('Descripción guardada'); } catch (x) { toast(x.message, false); }
    };
    el.onclick = async (e) => {
      const l = e.target.closest('[data-logo]'), d = e.target.closest('[data-borrar]'), db = e.target.closest('[data-borrar-b]'), cp = e.target.closest('[data-copiar]');
      try {
        if (cp) { await navigator.clipboard.writeText(cp.dataset.copiar); toast('Copiado'); }
        if (l) { await api(`${B}/sitios/${s.id}/config`, { method: 'PUT', body: { logo: `img/${l.dataset.logo}` } }); toast('Logo listo'); listo(); }
        const aviso = (x) => (+x.dataset.usos ? ' Se está usando: donde aparece quedará sin foto.' : '');
        if (d && await confirm(`¿Borrar «${d.dataset.borrar}»?${aviso(d)}`)) { await api(`${B}/sitios/${s.id}/imagenes/${encodeURIComponent(d.dataset.borrar)}`, { method: 'DELETE' }); listo(); }
        if (db && await confirm(`¿Borrar esta foto del blog?${aviso(db)}`)) { await api(`${B}/sitios/${s.id}/blog/imagenes/${db.dataset.borrarB}`, { method: 'DELETE' }); listo(); }
      } catch (x) { toast(x.message, false); }
    };
  }

  // Google y redes (SEO): tipos de organización e imágenes del sitio para elegir
  const TIPOS_ORG = [['Organization', 'Empresa u organización'], ['LocalBusiness', 'Negocio local'], ['NGO', 'Fundación u ONG'], ['EducationalOrganization', 'Educación'], ['ProfessionalService', 'Servicios profesionales'],
    ['Restaurant', 'Restaurante'], ['Store', 'Tienda'], ['MedicalBusiness', 'Salud'], ['SportsClub', 'Club deportivo'], ['LodgingBusiness', 'Hospedaje']];
  const filaRed = (r = {}) => `<div class="row g-2 mb-2" data-fila><div class="col-md-5"><input class="form-control form-control-sm" data-de value="${esc(r.de || '')}" placeholder="/direccion-vieja"></div>
    <div class="col-md-5"><input class="form-control form-control-sm" data-a value="${esc(r.a || '')}" placeholder="/nueva.html o https://…"></div>
    <div class="col-8 col-md-1"><select class="form-select form-select-sm" data-tipo>${opt('301', '301', String(r.tipo || 301))}${opt('302', '302', String(r.tipo || 301))}</select></div>
    <div class="col-4 col-md-1">${RO ? '' : '<button class="btn btn-sm btn-link text-danger" data-quitar-red aria-label="Quitar"><i class="bi bi-trash"></i></button>'}</div></div>`;
  async function imagenesOpc(s) { try { return (await api(`${B}/sitios/${s.id}/imagenes`)).rows; } catch (_) { return []; } }
  const opcImg = (imgs, v) => `<option value="">— Ninguna —</option>${imgs.map((i) => opt(`img/${i.nombre}`, i.nombre, v)).join('')}${v && !v.startsWith('img/') ? opt(v, v, v) : ''}`;
  // Uso de imagen: el pie de todas las páginas y los textos de Política de privacidad y Términos de uso (/privacidad y /terminos)
  async function panelUso(el, s, listo) {
    let L; try { L = await api(`${B}/sitios/${s.id}/legal`); } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    const ver = (k) => (L[k].enlace && /^(https?:|\/)/.test(L[k].enlace) ? (L[k].enlace[0] === '/' && s.dominio ? `https://${s.dominio}${L[k].enlace}` : L[k].enlace) : `${B}/sitios/${s.id}/vista?pagina=${k}`);
    const caja = (k) => { const l = L[k]; return `<div class="col-lg-6"><div class="card h-100"><div class="card-body d-flex flex-column gap-2">
        <div class="d-flex flex-wrap align-items-center gap-2"><h3 class="h6 mb-0 me-auto">${esc(l.titulo)}</h3><a class="btn btn-sm btn-outline-secondary" href="${esc(ver(k))}" target="_blank" rel="noopener"><i class="bi bi-eye"></i> Ver página</a></div>
        ${l.pagina ? `<div class="alert alert-warning small py-2 mb-0">Este sitio ya tiene su propia página «${k}»: se muestra esa y no este texto.</div>` : l.enlace ? '<div class="alert alert-info small py-2 mb-0">Hoy se muestra la página del enlace de abajo. Borra el enlace para usar este texto.</div>' : ''}
        <textarea class="form-control" rows="20" maxlength="30000" data-legal="${k}" aria-label="Texto de ${esc(l.titulo)}"${RO ? ' disabled' : ''}>${esc(l.texto)}</textarea>
        <div class="form-text mt-0">Empieza un renglón con ## para un título, con - para una lista, y pon **doble asterisco** para negrita.${RO ? '' : ' <button type="button" class="btn btn-link btn-sm p-0 align-baseline" data-base="' + k + '">Volver al texto base</button>'}</div>
        <div><label class="form-label small mb-1" for="uso_${k}">Enlace propio (opcional)</label><input class="form-control form-control-sm" id="uso_${k}" data-enlace="${k}" maxlength="300" value="${esc(l.enlace)}" placeholder="https://…"${RO ? ' disabled' : ''}></div></div></div></div>`; };
    el.innerHTML = `${ia('Todas las páginas llevan al final el copyright, la frase de Diwilo y estos dos enlaces. Los textos base son una guía: revísalos y ajústalos a tu negocio. Al guardar, el cambio sale de una vez.')}
      <div class="border rounded-3 px-3 py-2 mb-3 d-grid align-items-center gap-2 text-center small" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))"><span>Copyright © ${new Date().getFullYear()} ${esc(s.name)}</span><span>Diseñado y automatizado por DIWILO IA Automation. Engineering the future.</span><span style="font-size:.7rem;line-height:1.4">Política de privacidad<br>Términos de uso</span></div>
      <div class="row g-3">${caja('privacidad')}${caja('terminos')}</div>${guardarBtn('Guardar textos')}`;
    el.onclick = (e) => { const b = e.target.closest('[data-base]'); if (b) $(`[data-legal="${b.dataset.base}"]`, el).value = L[b.dataset.base].base; };
    alGuardar(el, async () => {
      const texto = (k) => { const v = $(`[data-legal="${k}"]`, el).value.trim(); return { texto: v === L[k].base.trim() ? '' : v }; }, url = (k) => $(`[data-enlace="${k}"]`, el).value.trim();
      const legal = Object.fromEntries(['privacidad', 'terminos'].filter((k) => $(`[data-legal="${k}"]`, el).value.trim() !== L[k].texto.trim()).map((k) => [k, texto(k)]));   // solo lo que cambió
      await api(`${B}/sitios/${s.id}/config`, { method: 'PUT', body: { ...(Object.keys(legal).length ? { legal } : {}), politica_url: url('privacidad'), terminos_url: url('terminos') } });
      listo();
    });
  }
  // Avisos (barra, ventana emergente, WhatsApp, cookies) y formulario de contacto con sus mensajes
  async function panelAvisos(el, s, listo) {
    const a = s.config.avisos || {}, b = a.barra || {}, e = a.emergente || {}, w = a.whatsapp || {}, k = a.cookies || {}, ch = a.chat || {}, f = s.config.formulario || {}, imgs = await imagenesOpc(s);
    const marco = !!s.config.marco?.head, fl = a.flotantes || {}, ib = a.idiomas_boton || {}, flv = (t) => (fl.items || []).find((i) => i.tipo === t) || {};
    const DW = marco && DIWILO && s.slug === 'diwilo';   // diwilo.com trae sus dos botones (WhatsApp y chat de IA) en su propio código
    const DW_MSG = 'Hola Diwilo, vengo del chat de diwilo.com. Quiero información sobre sus servicios.';
    const FLOT = [['whatsapp', 'WhatsApp', '573001234567'], ['maps', 'Google Maps', 'https://maps.app.goo.gl/…'], ['waze', 'Waze', 'https://waze.com/ul/…'], ['instagram', 'Instagram', 'https://instagram.com/…'],
      ['facebook', 'Facebook', 'https://facebook.com/…'], ['tiktok', 'TikTok', 'https://tiktok.com/@…'], ['youtube', 'YouTube', 'https://youtube.com/@…'], ['telefono', 'Llamar', '+57 300 123 4567'], ['correo', 'Correo', 'hola@negocio.com'], ['enlace', 'Otro enlace', 'https://…']];
    // Lista de flotantes; el «Botón de WhatsApp» de antes entra aquí como un botón más
    const flItems = fl.items?.length ? fl.items : w.activo || w.numero ? [{ tipo: 'whatsapp', valor: w.numero || s.config.contacto?.whatsapp || '', mensaje: w.mensaje || '' }] : [];
    const flFila = (i = {}) => { const t = i.tipo || 'whatsapp', ph = (FLOT.find((f) => f[0] === t) || FLOT[0])[2], dis = RO ? ' disabled' : '';
      return `<div class="border rounded p-2" data-fl-fila><div class="row g-1 align-items-center"><div class="col-sm-4"><select class="form-select form-select-sm" data-k="tipo"${dis}>${FLOT.map(([v, n]) => opt(v, n, t)).join('')}</select></div>
        <div class="col-sm-5"><input class="form-control form-control-sm" data-k="valor" value="${esc(i.valor || '')}" placeholder="${esc(ph)}"${dis}></div>
        <div class="col-sm-3 d-flex gap-1 justify-content-end">${RO ? '' : '<button type="button" class="btn btn-sm btn-light" data-fl="sube" title="Subir"><i class="bi bi-arrow-up"></i></button><button type="button" class="btn btn-sm btn-light" data-fl="baja" title="Bajar"><i class="bi bi-arrow-down"></i></button><button type="button" class="btn btn-sm btn-light text-danger" data-fl="quita" title="Quitar"><i class="bi bi-trash"></i></button>'}</div>
        <div class="col-sm-4"><input class="form-control form-control-sm" data-k="texto" maxlength="40" value="${esc(i.texto || '')}" placeholder="Texto (opcional)"${dis}></div>
        <div class="col-sm-8"${t === 'whatsapp' ? '' : ' hidden'} data-fl-msg><input class="form-control form-control-sm" data-k="mensaje" maxlength="300" value="${esc(i.mensaje || '')}" placeholder="Mensaje que llega escrito"${dis}></div></div></div>`; };
    // Chats del módulo IA (el asistente que va en el sitio); solo desde la app del negocio, que conoce su dirección pública
    const chats = marco || EN_ADMIN ? [] : await api('/api/ai/chats?limit=50').then((r) => r.rows || []).catch(() => []);
    const sw = (n, t, on) => `<div class="form-check form-switch mb-2"><input class="form-check-input" type="checkbox" id="av_${n}" name="${n}"${on ? ' checked' : ''}${RO ? ' disabled' : ''}><label class="form-check-label fw-semibold" for="av_${n}">${t}</label></div>`;
    const tarjeta = (titulo, ico, html) => `<div class="col-lg-6"><div class="card h-100"><div class="card-body"><h3 class="h6"><i class="bi ${ico}"></i> ${titulo}</h3>${html}</div></div></div>`;
    el.innerHTML = `${ia('Lo que se ve encima del sitio: barra, ventana, WhatsApp, asistente de IA y cookies (activo en todos). Se ve al volver a publicar (en el blog, de una vez).')}
      <div class="row g-3" data-form-av>
        ${tarjeta('Barra de aviso arriba', 'bi-layout-text-window', `${sw('b_activo', 'Mostrar', b.activo)}<div class="row g-2">${campo('Texto', `<input class="form-control" name="b_texto" maxlength="200" value="${esc(b.texto || '')}" placeholder="Inscripciones abiertas hasta el 30 de enero">`, 'col-12')}
          ${campo('Enlace', `<input class="form-control" name="b_enlace" value="${esc(b.enlace || '')}" placeholder="contacto.html o https://…">`)}${campo('Texto del enlace', `<input class="form-control" name="b_enlace_texto" maxlength="40" value="${esc(b.enlace_texto || '')}" placeholder="Ver más">`)}</div>`)}
        ${tarjeta('Ventana emergente', 'bi-window-stack', `${sw('e_activo', 'Mostrar', e.activo)}<div class="row g-2">${campo('Título', `<input class="form-control" name="e_titulo" maxlength="100" value="${esc(e.titulo || '')}">`)}${campo('Foto', `<select class="form-select" name="e_imagen">${opcImg(imgs, e.imagen || '')}</select>`)}
          ${campo('Texto', `<textarea class="form-control" name="e_texto" rows="2" maxlength="400">${esc(e.texto || '')}</textarea>`, 'col-12')}
          ${campo('Botón', `<input class="form-control" name="e_boton_texto" maxlength="40" value="${esc(e.boton_texto || '')}" placeholder="Inscribirme">`)}${campo('Enlace del botón', `<input class="form-control" name="e_boton_href" value="${esc(e.boton_href || '')}">`)}
          ${campo('Aparece después de', `<div class="input-group"><input class="form-control" type="number" min="0" max="120" name="e_retraso" value="${esc(e.retraso ?? 3)}"><span class="input-group-text">segundos</span></div>`, 'col-md-4')}
          ${campo('Cada cuánto', `<select class="form-select" name="e_frecuencia">${[['sesion', 'Una vez por visita'], ['dia', 'Una vez al día'], ['semana', 'Una vez a la semana'], ['una', 'Solo la primera vez'], ['siempre', 'Siempre']].map(([v, t]) => opt(v, t, e.frecuencia || 'dia')).join('')}</select>`, 'col-md-4')}
          ${campo('Dónde', `<select class="form-select" name="e_paginas">${opt('todas', 'Todas las páginas', e.paginas || 'todas')}${opt('inicio', 'Solo el inicio', e.paginas || 'todas')}</select>`, 'col-md-4')}</div>`)}
        ${DW ? tarjeta('Botones flotantes', 'bi-three-dots-vertical', `<p class="small text-body-secondary">Los dos botones que se ven abajo en todas las páginas de diwilo.com.</p>
          ${sw('w_activo', 'Chat de WhatsApp', a.whatsapp ? w.activo : true)}<div class="row g-2 mb-3">${campo('Número', `<input class="form-control" name="w_numero" maxlength="16" value="${esc(w.numero || '573207445260')}"${RO ? ' disabled' : ''}>`, 'col-md-4')}
          ${campo('Mensaje que llega escrito', `<textarea class="form-control" name="w_mensaje" rows="2" maxlength="300"${RO ? ' disabled' : ''}>${esc(w.mensaje || DW_MSG)}</textarea>`, 'col-md-8', 'Con este número y este mensaje, si la persona ya habló con la IA llega el resumen de la conversación. Si los cambias, llega siempre tu mensaje.')}</div>
          ${sw('c_propio', 'Chat de IA', a.chat ? ch.activo : true)}<p class="small text-body-secondary mb-1">Botón «Pregúntale a la IA». Saluda con:</p><blockquote class="small border-start ps-2 mb-2">¡Hola! Soy el asistente de Diwilo. Te cuento sobre automatización, datos y agentes de IA, o te ayudo a agendar un diagnóstico sin costo. ¿En qué te ayudo?</blockquote>
          <p class="small text-body-secondary mb-0">Ofrece: ¿Qué servicios ofrecen? · ¿Cuánto cuesta? · Quiero automatizar un proceso · Agendar diagnóstico. Las conversaciones llegan a <b>Mensajes</b>.</p>`)
        : marco ? ''
        : tarjeta('Asistente de IA', 'bi-robot', EN_ADMIN ? '<p class="small text-body-secondary mb-0">Se elige desde la app del negocio (Sitio web → Avisos y formulario).</p>'
          : chats.length ? `${sw('c_activo', 'Mostrar la burbuja del chat', ch.activo)}${campo('Chat', `<select class="form-select" name="c_slug">${chats.map((x) => opt(x.slug, x.nombre || x.slug, ch.slug || chats[0].slug)).join('')}</select>`, 'col-12', 'Responde con el tono de tu marca; las conversaciones quedan en IA y en Mensajes.')}`
          : '<p class="small text-body-secondary mb-0">Crea un chat en <b>IA → Chats</b> y aquí lo pones en el sitio con un clic.</p>')}
        ${DW ? '' : tarjeta('Botones flotantes', 'bi-three-dots-vertical', `${sw('fl_activo', 'Mostrar los botones flotantes', fl.activo || (!a.flotantes && w.activo))}<p class="small text-body-secondary">Se ven en todas las páginas, en este orden. También puedes pedirle a la IA que los cree y los ordene.</p>
          <div data-fl-lista class="vstack gap-2 mb-2">${flItems.map(flFila).join('')}</div>
          <div class="d-flex flex-wrap gap-2 align-items-center">${RO ? '' : '<button type="button" class="btn btn-sm btn-outline-primary" data-fl-add><i class="bi bi-plus-lg"></i> Agregar botón</button>'}
          <select class="form-select form-select-sm w-auto ms-auto" name="fl_lado" aria-label="Lado">${opt('derecha', 'A la derecha', fl.lado || 'derecha')}${opt('izquierda', 'A la izquierda', fl.lado || 'derecha')}</select></div>`)}
        ${tarjeta('Botón de idiomas', 'bi-translate', `${sw('ib_activo', 'Botón flotante para traducir el sitio (Google)', ib.activo)}<div class="row g-2">${campo('Idiomas', `<input class="form-control form-control-sm" name="ib_idiomas" value="${esc((ib.idiomas || ['en', 'fr', 'de', 'it', 'pt']).join(', '))}">`, 'col-12', 'Códigos separados por coma: en, fr, de, it, pt, ru, ar, zh-CN…')}
          ${[['ib_fondo', 'Fondo', ib.fondo], ['ib_texto', 'Letra', ib.texto], ['ib_resalte', 'Al pasar', ib.resalte]].map(([n, t, v]) => campo(t, `<div class="input-group input-group-sm"><span class="input-group-text p-1"><input type="checkbox" class="form-check-input m-0" name="${n}_on"${v ? ' checked' : ''} title="Usar este color"></span><input type="color" class="form-control form-control-color" name="${n}" value="${esc(v || '#1f2441')}"></div>`, 'col-4')).join('')}</div><p class="small text-body-secondary mb-0">Traduce del todo cuando el sitio está en su dominio propio.</p>`)}
        ${tarjeta('Aviso de cookies', 'bi-cookie', `${sw('k_activo', 'Mostrar (recomendado)', k.activo !== false)}${campo('Texto', `<textarea class="form-control" name="k_texto" rows="2" maxlength="400" placeholder="Usamos solo lo necesario para que el sitio funcione y para contar visitas sin datos personales. Al seguir navegando lo aceptas.">${esc(k.texto || '')}</textarea>`, 'col-12', 'Lleva el enlace a tu política de privacidad.')}`)}
        ${tarjeta('Formulario de contacto', 'bi-envelope-paper', `${sw('f_activo', 'Formulario en la sección «Contacto»', f.activo !== false)}<p class="small text-body-secondary">Lo que escriban llega abajo y a <b>Marketing</b> como lead (si el negocio usa Marketing), con la etiqueta que pongas.</p>
          <div class="row g-2">${campo('Mensaje de gracias', `<input class="form-control" name="f_gracias" maxlength="300" value="${esc(f.gracias || '')}" placeholder="¡Gracias! Recibimos tu mensaje y te responderemos pronto.">`, 'col-md-8')}${campo('Etiqueta en Marketing', `<input class="form-control" name="f_etiqueta" maxlength="40" value="${esc(f.etiqueta || '')}" placeholder="sitio-web">`, 'col-md-4')}</div>`)}
      </div>${guardarBtn('Guardar avisos y formulario')}
      <div class="card mt-3"><div class="card-body py-2" data-msgs><p class="small text-body-secondary mb-0">Cargando…</p></div></div>`;
    const flLista = $('[data-fl-lista]', el) || document.createElement('div');
    $('[data-fl-add]', el)?.addEventListener('click', () => flLista.insertAdjacentHTML('beforeend', flFila({ tipo: flLista.children.length ? 'instagram' : 'whatsapp' })));
    flLista.addEventListener('click', (ev) => { const b = ev.target.closest('[data-fl]'); if (!b) return; const f = b.closest('[data-fl-fila]');
      if (b.dataset.fl === 'quita') f.remove(); else if (b.dataset.fl === 'sube') f.previousElementSibling?.before(f); else f.nextElementSibling?.after(f); });
    flLista.addEventListener('change', (ev) => { if (ev.target.dataset.k !== 'tipo') return; const f = ev.target.closest('[data-fl-fila]'), t = ev.target.value;
      $('[data-fl-msg]', f).hidden = t !== 'whatsapp'; $('[data-k="valor"]', f).placeholder = (FLOT.find((x) => x[0] === t) || FLOT[0])[2]; });
    alGuardar(el, async () => {
      const v = leer($('[data-form-av]', el));
      await api(`${B}/sitios/${s.id}/config`, { method: 'PUT', body: {
        avisos: { barra: { activo: v.b_activo, texto: v.b_texto, enlace: v.b_enlace, enlace_texto: v.b_enlace_texto },
          emergente: { activo: v.e_activo, titulo: v.e_titulo, texto: v.e_texto, imagen: v.e_imagen, boton_texto: v.e_boton_texto, boton_href: v.e_boton_href, retraso: +v.e_retraso || 0, frecuencia: v.e_frecuencia, paginas: v.e_paginas },
          whatsapp: DW ? { activo: v.w_activo, numero: v.w_numero, mensaje: v.w_mensaje } : { activo: false }, cookies: { activo: v.k_activo, texto: v.k_texto },
          flotantes: DW ? a.flotantes : { activo: v.fl_activo, lado: v.fl_lado, items: [...el.querySelectorAll('[data-fl-fila]')].map((f) => Object.fromEntries([...f.querySelectorAll('[data-k]')].map((x) => [x.dataset.k, x.value.trim()]))).filter((i) => i.valor) },
          idiomas_boton: { activo: v.ib_activo, idiomas: String(v.ib_idiomas || '').split(',').map((x) => x.trim()).filter(Boolean), ...Object.fromEntries(['fondo', 'texto', 'resalte'].filter((k) => v[`ib_${k}_on`]).map((k) => [k, v[`ib_${k}`]])) },
          ...(DW ? { chat: { activo: v.c_propio, propio: true } } : v.c_slug ? { chat: { activo: v.c_activo, slug: v.c_slug, src: `${location.origin}/chat/${v.c_slug}/widget.js` } } : {}) },
        formulario: { activo: v.f_activo, gracias: v.f_gracias, etiqueta: v.f_etiqueta } } });
      listo();
    });
    const box = $('[data-msgs]', el);
    try {
      const r = await api(`${B}/sitios/${s.id}/mensajes`);
      // Con Marketing, los mensajes ya están allí como leads: aquí solo cuántos y el enlace (no se repiten)
      if (r.marketing) { box.innerHTML = `<div class="d-flex flex-wrap align-items-center gap-2 small"><i class="bi bi-envelope-paper"></i><span class="me-auto">${r.rows.length ? `${r.rows.length} ${r.rows.length === 1 ? 'mensaje' : 'mensajes'} del formulario` : 'Aún no han llegado mensajes del formulario'}; llegan a <b>Marketing</b> como leads.</span><a class="btn btn-sm btn-outline-primary" href="${EN_ADMIN ? '/admin#marketing' : '/staff/marketing.html'}" target="_top">Ver en Marketing</a></div>`; return; }
      box.innerHTML = r.rows.length ? `<h3 class="h6">Mensajes del formulario</h3><div class="table-responsive"><table class="table table-sm align-middle small"><thead><tr><th>Fecha</th><th>Nombre</th><th>Contacto</th><th>Mensaje</th><th>Página</th></tr></thead><tbody>
        ${r.rows.map((x) => `<tr><td class="text-nowrap">${fecha(x.created_at)}</td><td class="fw-semibold">${esc(x.nombre)}</td><td>${x.correo ? `<a href="mailto:${esc(x.correo)}">${esc(x.correo)}</a>` : ''}${x.telefono ? `<div>${esc(x.telefono)}</div>` : ''}</td><td style="white-space:pre-wrap;max-width:420px">${esc(x.mensaje || '')}</td><td>${esc(x.pagina || '')}</td></tr>`).join('')}</tbody></table></div>`
        : '<p class="small text-body-secondary mb-0">Aún no han llegado mensajes del formulario.</p>';
    } catch (x) { box.innerHTML = `<p class="text-danger small">${esc(x.message)}</p>`; }
  }

  // Idiomas: el sitio en otros idiomas (carpeta /en/, /pt/…) con selector arriba. La IA traduce; aquí se eligen y se revisan.
  const NOMBRES_IDIOMA = { es: 'Español', en: 'English', pt: 'Português', fr: 'Français', it: 'Italiano', de: 'Deutsch' };
  function panelIdiomas(el, s, listo) {
    if (s.config.marco?.head) { el.innerHTML = ia('Este sitio usa un marco propio (como diwilo.com): por ahora los idiomas son para los sitios hechos con el catálogo de diseño.'); return; }
    const I = s.config.idiomas || {}, principal = I.principal || 'es', otros = (I.otros || []).filter((l) => l !== principal);
    const pedido = () => `Traduce el sitio «${s.name}» (id ${s.id}) del módulo Sitios web a: ${otros.map((l) => NOMBRES_IDIOMA[l]).join(', ')}. Lee sitios.ver_sitio; para cada página que falte guarda su traducción con sitios.guardar_pagina (mismo slug, las mismas secciones con los textos traducidos e «idioma»: ${otros.map((l) => `"${l}"`).join(' o ')}), y los textos comunes (frase, menú, botón, pie y avisos) con sitios.configurar_sitio → traducciones. No cambies las páginas en ${NOMBRES_IDIOMA[principal]}.`;
    el.innerHTML = `${ia('Publica el sitio en otros idiomas: cada página tiene su traducción y se ve en <b>/en/</b>, <b>/pt/</b>… con un selector de idioma en el menú (y Google sabe cuál mostrar a cada quien). Lo más rápido: que la IA traduzca. Lo que no esté traducido sale en el idioma principal.')}
      <div class="card mb-3"><div class="card-body" data-form-idi><div class="row g-2 align-items-end">
        ${campo('Idioma principal', `<select class="form-select" name="principal"${RO ? ' disabled' : ''}>${Object.entries(NOMBRES_IDIOMA).map(([k, v]) => opt(k, v, principal)).join('')}</select>`, 'col-md-4')}
        <div class="col-md-8"><label class="form-label small fw-semibold mb-1">Otros idiomas</label><div>${Object.entries(NOMBRES_IDIOMA).map(([k, v]) => `<label class="form-check form-check-inline"><input class="form-check-input" type="checkbox" data-lang="${k}"${otros.includes(k) ? ' checked' : ''}${RO ? ' disabled' : ''}> ${v}</label>`).join('')}</div></div>
      </div>${guardarBtn('Guardar idiomas')}</div></div>
      ${otros.length ? `<div class="table-responsive"><table class="table table-sm align-middle"><thead><tr><th>Página</th><th>${NOMBRES_IDIOMA[principal]}</th>${otros.map((l) => `<th>${NOMBRES_IDIOMA[l]}</th>`).join('')}</tr></thead><tbody>
        ${s.paginas.map((x) => `<tr><td class="fw-semibold small">${esc(x.title)}</td><td class="small"><a href="${B}/sitios/${s.id}/vista?pagina=${encodeURIComponent(x.slug)}" target="_blank" rel="noopener">Ver</a></td>${otros.map((l) => { const t = x.traducciones?.[l]; return `<td class="small">${t ? `<span class="badge text-bg-success">Traducida</span> <a href="${B}/sitios/${s.id}/vista?pagina=${encodeURIComponent(x.slug)}&idioma=${l}" target="_blank" rel="noopener">Ver</a>${ADMIN ? ` <button class="btn btn-sm btn-link text-danger p-0" data-qt="${esc(x.slug)}|${l}" aria-label="Quitar traducción"><i class="bi bi-trash"></i></button>` : ''}` : '<span class="badge text-bg-light">Falta</span>'}</td>`; }).join('')}</tr>`).join('')}
      </tbody></table></div>${RO ? '' : '<button class="btn btn-primary" data-ia-tr><i class="bi bi-stars"></i> Que la IA traduzca lo que falta</button>'}` : '<p class="text-body-secondary small">Marca uno o más idiomas para ver qué falta traducir.</p>'}`;
    alGuardar(el, async () => {
      const v = leer($('[data-form-idi]', el)), o = $$('[data-lang]', el).filter((i) => i.checked).map((i) => i.dataset.lang).filter((l) => l !== v.principal);
      await api(`${B}/sitios/${s.id}/config`, { method: 'PUT', body: { idiomas: { principal: v.principal, otros: o } } }); listo();
    });
    el.onclick = async (e) => {
      try {
        if (e.target.closest('[data-ia-tr]')) { const q = pedido(); if (window.DwIA?.ask) return window.DwIA.ask(q); await navigator.clipboard.writeText(q); return toast('Pedido copiado: pégalo en Claude'); }
        const q = e.target.closest('[data-qt]');
        if (q) { const [sl, l] = q.dataset.qt.split('|'); if (!await confirm(`¿Quitar la traducción al ${NOMBRES_IDIOMA[l]} de esta página?`)) return; await api(`${B}/sitios/${s.id}/paginas/${encodeURIComponent(sl)}/traducciones/${l}`, { method: 'DELETE' }); toast('Traducción quitada'); listo(); }
      } catch (x) { toast(x.message, false); }
    };
  }

  // Colores, letras, logo y tono: salen de Marca (fuente única) y aquí solo se ven. Un sitio con colores propios puede volver a la marca.
  function panelMarcaUsada(el, s, listo) {
    const d = s.diseno || {}, c = d.colores || {}, f = d.fuentes || {}, m = s.marca;
    fuenteLink(f.h); fuenteLink(f.b);
    const NOM = { p: 'Principal', s: 'Acento', bg: 'Fondo', ink: 'Texto' };
    el.innerHTML = `<div class="card"><div class="card-body d-flex flex-wrap gap-3 align-items-center">
      <div class="d-flex gap-1">${Object.keys(NOM).map((k) => `<span class="d-inline-block rounded-circle border" style="width:30px;height:30px;background:${esc(c[k] || '#ccc')}" title="${NOM[k]}"></span>`).join('')}</div>
      <div class="me-auto">${m ? `<div class="fw-semibold">Colores, letras, logo, lema y tono: los de la marca del negocio</div>
        <div class="small text-body-secondary">Títulos en <span style="font-family:'${esc(f.h || '')}'">${esc(f.h || '')}</span> · textos en <span style="font-family:'${esc(f.b || '')}'">${esc(f.b || '')}</span> · ${m?.logo ? 'con su logo' : 'sin logo todavía'} · tono ${esc(m?.tono_marca || '')}</div>
        <div class="small text-body-secondary">${s.config.marco?.head ? 'La cabecera y el pie de este sitio son su marco propio; de Marca toma el logo, el tono y el contacto.' : 'Se cambian en Marca → Colores y letras: el blog los toma al instante y las páginas al volver a publicar.'}</div>`
        : '<div class="fw-semibold">Este sitio usa su marco propio</div><div class="small text-body-secondary">Su cabecera, letras y colores vienen del marco (como diwilo.com).</div>'}</div>
      ${m ? irMarca('Cambiar en Marca') : ''}</div></div>`;
  }

  // Tarjetas de presentación (antes en Marca): el mismo editor, que vive en tarjetas.js (código propio)
  async function panelTarjetas(el) {
    el.innerHTML = '<p class="text-body-secondary">Cargando…</p>';
    if (!window.DwTarjetas) await new Promise((ok) => { const j = document.createElement('script'); j.src = `${EN_ADMIN ? '/admin/m/' : '/m/'}tarjetas.js`; j.onload = j.onerror = () => ok(); document.head.appendChild(j); });
    for (let i = 0; i < 20 && !window.DwTarjetas; i++) await new Promise((r) => setTimeout(r, 50));   // tarjetas.js lo registra al quedar listo
    if (!window.DwTarjetas) { el.innerHTML = '<p class="text-danger">No se pudieron cargar las tarjetas.</p>'; return; }
    await window.DwTarjetas.montar(el);
  }

  // Páginas del sitio (el plan del menú): nombre y qué lleva cada una (es su descripción en Google)
  const COMUNES = ['Inicio', 'Nosotros', 'Servicios', 'Productos', 'Equipo', 'Precios', 'Preguntas frecuentes', 'Galería', 'Contacto'];
  const norm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');
  const planDe = (txt) => String(txt || '').split(String(txt || '').includes('\n') ? '\n' : ',').map((x) => x.trim()).filter(Boolean)
    .map((x) => { const i = x.indexOf(':'); return i > 0 ? { n: x.slice(0, i).trim(), nota: x.slice(i + 1).trim() } : { n: x, nota: '' }; });
  // ───────── Contenido, estilo y SEO: TODO lo que la IA usa para armar el sitio, junto y con un solo «Guardar» ─────────
  // Datos → textos de las páginas y lo que Google muestra del negocio · Páginas → menú y descripción de cada una en Google ·
  // Portada y tono → cómo habla y qué secciones lleva · Estilo → la forma · Google y redes → imagen al compartir, ícono, verificación y redirecciones.
  async function panelContenido(el, s, C, listo) {
    const b = s.config.brief || {}, k = s.config.contacto || {}, d = s.diseno || {}, aj = d.ajustes || {}, an = new Set(d.animaciones || []), sec = new Set(d.secciones || []);
    const seo = s.config.seo || {}, red = s.config.redirecciones || [], m = s.marca;
    const [rev, imgs] = await Promise.all([api(`${B}/sitios/${s.id}/seo`).catch(() => null), imagenesOpc(s)]);
    const plan = planDe(b.paginas), notaDe = (n) => plan.find((x) => norm(x.n) === norm(n))?.nota || '';
    // Las páginas que ya existen (con su descripción en Google) y las que faltan por crear (del plan)
    let filas = [...s.paginas.map((p) => ({ slug: p.slug, n: p.title || p.slug, nota: p.seo_desc || notaDe(p.title) })),
      ...plan.filter((x) => !s.paginas.some((p) => norm(p.title) === norm(x.n) || norm(p.slug) === norm(x.n))).map((x) => ({ slug: null, n: x.n, nota: x.nota }))];
    if (!filas.length) filas = ['Inicio', 'Nosotros', 'Servicios', 'Contacto'].map((n) => ({ slug: null, n, nota: '' }));
    const desc = (lista, id) => esc(lista.find((x) => x.id === id)?.descripcion || '');
    const grupos = {}; for (const a of C.animaciones) (grupos[a.categoria] ||= []).push(a);
    const sel = (n, lista, v) => `<select class="form-select" name="${n}">${lista.map(([id, x]) => opt(id, x, v)).join('')}</select>`;
    const color = (n) => (n >= 80 ? 'success' : n >= 50 ? 'warning' : 'danger');
    const parte = (n, ico, titulo, nota) => `<div class="d-flex align-items-baseline gap-2 mt-4 mb-2 pt-3 border-top"><span class="badge rounded-pill text-bg-primary">${n}</span><h3 class="h6 mb-0"><i class="bi ${ico}"></i> ${titulo}</h3></div>${nota ? `<p class="small text-body-secondary mb-2">${nota}</p>` : ''}`;
    const google = '<span class="badge text-bg-light border ms-1"><i class="bi bi-google"></i> va a Google</span>';
    el.innerHTML = `<div data-marca></div>
      <div data-form-cont>
      ${parte(1, 'bi-card-text', 'Datos', `Con esto la IA escribe los textos. El nombre y el resumen del negocio${m?.descripcion ? ' (de Marca)' : ''} son también lo que Google muestra del sitio.`)}
      <div class="row g-3">
        ${campo(`Nombre del sitio * ${google}`, `<input class="form-control" name="name" maxlength="120" value="${esc(s.name || '')}" required>`)}
        ${campo('Dirección', `<div class="input-group"><span class="input-group-text">/s/</span><input class="form-control" name="slug" maxlength="40" value="${esc(s.slug || '')}"></div>`)}
        ${m?.descripcion ? `<div class="col-12 small"><span class="fw-semibold">Qué hace el negocio</span> <span class="text-body-secondary">(de Marca)</span> ${google}<div class="text-body-secondary">${esc(m.descripcion)}</div></div>` : ''}
        ${campo('Contenido real', `<textarea class="form-control" name="contenido" rows="4" maxlength="4000" placeholder="Servicios, historia, cifras, equipo, horarios, precios…">${esc(b.contenido || '')}</textarea>`, 'col-12')}
        ${campo('Referencias o notas para la IA', `<input class="form-control" name="referencias" maxlength="4000" value="${esc(b.referencias || '')}" placeholder="Sitios que le gustan, qué evitar">`, 'col-md-6')}
        ${m?.contacto ? `<div class="col-md-6 small"><span class="fw-semibold">Contacto</span> <span class="text-body-secondary">(de tu tarjeta de presentación)</span><div>${[k.telefono, k.whatsapp && `WhatsApp ${k.whatsapp}`, k.correo].filter(Boolean).map(esc).join(' · ') || '—'}</div></div>`
          : `${campo('Correo', `<input class="form-control" name="correo" type="email" value="${esc(k.correo || '')}">`, 'col-md-2')}${campo('Teléfono', `<input class="form-control" name="telefono" value="${esc(k.telefono || '')}">`, 'col-md-2')}${campo('WhatsApp', `<input class="form-control" name="whatsapp" value="${esc(k.whatsapp || '')}">`, 'col-md-2')}`}
        ${campo('Dirección física', `<input class="form-control" name="direccion" value="${esc(k.direccion || '')}">`, 'col-md-6')}
      </div>
      ${parte(2, 'bi-layout-text-window', 'Páginas', `El menú del sitio y qué lleva cada página. Esa descripción es la que sale en Google ${google} (ideal 70 a 160 letras); la IA crea las que falten.`)}
      <div class="d-grid gap-2" data-filas></div>
      ${RO ? '' : '<div class="d-flex flex-wrap gap-1 mt-2" data-comunes></div>'}
      ${parte(3, 'bi-chat-quote', 'Portada y tono', 'Cómo le habla el sitio a quien lo visita y qué secciones lleva la portada, en ese orden.')}
      <div class="row g-3">
        <div class="col-md-6 small"><span class="fw-semibold">Tono</span> <span class="text-body-secondary">(de Marca)</span><div>${esc((C.tonos.find(([v]) => v === b.tono) || [, b.tono])[1] || '')} · ${b.trato === 'usted' ? 'de usted' : 'de tú'}</div></div>
        ${campo('Notas para la IA', `<input class="form-control" name="notas" maxlength="4000" value="${esc(b.notas || '')}" placeholder="Ej.: nada de tecnicismos, frases cortas">`)}
        <div class="col-12"><div class="row g-1 small">${C.secciones.map((x) => `<div class="col-6 col-md-4 col-xl-3"><label class="form-check"><input class="form-check-input" type="checkbox" data-sec="${esc(x.id)}"${sec.has(x.id) ? ' checked' : ''}> ${esc(x.nombre)}</label></div>`).join('')}</div></div>
      </div>
      ${parte(4, 'bi-grid-1x2', 'Estilo', 'La forma: bordes, espacios, tarjetas y cómo van la foto y el texto en la portada. Los colores y las letras salen de Marca.')}
      <div class="row g-3">
        ${campo('Estilo', `<select class="form-select" name="estilo">${C.estilos.map((e) => opt(e.id, `${e.nombre}${e.referencia ? ` · ${e.referencia}` : ''}`, d.estilo)).join('')}</select>`, 'col-md-6', `<span data-d-estilo>${desc(C.estilos, d.estilo)}</span>`)}
        ${campo('Portada (foto + texto)', `<select class="form-select" name="portada">${C.portadas.map((p) => opt(p.id, p.nombre, d.portada)).join('')}</select>`, 'col-md-6', `<span data-d-portada>${desc(C.portadas, d.portada)}</span>`)}
        <details class="col-12"><summary class="small fw-semibold">Más ajustes: espacio, botones, menú y animaciones</summary><div class="row g-3 mt-1">
          ${campo('Espacio', sel('dens', C.ajustes.densidad, aj.dens), 'col-md-4')}${campo('Botones', sel('bot', C.ajustes.botones, aj.bot), 'col-md-4')}${campo('Menú', sel('menu', C.ajustes.menu, aj.menu), 'col-md-4')}
          <div class="col-12"><div class="row g-1 small">${Object.entries(grupos).map(([g, l]) => `<div class="col-12 fw-semibold mt-2">${esc(g)}</div>${l.map((a) => `<div class="col-md-6"><label class="form-check"><input class="form-check-input" type="checkbox" data-anim="${esc(a.id)}"${an.has(a.id) ? ' checked' : ''}> ${esc(a.nombre)} <span class="text-body-secondary">— ${esc(a.descripcion)}</span></label></div>`).join('')}`).join('')}</div></div>
        </div></details>
      </div>
      ${parte(5, 'bi-google', 'Google y redes', `Cómo se ve el sitio en Google y al compartirlo por WhatsApp o redes.${rev ? ` Revisión: <span class="badge text-bg-${color(rev.puntaje)}">${rev.puntaje}/100</span>` : ''}`)}
      ${rev?.problemas?.length ? `<details class="mb-2"><summary class="small">${rev.problemas.length} ${rev.problemas.length === 1 ? 'cosa por mejorar' : 'cosas por mejorar'}</summary><ul class="list-unstyled small mt-2 mb-0" style="max-height:220px;overflow:auto">${rev.problemas.slice(0, 40).map((x) => `<li class="mb-1"><i class="bi ${x.nivel === 'error' ? 'bi-x-circle text-danger' : 'bi-exclamation-circle text-warning'}"></i> <b>${esc(x.donde)}:</b> ${esc(x.texto)}</li>`).join('')}</ul></details>` : ''}
      <div class="row g-2">
        <div class="col-12"><div class="form-check form-switch"><input class="form-check-input" type="checkbox" id="sIdx" name="indexar"${seo.indexar !== false ? ' checked' : ''}><label class="form-check-label" for="sIdx">Que Google y los buscadores lo muestren</label></div></div>
        ${campo('Imagen al compartir', `<select class="form-select" name="imagen">${opcImg(imgs, seo.imagen || '')}</select>`, 'col-md-3', 'Ideal 1200×630; si no, la portada o el logo.')}
        ${campo('Ícono de la pestaña', `<select class="form-select" name="favicon">${opcImg(imgs, seo.favicon || '')}</select>`, 'col-md-3', 'Si no hay, el logo de Marca.')}
        ${campo('Tipo de organización', `<select class="form-select" name="tipo">${TIPOS_ORG.map(([v, x]) => opt(v, x, seo.tipo || 'Organization')).join('')}</select>`, 'col-md-3')}
        ${campo('Verificación de Google', `<input class="form-control" name="google" value="${esc(seo.google || '')}" placeholder="código de Search Console">`, 'col-md-3')}
        <details class="col-12 mt-2"${red.length ? ' open' : ''}><summary class="small fw-semibold">Redirecciones 301 (${red.length})</summary>
          <p class="small text-body-secondary my-2">Si cambias la dirección de una página o vienes de otro sitio, quien entre por la vieja llega a la nueva y Google no pierde la posición. <code>/viejo/*</code> lleva una carpeta entera.</p>
          <div data-red>${red.map(filaRed).join('')}</div>${RO ? '' : '<button type="button" class="btn btn-sm btn-outline-secondary" data-mas-red><i class="bi bi-plus"></i> Agregar</button>'}</details>
      </div>
      </div>
      ${RO ? '' : `<div class="position-sticky bottom-0 bg-body border-top mt-4 py-3 d-flex flex-wrap gap-2 align-items-center" style="z-index:5">
        <button class="btn btn-primary" data-guardar-todo><i class="bi bi-check2"></i> Guardar</button>
        <button class="btn btn-outline-primary" data-ia-todo><i class="bi bi-stars"></i> Que la IA arme el sitio con esto</button>
        <span class="small text-body-secondary ms-auto">Todo esto lo lee la IA para escribir las páginas; lo marcado con <i class="bi bi-google"></i> es lo que ve Google.</span></div>`}`;
    panelMarcaUsada($('[data-marca]', el), s, listo);
    const leerFilas = () => { $$('[data-fn]', el).forEach((i) => { filas[+i.dataset.fn].n = i.value.trim(); }); $$('[data-fd]', el).forEach((i) => { filas[+i.dataset.fd].nota = i.value.trim(); }); };
    const pintaFilas = () => {
      $('[data-filas]', el).innerHTML = filas.map((x, i) => `<div class="d-flex flex-wrap gap-2 align-items-start"><span class="badge rounded-pill text-bg-light border mt-2">${i + 1}</span>
        <input class="form-control form-control-sm" style="max-width:180px" data-fn="${i}" value="${esc(x.n)}" maxlength="60" placeholder="Nombre"${RO ? ' disabled' : ''}>
        <div style="flex:1 1 260px"><textarea class="form-control form-control-sm" rows="1" data-fd="${i}" maxlength="200" placeholder="Qué lleva (es su descripción en Google)"${RO ? ' disabled' : ''}>${esc(x.nota)}</textarea><div class="form-text" data-fl="${i}">${x.nota.length} letras</div></div>
        ${x.slug ? '<span class="badge text-bg-success mt-2">Creada</span>' : '<span class="badge text-bg-warning mt-2">Por crear</span>'}
        ${RO || x.slug ? '' : `<button type="button" class="btn btn-sm btn-link text-danger p-0 mt-1" data-quita="${i}" aria-label="Quitar"><i class="bi bi-x-lg"></i></button>`}</div>`).join('');
      const cm = $('[data-comunes]', el);
      if (cm) cm.innerHTML = `${COMUNES.filter((n) => !filas.some((x) => norm(x.n) === norm(n))).map((n) => `<button type="button" class="btn btn-sm btn-outline-secondary rounded-pill" data-mas="${esc(n)}"><i class="bi bi-plus"></i> ${esc(n)}</button>`).join('')}<button type="button" class="btn btn-sm btn-outline-primary rounded-pill" data-mas=""><i class="bi bi-plus"></i> Otra página</button>`;
    };
    pintaFilas();
    el.oninput = (e) => { const f = e.target.dataset.fd; if (f != null) $(`[data-fl="${f}"]`, el).textContent = `${e.target.value.length} letras`; };
    el.onchange = (e) => {
      if (e.target.name === 'estilo') $('[data-d-estilo]', el).textContent = C.estilos.find((x) => x.id === e.target.value)?.descripcion || '';
      if (e.target.name === 'portada') $('[data-d-portada]', el).textContent = C.portadas.find((x) => x.id === e.target.value)?.descripcion || '';
    };
    const guardar = async () => {
      leerFilas();
      const v = leer($('[data-form-cont]', el)), lista = filas.filter((x) => x.n);
      if (!v.name) throw new Error('Falta el nombre del sitio');
      const secciones = $$('[data-sec]', el).filter((i) => i.checked).map((i) => i.dataset.sec);
      if (!secciones.length) throw new Error('Marca al menos una sección de la portada');
      if (!lista.length) throw new Error('Deja al menos una página');
      if (v.name !== s.name || (v.slug && v.slug !== s.slug)) await api(`${B}/sitios/${s.id}`, { method: 'PATCH', body: { name: v.name, ...(v.slug && v.slug !== s.slug ? { slug: v.slug } : {}) } });
      const redirecciones = $$('[data-fila]', el).map((f) => ({ de: $('[data-de]', f).value.trim(), a: $('[data-a]', f).value.trim(), tipo: +$('[data-tipo]', f).value })).filter((x) => x.de || x.a);
      await api(`${B}/sitios/${s.id}/config`, { method: 'PUT', body: {
        brief: { contenido: v.contenido, referencias: v.referencias, notas: v.notas, paginas: lista.map((x) => (x.nota ? `${x.n}: ${x.nota}` : x.n)).join('\n') },
        contacto: m?.contacto ? { direccion: v.direccion } : { correo: v.correo, telefono: v.telefono, whatsapp: v.whatsapp, direccion: v.direccion },
        seo: { indexar: v.indexar, imagen: v.imagen, favicon: v.favicon, tipo: v.tipo, google: v.google }, redirecciones } });
      await api(`${B}/sitios/${s.id}/diseno`, { method: 'PUT', body: { ...(v.estilo !== d.estilo ? { estilo: v.estilo } : {}), portada: v.portada, secciones,
        animaciones: $$('[data-anim]', el).filter((i) => i.checked).map((i) => i.dataset.anim), ajustes: { dens: v.dens, bot: v.bot, menu: v.menu } } });
      // Las páginas que ya existen: su nombre y su descripción en Google
      for (const x of lista.filter((f) => f.slug)) {
        const pg = s.paginas.find((p) => p.slug === x.slug);
        if (pg && (x.n !== pg.title || x.nota !== (pg.seo_desc || ''))) await api(`${B}/sitios/${s.id}/paginas/${encodeURIComponent(pg.slug)}`, { method: 'PUT', body: { titulo: x.n, secciones: pg.secciones, seo_title: pg.seo_title || undefined, seo_desc: x.nota, orden: pg.orden } });
      }
    };
    el.onclick = async (e) => {
      const btn = e.target.closest('button'); if (!btn || RO) return;
      if (btn.dataset.mas !== undefined) { leerFilas(); filas.push({ slug: null, n: btn.dataset.mas, nota: '' }); pintaFilas(); if (!btn.dataset.mas) $(`[data-fn="${filas.length - 1}"]`, el)?.focus(); return; }
      if (btn.dataset.quita !== undefined) { leerFilas(); filas.splice(+btn.dataset.quita, 1); return pintaFilas(); }
      if (btn.hasAttribute('data-mas-red')) return $('[data-red]', el).insertAdjacentHTML('beforeend', filaRed());
      if (btn.closest('[data-quitar-red]')) return btn.closest('[data-fila]').remove();
      if (btn.hasAttribute('data-guardar-todo') || btn.hasAttribute('data-ia-todo')) {
        btn.disabled = true;
        try {
          await guardar(); toast('Guardado');
          if (btn.hasAttribute('data-ia-todo')) {
            const faltan = filas.filter((x) => x.n && !x.slug).map((x) => x.n);
            const q = `Arma el sitio web «${s.name}» (id ${s.id}) con lo que dejé en Sitio web. Lee sitios.ver_sitio (brief, páginas con su descripción, tono, secciones, estilo, SEO y avisos) y sitios.listar_imagenes. ${faltan.length ? `Crea las páginas que faltan (${faltan.join(', ')}) y ` : ''}ajusta los textos de las páginas a ese contenido real con sitios.guardar_pagina: usa la descripción de cada página como su seo_desc y no inventes datos. Si falta algo, pregúntame en un solo mensaje.`;
            if (window.DwIA?.ask) window.DwIA.ask(q); else { await navigator.clipboard.writeText(q); toast('Pedido copiado: pégalo en Claude'); }
          }
          listo();
        } catch (x) { toast(x.message, false); btn.disabled = false; }
      }
    };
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
  function panelVer(el, s, listo) {
    if (!s.paginas.length) {
      el.innerHTML = `${ia('Todavía no hay páginas. Cuando tengas los datos, el logo y el tono listos, toca «Que la IA lo arme»: la IA lee todo lo que dejaste aquí y escribe las páginas.')}
        <div class="card"><div class="card-body"><div class="small text-body-secondary mb-2">O pégale esto a Claude:</div><pre class="small bg-body-tertiary p-2 rounded mb-2" style="white-space:pre-wrap">${esc(pedidoIA(s))}</pre>
        <button class="btn btn-sm btn-outline-secondary" data-copiar><i class="bi bi-clipboard"></i> Copiar</button></div></div>`;
      $('[data-copiar]', el).onclick = async () => { try { await navigator.clipboard.writeText(pedidoIA(s)); toast('Copiado'); } catch (_) { toast('No se pudo copiar', false); } };
      return;
    }
    let pag = s.paginas.find((p) => p.slug === 'inicio') || s.paginas[0], modo = RO ? '' : 'editar', sel = null;
    const I = s.config.idiomas || {}, principal = I.principal || 'es', otros = (I.otros || []).filter((l) => l !== principal);
    let idioma = principal;
    const soloVer = () => toast('En otro idioma solo se ve; para cambiar sus textos, pídeselo a la IA');
    el.innerHTML = `${ia('Es el borrador. En «Editar» toca cualquier texto para cambiarlo; en «Mapa de calor» ves dónde hacen clic los visitantes (solo cuando ya está publicado). Para cambios grandes, pídeselos a la IA.')}
      <div class="d-flex flex-wrap gap-2 align-items-center mb-2">
        <select class="form-select form-select-sm w-auto" data-pag>${s.paginas.map((p) => opt(p.slug, p.title || p.slug, pag.slug)).join('')}${s.config.blog?.activo && !s.paginas.some((p) => p.slug === 'blog') ? opt('blog', 'Blog', '') : ''}</select>
        ${otros.length ? `<select class="form-select form-select-sm w-auto" data-idi aria-label="Idioma">${[principal, ...otros].map((l) => opt(l, NOMBRES_IDIOMA[l] || l, principal)).join('')}</select>` : ''}
        <div class="btn-group btn-group-sm">${[['', 'Ver'], ...(RO ? [] : [['editar', 'Editar']]), ['calor', 'Mapa de calor']].map(([m, t]) => `<button class="btn btn-outline-primary${m === modo ? ' active' : ''}" data-modo="${m}">${t}</button>`).join('')}</div>
        <select class="form-select form-select-sm w-auto" data-equipo hidden><option value="d">Computador</option><option value="m">Celular</option></select>
        ${RO ? '' : '<label class="btn btn-sm btn-outline-secondary ms-auto mb-0" title="Partir un HTML en encabezado, pie y contenedores"><i class="bi bi-filetype-html"></i> Traer HTML<input type="file" accept=".html,.htm,text/html" hidden data-imp-arch></label>'}
        <button class="btn btn-sm btn-link${RO ? ' ms-auto' : ''}" data-nueva><i class="bi bi-box-arrow-up-right"></i> Abrir aparte</button>
      </div>
      <div class="card mb-2" data-edicion hidden><div class="card-body p-2 d-flex gap-2 align-items-start"><textarea class="form-control form-control-sm" rows="2" data-texto></textarea>
        <button class="btn btn-sm btn-primary" data-ok>Guardar</button><button class="btn btn-sm btn-outline-secondary" data-cancelar>Cancelar</button></div></div>
      <div class="card mb-2 border-primary" data-pz hidden></div>
      <div class="card mb-2" data-imp hidden></div>
      <div class="position-relative border rounded overflow-hidden"><iframe title="Vista previa" class="w-100 d-block" style="height:70vh;border:0" data-frame></iframe><div class="position-absolute top-0 start-0 w-100" style="pointer-events:none" data-calor></div></div>
      <details class="card mt-4"><summary class="card-header small fw-semibold"><i class="bi bi-translate"></i> Idiomas del sitio${otros.length ? ` · ${[principal, ...otros].map((l) => NOMBRES_IDIOMA[l] || l).join(', ')}` : ' · solo uno'}</summary><div class="card-body" data-idiomas></div></details>`;
    const fr = $('[data-frame]', el), cap = $('[data-calor]', el), ed = $('[data-edicion]', el), ta = $('[data-texto]', el), eq = $('[data-equipo]', el);
    const url = () => `${B}/sitios/${s.id}/vista?pagina=${encodeURIComponent(pag.slug)}${modo ? `&modo=${modo}` : ''}${idioma !== principal ? `&idioma=${idioma}` : ''}`;
    const carga = () => { ed.hidden = true; cap.innerHTML = ''; eq.hidden = modo !== 'calor'; fr.style.height = '70vh'; fr.src = url(); };
    const calor = async () => {
      let r; try { r = await api(`${B}/sitios/${s.id}/calor?pagina=${encodeURIComponent(pag.slug === 'inicio' ? 'index.html' : `${pag.slug}.html`)}&equipo=${eq.value}`); } catch (x) { toast(x.message, false); return; }
      const max = Math.max(1, ...r.puntos.map((p) => p.n));
      cap.style.height = fr.style.height;
      cap.innerHTML = r.puntos.length ? r.puntos.map((p) => { const t = 24 + 40 * (p.n / max); return `<span class="position-absolute rounded-circle" style="left:calc(${p.x * 100}% - ${t / 2}px);top:${p.y - t / 2}px;width:${t}px;height:${t}px;background:radial-gradient(rgba(255,40,0,${0.35 + 0.5 * p.n / max}),transparent 70%)"></span>`; }).join('')
        : '<div class="position-absolute top-0 start-0 m-2 badge text-bg-light">Aún no hay clics registrados en esta página</div>';
    };
    let dest = location.origin, bajo = 0;
    const onMsg = (e) => {
      if ((e.origin !== location.origin && e.origin !== 'null') || e.source !== fr.contentWindow || !document.body.contains(fr)) return;
      dest = e.origin === 'null' ? '*' : location.origin;   // HTML propio de un negocio: la vista va aislada (origen opaco)
      const d = e.data || {};
      if (d.t === 'baja' && modo === 'editar') bajo = d.y;   // al guardar se vuelve al mismo punto
      if (d.t === 'alto' && modo === 'calor') fr.style.height = `${Math.min(30000, Math.max(400, d.h))}px`;
      if (d.t === 'listo') { if (modo === 'editar') fr.contentWindow.postMessage({ t: 'mapa', items: textos(pag.secciones), y: bajo }, dest); if (modo === 'calor') calor(); }
      if (d.t === 'click' && modo === 'editar') {
        if (!RO && d.p && (d.parte || pag.secciones[d.sec]?.tipo === 'contenedor')) { abrirPieza(d); return; }
        if (!d.ed && pag.secciones[d.sec]?.tipo === 'html' && !RO) { sel = `${d.sec}|html`; ta.value = pag.secciones[d.sec].datos.html || ''; ta.rows = 14; ta.classList.add('font-monospace'); ed.hidden = false; ta.focus(); fr.contentWindow.postMessage({ t: 'sel', sec: d.sec }, dest); return; }
        ta.rows = 2; ta.classList.remove('font-monospace');
        if (!d.ed) { toast('Para cambiar esa parte (fotos, enlaces, orden) pídeselo a la IA'); return; }
        sel = d.ed; const [i, ruta] = sel.split('|'); let v = pag.secciones[+i].datos; for (const k of ruta.split('.')) v = v?.[k];
        ta.value = v ?? ''; ed.hidden = false; ta.focus(); fr.contentWindow.postMessage({ t: 'sel', sec: +i, ed: sel }, dest);
      }
    };
    // ── Sitio por partes: pieza tocada (texto, foto, enlace) dentro de un contenedor, el encabezado o el pie ──
    const pz = $('[data-pz]', el), imp = $('[data-imp]', el);
    const htmlDe = (k) => (k.parte ? s.config.partes?.[k.parte] || '' : pag.secciones[k.sec]?.datos?.html || '');
    const nodo = (raiz, r) => { let n = raiz; for (const i of r || []) n = n?.children?.[i]; return n || null; };
    const tpl = (h) => { const t = document.createElement('template'); t.innerHTML = h; return t; };
    const guardarSecciones = async (secciones) => { await api(`${B}/sitios/${s.id}/paginas/${encodeURIComponent(pag.slug)}`, { method: 'PUT', body: { titulo: pag.title, secciones, seo_title: pag.seo_title || undefined, seo_desc: pag.seo_desc || undefined, orden: pag.orden } }); pag.secciones = secciones; };
    async function guardarHtml(k, html, msg) {
      if (k.parte) { const partes = { ...s.config.partes, [k.parte]: html }; await api(`${B}/sitios/${s.id}/config`, { method: 'PUT', body: { partes } }); s.config.partes = partes; }
      else { const sc = structuredClone(pag.secciones); sc[k.sec].datos.html = html; await guardarSecciones(sc); }
      pz.hidden = true; ed.hidden = true; toast(msg || 'Guardado'); carga();
    }
    async function abrirPieza(d) {
      const k = { sec: d.parte ? null : d.sec, parte: d.parte || null }, t = tpl(htmlDe(k)), p = d.p;
      // lo guardado manda (la vista cambia las rutas de fotos y enlaces)
      const nTx = p.tx && nodo(t.content, p.tx.r), nImg = p.img && nodo(t.content, p.img.r), nA = p.a && nodo(t.content, p.a.r);
      const tx = nTx ? [...nTx.childNodes].filter((x) => x.nodeType === 3).map((x) => x.nodeValue).join('').replace(/\s+/g, ' ').trim() : null;
      const fotos = nImg ? await imagenesOpc(s) : [];
      const nom = k.parte ? (k.parte === 'encabezado' ? 'Encabezado (todas las páginas)' : 'Pie (todas las páginas)') : `Contenedor ${k.sec + 1}${pag.secciones[k.sec].datos.nombre ? ` · ${pag.secciones[k.sec].datos.nombre}` : ''}`;
      ed.hidden = true;
      pz.innerHTML = `<div class="card-body p-2"><div class="d-flex align-items-center gap-2 mb-2"><b class="small">${esc(nom)}</b>
        ${k.parte ? '' : '<div class="btn-group btn-group-sm ms-auto"><button class="btn btn-outline-secondary" data-mv="-1" title="Subir">↑</button><button class="btn btn-outline-secondary" data-mv="1" title="Bajar">↓</button><button class="btn btn-outline-secondary" data-dup title="Duplicar"><i class="bi bi-copy"></i></button><button class="btn btn-outline-danger" data-del title="Quitar"><i class="bi bi-trash"></i></button></div>'}
        <button class="btn btn-sm btn-outline-secondary${k.parte ? ' ms-auto' : ''}" data-ver-html title="Ver y cambiar el HTML de este bloque">HTML</button></div>
        ${tx != null ? `<label class="form-label small mb-1">Texto</label><textarea class="form-control form-control-sm mb-2" rows="${tx.length > 90 ? 3 : 1}" data-pz-tx>${esc(tx)}</textarea>` : ''}
        ${nImg ? `<label class="form-label small mb-1">Foto</label><div class="d-flex gap-2 mb-1">${fotos.length ? `<select class="form-select form-select-sm w-auto" data-pz-foto><option value="">De Medios…</option>${fotos.map((f) => `<option value="__BASE__img/${esc(f.nombre)}">${esc(f.nombre)}</option>`).join('')}</select>` : ''}<input class="form-control form-control-sm" data-pz-src value="${esc(nImg.getAttribute('src') || '')}"></div>
          <input class="form-control form-control-sm mb-2" data-pz-alt placeholder="Qué se ve en la foto (para Google y lectores)" value="${esc(nImg.getAttribute('alt') || '')}">` : ''}
        ${nA ? `<label class="form-label small mb-1">Enlace</label><input class="form-control form-control-sm mb-2" data-pz-href value="${esc(nA.getAttribute('href') || '')}">` : ''}
        ${tx == null && !nImg && !nA ? '<div class="small text-body-secondary mb-2">Aquí no hay texto, foto ni enlace. Usa «HTML» o pídele el cambio a la IA.</div>' : ''}
        <div class="d-flex gap-2"><button class="btn btn-sm btn-primary" data-pz-ok>Guardar</button><button class="btn btn-sm btn-outline-secondary" data-pz-x>Cancelar</button></div></div>`;
      pz.hidden = false;
      const sf = $('[data-pz-foto]', pz); if (sf) sf.onchange = () => { if (sf.value) $('[data-pz-src]', pz).value = sf.value; };
      pz.onclick = async (e) => {
        try {
          if (e.target.closest('[data-pz-x]')) { pz.hidden = true; return; }
          if (e.target.closest('[data-ver-html]')) { sel = k.parte ? `parte:${k.parte}` : `${k.sec}|html`; ta.value = htmlDe(k); ta.rows = 14; ta.classList.add('font-monospace'); pz.hidden = true; ed.hidden = false; ta.focus(); return; }
          const mv = e.target.closest('[data-mv]'), sc = structuredClone(pag.secciones);
          if (mv) { const j = k.sec + Number(mv.dataset.mv); if (j < 0 || j >= sc.length) return; [sc[k.sec], sc[j]] = [sc[j], sc[k.sec]]; await guardarSecciones(sc); pz.hidden = true; toast('Movido'); return carga(); }
          if (e.target.closest('[data-dup]')) { sc.splice(k.sec + 1, 0, structuredClone(sc[k.sec])); await guardarSecciones(sc); pz.hidden = true; toast('Duplicado'); return carga(); }
          if (e.target.closest('[data-del]')) { if (sc.length < 2) return toast('La página necesita al menos un contenedor', false); if (!confirm('¿Quitar este contenedor de la página?')) return; sc.splice(k.sec, 1); await guardarSecciones(sc); pz.hidden = true; toast('Quitado'); return carga(); }
          if (!e.target.closest('[data-pz-ok]')) return;
          const t2 = tpl(htmlDe(k)), a = p.tx && nodo(t2.content, p.tx.r), b = p.img && nodo(t2.content, p.img.r), c = p.a && nodo(t2.content, p.a.r);
          const vt = $('[data-pz-tx]', pz);
          if (a && vt) { const tn = [...a.childNodes].filter((x) => x.nodeType === 3 && x.nodeValue.trim()); if (tn.length) { const v = tn[0].nodeValue; tn[0].nodeValue = v.match(/^\s*/)[0] + vt.value.trim() + v.match(/\s*$/)[0]; tn.slice(1).forEach((x) => { x.nodeValue = ' '; }); } }
          if (b) { b.setAttribute('src', $('[data-pz-src]', pz).value.trim()); b.setAttribute('alt', $('[data-pz-alt]', pz).value.trim()); b.removeAttribute('srcset'); }
          if (c) c.setAttribute('href', $('[data-pz-href]', pz).value.trim());
          await guardarHtml(k, t2.innerHTML, 'Cambiado');
        } catch (x) { toast(x.message, false); }
      };
    }
    // Traer un HTML: <header>/lo de antes de <main> = encabezado, lo de después = pie, cada hijo de <main> (o cada franja) = un contenedor
    function partirHtml(texto) {
      const doc = new DOMParser().parseFromString(texto, 'text/html');
      const css = [...doc.querySelectorAll('style')].map((x) => x.textContent).join('\n'); doc.querySelectorAll('style').forEach((x) => x.remove());
      const head = [...doc.head.querySelectorAll('link[rel="stylesheet"],link[rel="preconnect"],link[rel="icon"],script')].map((x) => x.outerHTML);
      const js = [...doc.body.querySelectorAll('script:not([src])')].filter((x) => !/json/.test(x.type)).map((x) => x.textContent).join('\n;\n');
      head.push(...[...doc.body.querySelectorAll('script[src]')].map((x) => x.outerHTML)); doc.body.querySelectorAll('script').forEach((x) => x.remove());
      let raiz = doc.body, envoltura = '', clasePag = '';
      const uno = [...raiz.children]; if (uno.length === 1 && uno[0].tagName === 'DIV' && uno[0].querySelector('header,main,section')) { raiz = uno[0]; const cl = [...raiz.classList]; envoltura = cl.filter((c) => !/^pg-/.test(c)).join(' '); clasePag = cl.filter((c) => /^pg-/.test(c)).join(' '); }
      const hs = [...raiz.children], main = hs.find((x) => x.tagName === 'MAIN');
      let antes, cont, despues;
      if (main) { const i = hs.indexOf(main); antes = hs.slice(0, i); despues = hs.slice(i + 1); cont = [...main.children]; }
      else { const ih = hs.findIndex((x) => x.tagName === 'HEADER'), ifo = hs.findIndex((x) => x.tagName === 'FOOTER'); antes = hs.slice(0, ih + 1); despues = ifo >= 0 ? hs.slice(ifo) : []; cont = hs.slice(ih + 1, ifo >= 0 ? ifo : hs.length); }
      const nombre = (x) => String(x.id || x.querySelector('h1,h2,h3')?.textContent || x.className || x.tagName).replace(/\s+/g, ' ').trim().slice(0, 60);
      // Si el HTML trae Bootstrap, se usa el estándar (kit bootstrap) y no se repite su CSS/JS en el head
      const bs = head.some((h) => /bootstrap(@|\.min|\.bundle)/i.test(h)), hd = bs ? head.filter((h) => !/bootstrap(-icons)?(@|\.min|\.bundle|\/)/i.test(h)) : head;
      return { partes: { kit: bs ? 'bootstrap' : '', head: hd.join('\n'), css, js, encabezado: antes.map((x) => x.outerHTML).join('\n'), pie: despues.map((x) => x.outerHTML).join('\n'), envoltura }, clasePag, titulo: doc.title,
        contenedores: cont.map((x) => ({ tipo: 'contenedor', datos: { nombre: nombre(x), html: x.outerHTML } })) };
    }
    const fa = $('[data-imp-arch]', el);
    if (fa) fa.onchange = async () => {
      const f = fa.files[0]; fa.value = ''; if (!f) return;
      const r = partirHtml(await f.text()), sinPartes = !s.config.partes;
      if (!r.contenedores.length) return toast('No encontré franjas en ese HTML (busco <main> o <section> entre <header> y <footer>)', false);
      imp.innerHTML = `<div class="card-body p-2"><div class="small mb-2"><b>${esc(f.name)}</b>: encabezado ${r.partes.encabezado ? '✓' : '—'}, pie ${r.partes.pie ? '✓' : '—'}, estilo ${Math.round(r.partes.css.length / 1024)} KB, <b>${r.contenedores.length} contenedores</b>.</div>
        <div class="d-flex flex-wrap gap-2 align-items-center"><select class="form-select form-select-sm w-auto" data-imp-pag>${s.paginas.map((p) => opt(p.slug, `Reemplazar «${p.title}»`, pag.slug)).join('')}<option value="">Página nueva…</option></select>
        <input class="form-control form-control-sm w-auto" data-imp-slug placeholder="direccion-de-la-pagina" hidden>
        <div class="form-check"><input class="form-check-input" type="checkbox" id="impP" data-imp-partes${sinPartes ? ' checked' : ''}><label class="form-check-label small" for="impP">Usar su encabezado, pie y estilo para todo el sitio</label></div>
        <button class="btn btn-sm btn-primary" data-imp-ok>Traer</button><button class="btn btn-sm btn-outline-secondary" data-imp-x>Cancelar</button></div></div>`;
      imp.hidden = false;
      const sp = $('[data-imp-pag]', imp), ss = $('[data-imp-slug]', imp); sp.onchange = () => { ss.hidden = !!sp.value; };
      imp.onclick = async (e) => {
        if (e.target.closest('[data-imp-x]')) { imp.hidden = true; return; }
        if (!e.target.closest('[data-imp-ok]')) return;
        const slug = sp.value || ss.value.trim().toLowerCase(), previa = s.paginas.find((p) => p.slug === slug);
        if (!/^[a-z0-9][a-z0-9-]{0,38}$/.test(slug)) return toast('Escribe la dirección de la página (minúsculas y guiones)', false);
        try {
          if ($('[data-imp-partes]', imp).checked) await api(`${B}/sitios/${s.id}/config`, { method: 'PUT', body: { partes: { ...r.partes, clases: { ...(s.config.partes?.clases || {}), ...(r.clasePag ? { [slug]: r.clasePag } : {}) } } } });
          await api(`${B}/sitios/${s.id}/paginas/${slug}`, { method: 'PUT', body: { titulo: previa?.title || r.titulo.split(/[|–-]/)[0].trim() || slug, secciones: r.contenedores, seo_title: previa?.seo_title || r.titulo || undefined, seo_desc: previa?.seo_desc || undefined } });
          toast('HTML traído: ya puedes editarlo con clic'); imp.hidden = true; if (listo) listo(); else carga();
        } catch (x) { toast(x.message, false); }
      };
    };
    window.addEventListener('message', onMsg);
    el.onclick = async (e) => {
      const m = e.target.closest('[data-modo]');
      if (m?.dataset.modo === 'editar' && pag.blog) return toast('Las entradas se editan en «Blog», en el menú');
      if (m) { if (m.dataset.modo === 'editar' && idioma !== principal) return soloVer(); modo = m.dataset.modo; $$('[data-modo]', el).forEach((b) => b.classList.toggle('active', b === m)); return carga(); }
      if (e.target.closest('[data-nueva]')) return window.open(`${B}/sitios/${s.id}/vista?pagina=${encodeURIComponent(pag.slug)}`, '_blank', 'noopener');
      if (e.target.closest('[data-cancelar]')) { ed.hidden = true; return; }
      if (e.target.closest('[data-ok]') && sel?.startsWith('parte:')) { try { await guardarHtml({ parte: sel.slice(6) }, ta.value, 'Guardado'); } catch (x) { toast(x.message, false); } return; }
      if (e.target.closest('[data-ok]') && sel) {
        const [i, ruta] = sel.split('|'), secciones = structuredClone(pag.secciones), ks = ruta.split('.');
        let o = secciones[+i].datos; for (const k of ks.slice(0, -1)) o = o[k]; o[ks.at(-1)] = ruta === 'html' ? ta.value : ta.value.trim();
        try {
          await api(`${B}/sitios/${s.id}/paginas/${encodeURIComponent(pag.slug)}`, { method: 'PUT', body: { titulo: pag.title, secciones, seo_title: pag.seo_title || undefined, seo_desc: pag.seo_desc || undefined, orden: pag.orden } });
          pag.secciones = secciones; toast('Texto cambiado'); carga();
        } catch (x) { toast(x.message, false); }
      }
    };
    $('[data-pag]', el).onchange = (e) => {
      bajo = 0; pag = s.paginas.find((p) => p.slug === e.target.value) || { slug: 'blog', title: 'Blog', secciones: [], blog: true };
      if (pag.blog && modo === 'editar') { modo = ''; $$('[data-modo]', el).forEach((b) => b.classList.toggle('active', b.dataset.modo === '')); toast('Las entradas se editan en «Blog», en el menú'); }
      carga();
    };
    eq.onchange = calor;
    const si = $('[data-idi]', el);
    if (si) si.onchange = () => { idioma = si.value; if (idioma !== principal && modo === 'editar') { modo = ''; $$('[data-modo]', el).forEach((b) => b.classList.toggle('active', b.dataset.modo === '')); soloVer(); } carga(); };
    panelIdiomas($('[data-idiomas]', el), s, listo || (() => {}));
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
        <div class="col-md-6"><div class="form-check form-switch"><input class="form-check-input" type="checkbox" id="bSub" name="suscripcion"${b.suscripcion !== false ? ' checked' : ''}${RO ? ' disabled' : ''}><label class="form-check-label" for="bSub">Cuadro «Recibe lo nuevo por correo» (los suscriptores quedan en Marketing)</label></div></div>
        <div class="col-md-6"><div class="form-check form-switch"><input class="form-check-input" type="checkbox" id="bAvi" name="avisar"${b.avisar !== false ? ' checked' : ''}${RO ? ' disabled' : ''}><label class="form-check-label" for="bAvi">Al publicar, dejar lista en Marketing la difusión por correo a los suscriptores</label></div></div>
      </div>${guardarBtn('Guardar blog')}<div class="small text-body-secondary mt-2" data-blog-cifras></div></div></div>
      <div class="d-flex flex-wrap gap-2 align-items-center mb-2"><h3 class="h6 mb-0 me-auto">Entradas</h3>
        <select class="form-select form-select-sm w-auto" data-fest><option value="">Todas</option><option value="publicada">Publicadas</option><option value="programada">Programadas</option><option value="borrador">Borradores</option></select>
        <input class="form-control form-control-sm w-auto" type="search" placeholder="Buscar…" data-fq>
        ${RO ? '' : '<button class="btn btn-sm btn-primary" data-nueva-e><i class="bi bi-plus-lg"></i> Nueva entrada</button>'}</div>
      <div data-lista-e><p class="text-body-secondary">Cargando…</p></div>`;
    alGuardar(el, async () => { const v = leer(el); await api(`${B}/sitios/${s.id}/config`, { method: 'PUT', body: { blog: { ...b, activo: v.activo, titulo: v.titulo, intro: v.intro, suscripcion: v.suscripcion, avisar: v.avisar, autor: { nombre: v.autor_nombre, foto: v.autor_foto, bio: v.autor_bio } } } }); listo(); });
    api(`${B}/sitios/${s.id}/blog/resumen`).then((r) => { const c = $('[data-blog-cifras]', el); if (c) c.innerHTML = `<i class="bi bi-book"></i> ${r.lecturas} lecturas · <i class="bi bi-heart"></i> ${r.me_gusta} me gusta · <i class="bi bi-envelope"></i> ${r.suscriptores} ${r.suscriptores === 1 ? 'suscriptor' : 'suscriptores'} (Marketing → Suscriptores)`; }).catch(() => {});
    const EST = { publicada: ['ok', 'Publicada'], programada: ['soon', 'Programada'], borrador: ['free', 'Borrador'] };
    const pintar = async () => {
      const box = $('[data-lista-e]', el), qs = new URLSearchParams({ estado: $('[data-fest]', el).value, q: $('[data-fq]', el).value.trim() });
      let rows; try { rows = (await api(`${B}/sitios/${s.id}/entradas?${qs}`)).rows; } catch (x) { box.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
      box.innerHTML = rows.length ? `<div class="table-responsive"><table class="table table-sm table-hover align-middle"><thead><tr><th></th><th>Título</th><th>Publicada</th><th>Categoría</th><th class="text-end">Lecturas</th><th class="text-end"><i class="bi bi-heart" title="Me gusta"></i></th></tr></thead><tbody>
        ${rows.map((p) => `<tr role="button" data-e="${p.id}" title="Abrir"><td style="width:64px">${p.cover_url ? `<img src="${esc(p.cover_url)}" alt="" class="rounded" style="width:56px;height:36px;object-fit:cover">` : '<i class="bi bi-journal-text text-body-secondary fs-4"></i>'}</td>
          <td class="fw-semibold">${esc(p.title)}${p.featured ? ' <i class="bi bi-star-fill text-warning small"></i>' : ''}</td>
          <td><div class="form-check form-switch mb-0 d-flex align-items-center gap-2" data-no-abrir><input class="form-check-input" type="checkbox" role="switch" data-pub="${p.id}" aria-label="Publicada"${p.estado !== 'borrador' ? ' checked' : ''}${RO ? ' disabled' : ''}>${p.estado === 'programada' ? chip(...EST.programada) : ''}</div></td>
          <td class="small">${esc(p.category || '—')}<div class="text-body-secondary">${fecha(p.published_at || p.updated_at)}</div></td><td class="text-end">${p.views}</td><td class="text-end">${p.likes || 0}</td></tr>`).join('')}</tbody></table></div>`
        : `<div class="text-center text-body-secondary py-4"><i class="bi bi-journal-text fs-2"></i><p class="mb-0">${b.activo ? 'Aún no hay entradas.' : 'Activa el blog y escribe la primera entrada (o pídesela a la IA).'}</p></div>`;
    };
    el.onclick = (e) => { if (e.target.closest('[data-no-abrir]')) return; if (e.target.closest('[data-nueva-e]')) return editorEntrada(s, null, pintar); const r = e.target.closest('[data-e]'); if (r) editorEntrada(s, +r.dataset.e, pintar); };
    // Publicar o quitar de línea desde la misma tabla (lo demás de la entrada no cambia)
    $('[data-lista-e]', el).addEventListener('change', async (e) => {
      const sw = e.target.closest('[data-pub]'); if (!sw) return;
      sw.disabled = true;
      try { const r = await api(`${B}/sitios/${s.id}/entradas`, { method: 'POST', body: { id: +sw.dataset.pub, status: sw.checked ? 'publicada' : 'borrador' } }); toast(r.estado === 'publicada' ? 'Publicada' : r.estado === 'programada' ? 'Programada' : 'Quedó en borrador'); }
      catch (x) { toast(x.message, false); sw.checked = !sw.checked; }
      sw.disabled = false; pintar();
    });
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

  // Entrada del blog en un modal: escribir a la izquierda y verla en vivo a la derecha (lo escrito sin guardar), publicar o no con un interruptor.
  async function editorEntrada(s, eid, alCerrar) {
    const mo = document.createElement('div'); mo.className = 'modal fade'; mo.tabIndex = -1;
    mo.innerHTML = '<div class="modal-dialog modal-fullscreen"><div class="modal-content"><div class="modal-body"><p class="text-body-secondary">Cargando…</p></div></div></div>';
    document.body.appendChild(mo);
    const M = new bootstrap.Modal(mo); let cambio = false;
    mo.addEventListener('hidden.bs.modal', () => { mo.remove(); if (cambio) alCerrar(); });
    M.show();
    const el = $('.modal-content', mo);
    await pintarEntrada(el, s, eid, () => { cambio = true; }, () => M.hide());
  }
  async function pintarEntrada(el, s, eid, marcar, cerrar) {
    let p = { title: '', slug: '', excerpt: '', content: '', category: '', tags: '', author: '', status: 'borrador', featured: 0, published_at: null, seo_title: '', seo_desc: '' }, cover;
    if (eid) try { p = await api(`${B}/sitios/${s.id}/entradas/${eid}`); } catch (x) { toast(x.message, false); return cerrar(); }
    const local = (ms) => (ms ? new Date(ms - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');
    el.innerHTML = `<div class="modal-header gap-2 flex-wrap py-2">
        <h2 class="modal-title h6 me-auto text-truncate" style="max-width:40vw">${eid ? esc(p.title) : 'Nueva entrada'}</h2>
        <div class="form-check form-switch mb-0"><input class="form-check-input" type="checkbox" role="switch" id="ePub" data-pub-e${p.status === 'publicada' ? ' checked' : ''}${RO ? ' disabled' : ''}><label class="form-check-label small fw-semibold" for="ePub">Publicada</label></div>
        ${RO ? '' : '<button class="btn btn-sm btn-outline-primary" data-ia-e><i class="bi bi-stars"></i> Pedir a la IA</button><button class="btn btn-sm btn-primary" data-guardar-e><i class="bi bi-check2"></i> Guardar</button>'}
        ${eid && ADMIN ? '<button class="btn btn-sm btn-outline-danger" data-borrar-e title="Borrar"><i class="bi bi-trash"></i></button>' : ''}
        <button type="button" class="btn-close ms-1" data-cerrar-e aria-label="Cerrar"></button></div>
      <div class="modal-body p-0"><div class="row g-0 h-100">
        <div class="col-lg-5 border-end p-3 overflow-auto" style="max-height:calc(100vh - 62px)" data-form-e><div class="row g-2">
          ${campo('Título', `<input class="form-control form-control-lg" name="title" value="${esc(p.title)}" required>`, 'col-12')}
          ${campo('Resumen', `<textarea class="form-control" name="excerpt" rows="2">${esc(p.excerpt || '')}</textarea>`, 'col-12', 'Sale en las tarjetas y en Google.')}
          <div class="col-12"><div class="d-flex align-items-center gap-2 mb-1"><label class="form-label small fw-semibold mb-0 me-auto">Contenido (## títulos, **negrita**, listas, [enlace](url))</label>
            ${RO ? '' : '<label class="btn btn-sm btn-outline-secondary mb-0"><i class="bi bi-image"></i> Insertar foto<input type="file" accept="image/*" hidden data-foto-e></label>'}</div>
            <textarea class="form-control font-monospace" name="content" rows="16">${esc(p.content || '')}</textarea></div>
          ${campo('Categoría', `<input class="form-control" name="category" value="${esc(p.category || '')}">`, 'col-6')}
          ${campo('Fecha de publicación', `<input class="form-control" type="datetime-local" name="published_at" value="${local(p.published_at)}">`, 'col-6', 'Futura = programada')}
          ${campo('Etiquetas', `<input class="form-control" name="tags" value="${esc(p.tags || '')}" placeholder="a, b, c">`, 'col-6')}
          ${campo('Autor', `<input class="form-control" name="author" value="${esc(p.author || '')}" placeholder="${esc(s.config.blog?.autor?.nombre || '')}">`, 'col-6')}
          <div class="col-12"><div class="form-check"><input class="form-check-input" type="checkbox" name="featured" id="eFeat"${p.featured ? ' checked' : ''}><label class="form-check-label" for="eFeat">Destacada (va primero en el blog)</label></div></div>
          <div class="col-12"><label class="form-label small fw-semibold mb-1">Portada</label><div class="border rounded p-2 text-center" data-cov>${p.cover_url ? `<img src="${esc(p.cover_url)}" class="img-fluid rounded" alt="" style="max-height:160px">` : '<span class="small text-body-secondary">Sin portada</span>'}</div>
            ${RO ? '' : `<div class="d-flex flex-wrap gap-1 mt-1"><label class="btn btn-sm btn-outline-secondary mb-0">Subir<input type="file" accept="image/*" hidden data-cov-f></label><button class="btn btn-sm btn-outline-secondary" data-cov-m>Portada de marca</button><button class="btn btn-sm btn-link text-danger" data-cov-x>Quitar</button></div>`}</div>
          <details class="col-12"><summary class="small fw-semibold">Google: dirección, título y descripción</summary><div class="row g-2 mt-1">
            ${campo('Dirección', `<input class="form-control" name="slug" value="${esc(p.slug || '')}" placeholder="sale del título">`, 'col-12')}
            ${campo('Título SEO', `<input class="form-control" name="seo_title" value="${esc(p.seo_title || '')}">`, 'col-12')}
            ${campo('Descripción SEO', `<textarea class="form-control" name="seo_desc" rows="2">${esc(p.seo_desc || '')}</textarea>`, 'col-12')}</div></details>
        </div></div>
        <div class="col-lg-7 bg-body-tertiary d-flex flex-column" style="min-height:60vh">
          <div class="small text-body-secondary px-3 py-1 d-flex align-items-center gap-2"><i class="bi bi-eye"></i><span class="me-auto">Así se ve (se actualiza mientras escribes, sin guardar)</span><span data-estado-v></span></div>
          ${eid ? '<iframe class="flex-grow-1 w-100 border-0 bg-white" title="Vista de la entrada" data-vista-e style="min-height:60vh"></iframe>' : '<div class="flex-grow-1 d-grid text-center text-body-secondary p-4" style="place-items:center"><div><i class="bi bi-journal-text fs-1"></i><p class="mb-0">Guarda el borrador y aquí la ves tal como queda en el blog.</p></div></div>'}
        </div></div></div>`;
    const form = $('[data-form-e]', el), ta = $('[name=content]', el), fr = $('[data-vista-e]', el);
    const verCov = (u) => { $('[data-cov]', el).innerHTML = u ? `<img src="${esc(u)}" class="img-fluid rounded" alt="" style="max-height:160px">` : '<span class="small text-body-secondary">Sin portada</span>'; };
    // Vista en vivo: manda lo escrito y pinta la entrada con el diseño del blog (no guarda nada)
    let tv, nv = 0;
    const vista = async () => {
      if (!fr) return; const n = ++nv, v = leer(form), est = $('[data-estado-v]', el);
      est.textContent = 'actualizando…';
      try {
        const r = await fetch(`${B}/sitios/${s.id}/entradas/${eid}/vista`, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json', 'x-app': '1' }, body: JSON.stringify({ title: v.title, excerpt: v.excerpt, content: ta.value, category: v.category, tags: v.tags, author: v.author }) });
        const html = await r.text(); if (n !== nv) return;
        let y = 0; try { y = fr.contentWindow?.scrollY || 0; } catch (_) { /* aislada */ }
        if (/sandbox/.test(r.headers.get('content-security-policy') || '')) fr.setAttribute('sandbox', 'allow-scripts allow-popups allow-popups-to-escape-sandbox');   // HTML propio: aislado
        fr.srcdoc = html; fr.onload = () => { try { fr.contentWindow.scrollTo(0, y); } catch (_) { /* sin acceso */ } };
        est.textContent = '';
      } catch (_) { est.textContent = 'sin vista'; }
    };
    form.oninput = () => { clearTimeout(tv); tv = setTimeout(vista, 700); };
    vista();
    const guardar = async (extra = {}) => {
      const v = leer(form); if (!v.title) throw new Error('Falta el título');
      const r = await api(`${B}/sitios/${s.id}/entradas`, { method: 'POST', body: { ...v, id: eid || undefined, content: ta.value, featured: v.featured, status: $('[data-pub-e]', el).checked ? 'publicada' : 'borrador', published_at: v.published_at ? Date.parse(v.published_at) : null, ...(cover !== undefined ? { cover } : {}), ...extra } });
      marcar(); cover = undefined;
      toast(r.estado === 'publicada' ? 'Publicada' : r.estado === 'programada' ? 'Programada' : 'Borrador guardado');
      if (r.aviso_suscriptores?.creada) toast(`Quedó lista en Marketing → Difusión el aviso a ${r.aviso_suscriptores.total} ${r.aviso_suscriptores.total === 1 ? 'suscriptor' : 'suscriptores'}`);
      return r;
    };
    el.onclick = async (e) => {
      try {
        if (e.target.closest('[data-cerrar-e]')) return cerrar();
        if (e.target.closest('[data-ia-e]')) { const v = leer(form); const q = `En el blog del sitio «${s.name}» (id ${s.id}) ${eid ? `mejora la entrada id ${eid} «${v.title}»` : `escribe un borrador${v.title ? ` titulado «${v.title}»` : ''}`} con sitios.blog_guardar_entrada. Usa solo datos reales; déjala en borrador.`; if (window.DwIA?.ask) return window.DwIA.ask(q); await navigator.clipboard.writeText(q); return toast('Pedido copiado: pégalo en Claude'); }
        if (e.target.closest('[data-cov-m]')) { cover = await portadaMarca(s, leer(form)); verCov(cover); return toast('Portada lista: guarda para conservarla'); }
        if (e.target.closest('[data-cov-x]')) { cover = ''; verCov(''); return; }
        if (e.target.closest('[data-borrar-e]')) { if (!await confirm(`¿Borrar «${p.title}»? No se puede deshacer.`)) return; await api(`${B}/sitios/${s.id}/entradas/${eid}`, { method: 'DELETE' }); toast('Borrada'); marcar(); return cerrar(); }
        const g = e.target.closest('[data-guardar-e]');
        if (g) { g.disabled = true; const r = await guardar(); if (!eid) return pintarEntrada(el, s, r.id, marcar, cerrar); g.disabled = false; $('.modal-title', el).textContent = leer(form).title; vista(); }
      } catch (x) { toast(x.message, false); $$('[data-guardar-e]', el).forEach((b) => { b.disabled = false; }); }
    };
    el.onchange = async (e) => {
      // Publicar o no: el interruptor guarda de una vez (si la entrada ya existe)
      if (e.target.matches('[data-pub-e]')) { if (!eid) return; try { await guardar(); } catch (x) { toast(x.message, false); e.target.checked = !e.target.checked; } return; }
      const f = e.target.files?.[0]; if (!f) return;
      try {
        const { url } = await reducir(f);
        if (e.target.matches('[data-cov-f]')) { cover = url; verCov(url); }
        if (e.target.matches('[data-foto-e]')) { const r = await api(`${B}/sitios/${s.id}/blog/imagenes`, { method: 'POST', body: { data: url, entrada_id: eid || undefined } }); const pos = ta.selectionStart || ta.value.length; ta.setRangeText(`\n![${f.name.replace(/\.[a-z]+$/i, '')}](${r.url})\n`, pos, pos, 'end'); toast('Foto insertada'); vista(); }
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
    el.innerHTML = `<h3 class="h6"><i class="bi bi-globe2"></i> Dominio</h3>${ia(`Pon el sitio en su propio dominio (miclub.org). Si el dominio está en Cloudflare de Diwilo, queda listo solo; si lo compraste en otro lado, aquí te decimos qué registro poner en tu DNS (un <b>CNAME</b> hacia <b>${esc(d.destino_cname)}</b>).${d.publicado ? '' : ' Recuerda publicar el sitio para que se vea.'}`)}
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

  // En vivo: cómo está el sitio ahora (estado, dirección, páginas) y sus visitas
  function panelVivo(el, s) {
    const dir = s.dominio || (s.slug === 'diwilo' && DIWILO ? 'diwilo.com' : `/s/${s.slug}/`);
    el.innerHTML = `<div class="card mb-3"><div class="card-body d-flex flex-wrap gap-3 align-items-center">
        <div class="me-auto"><div class="fw-semibold">${esc(dir)} ${chip(...(ESTADO[s.status] || ['free', s.status]))}</div>
          <div class="small text-body-secondary">${s.paginas.length} ${s.paginas.length === 1 ? 'página' : 'páginas'}${s.version ? ` · versión ${s.version} publicada` : ''}${s.config?.blog?.activo ? ' · con blog' : ''}</div></div>
        <a class="btn btn-sm btn-outline-primary" href="${s.slug === 'diwilo' && DIWILO ? 'https://diwilo.com/' : s.status === 'publicado' && !EN_ADMIN ? `/s/${s.slug}/` : `${B}/sitios/${s.id}/vista`}" target="_blank" rel="noopener"><i class="bi bi-box-arrow-up-right"></i> Ver el sitio</a></div></div><div data-visitas></div>`;
    return s.slug === 'diwilo' && DIWILO ? tablero($('[data-visitas]', el)) : tablero($('[data-visitas]', el), s);
  }
  // Estadísticas: en diwilo.com salen del panel (/admin/api); en los demás sitios, del medidor del sitio publicado (con sitio = s). Visitas, en línea ahora, actividad en tiempo real (cada 10 s), páginas, de dónde llegan, campañas, países y dispositivos
  const cargarViz = () => (window.DwViz ? Promise.resolve() : new Promise((ok) => { const j = document.createElement('script'); j.src = `${EN_ADMIN ? '/admin/m/' : '/m/'}dwviz.js`; j.onload = j.onerror = () => ok(); document.head.appendChild(j); }));
  const bandera = (cc) => (cc && cc.length === 2 ? String.fromCodePoint(...[...cc.toUpperCase()].map((c) => 127397 + c.charCodeAt(0))) : '·');
  const hace = (ts) => { const x = Math.round((Date.now() - ts) / 1000); return x < 60 ? `${x}s` : x < 3600 ? `${Math.round(x / 60)}m` : x < 86400 ? `${Math.round(x / 3600)}h` : `${Math.round(x / 86400)}d`; };
  const EVENTO = { pageview: ['bi-eye', 'Visita'], click_whatsapp: ['bi-whatsapp', 'Clic WhatsApp'], chat_open: ['bi-chat-dots', 'Abrió el chat'], lead: ['bi-person-plus', 'Nuevo lead'], cta: ['bi-cursor', 'Clic en botón'] };
  async function tablero(el, sitio = null) {
    let dias = 7, timer = null;
    const get = (q) => sitio ? api(`${B}/sitios/${sitio.id}/${q === 'live' ? 'envivo' : q.replace('stats?days', 'estadisticas?dias')}`) : fetch(`/admin/api/${q}`, { credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`Error ${r.status}`))));
    const n = (v) => Number(v || 0).toLocaleString('es-CO');
    el.innerHTML = `<div class="d-flex flex-wrap align-items-center gap-2 mb-2"><h3 class="h6 mb-0 me-auto">Estadísticas de ${sitio ? esc(sitio.dominio || sitio.name) : 'diwilo.com'}</h3>
        <div class="btn-group btn-group-sm" data-rango>${[[1, '24 h'], [7, '7 días'], [30, '30 días'], [90, '90 días']].map(([d, x]) => `<button class="btn btn-outline-secondary${d === dias ? ' active' : ''}" data-d="${d}">${x}</button>`).join('')}</div></div>
      <div class="mb-3" data-kpis></div>
      <div class="row g-3 mb-3"><div class="col-lg-7"><div class="card h-100"><div class="card-body"><h4 class="h6">Visitas por día</h4><div data-serie></div></div></div></div>
        <div class="col-lg-5"><div class="card h-100"><div class="card-body"><h4 class="h6"><span class="spinner-grow spinner-grow-sm text-success me-1" role="status" aria-hidden="true"></span>Actividad en tiempo real</h4><div class="small" data-feed style="max-height:280px;overflow:auto"></div></div></div></div></div>
      <div class="row g-3">${[['pages', 'Páginas más vistas'], ['refs', 'De dónde llegan'], ['utm', 'Campañas (UTM)'], ['countries', 'Países'], ['devices', 'Dispositivos']].map(([k, x]) => `<div class="col-md-6 col-xl-4"><div class="card h-100"><div class="card-body"><h4 class="h6">${x}</h4><div data-r="${k}"></div></div></div></div>`).join('')}</div>${sitio ? `<div class="mt-3" data-lectura></div><p class="small text-body-secondary mt-2 mb-0">${sitio.status === 'publicado' ? 'Se cuenta solo el sitio publicado, sin cookies ni datos personales.' : 'Las visitas se cuentan cuando el sitio está publicado.'}</p>` : ''}`;
    await cargarViz();
    const V = window.DwViz;
    const dominio = (r) => { try { return new URL(r).hostname.replace(/^www\./, ''); } catch { return r || '(directo)'; } };
    const pagina = (k) => { if (!sitio) return k || '/'; const g = String(k || '').replace(/\.html$/, ''); return g === 'index' ? 'Inicio' : g === 'blog' ? 'Blog' : g.startsWith('blog/') ? `Blog: ${g.slice(5).replace(/-/g, ' ')}` : sitio.paginas.find((x) => x.slug === g)?.title || g; };
    const NOMBRE = { pages: pagina, refs: dominio, utm: (k) => k || '—', countries: (k) => `${bandera(k)} ${k || '—'}`, devices: (k) => k || '—' };
    async function stats() {
      let s; try { s = await get(`stats?days=${dias}`); } catch (x) { $('[data-kpis]', el).innerHTML = `<p class="text-danger small">${esc(x.message)}</p>`; return; }
      const k = s.kpi || {};
      V.kpis($('[data-kpis]', el), [
        { titulo: 'En línea ahora', valor: n(s.live), icono: 'bi-broadcast', tono: 'ok', activo: s.live > 0, attrs: 'data-en-linea' },
        { titulo: 'Visitas', valor: n(k.views), detalle: `${n(k.visitors)} visitantes únicos`, icono: 'bi-eye' },
        { titulo: sitio ? 'Mensajes del formulario' : 'Leads', valor: n(k.leads), icono: 'bi-person-plus', activo: k.leads > 0 },
        ...(sitio ? [] : [{ titulo: 'Chats IA', valor: n(k.chats), icono: 'bi-chat-dots', activo: k.chats > 0 }]),
        { titulo: 'Clics WhatsApp', valor: n(k.whatsapp), icono: 'bi-whatsapp', activo: k.whatsapp > 0 },
        sitio ? { titulo: 'Clics en botones', valor: n(k.botones), icono: 'bi-cursor', activo: k.botones > 0 } : { titulo: 'Clics en links', valor: n(k.link_clicks), icono: 'bi-link-45deg', activo: k.link_clicks > 0 }]);
      const mapa = Object.fromEntries((s.series || []).map((r) => [r.date, r])), et = [], vis = [], uni = [];
      for (let i = Math.max(1, dias) - 1; i >= 0; i--) { const d = new Date(Date.now() - (sitio ? 18000000 : 0) - i * 86400000).toISOString().slice(0, 10), r = mapa[d] || {}; et.push(new Date(`${d}T12:00:00Z`).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })); vis.push(r.views || 0); uni.push(r.visitors || 0); }
      V.barras($('[data-serie]', el), { etiquetas: et, series: [{ nombre: 'Visitas', datos: vis }, { nombre: 'Visitantes', datos: uni }], fmt: n });
      for (const [key, f] of Object.entries(NOMBRE)) {
        const filas = (s[key] || []).map((r) => ({ nombre: f(r.k), valor: r.n })), box = $(`[data-r="${key}"]`, el);
        if (filas.length) V.ranking(box, filas, { fmt: n }); else box.innerHTML = '<p class="small text-body-secondary mb-0">Sin datos en este periodo.</p>';
      }
      const lec = $('[data-lectura]', el);
      if (lec) lec.innerHTML = s.por_pagina?.length ? `<div class="card"><div class="card-body"><h4 class="h6">Lectura por página</h4><div class="table-responsive"><table class="table table-sm align-middle mb-0"><thead><tr><th>Página</th><th class="text-end">Vistas</th><th class="text-end">Clics</th><th class="text-end">Bajan hasta</th></tr></thead><tbody>
        ${s.por_pagina.map((p) => `<tr><td>${esc(pagina(p.pagina))}</td><td class="text-end">${n(p.vistas)}</td><td class="text-end">${n(p.clics)}</td><td class="text-end">${p.bajo == null ? '—' : `${p.bajo}%`}</td></tr>`).join('')}</tbody></table></div></div></div>` : '';
    }
    async function vivo() {
      let d; try { d = await get('live'); } catch (_) { return; }
      const feed = $('[data-feed]', el); if (!feed) return;
      feed.innerHTML = d.events?.length ? d.events.map((e) => { const [ic, nom] = EVENTO[e.type] || ['bi-lightning-charge', e.type]; return `<div class="d-flex gap-2 align-items-center py-1 border-bottom"><span class="text-body-secondary font-monospace" style="width:34px">${hace(e.ts)}</span><i class="bi ${ic}"></i><span class="flex-grow-1 text-truncate">${esc(nom)} · ${esc(e.label || (e.path ? pagina(e.path) : ''))}</span><span class="text-body-secondary">${bandera(e.country)} ${esc(e.device || '')}</span></div>`; }).join('')
        : '<p class="text-body-secondary mb-0">Sin actividad en los últimos 30 minutos.</p>';
      const v = $('[data-en-linea] .v', el); if (v) v.textContent = n((d.live || []).length);
    }
    $('[data-rango]', el).onclick = (e) => { const b = e.target.closest('[data-d]'); if (!b) return; dias = +b.dataset.d; $$('[data-d]', el).forEach((x) => x.classList.toggle('active', x === b)); stats(); };
    await stats(); vivo();
    let i = 0;
    timer = setInterval(() => { if (!document.body.contains(el)) return clearInterval(timer); if (document.hidden) return; vivo(); if (++i % 6 === 0) stats(); }, 10000);
  }

  // 8. Publicar, versiones y borrar
  async function panelPublicar(el, s, listo) {
    let d; try { d = await api(`${B}/sitios/${s.id}/detalle`); } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    const tieneInicio = d.paginas.some((p) => p.slug === 'inicio');
    el.innerHTML = `<h3 class="h6"><i class="bi bi-globe"></i> Publicar</h3>${ia('Publicar guarda una versión fija de todas las páginas y la deja en línea en su dirección. Lo que cambies después queda en borrador hasta volver a publicar.')}
      <div class="card mb-3"><div class="card-body d-flex flex-wrap gap-3 align-items-center">
        <div class="me-auto"><div class="fw-semibold">/s/${esc(d.slug)}/ ${chip(...(ESTADO[d.status] || ['free', d.status]))}</div>
          <div class="small text-body-secondary">${d.paginas.length} ${d.paginas.length === 1 ? 'página' : 'páginas'}${tieneInicio ? '' : ' · falta la página «inicio»'}</div></div>
        ${ADMIN ? `${d.status === 'publicado' ? '<button class="btn btn-outline-secondary" data-pub="0">Despublicar</button>' : ''}
          <button class="btn btn-primary" data-pub="1" ${tieneInicio ? '' : 'disabled'}><i class="bi bi-globe"></i> ${d.status === 'publicado' ? 'Publicar cambios' : 'Publicar'}</button>` : '<span class="small text-body-secondary">Solo el administrador publica.</span>'}
      </div></div>
      <h3 class="h6">Versiones</h3>
      ${d.versiones.length ? `<ul class="list-group mb-3">${d.versiones.map((v) => `<li class="list-group-item small d-flex gap-2"><b>v${v.version}</b><span>${fecha(v.created_at)}</span><span class="text-body-secondary">${esc(v.nota || '')}</span></li>`).join('')}</ul>` : '<p class="small text-body-secondary">Aún no se ha publicado.</p>'}
      ${ADMIN ? `<div class="card mb-3"><div class="card-body"><h3 class="h6"><i class="bi bi-file-earmark-zip"></i> Copia de seguridad</h3>
        <p class="small text-body-secondary mb-2">Descarga un .zip a tu computador con el sitio listo para abrir (<code>sitio/index.html</code>) o subir a cualquier hosting, todo lo editable (<code>sitio.json</code>: diseño, páginas, idiomas y blog), las entradas en Markdown con sus fotos y los mensajes del formulario. Con «Restaurar una copia aquí» vuelves este sitio a como estaba en esa copia.</p>
        <div class="d-flex flex-wrap gap-2"><button class="btn btn-outline-primary" data-copia><i class="bi bi-download"></i> Descargar copia (.zip)</button>${restaurarInput('Restaurar una copia aquí')}</div></div></div>
      <button class="btn btn-sm btn-outline-danger" data-del><i class="bi bi-trash"></i> Borrar sitio</button>` : ''}`;
    alRestaurar(el, s);
    el.onclick = async (e) => {
      const p = e.target.closest('[data-pub]'), cz = e.target.closest('[data-copia]');
      if (cz) return descargarCopia(s, cz);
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

  // ───────── Copia de seguridad (.zip) ─────────
  async function descargarCopia(s, btn) {
    btn.disabled = true; const t0 = btn.innerHTML; btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Preparando…';
    try {
      const r = await fetch(`${B}/sitios/${s.id}/copia`, { credentials: 'same-origin' });
      if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error(d.error || `Error ${r.status}`); }
      const nombre = (r.headers.get('content-disposition') || '').match(/filename="([^"]+)"/)?.[1] || `sitio-${s.slug}.zip`, url = URL.createObjectURL(await r.blob());
      const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast('Copia descargada: guárdala en tu computador');
    } catch (x) { toast(x.message, false); } finally { btn.disabled = false; btn.innerHTML = t0; }
  }
  // Lee un .zip en el navegador (el de la copia va sin comprimir; si lo volvieron a comprimir, se descomprime con DecompressionStream)
  async function leerZip(file) {
    const buf = new Uint8Array(await file.arrayBuffer()), dv = new DataView(buf.buffer), dec = new TextDecoder();
    let fin = -1; for (let i = buf.length - 22; i >= Math.max(0, buf.length - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { fin = i; break; }
    if (fin < 0) throw new Error('Ese archivo no es un .zip');
    const n = dv.getUint16(fin + 10, true), ent = {}; let p = dv.getUint32(fin + 16, true);
    for (let k = 0; k < n; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('El .zip está dañado');
      const metodo = dv.getUint16(p + 10, true), tam = dv.getUint32(p + 20, true), ln = dv.getUint16(p + 28, true), lx = dv.getUint16(p + 30, true), lc = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      const nombre = dec.decode(buf.subarray(p + 46, p + 46 + ln)); p += 46 + ln + lx + lc;
      const ini = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
      ent[nombre] = { metodo, datos: buf.subarray(ini, ini + tam) };
    }
    const raiz = (Object.keys(ent).find((k) => /(^|\/)sitio\.json$/.test(k)) || '').replace(/sitio\.json$/, '');
    const bytes = async (n) => { const e = ent[raiz + n]; if (!e) return null; if (e.metodo === 0) return e.datos; if (e.metodo !== 8) throw new Error('El .zip usa una compresión que no se puede leer');
      return new Uint8Array(await new Response(new Blob([e.datos]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); };
    return { hay: !!(raiz + 'sitio.json' in ent), texto: async (n) => { const b = await bytes(n); return b ? dec.decode(b) : null; }, bytes };
  }
  const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', avif: 'image/avif' };
  const aUrl = (u, nombre) => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(new Blob([u], { type: MIME[(nombre.split('.').pop() || '').toLowerCase()] || 'application/octet-stream' })); });
  // Restaurar: crea un sitio NUEVO en borrador con las mismas rutas de la API (diseño, configuración, fotos, páginas, idiomas, blog)
  // Restaurar: con destino (el sitio del negocio) REEMPLAZA su contenido con el de la copia; sin destino crea el sitio. Usa las rutas normales de la API.
  async function restaurarCopia(file, destino = null) {
    let z, d;
    try { z = await leerZip(file); d = JSON.parse(await z.texto('sitio.json') || 'null'); } catch (x) { return toast(x.message, false); }
    if (!d || d.formato !== 'diwilo-sitio') return toast('Ese .zip no es una copia de un sitio de Diwilo (falta sitio.json)', false);
    const x = d.sitio || {}, cuantos = `${(d.paginas || []).length} páginas, ${(d.entradas || []).length} entradas del blog`;
    if (!await confirm(destino ? `¿Volver «${destino.name}» a la copia «${x.nombre}» (${cuantos})? Se reemplazan el diseño, la configuración, las páginas, las fotos y las entradas que trae la copia, y se borran las páginas que no estén en ella. Si quieres guardar lo de ahora, descarga antes su copia.`
      : `¿Crear el sitio web desde la copia «${x.nombre}» (${cuantos})? Queda en borrador.`)) return;
    const avance = (t) => { root.innerHTML = `<div class="text-center py-5"><div class="spinner-border text-primary"></div><p class="mt-3 mb-0">${esc(t)}</p><p class="small text-body-secondary">No cierres esta pantalla.</p></div>`; };
    const errores = [];
    try {
      let id, cfg = { ...(x.config || {}) };
      if (destino) {
        id = destino.id;
        avance('Restaurando la configuración…');
        await api(`${B}/sitios/${id}/config`, { method: 'PUT', body: cfg }).catch(async (e) => { if (e.status === 403 && cfg.marco) { delete cfg.marco; return api(`${B}/sitios/${id}/config`, { method: 'PUT', body: cfg }); } throw e; }).catch((e) => errores.push(`Configuración: ${e.message}`));
      } else {
        avance('Creando el sitio…');
        let nuevo = null;
        for (let i = 0; i < 6 && !nuevo; i++) {
          const slug = `${x.direccion || 'sitio'}${i ? `-${i + 1}` : ''}`.slice(0, 40);
          try { nuevo = await api(`${B}/sitios`, { method: 'POST', body: { name: String(x.nombre || 'Sitio').slice(0, 120), slug, tipo: x.tipo, frase: x.frase || '', config: cfg } }); }
          catch (e) { if (e.status === 409 && /dirección/.test(e.message)) continue; if (e.status === 403 && cfg.marco) { delete cfg.marco; i--; continue; } throw e; }
        }
        if (!nuevo) throw new Error('No encontré una dirección libre para el sitio');
        id = nuevo.id;
      }
      const S = `${B}/sitios/${id}`;
      if (x.diseno) await api(`${S}/diseno`, { method: 'PUT', body: x.diseno }).catch((e) => errores.push(`Diseño: ${e.message}`));
      for (const [i, im] of (d.imagenes || []).entries()) {
        avance(`Fotos del sitio ${i + 1} de ${d.imagenes.length}…`);
        try { const b = await z.bytes(im.archivo); if (b) await api(`${S}/imagenes/${encodeURIComponent(im.nombre)}`, { method: 'PUT', body: { dataUrl: await aUrl(b, im.nombre), alt: im.alt || undefined } }); } catch (e) { errores.push(`${im.nombre}: ${e.message}`); }
      }
      for (const [i, p] of (d.paginas || []).entries()) {
        avance(`Páginas ${i + 1} de ${d.paginas.length}…`);
        try {
          await api(`${S}/paginas/${encodeURIComponent(p.slug)}`, { method: 'PUT', body: { titulo: p.titulo, secciones: p.secciones, seo_title: p.seo_title || undefined, seo_desc: p.seo_desc || undefined, orden: p.orden } });
          for (const [l, t] of Object.entries(p.traducciones || {})) await api(`${S}/paginas/${encodeURIComponent(p.slug)}`, { method: 'PUT', body: { idioma: l, titulo: t.titulo, secciones: t.secciones, seo_title: t.seo_title || undefined, seo_desc: t.seo_desc || undefined } }).catch((e) => errores.push(`${p.titulo} (${l}): ${e.message}`));
        } catch (e) { errores.push(`${p.titulo}: ${e.message}`); }
      }
      if (destino) {
        const quedan = new Set((d.paginas || []).map((p) => p.slug));
        for (const p of (await api(`${S}/detalle`).catch(() => ({ paginas: [] }))).paginas.filter((p) => !quedan.has(p.slug))) await api(`${S}/paginas/${encodeURIComponent(p.slug)}`, { method: 'DELETE' }).catch((e) => errores.push(`Borrar ${p.slug}: ${e.message}`));
      }
      const yaHay = destino ? Object.fromEntries((await api(`${S}/entradas?limit=2000`).catch(() => ({ rows: [] }))).rows.map((e) => [e.slug, e.id])) : {};
      const mapa = {};
      for (const [i, im] of (d.blog_imagenes || []).entries()) {
        avance(`Fotos del blog ${i + 1} de ${d.blog_imagenes.length}…`);
        try { const b = await z.bytes(im.archivo); if (b) mapa[im.id] = (await api(`${S}/blog/imagenes`, { method: 'POST', body: { data: await aUrl(b, im.archivo), nombre: im.nombre || undefined, alt: im.alt || undefined } })).id; } catch (e) { errores.push(`Foto del blog ${im.id}: ${e.message}`); }
      }
      for (const [i, e] of (d.entradas || []).entries()) {
        avance(`Entradas del blog ${i + 1} de ${d.entradas.length}…`);
        try {
          const b = e.portada ? await z.bytes(e.portada) : null, content = String(e.contenido || '').replace(/\/blog\/img\/(\d+)(?!\d)/g, (m0, n) => (mapa[n] ? `/blog/img/${mapa[n]}` : m0));
          await api(`${S}/entradas`, { method: 'POST', body: { ...(yaHay[e.slug] ? { id: yaHay[e.slug] } : {}), title: e.titulo, slug: e.slug, excerpt: e.resumen || '', content, category: e.categoria || '', tags: e.etiquetas || '', author: e.autor || '', status: e.estado, featured: !!e.destacada, published_at: e.publicada || null, seo_title: e.seo_title || '', seo_desc: e.seo_desc || '', ...(b ? { cover: await aUrl(b, e.portada) } : {}) } });
        } catch (x2) { errores.push(`Entrada «${e.titulo}»: ${x2.message}`); }
      }
      toast(errores.length ? `Restaurado con ${errores.length} aviso(s)` : destino ? 'Copia restaurada: revisa y vuelve a publicar' : 'Sitio creado desde la copia');
      if (errores.length) console.warn('Restaurar copia:', errores);
      editor(id, 'contenido');
    } catch (x2) { toast(x2.message, false); lista(); }
  }

  document.addEventListener('click', (e) => {
    if (!root.isConnected) return;
    if (e.target.closest('[data-nuevo]')) editor(null);
    const a = e.target.closest('[data-abrir]'); if (a) editor(+a.dataset.abrir);
  });
  lista();
});
