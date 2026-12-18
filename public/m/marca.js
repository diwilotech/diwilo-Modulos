// Marca (pantalla del menú): Identidad (nombre, descripción, lema y todos los logos), color de la app, modo, paleta y letras del sitio web, fondo, tipografía, tono, tarjetas de presentación
// (con sus links de rastreo) y el kit de marca para webs, apps y agentes. La app puede sumar pestañas propias con
// window.DwMarcaTabs.push({ id, label, icon, mount(host, { me, can }) }) antes de cargar este archivo.
// Ver: todo el equipo; cambiar: propietario y administrador. El color y el modo los guarda la app (/api/settings/apariencia);
// el logo también (para su menú) y el módulo guarda una copia para el kit; lo demás vive en el módulo (/api/marca).
DW.ready.then((me) => {
  if (!me.pageAllowed) return;
  const { api, esc, toast, confirm, modal } = window.App;
  const C = window.App.Crud;
  // Secciones de arriba: píldoras con ícono y palabra (las mismas en todos los módulos y apps, como los botones del Club)
  function segBtn(el, items, onPick, initial) {
    if (!document.getElementById('dw-pill-css')) document.head.insertAdjacentHTML('beforeend', '<style id="dw-pill-css">.dw-segb.dw-pill{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px;padding:0 0 2px;list-style:none}.dw-segb.dw-pill .btn{flex:none;display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:999px;border:1px solid var(--bs-border-color);background:transparent;color:inherit;font-size:.9rem;font-weight:500;white-space:nowrap}.dw-segb.dw-pill .btn:hover{background:var(--bs-tertiary-bg)}.dw-segb.dw-pill .btn.active{background:var(--dw-p);border-color:var(--dw-p);color:#fff}@media(max-width:767.98px){.dw-segb.dw-pill{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.dw-segb.dw-pill::-webkit-scrollbar{display:none}}</style>');
    el.className = 'dw-segb dw-pill'; el.hidden = false;
    el.innerHTML = items.map(([k, l, ic]) => `<button type="button" class="btn ${k === initial ? 'active' : ''}" data-k="${k}">${ic ? `<i class="bi ${ic}"></i>` : ''}${esc(l)}</button>`).join('');
    el.onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; el.querySelectorAll('.btn').forEach((x) => x.classList.toggle('active', x === b)); onPick(b.dataset.k); };
  }
  const B = '/api/marca';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const CAN = me.canManage && !me.business.readOnly;
  const TONOS_N = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];
  let D = null;

  const load = async () => {
    try { D = await api(B); } catch (x) { host.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    D.logoApp = me.settings.logo ? null : await api(`${B}/logo`).then((r) => r.data_url || null).catch(() => null);   // la copia del módulo (p. ej. dentro de Diwilo Admin)
    ({ kit, identidad }[tabAct] || marca)(host);
    espejoDelLogo();
  };

  const tira = (P) => `<div class="d-flex rounded-3 overflow-hidden border">${TONOS_N.map((n) => `<span style="flex:1;height:34px;background:${P[n]}" title="${n} · ${P[n]}"></span>`).join('')}</div>
    <div class="d-flex flex-wrap gap-2 mt-2 small"><span class="rounded-pill px-3 py-1 border" style="background:${P.fondo};color:${P.texto}">Fondo claro · ${P.fondo}</span><span class="rounded-pill px-3 py-1" style="background:${P.fondo_oscuro};color:${P.texto_oscuro}">Fondo oscuro · ${P.fondo_oscuro}</span></div>`;

  // Reduce una imagen a un cuadrado de `size` px en PNG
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
  const toDataUrl = (blob) => new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
  // Un negocio que ya tenía logo en la app: se copia al módulo (una sola vez) para que el kit lo traiga.
  let espejando = false;
  async function espejoDelLogo() {
    if (espejando || !CAN || !me.settings?.logo || D?.marca.tiene_logo) return;
    espejando = true;
    try { const r = await fetch(me.settings.logo, { credentials: 'same-origin' }); if (r.ok) await api(`${B}/logo`, { method: 'PUT', body: { dataUrl: await toDataUrl(await r.blob()) } }); } catch { /* sin copia: el kit sale sin logo */ }
  }

  /* ---------- Marca ---------- */
  let fontsOn = false;
  const loadFonts = () => {
    if (fontsOn) return; fontsOn = true;
    const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = `https://fonts.googleapis.com/css2?${D.opciones.fuentes.map((f) => `family=${f.google}`).join('&')}&display=swap`;
    document.head.appendChild(l);
  };

  function marca(el) {
    loadFonts();
    const O = D.opciones, m = D.marca;
    const base = { tema: me.settings.tema, modo: me.settings.modo };
    // tema y modo los guarda la app; fondo, tipografía y tono, el módulo
    const st = { ...base, fondo: m.fondo, tipografia: m.tipografia, tono: m.tono, tono_notas: m.tono_notas || '', web: m.web ? { ...m.web } : null };
    const temaX = () => O.temas.find((t) => t.id === st.tema) || O.temas[0];
    // Paleta y letras del sitio web (Marca = fuente única): sin elegir (null) siguen al color de la app y a la tipografía
    const W = O.web || { paletas: [], pares: [], fuentes: [] };
    const webDe = () => { const t = temaX(), f = O.fuentes.find((x) => x.id === st.tipografia); return { p: t.color, s: t.card, bg: t.paleta.fondo, ink: t.paleta.texto, h: f?.nombre || 'Inter', b: f?.nombre || 'Inter' }; };
    const webEf = () => ({ ...webDe(), ...(st.web || {}) });
    const gf = (f) => { if (f && !document.querySelector(`link[data-gf="${CSS.escape(f)}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.gf = f; l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@400;700&display=swap`; document.head.appendChild(l); } };
    const modoEf = () => (st.modo === 'dark' ? 'oscuro' : 'claro');
    const fondoEf = () => (st.fondo === 'app' ? modoEf() : st.fondo);
    const dirty = () => ['tema', 'modo'].some((k) => st[k] !== base[k]) || ['fondo', 'tipografia', 'tono'].some((k) => st[k] !== m[k]) || st.tono_notas !== (m.tono_notas || '') || JSON.stringify(st.web) !== JSON.stringify(m.web || null);
    const logoSrc = me.settings.logo || D.logoApp || null;

    el.innerHTML = `<div class="row g-3"><div class="col-xl-8 d-grid gap-3 align-content-start">
        <div class="dw-card"><h2 class="h6 mb-1">Color de tu app</h2><p class="small text-body-secondary mb-3">${CAN ? 'Es el color de tu marca: lo usan tu app, las tarjetas y todo lo que ven tus clientes. Toca uno para verlo en vivo.' : 'Solo el propietario o un administrador pueden cambiarlo.'}</p>
          <div class="d-flex flex-wrap gap-3" data-temas></div>
          <h3 class="h6 mt-4 mb-2">Modo</h3>
          <div class="btn-group" role="group" data-modos><button type="button" class="btn btn-outline-primary" data-modo="light" ${CAN ? '' : 'disabled'}><i class="bi bi-sun me-1"></i>Claro</button><button type="button" class="btn btn-outline-primary" data-modo="dark" ${CAN ? '' : 'disabled'}><i class="bi bi-moon me-1"></i>Oscuro</button></div>
          <div class="mt-4"><div class="small fw-semibold mb-1">Paleta de tu marca</div><div class="small text-body-secondary mb-2">Varias tonalidades y un fondo, calculadas de tu color: la app solo guarda el principal.</div><div data-paleta></div></div></div>
        <div class="dw-card" data-web><h2 class="h6 mb-1">Paleta y letras</h2><p class="small text-body-secondary mb-3">Los colores y las letras de tu <b>sitio web</b> y tu blog. Se eligen solo aquí: el sitio los toma solo. Sin elegir, salen del color de tu app.</p>
          <div class="row g-2 align-items-end">
            <div class="col-sm-8"><label class="form-label small fw-semibold mb-1" for="mcPal">Partir de una paleta</label><select class="form-select form-select-sm" id="mcPal" data-w-paleta ${CAN ? '' : 'disabled'}><option value="">— Elegir —</option>${W.paletas.map((p) => `<option value="${esc(p.id)}">${esc(p.nombre)}${p.ref ? ` · ${esc(p.ref)}` : ''}</option>`).join('')}</select></div>
            <div class="col-sm-4"><button type="button" class="btn btn-sm btn-light w-100" data-w-app ${CAN ? '' : 'disabled'}><i class="bi bi-arrow-counterclockwise me-1"></i>Del color de mi app</button></div>
            ${[['p', 'Principal'], ['s', 'Acento'], ['bg', 'Fondo'], ['ink', 'Texto']].map(([k, n]) => `<div class="col-3"><label class="form-label small fw-semibold mb-1">${n}</label><input type="color" class="form-control form-control-color w-100" data-w="${k}" ${CAN ? '' : 'disabled'}></div>`).join('')}
            <div class="col-12 mt-3"><label class="form-label small fw-semibold mb-1" for="mcPar">Par de letras</label><select class="form-select form-select-sm" id="mcPar" data-w-par ${CAN ? '' : 'disabled'}><option value="">— Elegir —</option>${W.pares.map((p) => `<option value="${esc(p.id)}">${esc(p.nombre)}${p.ambiente ? ` — ${esc(p.ambiente)}` : ''}</option>`).join('')}</select></div>
            <div class="col-6"><label class="form-label small fw-semibold mb-1">Letra de títulos</label><input class="form-control form-control-sm" data-w="h" list="mcFuentesW" ${CAN ? '' : 'disabled'}></div>
            <div class="col-6"><label class="form-label small fw-semibold mb-1">Letra de textos</label><input class="form-control form-control-sm" data-w="b" list="mcFuentesW" ${CAN ? '' : 'disabled'}></div>
            <datalist id="mcFuentesW">${W.fuentes.map((f) => `<option value="${esc(f)}">`).join('')}</datalist>
          </div>
          <div class="rounded-3 p-3 mt-3 border" data-w-muestra><div class="small text-uppercase fw-semibold mb-1" data-w-m="k">Tu sitio web</div><div class="fs-4 lh-sm mb-1" data-w-m="h">${esc(D.negocio.nombre || me.business.name || 'Tu negocio')}</div><p class="small mb-2" data-w-m="b">${esc(m.lema || 'Así se ve el texto de tu sitio web.')}</p><span class="btn btn-sm" data-w-m="btn">Botón principal</span></div>
          <div class="small text-body-secondary mt-2" data-w-estado></div></div>
        <div class="dw-card"><h2 class="h6 mb-1">Fondo de tus tarjetas</h2><p class="small text-body-secondary mb-3">El fondo de tus tarjetas de presentación y del kit: negro, blanco o el mismo modo (claro u oscuro) que tiene tu app.</p><div class="row g-2" data-fondos></div></div>
        <div class="dw-card"><h2 class="h6 mb-1">Letra de tus tarjetas y del chat</h2><p class="small text-body-secondary mb-3">La letra de tus tarjetas de presentación, el chat y el kit.</p><div class="row g-2" data-fuentes></div></div>
        <div class="dw-card"><h2 class="h6 mb-1">Tono de conversación</h2><p class="small text-body-secondary mb-3">Cómo habla tu negocio. Lo usan el chat y los asistentes de IA al escribirle a tus clientes.</p>
          <div class="d-grid gap-2" data-tonos></div>
          <label class="form-label small mt-3 mb-1" for="mcNotas">Indicaciones propias <span class="text-body-secondary">(opcional)</span></label>
          <textarea class="form-control" id="mcNotas" rows="2" maxlength="500" placeholder="Ej.: Siempre despídete con «Un abrazo». No uses la palabra «problema»." ${CAN ? '' : 'disabled'}>${esc(st.tono_notas)}</textarea></div>
        ${CAN ? '<div class="d-flex align-items-center gap-2"><button class="btn btn-primary" data-save disabled><i class="bi bi-check-lg me-1"></i>Guardar</button><button class="btn btn-light" data-reset>Deshacer</button><span class="small text-danger" data-err></span></div>'
          : '<p class="small text-body-secondary mb-0"><i class="bi bi-lock me-1"></i>Solo el propietario o un administrador cambia la marca.</p>'}
      </div></div>`;

    const pintar = () => {
      const t = temaX(), f = O.fuentes.find((x) => x.id === st.tipografia), tono = O.tonos.find((x) => x.id === st.tono), P = t.paleta;
      $('[data-temas]', el).innerHTML = O.temas.map((x) => `<button type="button" class="btn p-0 text-center border-0" data-c="${x.id}" ${CAN ? '' : 'disabled'} title="${esc(x.nombre)}" aria-label="${esc(x.nombre)}" aria-pressed="${st.tema === x.id}">
        <span class="rounded-circle d-grid mx-auto" style="width:40px;height:40px;background:${x.color};place-items:center;${st.tema === x.id ? `outline:3px solid ${x.color};outline-offset:2px` : ''}">${st.tema === x.id ? '<i class="bi bi-check-lg text-white"></i>' : ''}</span><span class="small d-block mt-1">${esc(x.nombre)}</span></button>`).join('');
      $$('[data-modo]', el).forEach((b) => b.classList.toggle('active', b.dataset.modo === st.modo));
      $('[data-paleta]', el).innerHTML = tira(P);
      const modoTxt = modoEf() === 'oscuro' ? 'negro' : 'blanco';
      $('[data-fondos]', el).innerHTML = O.fondos.map((x) => {
        const ef = x.id === 'app' ? modoEf() : x.id, bg = ef === 'claro' ? P.fondo : P.fondo_oscuro, tx = ef === 'claro' ? P.texto : P.texto_oscuro;
        return `<div class="col-4"><button type="button" class="btn w-100 p-0 border overflow-hidden text-start ${st.fondo === x.id ? 'border-primary' : ''}" data-fo="${x.id}" ${CAN ? '' : 'disabled'} style="${st.fondo === x.id ? `outline:2px solid ${t.color};outline-offset:1px` : ''}">
          <span class="d-block p-2" style="background:${bg};color:${tx};height:58px"><span class="d-block rounded-pill" style="width:60%;height:8px;background:${P[500]}"></span><span class="d-block mt-2 small" style="opacity:.7;font-size:.7rem">Aa texto</span></span>
          <span class="d-block p-2 small fw-semibold">${esc(x.nombre)}${x.id === 'app' ? `<span class="d-block fw-normal text-body-secondary" style="font-size:.7rem">Hoy: ${modoTxt}</span>` : ''}</span></button></div>`;
      }).join('');
      $('[data-fuentes]', el).innerHTML = O.fuentes.map((x) => `<div class="col-6 col-md-4"><button type="button" class="btn w-100 text-start p-3 border ${st.tipografia === x.id ? 'border-primary' : ''}" data-f="${x.id}" ${CAN ? '' : 'disabled'}
        style="${st.tipografia === x.id ? `outline:2px solid ${t.color};outline-offset:1px;` : ''}font-family:${x.familia}"><span class="d-block" style="font-size:1.6rem;line-height:1.1">Aa</span><span class="small">${esc(x.nombre)}</span></button></div>`).join('');
      $('[data-tonos]', el).innerHTML = O.tonos.map((x) => `<button type="button" class="btn text-start p-3 border ${st.tono === x.id ? 'border-primary' : ''}" data-t="${x.id}" ${CAN ? '' : 'disabled'}
        style="${st.tono === x.id ? `outline:2px solid ${t.color};outline-offset:1px` : ''}"><span class="fw-semibold">${esc(x.nombre)}</span><span class="d-block small text-body-secondary fst-italic">“${esc(x.ejemplo)}”</span></button>`).join('');
      pintarWeb();
      const b = $('[data-save]', el); if (b) b.disabled = !dirty();
      if (CAN) window.DW?.applyTheme?.({ tema: st.tema, modo: st.modo }); // el menú y los botones cambian en vivo
    };
    function pintarWeb() {
      const w = webEf(), box = $('[data-web]', el); gf(w.h); gf(w.b);
      $$('[data-w]', box).forEach((i) => { if (i !== document.activeElement) i.value = w[i.dataset.w] || ''; });
      $('[data-w-paleta]', box).value = st.web?.paleta || ''; $('[data-w-par]', box).value = st.web?.par || '';
      const mu = $('[data-w-muestra]', box); mu.style.background = w.bg; mu.style.color = w.ink;
      $('[data-w-m="k"]', box).style.color = w.s;
      $('[data-w-m="h"]', box).style.cssText = `font-family:'${w.h}';font-weight:700`;
      $('[data-w-m="b"]', box).style.fontFamily = `'${w.b}'`;
      $('[data-w-m="btn"]', box).style.cssText = `background:${w.p};color:#fff;font-family:'${w.b}'`;
      $('[data-w-estado]', box).textContent = st.web ? 'Paleta y letras propias de la marca.' : 'Hoy sigue al color de tu app y a la letra de tus tarjetas.';
    }
    pintar();
    const webBox = $('[data-web]', el);
    webBox.addEventListener('input', (e) => { const k = e.target.dataset.w; if (k && CAN) { st.web = { ...webEf(), [k]: e.target.value.trim() }; pintar(); } });
    webBox.addEventListener('change', (e) => {
      if (!CAN) return;
      if (e.target.matches('[data-w-paleta]')) { const p = W.paletas.find((x) => x.id === e.target.value); if (p) { st.web = { ...webEf(), paleta: p.id, p: p.p, s: p.s, bg: p.bg, ink: p.ink, sf: p.sf, mu: p.mu }; pintar(); } }
      if (e.target.matches('[data-w-par]')) { const p = W.pares.find((x) => x.id === e.target.value); if (p) { st.web = { ...webEf(), par: p.id, h: p.h, b: p.b }; pintar(); } }
    });
    $('[data-w-app]', el).onclick = () => { st.web = null; pintar(); };
    $('[data-temas]', el).addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b && CAN) { st.tema = b.dataset.c; pintar(); } });
    $('[data-modos]', el).addEventListener('click', (e) => { const b = e.target.closest('[data-modo]'); if (b && CAN) { st.modo = b.dataset.modo; pintar(); } });
    $('[data-fondos]', el).addEventListener('click', (e) => { const b = e.target.closest('[data-fo]'); if (b) { st.fondo = b.dataset.fo; pintar(); } });
    $('[data-fuentes]', el).addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b) { st.tipografia = b.dataset.f; pintar(); } });
    $('[data-tonos]', el).addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) { st.tono = b.dataset.t; pintar(); } });
    $('#mcNotas', el).addEventListener('input', (e) => { st.tono_notas = e.target.value; pintar(); });
    if (!CAN) return;
    $('[data-reset]', el).onclick = () => { Object.assign(st, base, { fondo: m.fondo, tipografia: m.tipografia, tono: m.tono, tono_notas: m.tono_notas || '', web: m.web ? { ...m.web } : null }); $('#mcNotas', el).value = st.tono_notas; pintar(); };
    $('[data-save]', el).onclick = async (e) => {
      const b = e.currentTarget; b.disabled = true; $('[data-err]', el).textContent = '';
      try {
        if (st.tema !== base.tema || st.modo !== base.modo) me.settings = { ...me.settings, ...(await api('/api/settings/apariencia', { method: 'PUT', body: { tema: st.tema, modo: st.modo } })) };
        await api(B, { method: 'PUT', body: { color: 'app', fondo: st.fondo, tipografia: st.tipografia, tono: st.tono, tono_notas: st.tono_notas, ...(JSON.stringify(st.web) !== JSON.stringify(m.web || null) ? { web: st.web } : {}) } });
        toast('Guardado para todo el equipo'); await load();
      } catch (x) { $('[data-err]', el).textContent = x.message; b.disabled = false; }
    };
  }

  /* ---------- Usar en otros lados: el kit de marca para webs, apps, chats y agentes ---------- */
  const copiar = async (t) => { try { await navigator.clipboard.writeText(t); toast('Copiado'); } catch { prompt('Copia el texto:', t); } };
  async function kit(el) {
    el.innerHTML = '<p class="text-body-secondary">Cargando…</p>';
    let K;
    try { K = await api(`${B}/kit`); } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    const piezas = [
      ['CSS de la marca', 'Pégalo en tu web o app: trae el color y la letra del negocio como variables.', K.css],
      ['Tipografía (HTML)', 'Va dentro del <head> de tu página.', K.tipografia.html],
      ['Prompt del chat', 'Para el asistente de IA dentro de una app o una web.', K.prompts.chat],
      ['Prompt del asistente externo (MCP)', 'Para Claude u otro asistente conectado al negocio.', K.prompts.mcp],
      ['Prompt de agentes y automatizaciones', 'Para agentes de IA que trabajan solos.', K.prompts.agente],
    ];
    const completo = async () => JSON.stringify(await api(`${B}/kit?logo=1`), null, 2); // con el logo incluido
    el.innerHTML = `<div class="dw-card mb-3"><div class="d-flex flex-wrap align-items-center gap-3">
        <span class="rounded-circle d-grid" style="width:44px;height:44px;background:${esc(K.color.principal)};place-items:center"><i class="bi bi-palette text-white"></i></span>
        <div class="flex-grow-1"><div class="fw-semibold">${esc(K.color.nombre)} <span class="small text-body-secondary font-monospace">${esc(K.color.principal)}</span>${K.color.sigue_a_la_app ? ' <span class="badge text-bg-light">sigue a tu app</span>' : ''}</div>
          <div class="small text-body-secondary">${esc(K.tipografia.nombre)} · fondo ${K.fondo.efectivo === 'claro' ? 'blanco' : 'negro'} · tono ${esc(K.tono.nombre.toLowerCase())}${K.logo ? ' · con logo' : ''}</div></div>
        <div class="d-flex gap-2"><button class="btn btn-primary btn-sm" data-json><i class="bi bi-clipboard me-1"></i>Copiar kit completo (JSON)</button><button class="btn btn-outline-primary btn-sm" data-down><i class="bi bi-download me-1"></i>Descargar</button></div></div><div class="mt-3">${tira(K.color.paleta)}</div></div>
      <div class="row g-3">${piezas.map(([t, a], i) => `<div class="col-lg-6"><div class="dw-card h-100"><div class="d-flex align-items-start gap-2"><div class="flex-grow-1"><h2 class="h6 mb-0">${esc(t)}</h2><div class="small text-body-secondary">${esc(a)}</div></div>
          <button class="btn btn-sm btn-outline-primary" data-cp="${i}"><i class="bi bi-clipboard me-1"></i>Copiar</button></div>
          <pre class="small mt-2 mb-0 p-2 rounded-3" style="white-space:pre-wrap;max-height:220px;overflow:auto;background:rgba(var(--bs-body-color-rgb),.06)">${esc(piezas[i][2])}</pre></div></div>`).join('')}
        <div class="col-lg-6"><div class="dw-card h-100"><h2 class="h6">Cómo sacar esta información</h2><ul class="small mb-0 ps-3 d-grid gap-1">
          <li><b>Aquí:</b> copia cada pieza o descarga el kit completo.</li>
          <li><b>API de la app:</b> <code>GET /api/marca/kit</code> con la sesión del negocio (<code>?logo=1</code> para incluir el logo).</li>
          <li><b>Asistente externo (MCP):</b> la herramienta <code>marca_kit_de_marca</code>; pídele «crea mi landing con la marca del negocio».</li>
          <li><b>Otro Worker de Diwilo</b> (generador de webs o de agentes): <code>env.MODULOS.marca(app, businessId)</code>.</li></ul></div></div></div>`;
    el.onclick = async (e) => {
      if (e.target.closest('[data-json]')) return copiar(await completo());
      if (e.target.closest('[data-down]')) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([await completo()], { type: 'application/json' })); a.download = 'kit-de-marca.json'; a.click(); URL.revokeObjectURL(a.href); return; }
      const b = e.target.closest('[data-cp]'); if (b) copiar(piezas[+b.dataset.cp][2]);
    };
  }

  /* ---------- Identidad: nombre, qué hace el negocio y todos sus logos ---------- */
  // Dibujos de ejemplo de qué va en cada logo (con el color de la marca) mientras no se sube el propio
  const ejemploLogo = (tipo, color) => {
    const ico = (x, y, r = 22) => `<rect x="${x}" y="${y}" width="${r * 2}" height="${r * 2}" rx="${r * 0.45}" fill="${color}"/><text x="${x + r}" y="${y + r + r * 0.36}" text-anchor="middle" font-size="${r * 1.1}" font-weight="700" fill="#fff" font-family="system-ui,sans-serif">T</text>`;
    const txt = (x, y, size, fill, anchor = 'start') => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="700" fill="${fill}" font-family="system-ui,sans-serif">Tu marca</text>`;
    const caja = (w, inner, bg = '') => `<svg viewBox="0 0 ${w} 100" width="100%" height="100%" aria-hidden="true">${bg}${inner}</svg>`;
    switch (tipo) {
      case 'app': return caja(100, ico(18, 18, 32));
      case 'horizontal': return caja(220, ico(20, 28, 22) + txt(72, 62, 30, 'currentColor'));
      case 'vertical': return caja(140, ico(46, 8, 24) + txt(70, 88, 20, 'currentColor', 'middle'));
      case 'icono': return caja(100, ico(26, 26, 24));
      case 'letras': return caja(220, txt(110, 62, 38, 'currentColor', 'middle'));
      case 'oscuro': return caja(220, ico(20, 28, 22) + txt(72, 62, 30, '#ffffff'));
      default: return '';
    }
  };
  const LOGO_INFO = {
    app: ['Logo de la app (cuadrado)', 'Sale en el menú de tu app y en el kit de marca. Una imagen cuadrada.'],
    horizontal: ['Horizontal', 'Ícono y nombre en una línea: encabezados, correos, facturas y documentos.'],
    vertical: ['Vertical', 'Ícono arriba y nombre abajo: portadas, carteles y publicaciones.'],
    icono: ['Solo ícono', 'Solo el símbolo, sin letras: foto de perfil, favicon y sellos.'],
    letras: ['Solo letras', 'Solo el nombre escrito, sin símbolo: pies de página y firmas.'],
    oscuro: ['Para fondo oscuro', 'La versión clara de tu logo, para usarla sobre fondos oscuros.'],
  };
  async function identidad(el) {
    const m = D.marca, O = D.opciones, nombre = D.negocio.nombre || me.business.name || '';
    const color = (O.temas.find((t) => t.id === me.settings.tema) || O.temas[0]).color;
    let R, appLogo = me.settings.logo || null;
    try { R = await api(`${B}/logos`); } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    if (!appLogo) appLogo = await api(`${B}/logo`).then((r) => r.data_url || null).catch(() => null);
    const por = Object.fromEntries(R.logos.map((l) => [l.tipo, l.data_url]));
    por.app = appLogo;
    const tipos = ['app', ...R.tipos.map((t) => t.id)];
    const tarjetaLogo = (id) => {
      const [titulo, para] = LOGO_INFO[id] || [id, ''], u = por[id], oscuro = id === 'oscuro';
      return `<div class="col-sm-6 col-xl-4"><div class="dw-card h-100"><div class="fw-semibold">${esc(titulo)}</div><div class="small text-body-secondary mb-2">${esc(para)}</div>
        <div class="rounded-3 d-grid mb-2 border position-relative" style="place-items:center;height:130px;padding:12px;background:${oscuro ? '#1b1230' : '#fff'};color:${oscuro ? '#fff' : '#1f2937'}">
          ${u ? `<img src="${esc(u)}" alt="${esc(titulo)}" style="max-width:100%;max-height:106px;object-fit:contain">`
            : `<div style="width:${id === 'app' || id === 'icono' ? '90px' : '78%'};height:92px;opacity:.5">${ejemploLogo(id, color)}</div><span class="badge text-bg-secondary position-absolute" style="top:8px;left:8px;font-weight:500">Ejemplo</span>`}</div>
        ${u ? '' : '<div class="small text-body-secondary mb-2">Así va tu logo aquí. PNG, JPG, WEBP o SVG, máx. 300 KB.</div>'}
        <div class="d-flex gap-2 flex-wrap">${CAN ? `<label class="btn btn-outline-primary btn-sm mb-0"><i class="bi bi-upload me-1"></i>${u ? 'Cambiar' : 'Subir logo'}<input type="file" hidden accept="image/png,image/jpeg,image/webp,image/svg+xml" data-up="${id}"></label>` : ''}
          ${u ? `<a class="btn btn-outline-secondary btn-sm" download="logo-${id}" href="${esc(u)}"><i class="bi bi-download me-1"></i>Descargar</a>` : ''}
          ${CAN && u ? `<button class="btn btn-outline-danger btn-sm" data-del="${id}"><i class="bi bi-trash me-1"></i>Quitar</button>` : ''}</div></div></div>`;
    };
    el.innerHTML = `<div class="row g-3"><div class="col-lg-7"><div class="dw-card">
        <h2 class="h6 mb-1">Tu marca</h2>
        <p class="small text-body-secondary mb-3">${CAN ? 'Cuéntalo en pocas frases. Lo leen el chat y los asistentes de IA para hablar de tu negocio sin inventar, y sale en el kit de marca.' : 'Solo el propietario o un administrador pueden cambiarlo.'}</p>
        <label class="form-label small mb-1" for="mcNom">Nombre de la marca</label>
        <input class="form-control" id="mcNom" value="${esc(nombre)}" disabled><div class="form-text">Es el nombre de tu negocio; así lo escribe la IA.</div>
        <label class="form-label small mb-1 mt-2" for="mcDesc">Descripción</label>
        <textarea class="form-control" id="mcDesc" rows="4" maxlength="600" placeholder="Ej.: Academia de idiomas con clases presenciales de inglés, francés y alemán para todas las edades." ${CAN ? '' : 'disabled'}>${esc(m.descripcion || '')}</textarea>
        <div class="form-text text-end"><span data-n>${(m.descripcion || '').length}</span>/600</div>
        <label class="form-label small mb-1 mt-2" for="mcLema">Lema <span class="text-body-secondary">(opcional)</span></label>
        <input class="form-control" id="mcLema" maxlength="80" placeholder="Una frase corta que resuma tu marca" value="${esc(m.lema || '')}" ${CAN ? '' : 'disabled'}>
        ${CAN ? '<div class="d-flex align-items-center gap-2 mt-3"><button class="btn btn-primary" data-save><i class="bi bi-check-lg me-1"></i>Guardar</button><span class="small text-danger" data-err></span></div>' : ''}
      </div></div>
      <div class="col-lg-5"><div class="dw-card h-100"><div class="small text-body-secondary mb-2">Así la ve la IA</div>
        <div class="d-flex align-items-center gap-2">${appLogo ? `<img src="${esc(appLogo)}" alt="" style="width:40px;height:40px;object-fit:contain;border-radius:8px">` : ''}<div><div class="fw-semibold">${esc(nombre)}</div><div class="small fst-italic text-body-secondary" data-p-lema>${esc(m.lema || '')}</div></div></div>
        <p class="small mb-0 mt-2" data-p-desc>${esc(m.descripcion || '') || '<span class="text-body-secondary">Aún no has escrito la descripción.</span>'}</p></div></div></div>
      <h2 class="h6 mt-4 mb-1">Logos</h2>
      <p class="small text-body-secondary">${CAN ? 'Sube cada versión de tu logo según dónde se use. Mientras falte una, ves un ejemplo de qué va en ella.' : 'Solo el propietario o un administrador cambian los logos.'}</p>
      <div class="row g-3" data-logos>${tipos.map(tarjetaLogo).join('')}</div>`;
    const d = $('#mcDesc', el), l = $('#mcLema', el);
    const vivo = () => { $('[data-n]', el).textContent = d.value.length; $('[data-p-lema]', el).textContent = l.value; $('[data-p-desc]', el).textContent = d.value || 'Aún no has escrito la descripción.'; };
    d.addEventListener('input', vivo); l.addEventListener('input', vivo);
    $('[data-save]', el)?.addEventListener('click', async (e) => {
      const b = e.currentTarget; b.disabled = true; $('[data-err]', el).textContent = '';
      try { await api(B, { method: 'PUT', body: { descripcion: d.value, lema: l.value } }); toast('Guardado'); await load(); } catch (x) { $('[data-err]', el).textContent = x.message; b.disabled = false; }
    });
    $$('[data-up]', el).forEach((i) => (i.onchange = async () => {
      const file = i.files[0]; if (!file) return;
      try {
        if (i.dataset.up === 'app') {
          const dataUrl = file.type === 'image/svg+xml' ? await toDataUrl(file) : await shrink(file, 256);
          let enApp = false;
          try { me.settings = { ...me.settings, ...(await api('/api/settings/logo', { method: 'PUT', body: { dataUrl } })) }; enApp = true; } catch { /* dentro de Diwilo Admin no hay ajustes de app: solo queda la copia del módulo */ }
          await api(`${B}/logo`, { method: 'PUT', body: { dataUrl } });
          toast('Logo actualizado'); if (enApp) location.reload(); else identidad(el);
        } else { await api(`${B}/logos/${i.dataset.up}`, { method: 'PUT', body: { dataUrl: await toDataUrl(file) } }); toast('Logo guardado'); identidad(el); }
      } catch (x) { toast(x.message, false); }
    }));
    $$('[data-del]', el).forEach((b) => (b.onclick = async () => {
      if (!(await confirm({ title: '¿Quitar este logo?', ok: 'Quitar' }))) return;
      try {
        if (b.dataset.del === 'app') { await api('/api/settings/logo', { method: 'DELETE' }).catch(() => {}); await api(`${B}/logo`, { method: 'DELETE' }).catch(() => {}); toast('Logo quitado'); location.reload(); return; }
        await api(`${B}/logos/${b.dataset.del}`, { method: 'DELETE' }); toast('Logo quitado'); identidad(el);
      } catch (x) { toast(x.message, false); }
    }));
  }

  /* ---------- Tarjetas de presentación: su código vive en /m/tarjetas.js (lo comparten Marca y Sitio web) ---------- */
  const MK = '/api/marketing';
  const cards = async (h, o = {}) => {
    if (!window.DwTarjetas) await new Promise((ok) => { const j = document.createElement('script'); j.src = `${location.pathname.startsWith('/admin/m/') ? '/admin/m/' : '/m/'}tarjetas.js`; j.onload = j.onerror = () => ok(); document.head.appendChild(j); });
    for (let i = 0; i < 20 && !window.DwTarjetas; i++) await new Promise((r) => setTimeout(r, 50));
    if (!window.DwTarjetas) { h.innerHTML = '<p class="text-danger">No se pudieron cargar las tarjetas.</p>'; return; }
    return window.DwTarjetas.montar(h, o);
  };

  /* ---------- Resumen: la marca a la vista y qué le falta para la web y para la publicidad (las vistas de las tarjetas están en Tarjetas) ---------- */
  async function resumen(h, ir = () => {}) {
    await (new Promise((ok) => { if (window.DwViz) return ok(); const j = document.createElement('script'); j.src = `${location.pathname.startsWith('/admin/m/') ? '/admin/m/' : '/m/'}dwviz.js`; j.onload = j.onerror = () => ok(); document.head.appendChild(j); })); const V = window.DwViz;
    h.innerHTML = '<p class="text-body-secondary">Cargando…</p>';
    const [g, lg, ks] = await Promise.all([api(B).catch(() => null), api(`${B}/logos`).catch(() => ({ logos: [] })), api(`${MK}/cards`).catch(() => ({ rows: [] }))]);
    if (!g) { h.innerHTML = '<p class="text-danger">No se pudo leer la marca.</p>'; return; }
    const m = g.marca || {}, logos = lg.logos || lg.rows || [], temas = g.opciones?.temas || [], tarjetas = ks.rows || [];
    // Qué le falta, en dos usos: la web (lo que lee Google y arma el sitio) y la publicidad (redes, anuncios, impresos y mensajes).
    // Cada punto: [texto, listo, pestaña a la que lleva, para qué sirve]
    const hay = (...tipos) => tipos.some((x) => logos.some((l) => l.tipo === x)), tarjeta = tarjetas.length > 0;
    const WEB = [['Logo', !!(g.negocio?.logo || hay('app', 'horizontal')), 'identidad', 'cabecera del sitio'], ['Qué hace el negocio', !!m.descripcion, 'identidad', 'lo que muestra Google'],
      ['Lema', !!m.lema, 'identidad', 'frase de la portada'], ['Ícono', !!(g.negocio?.logo || hay('icono', 'app')), 'identidad', 'pestaña del navegador'],
      ['Paleta y letras del sitio', !!m.web, 'marca', 'colores y letra de la web'], ['Tarjeta con tu contacto', tarjeta, 'tarjetas', 'teléfono, WhatsApp y correo del sitio']];
    const PUB = [['Logo vertical o solo ícono', hay('vertical', 'icono'), 'identidad', 'perfil de redes y publicaciones'], ['Logo para fondo oscuro', hay('oscuro'), 'identidad', 'piezas sobre fondo oscuro'],
      ['Logo horizontal', hay('horizontal', 'letras'), 'identidad', 'correos, facturas y anuncios'], ['Lema', !!m.lema, 'identidad', 'remate de los anuncios'],
      ['Tono de voz con notas', !!(m.tono && m.tono_notas), 'marca', 'cómo escriben la IA y los mensajes'], ['Tarjeta de presentación', tarjeta, 'tarjetas', 'el QR que reparte tu equipo']];
    const hechos = [...WEB, ...PUB].filter((p) => p[1]).length, total = WEB.length + PUB.length;
    const P = (temas.find((t) => t.id === m.color_efectivo) || temas.find((t) => t.id === me.settings?.tema) || temas[0] || {}).paleta || { 50: '#eef2ff', 100: '#e0e7ff', 500: '#6366f1', 700: '#4338ca', 800: '#3730a3' };
    const por = Object.fromEntries(logos.map((l) => [l.tipo, l.data_url])), appLogo = me.settings?.logo || g.negocio?.logo || por.app || null;
    const horiz = por.horizontal || por.letras || null, nombre = g.negocio?.nombre || me.business?.name || '';
    const ini = nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
    h.innerHTML = `<div class="rounded-4 overflow-hidden border shadow-sm mb-3" style="background:var(--bs-body-bg)">
        <div style="height:150px;background:radial-gradient(circle at 15% 20%,${P[400] || P[500]} 0,transparent 45%),linear-gradient(135deg,${P[600] || P[500]},${P[900] || P[800]});position:relative">
          <div style="position:absolute;inset:0;background:repeating-linear-gradient(45deg,rgba(255,255,255,.05) 0 2px,transparent 2px 14px)"></div></div>
        <div class="px-4 pb-4" style="margin-top:-56px;position:relative">
          <div class="d-flex flex-wrap align-items-end gap-3">
            ${appLogo ? `<img src="${esc(appLogo)}" alt="Logo de la app" style="width:112px;height:112px;object-fit:contain;border-radius:26px;background:#fff;padding:6px;box-shadow:0 8px 24px rgba(0,0,0,.18);border:4px solid var(--bs-body-bg)">`
              : `<span class="d-grid text-white fw-bold" style="width:112px;height:112px;place-items:center;border-radius:26px;font-size:2.4rem;background:linear-gradient(135deg,${P[500]},${P[800]});box-shadow:0 8px 24px rgba(0,0,0,.18);border:4px solid var(--bs-body-bg)">${esc(ini)}</span>`}
            <div class="pb-1 min-w-0"><div class="fw-bold fs-3 lh-sm">${esc(nombre)}</div>${m.lema ? `<div class="fst-italic text-body-secondary">“${esc(m.lema)}”</div>` : ''}</div>
          </div>
          <div class="row g-4 mt-1 align-items-stretch">
            <div class="col-lg-7"><div class="small text-uppercase fw-semibold mb-2" style="letter-spacing:.08em;color:${P[600] || P[500]}">Quiénes somos</div>
              ${m.descripcion ? `<p class="mb-0" style="font-size:1.08rem;line-height:1.65;white-space:pre-line">${esc(m.descripcion)}</p>` : '<p class="text-body-secondary mb-0">Aún no tiene descripción: escríbela en «Identidad».</p>'}</div>
            <div class="col-lg-5"><div class="small text-uppercase fw-semibold mb-2" style="letter-spacing:.08em;color:${P[600] || P[500]}">Logo horizontal</div>
              <div class="rounded-4 d-grid h-100" style="place-items:center;min-height:130px;padding:20px;background:#fff;border:1px solid ${P[100] || '#eee'}">${horiz ? `<img src="${esc(horiz)}" alt="Logo de ${esc(nombre)}" style="max-width:100%;max-height:110px;object-fit:contain">` : '<span class="small text-body-secondary text-center"><i class="bi bi-image d-block fs-3 mb-1"></i>Súbelo en «Identidad»</span>'}</div></div>
          </div>
        </div></div>
      <div class="dv-g"><div data-a></div><div data-b></div></div>`;
    if (!V) return;
    // Lectura en palabras (sin gastar IA): para qué ya sirve la marca y qué le falta para lo demás
    const faltan = (l) => l.filter((p) => !p[1]).map((p) => p[0].toLowerCase());
    const usos = [['Web', 'bi-globe', WEB], ['Publicidad y redes', 'bi-megaphone', PUB]];
    const lista = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}` : xs[0]);
    const listos = usos.filter(([, , l]) => !faltan(l).length).map(([n]) => n.toLowerCase()), pend = usos.filter(([, , l]) => faltan(l).length);
    const lectura = !pend.length ? 'Tu marca está completa: sirve para tu sitio web, tus anuncios, tus redes y tus mensajes. La IA la usa tal cual en todo lo que escribe y diseña.'
      : `${listos.length ? `Tu marca ya cumple para ${lista(listos)}. ` : ''}${pend.map(([n, , l]) => `Para ${n.toLowerCase()} le falta ${lista(faltan(l))}`).join('. ')}.`;
    const fila = (p) => `<div class="d-flex gap-2 align-items-center py-1 small border-bottom"><i class="bi ${p[1] ? 'bi-check-circle-fill text-success' : 'bi-circle text-body-secondary'}"></i>
      <span class="flex-grow-1">${esc(p[0])} <span class="text-body-secondary">· ${esc(p[3])}</span></span>${p[1] || !CAN ? '' : `<button type="button" class="btn btn-sm btn-outline-primary py-0 px-2" data-ir="${p[2]}">Organizar <i class="bi bi-arrow-right"></i></button>`}</div>`;
    $('[data-a]', h).innerHTML = V.tarjeta('Para tu sitio web', WEB.map(fila).join(''), { sub: `${WEB.filter((p) => p[1]).length} de ${WEB.length} listos · lo usa Sitio web y lo lee Google` });
    $('[data-b]', h).innerHTML = V.tarjeta('Para publicidad, redes y mensajes', PUB.map(fila).join(''), { sub: `${PUB.filter((p) => p[1]).length} de ${PUB.length} listos · lo usan Marketing, Mensajes y la IA` });
    $('.dv-g', h).insertAdjacentHTML('beforebegin', `<div class="dw-card p-3 mb-3"><div class="d-flex flex-wrap align-items-center gap-3">
        <div style="flex:1 1 220px" data-av></div>
        <div class="d-flex flex-wrap gap-2">${usos.map(([n, ic, l]) => `<span class="badge rounded-pill ${faltan(l).length ? 'text-bg-warning' : 'text-bg-success'} fw-normal px-3 py-2"><i class="bi ${ic} me-1"></i>${esc(n)} <i class="bi ${faltan(l).length ? 'bi-exclamation-circle' : 'bi-check-lg'} ms-1"></i></span>`).join('')}</div></div>
      <div class="d-flex gap-2 mt-3 small"><i class="bi bi-stars text-primary"></i><div>${esc(lectura)}</div></div></div>`);
    V.avance($('[data-av]', h), { valor: hechos, total, titulo: 'Marca completada', fmt: (v) => String(v) });
    h.onclick = (e) => { const b = e.target.closest('[data-ir]'); if (b) ir(b.dataset.ir); };
  }

  /* ---------- Pantalla ---------- */
  let host = null, tabAct = 'marca', editarPend = null, irAEditar = () => {};
  const EN_ADMIN = location.pathname.startsWith('/admin/m/'), TARJETAS_EN_SITIO = (me.modules || []).some((m) => m.id === 'sitios');
  function pagina() {
    const seg = $('[data-seg]'), view = $('[data-view]'), ext = window.DwMarcaTabs || [];
    // Las tarjetas de presentación viven en Sitio web cuando el negocio lo tiene (aquí siguen si no)
    const items = [['resumen', 'Resumen', 'bi-speedometer2'], ['identidad', 'Identidad', 'bi-card-text'], ...ext.map((e) => [e.id, e.label, e.icon || 'bi-grid']), ['marca', 'Color y letra', 'bi-palette'], ...(TARJETAS_EN_SITIO ? [] : [['tarjetas', 'Tarjetas', 'bi-person-vcard']]), ['kit', 'Usar en otros lados', 'bi-box-arrow-up-right']];
    const ok = items.map((x) => x[0]);
    let cur = ok.includes(location.hash.slice(1)) ? location.hash.slice(1) : ok[0];
    const go = async (k) => {
      cur = k; history.replaceState(null, '', `#${k}`);
      const h = document.createElement('div'); h.innerHTML = '<p class="text-body-secondary">Cargando…</p>'; view.replaceChildren(h);
      try {
        const e = ext.find((x) => x.id === k);
        if (e) await e.mount(h, { me, can: CAN });
        else if (k === 'resumen') await resumen(h, irA);
        else if (k === 'tarjetas') { const id = editarPend; editarPend = null; await cards(h, { editarId: id }); }
        else { host = h; tabAct = k; await load(); }
      } catch (x) { h.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; }
    };
    seg.hidden = false; segBtn(seg, items, go, cur);
    // Desde el resumen: «Organizar» lleva a la pestaña donde se arregla (las tarjetas, a Sitio web si lo tiene)
    const irA = (k) => { if (k === 'tarjetas' && TARJETAS_EN_SITIO) { (window.top || window).location.href = EN_ADMIN ? '/admin#sitios' : '/staff/sitios.html#tarjetas'; return; } $$('.btn', seg).forEach((b) => b.classList.toggle('active', b.dataset.k === k)); go(k); };
    irAEditar = (id) => { if (TARJETAS_EN_SITIO) { (window.top || window).location.href = EN_ADMIN ? '/admin#sitios' : '/staff/sitios.html#tarjetas'; return; } editarPend = id; $$('.btn', seg).forEach((b) => b.classList.toggle('active', b.dataset.k === 'tarjetas')); go('tarjetas'); };
    go(cur);
  }

  if (document.querySelector('main[data-modulo="marca"]')) pagina();
});
