// Tarjetas de presentación digitales (/c/<slug>): lista con sus vistas, editor en vivo, QR y links de rastreo.
// Código propio (antes vivía dentro de marca.js). Lo montan Sitio web → Tarjetas y Marca → Tarjetas (si el negocio no tiene Sitio web)
// con window.DwTarjetas.montar(host, { editarId }). Lee la marca (/api/marca) solo para pintarlas con su color, fondo y letra.
DW.ready.then((me) => {
  if (!me.pageAllowed) return;
  const { api, esc, toast, confirm, modal } = window.App;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const shrink = (file, size) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(img.width, img.height), cv = document.createElement('canvas');
      cv.width = cv.height = Math.min(size, s);
      cv.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(img.src); resolve(cv.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('No pude abrir esa imagen'));
    img.src = URL.createObjectURL(file);
  });
  const MK = '/api/marketing';
  const num = (n) => new Intl.NumberFormat('es-CO').format(n || 0);
  const RO = me.business.readOnly;
  // Colores de tarjeta: «app» sigue el color de la marca del negocio; luego los 9 temas
  // Colores de tarjeta: «app» sigue el color de la marca del negocio (por defecto el de su app, que se elige en Apariencia); luego los 9 temas
  const TEMAS_C = { violeta: ['#8f45f2', '#c99bfa', 'Violeta'], azul: ['#2f6fed', '#93c5fd', 'Azul'], indigo: ['#6366f1', '#a5b4fc', 'Índigo'], rosa: ['#db2777', '#f9a8d4', 'Rosa'], rojo: ['#dc2626', '#fca5a5', 'Rojo'],
    naranja: ['#ea580c', '#fdba74', 'Naranja'], verde: ['#0f9f6e', '#6ee7b7', 'Verde'], turquesa: ['#0d9488', '#5eead4', 'Turquesa'], grafito: ['#64748b', '#cbd5e1', 'Grafito'], ambar: ['#d97706', '#fcd34d', 'Ámbar'] };
  const APP_T = TEMAS_C[me.settings?.tema] || TEMAS_C.violeta;
  const ACC = { app: [APP_T[0], APP_T[1], `Color de mi app (${APP_T[2]})`], ...TEMAS_C };
  const CONTACTOS = [['whatsapp', 'bi-whatsapp', 'WhatsApp', '+57 300 000 0000', 'tel'], ['phone', 'bi-telephone', 'Teléfono', '+57 300 000 0000', 'tel'], ['email', 'bi-envelope', 'Correo', 'nombre@negocio.com', 'email'],
    ['website', 'bi-globe', 'Sitio web', 'https://…', 'url'], ['instagram', 'bi-instagram', 'Instagram', 'usuario', 'text'], ['linkedin', 'bi-linkedin', 'LinkedIn', 'https://www.linkedin.com/in/…', 'url']];
  const cardUrl = (c) => `${location.origin}/c/${c.slug}`;
  const iniciales = (n) => esc((n || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase());
  const fotoDe = (c) => (c.has_photo ? `/c/${encodeURIComponent(c.slug)}/foto?v=${c.updated_at}` : '');
  let qrLib;
  const qr = async (text) => {
    qrLib ||= new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); });
    await qrLib; const q = window.qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  };

  /* La tarjeta del negocio: la misma vista en la lista, en el editor y en Color y letra (con los colores, fondo y letra de la marca) */
  /* ---------- La tarjeta del negocio: la misma vista en la lista, en el editor y en Marca (con los colores, fondo y letra de la marca) ---------- */
  // ctx = { P (paleta del color), claro (fondo blanco), familia (tipografía) }
  const tarjetaHtml = (c, { P, claro, familia, logo }) => {
    const bg = claro ? P.fondo : P.fondo_oscuro, tx = claro ? P.texto : P.texto_oscuro, nombre = c.name || 'Tu nombre';
    const wa = String(c.whatsapp || c.phone || '').replace(/[^\d]/g, ''), ig = String(c.instagram || '').replace(/^@/, '');
    const acts = [wa && ['bi-whatsapp', 'WhatsApp'], c.phone && ['bi-telephone', 'Llamar'], c.email && ['bi-envelope', 'Correo'], c.website && ['bi-globe', 'Sitio web'], ig && ['bi-instagram', 'Instagram'], c.linkedin && ['bi-linkedin', 'LinkedIn']].filter(Boolean);
    const ph = c.photo_url || (c.has_photo ? fotoDe(c) : '');
    const avatar = ph ? `<img src="${esc(ph)}" alt="" style="width:88px;height:88px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 3px ${P[400]}">`
      : `<span class="d-inline-grid text-white fw-semibold" style="width:88px;height:88px;border-radius:50%;place-items:center;font-size:1.9rem;background:linear-gradient(135deg,${P[500]},${P[800]})">${logo ? `<img src="${esc(logo)}" alt="" style="width:100%;height:100%;border-radius:50%;object-fit:cover">` : iniciales(nombre)}</span>`;
    return `<div class="rounded-4 p-3" style="background:${bg};color:${tx};font-family:${familia}"><div class="mx-auto text-center" style="max-width:360px;border-radius:20px;padding:26px 20px 18px;background:${claro ? '#fff' : 'rgba(255,255,255,.06)'};box-shadow:${claro ? '0 1px 2px rgba(15,23,42,.06),0 14px 30px rgba(15,23,42,.1)' : '0 14px 30px rgba(0,0,0,.35)'}">
      ${avatar}<div class="fw-semibold fs-4 mt-2" style="line-height:1.15;color:${claro ? P[800] : P[200]}">${esc(nombre)}</div>
      ${c.role ? `<div style="opacity:.85">${esc(c.role)}</div>` : ''}${c.company ? `<div class="font-monospace text-uppercase" style="font-size:.7rem;letter-spacing:.1em;opacity:.6">${esc(c.company)}</div>` : ''}
      ${c.bio ? `<div class="small mt-2" style="opacity:.75">${esc(c.bio)}</div>` : ''}
      ${acts.length ? `<div class="d-grid gap-2 mt-3" style="grid-template-columns:1fr 1fr">${acts.map(([i, t]) => `<span class="rounded-pill py-2 small" style="border:1px solid ${claro ? 'rgba(15,23,42,.14)' : 'rgba(255,255,255,.16)'}"><i class="bi ${i} me-1" style="color:${claro ? P[600] : P[300]}"></i>${t}</span>`).join('')}</div>` : ''}
      <div class="rounded-pill py-2 mt-3 text-white fw-semibold" style="background:${claro ? P[600] : P[500]}"><i class="bi bi-person-lines-fill me-1"></i>Guardar contacto</div>
      <div class="d-flex justify-content-center gap-3 mt-3 small" style="opacity:.6"><span><i class="bi bi-qr-code me-1"></i>Código QR</span><span><i class="bi bi-share me-1"></i>Compartir</span></div></div>
      ${c.chat_slug ? `<div class="d-flex justify-content-end mt-3"><span class="d-grid text-white rounded-circle" style="width:46px;height:46px;place-items:center;background:${P[600]}" title="Chat de IA"><i class="bi bi-chat-dots-fill"></i></span></div>` : ''}</div>`;
  };
  // Lo que hace falta para pintar una tarjeta con la marca del negocio: se lee de /api/marca (paletas, fondo, tipografía)
  const marcaDe = async () => {
    const d = await api('/api/marca');
    const fuente = d.opciones.fuentes.find((f) => f.id === d.marca.tipografia) || d.opciones.fuentes[0];
    if (!document.getElementById('dwFontsMarca')) { const l = document.createElement('link'); l.id = 'dwFontsMarca'; l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?${d.opciones.fuentes.map((f) => `family=${f.google}`).join('&')}&display=swap`; document.head.appendChild(l); }
    return { d, claro: d.marca.fondo_efectivo === 'claro', familia: fuente.familia, logo: me.settings?.logo || null,
      paletaDe: (accent) => (d.opciones.temas.find((t) => t.id === (!accent || accent === 'app' ? d.marca.color_efectivo : accent)) || d.opciones.temas[0]).paleta };
  };

  // Lista de tarjetas y su editor en vivo
  async function cards(el, { editarId = null } = {}) {
    el.innerHTML = '<div class="text-body-secondary">Cargando…</div>';
    let rows = [], M, rastreo = [];
    try { [rows, M, rastreo] = await Promise.all([api(`${MK}/cards`).then((r) => r.rows), marcaDe(), api(`${MK}/cards/rastreo`).then((r) => r.rows).catch(() => [])]); } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    // Links de rastreo (se crean en Marketing → Campañas) que llevan a esta tarjeta, con sus vistas
    const rastreoHtml = (c) => {
      const ls = rastreo.filter((l) => l.target.replace(/[?#].*$/, '').endsWith(`/c/${c.slug}`)), tot = ls.reduce((s, l) => s + l.clicks, 0);
      return `<div class="px-2 pb-1 small"><details><summary class="text-body-secondary"><i class="bi bi-link-45deg me-1"></i>${ls.length ? `${num(ls.length)} ${ls.length === 1 ? 'link de rastreo' : 'links de rastreo'} · ${num(tot)} vistas` : 'Sin links de rastreo'}</summary>
        ${ls.map((l) => `<div class="d-flex align-items-center gap-2 mt-1"><span class="flex-grow-1 text-truncate" title="${esc(l.campaign)}">${esc(l.campaign)} · ${esc(l.platform)}</span><button type="button" class="btn btn-sm btn-light py-0" data-cplink="${esc(location.origin)}/l/${esc(l.slug)}" title="Copiar el link de rastreo">/l/${esc(l.slug)}</button><b>${num(l.clicks)}</b></div>`).join('')}
        <div class="mt-2"><a href="/staff/marketing.html#campanas">${ls.length ? 'Crear otro' : 'Crear uno'} en Marketing → Campañas</a></div></details></div>`;
    };
    const ctxDe = (c) => ({ P: M.paletaDe(c.accent), claro: M.claro, familia: M.familia, logo: c.predeterminada ? M.logo : null });
    // Arriba, pequeño: las vistas de cada tarjeta (de la más vista a la menos), en un par de líneas
    const top = Math.max(1, ...rows.map((c) => c.views || 0)), total = rows.reduce((s, c) => s + (c.views || 0), 0);
    const vistas = rows.length ? `<div class="dw-card p-2 px-3 mb-3"><div class="d-flex align-items-baseline gap-2 small mb-1"><i class="bi bi-eye"></i><b>${num(total)} vistas</b><span class="text-body-secondary">en ${rows.length} ${rows.length === 1 ? 'tarjeta' : 'tarjetas'}</span></div>
      <div class="d-flex flex-wrap column-gap-3 row-gap-1 small">${[...rows].sort((a, b) => (b.views || 0) - (a.views || 0)).map((c) => `<span class="d-inline-flex align-items-center gap-1" style="min-width:150px"><span class="text-truncate" style="max-width:120px" title="${esc(c.name || c.slug)}">${esc(c.name || c.slug)}</span>
        <span class="rounded-pill bg-body-secondary flex-grow-1" style="height:6px;min-width:36px"><span class="d-block rounded-pill h-100" style="width:${Math.round(((c.views || 0) / top) * 100)}%;background:var(--dw-p,#6366f1)"></span></span><b>${num(c.views)}</b></span>`).join('')}</div></div>` : '';
    el.innerHTML = `${vistas}<div class="alert alert-light border small">Tarjetas de presentación digitales: cada una tiene su enlace y su QR, se instala como app en el celular y guarda el contacto con un toque. Se ven con el color, el fondo y la letra de tu marca (pestaña <b>Color y letra</b>). La del negocio se crea sola con sus datos.</div>
      <div class="row g-3">${rows.map((c) => `<div class="col-md-6 col-xl-4" data-id="${c.id}"><div class="dw-card p-2 h-100 d-flex flex-column">
          <div class="d-flex align-items-center gap-2 px-2 pt-1 pb-2">${c.predeterminada ? '<span class="badge text-bg-light">Del negocio</span>' : ''}<span class="small text-body-secondary ms-auto"><i class="bi bi-eye me-1"></i>${num(c.views)} · /c/${esc(c.slug)}</span></div>
          ${tarjetaHtml(c, ctxDe(c))}
          ${rastreoHtml(c)}
          <div class="d-flex flex-wrap gap-1 p-2">${RO ? '' : '<button class="btn btn-sm btn-primary" data-act="edit"><i class="bi bi-pencil me-1"></i>Editar</button>'}
            <a class="btn btn-sm btn-outline-primary" href="/c/${esc(c.slug)}" target="_blank" rel="noopener"><i class="bi bi-box-arrow-up-right"></i></a>
            <button class="btn btn-sm btn-outline-primary" data-act="copy" title="Copiar enlace"><i class="bi bi-link-45deg"></i></button>
            <button class="btn btn-sm btn-outline-primary" data-act="qr" title="QR"><i class="bi bi-qr-code"></i></button></div></div></div>`).join('')}
        ${RO ? '' : '<div class="col-md-6 col-xl-4"><button class="dw-card d-grid text-body-secondary w-100 h-100" data-new style="place-items:center;border:1px dashed var(--bs-border-color);min-height:220px"><span><i class="bi bi-person-plus fs-3 d-block"></i>Nueva tarjeta</span></button></div>'}</div>`;
    el.onclick = async (e) => {
      if (e.target.closest('[data-new]')) return nueva();
      const cpl = e.target.closest('[data-cplink]');
      if (cpl) { try { await navigator.clipboard.writeText(cpl.dataset.cplink); toast('Link copiado'); } catch { prompt('Copia el link:', cpl.dataset.cplink); } return; }
      const b = e.target.closest('[data-act]'); if (!b) return;
      const c = rows.find((x) => String(x.id) === b.closest('[data-id]').dataset.id);
      if (b.dataset.act === 'edit') editar(c);
      if (b.dataset.act === 'copy') { try { await navigator.clipboard.writeText(cardUrl(c)); toast('Enlace copiado'); } catch { prompt('Copia el enlace:', cardUrl(c)); } }
      if (b.dataset.act === 'qr') modal(`<div class="modal-header border-0 pb-0"><h2 class="modal-title h5">${esc(c.name)}</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button></div>
        <div class="modal-body text-center"><div style="max-width:240px;margin:auto">${await qr(cardUrl(c))}</div><p class="small text-body-secondary mt-2 mb-0">${esc(cardUrl(c))}</p></div>`);
    };

    // Nueva tarjeta: un modal con los profesionales del negocio como sugeridos (o en blanco); luego se edita en vivo, sin modal.
    async function nueva() {
      const yaTienen = new Set(rows.flatMap((c) => [String(c.name || '').trim().toLowerCase(), String(c.email || '').trim().toLowerCase()]).filter(Boolean));
      const prof = await api('/api/profesionales/profesionales?limit=200').then((r) => r.rows.filter((p) => p.activo && !yaTienen.has(String(p.nombre).trim().toLowerCase()) && !(p.email && yaTienen.has(String(p.email).toLowerCase())))).catch(() => []);
      if (!prof.length) return editar(null);
      const { el: m, m: mm } = modal(`<div class="modal-header border-0 pb-0"><h2 class="modal-title h5">Nueva tarjeta</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button></div>
        <div class="modal-body"><div class="small text-body-secondary mb-2"><i class="bi bi-stars me-1"></i>Sugeridos: profesionales de tu equipo que aún no tienen tarjeta</div>
          <div class="d-grid gap-2">${prof.map((p, i) => `<button type="button" class="btn text-start border d-flex align-items-center gap-3 p-2" data-p="${i}"><span class="d-grid text-white fw-semibold flex-shrink-0" style="width:42px;height:42px;border-radius:50%;place-items:center;background:var(--dw-p)">${iniciales(p.nombre)}</span>
            <span class="flex-grow-1" style="min-width:0"><span class="d-block fw-semibold text-truncate">${esc(p.nombre)}</span><span class="d-block small text-body-secondary text-truncate">${esc([p.email, p.telefono].filter(Boolean).join(' · ') || 'Sin datos de contacto')}</span></span><i class="bi bi-chevron-right text-body-secondary"></i></button>`).join('')}</div>
          <button type="button" class="btn btn-outline-primary w-100 mt-3" data-blank><i class="bi bi-plus-lg me-1"></i>Tarjeta en blanco</button></div>`);
      m.addEventListener('click', (e) => {
        if (e.target.closest('[data-blank]')) { mm.hide(); return editar(null); }
        const b = e.target.closest('[data-p]'); if (!b) return;
        const p = prof[+b.dataset.p]; mm.hide();
        editar(null, { name: p.nombre, email: p.email || '', phone: p.telefono || '', whatsapp: p.telefono || '', role: 'Profesional' });
      });
    }

    // Edición en vivo (sin modal): el formulario a la izquierda y la tarjeta real, con la marca, a la derecha
    async function editar(card, base = {}) {
      const chats = await api('/api/ai/chats').then((r) => r.rows.filter((x) => x.activo)).catch(() => []);
      const d = card ? { ...card } : { name: '', accent: 'app', company: me.business.name, ...base };
      let foto = card ? fotoDe(card) : '', fotoNueva; // undefined = sin cambio · '' = quitar · data URL = nueva
      el.onclick = null;
      el.innerHTML = `<div class="d-flex align-items-center gap-2 mb-3 flex-wrap"><button class="btn btn-light btn-sm" data-back><i class="bi bi-arrow-left me-1"></i>Tarjetas</button><h2 class="h5 mb-0">${card ? 'Editar tarjeta' : 'Nueva tarjeta'}</h2>
          ${card ? `<span class="ms-auto d-flex gap-1"><a class="btn btn-sm btn-outline-primary" href="/c/${esc(card.slug)}" target="_blank" rel="noopener"><i class="bi bi-box-arrow-up-right me-1"></i>Ver pública</a><button class="btn btn-sm btn-outline-primary" data-copy><i class="bi bi-link-45deg me-1"></i>Copiar enlace</button></span>` : ''}</div>
        <div class="row g-3"><div class="col-lg-7"><form class="dw-card"><div class="row g-2">
          <div class="col-sm-6"><label class="form-label small mb-1">Nombre</label><input class="form-control" name="name" value="${esc(d.name || '')}" required></div>
          <div class="col-sm-6"><label class="form-label small mb-1">Cargo</label><input class="form-control" name="role" value="${esc(d.role || '')}" placeholder="Directora, asesor…"></div>
          <div class="col-12"><label class="form-label small mb-1">Empresa</label><input class="form-control" name="company" value="${esc(d.company || '')}"></div>
          <div class="col-12"><label class="form-label small mb-1">Presentación</label><textarea class="form-control" name="bio" rows="2" maxlength="600">${esc(d.bio || '')}</textarea></div>
          ${CONTACTOS.map(([k, ic, l, ph, t]) => `<div class="col-sm-6"><label class="form-label small mb-1"><i class="bi ${ic} me-1"></i>${l}</label><input class="form-control" name="${k}" type="${t}" value="${esc(d[k] || '')}" placeholder="${esc(ph)}"></div>`).join('')}
          <div class="col-12"><label class="form-label small mb-1">Dirección</label><div class="input-group"><span class="input-group-text small">${esc(location.host)}/c/</span><input class="form-control" name="slug" value="${esc(d.slug || '')}" placeholder="se arma con el nombre"></div></div>
          <div class="col-12"><label class="form-label small mb-1"><i class="bi bi-chat-dots me-1"></i>Chat de IA de la tarjeta</label><select class="form-select" name="chat_slug"><option value="">Sin chat</option>${chats.map((x) => `<option value="${esc(x.slug)}" ${d.chat_slug === x.slug ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select>
            <div class="small text-body-secondary">${chats.length ? 'Aparece como una burbuja en la tarjeta.' : 'Aún no tienes chats activos: créalos en IA → Chats.'}</div></div>
          <div class="col-12"><label class="form-label small mb-1">Foto</label><div class="d-flex align-items-center gap-2 flex-wrap"><button type="button" class="btn btn-sm btn-outline-primary" data-subir><i class="bi bi-camera me-1"></i>Subir</button><button type="button" class="btn btn-sm btn-light" data-quitar>Quitar</button><input type="file" accept="image/*" hidden data-file></div></div>
          <div class="col-12"><label class="form-label small mb-1">Color</label><div class="d-flex flex-wrap gap-2" data-colores>${Object.entries(ACC).filter(([k]) => k !== 'ambar' || d.accent === 'ambar').map(([k, a]) => `<button type="button" class="btn p-0 rounded-circle d-grid" data-acc="${k}" title="${a[2]}" aria-label="${a[2]}" style="width:28px;height:28px;background:${a[0]};outline-offset:2px;place-items:center">${k === 'app' ? '<i class="bi bi-phone text-white" style="font-size:.8rem"></i>' : ''}</button>`).join('')}</div><div class="small text-body-secondary mt-1">El primero sigue el color de tu app</div></div>
        </div><div class="d-flex flex-wrap align-items-center gap-2 mt-3"><button class="btn btn-primary"><i class="bi bi-check-lg me-1"></i>Guardar</button><button type="button" class="btn btn-light" data-back>Cancelar</button>
          ${card && !card.predeterminada ? '<button type="button" class="btn btn-outline-danger ms-auto" data-del><i class="bi bi-trash me-1"></i>Borrar</button>' : ''}<span class="small text-danger" data-err></span></div></form></div>
        <div class="col-lg-5 order-first order-lg-last"><div class="position-sticky" style="top:76px"><div class="small text-body-secondary mb-2">Vista previa en vivo</div><div data-prev></div>
          ${card ? `<div class="text-center mt-3"><div data-qr style="max-width:150px;margin:auto"></div><div class="small text-body-secondary mt-1">${num(card.views)} vistas</div></div>` : ''}</div></div></div>`;
      const f = $('form', el);
      let accent = d.accent || 'app';
      const pintar = () => {
        const v = Object.fromEntries(['name', 'role', 'company', 'bio', ...CONTACTOS.map((x) => x[0])].map((k) => [k, f[k].value.trim()]));
        $('[data-prev]', el).innerHTML = tarjetaHtml({ ...v, photo_url: foto, chat_slug: f.chat_slug.value, accent }, { P: M.paletaDe(accent), claro: M.claro, familia: M.familia, logo: card?.predeterminada ? M.logo : null });
        $$('[data-acc]', el).forEach((b) => (b.style.outline = b.dataset.acc === accent ? `3px solid ${ACC[accent][1]}` : 'none'));
      };
      pintar();
      f.addEventListener('input', pintar); f.addEventListener('change', pintar);
      const volver = () => cards(el);
      $$('[data-back]', el).forEach((b) => (b.onclick = volver));
      $('[data-copy]', el)?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(cardUrl(card)); toast('Enlace copiado'); } catch { prompt('Copia el enlace:', cardUrl(card)); } });
      if (card) qr(cardUrl(card)).then((svg) => { const q = $('[data-qr]', el); if (q) q.innerHTML = svg; }).catch(() => {});
      $('[data-colores]', el).addEventListener('click', (e) => { const b = e.target.closest('[data-acc]'); if (b) { accent = b.dataset.acc; pintar(); } });
      $('[data-subir]', el).onclick = () => $('[data-file]', el).click();
      $('[data-quitar]', el).onclick = () => { foto = ''; fotoNueva = ''; pintar(); };
      // La foto se recorta cuadrada y se reduce a 400 px antes de subirla
      $('[data-file]', el).addEventListener('change', async (e) => {
        const file = e.target.files[0]; e.target.value = '';
        if (!file || !file.type.startsWith('image/')) return;
        const img = new Image(); img.src = URL.createObjectURL(file);
        try { await img.decode(); } catch { toast('No se pudo leer esa imagen. Prueba con JPG o PNG.', false); return; }
        const k = Math.min(img.naturalWidth, img.naturalHeight), S = 400, cv = document.createElement('canvas'); cv.width = cv.height = S;
        cv.getContext('2d').drawImage(img, (img.naturalWidth - k) / 2, (img.naturalHeight - k) / 2, k, k, 0, 0, S, S);
        URL.revokeObjectURL(img.src);
        foto = fotoNueva = cv.toDataURL('image/jpeg', 0.85); pintar();
      });
      // Ícono de la app instalable: la foto (o las iniciales) sobre el color de la tarjeta
      const iconos = async () => {
        const [ac, acl] = ACC[accent];
        let img = null;
        if (foto) { img = new Image(); img.src = foto; try { await img.decode(); } catch { img = null; } }
        const draw = (S) => {
          const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d');
          const bg = g.createLinearGradient(0, 0, S, S); bg.addColorStop(0, ac); bg.addColorStop(1, '#150B2B'); g.fillStyle = bg; g.fillRect(0, 0, S, S);
          const cx = S / 2, r = S * 0.3;
          g.beginPath(); g.arc(cx, cx, r + S * 0.022, 0, Math.PI * 2); g.fillStyle = acl; g.fill();
          g.save(); g.beginPath(); g.arc(cx, cx, r, 0, Math.PI * 2); g.clip();
          if (img) { const k = Math.min(img.naturalWidth, img.naturalHeight); g.drawImage(img, (img.naturalWidth - k) / 2, (img.naturalHeight - k) / 2, k, k, cx - r, cx - r, r * 2, r * 2); }
          else { g.fillStyle = '#150B2B'; g.fillRect(cx - r, cx - r, r * 2, r * 2); g.fillStyle = '#fff'; g.font = `600 ${Math.round(S * 0.2)}px Inter, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillText((f.name.value || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase(), cx, cx + S * 0.01); }
          g.restore(); return cv.toDataURL('image/png');
        };
        try { return { icon_192: draw(192), icon_512: draw(512) }; } catch { return {}; }
      };
      $('[data-del]', el)?.addEventListener('click', async () => {
        if (!(await confirm({ title: `¿Borrar la tarjeta de ${card.name}?`, text: 'Su enlace y su QR dejan de funcionar.' }))) return;
        try { await api(`${MK}/cards/${card.id}`, { method: 'DELETE' }); toast('Tarjeta borrada'); volver(); } catch (x) { $('[data-err]', el).textContent = x.message; }
      });
      f.onsubmit = async (e) => {
        e.preventDefault();
        const body = Object.fromEntries(['name', 'role', 'company', 'bio', ...CONTACTOS.map((x) => x[0]), 'slug'].map((k) => [k, f[k].value.trim()]));
        body.accent = accent; body.chat_slug = f.chat_slug.value;
        if (!body.name) { $('[data-err]', el).textContent = 'Escribe el nombre'; return; }
        if (!body.slug) delete body.slug;
        const btn = f.querySelector('.btn-primary'); btn.disabled = true;
        try {
          const id = card ? card.id : (await api(`${MK}/cards`, { method: 'POST', body })).id;
          if (card) await api(`${MK}/cards/${id}`, { method: 'PATCH', body });
          await api(`${MK}/cards/${id}/foto`, { method: 'PUT', body: { ...(fotoNueva !== undefined ? { photo_data: fotoNueva } : {}), ...(await iconos()) } });
          toast(card ? 'Tarjeta guardada' : 'Tarjeta creada'); volver();
        } catch (x) { $('[data-err]', el).textContent = x.message; btn.disabled = false; }
      };
    }
    // Desde «Color y letra» se puede pedir editar la tarjeta del negocio
    if (editarId) { const c = rows.find((x) => x.id === editarId); if (c) editar(c); }
  }
  window.DwTarjetas = { montar: (h, o = {}) => cards(h, o) };
});
