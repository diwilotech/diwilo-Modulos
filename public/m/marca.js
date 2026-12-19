// Marca (pantalla del menú): Identidad (nombre, qué hace, contenido real, contacto, Google y todos los logos: el ÚNICO lugar con los datos del negocio), colores de marca, letras, fondo y tono en una sola pantalla, tarjetas de presentación
// (con sus links de rastreo) y el kit de marca para webs, apps y agentes. La app puede sumar pestañas propias con
// window.DwMarcaTabs.push({ id, label, icon, mount(host, { me, can }) }) antes de cargar este archivo.
// Ver: todo el equipo; cambiar: propietario y administrador. Los 4 colores van en el módulo (web) y el tema más parecido en la app (/api/settings/apariencia); el modo claro/oscuro se cambia en la barra de arriba;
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
  let D = null;

  const load = async () => {
    try { D = await api(B); } catch (x) { host.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    D.logoApp = me.settings.logo ? null : await api(`${B}/logo`).then((r) => r.efectivo?.data_url || r.data_url || null).catch(() => null);   // la copia del módulo (p. ej. dentro de Diwilo Admin)
    ({ kit, identidad, estilo }[tabAct] || marca)(host);
    espejoDelLogo();
  };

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
  // Foto para compartir en redes: recortada a 1200×630 y liviana
  const paraCompartir = async (file) => {
    const im = await createImageBitmap(file), cv = document.createElement('canvas'), k = Math.max(1200 / im.width, 630 / im.height);
    cv.width = 1200; cv.height = 630; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1200, 630);
    x.drawImage(im, (1200 - im.width * k) / 2, (630 - im.height * k) / 2, im.width * k, im.height * k);
    return cv.toDataURL('image/jpeg', 0.82);
  };
  const toDataUrl = (blob) => new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
  // Un negocio que ya tenía logo en la app: se copia al módulo (una sola vez) para que el kit lo traiga.
  let espejando = false;
  async function espejoDelLogo() {
    if (espejando || !CAN) return;
    if (!me.settings?.logo) return logoALaApp();
    if (D?.marca.tiene_logo) return;
    espejando = true;
    try { const r = await fetch(me.settings.logo, { credentials: 'same-origin' }); if (r.ok) await api(`${B}/logo`, { method: 'PUT', body: { dataUrl: await toDataUrl(await r.blob()) } }); } catch { /* sin copia: el kit sale sin logo */ }
  }

  // Al revés: si la app no tiene logo pero en Marca hay uno (el de la app, el ícono o el vertical), la app lo usa en el menú y la bienvenida.
  async function logoALaApp() {
    if (espejando || !CAN || me.settings?.logo || location.pathname.startsWith('/admin/m/')) return;
    espejando = true;
    try {
      const l = (await api(`${B}/logo`)).efectivo; if (!l || l.tipo === 'horizontal') return;
      const im = new Image(); await new Promise((ok, mal) => { im.onload = ok; im.onerror = mal; im.src = l.data_url; });
      const W = im.naturalWidth || 256, H = im.naturalHeight || 256, k = 256 / Math.max(W, H), cv = document.createElement('canvas'); cv.width = cv.height = 256;
      cv.getContext('2d').drawImage(im, (256 - W * k) / 2, (256 - H * k) / 2, W * k, H * k);
      me.settings = { ...me.settings, ...(await api('/api/settings/logo', { method: 'PUT', body: { dataUrl: cv.toDataURL('image/png') } })) };
      if (me.settings.logo) document.querySelectorAll('.dw-brand__logo').forEach((x) => { x.innerHTML = `<img src="${esc(me.settings.logo)}" alt="">`; });
    } catch { /* sin permiso o sin almacenamiento: la app sigue con la inicial */ }
  }

  /* ---------- Marca ---------- */
  let alSalir = null, alModo = null;
  document.addEventListener('dw-modo', () => alModo?.());
  window.addEventListener('pagehide', () => { alSalir?.(); });
  function marca(el) {
    const O = D.opciones, m = D.marca;
    const W = O.web || { paletas: [], pares: [], fuentes: [] };
    const base = { tema: me.settings.tema };
    const copia = () => (m.web ? { ...m.web } : null);
    // Los 4 colores y las letras van en «web» (Marca = fuente única de la app, el sitio, las tarjetas y el chat). Sin elegir, salen del tema de la app.
    const st = { tema: base.tema, fondo: m.fondo, tono: m.tono, tono_notas: m.tono_notas || '', web: copia() };
    const COL = ['p', 's', 'bg', 'ink', 'sf', 'mu'], HEX = /^#[0-9a-f]{6}$/i;
    const PAPEL = [['p', 'Principal', 'Botones y lo seleccionado, también en tu app'], ['s', 'Acento', 'Detalles de tu sitio web'], ['bg', 'Fondo', 'El fondo de tu sitio web'], ['ink', 'Texto', 'Títulos y párrafos']];
    const temaX = () => O.temas.find((t) => t.id === st.tema) || O.temas[0];
    const deTema = (t) => ({ p: t.color, s: t.card, bg: t.paleta.fondo, ink: t.paleta.texto });
    const letra0 = O.fuentes.find((x) => x.id === m.tipografia)?.nombre.replace(/ \(.*\)$/, '') || 'Inter';
    const ef = () => { const t = deTema(temaX()), w = st.web || {}; return { ...t, ...Object.fromEntries(COL.filter((k) => w[k]).map((k) => [k, w[k]])), h: w.h || w.b || letra0, b: w.b || letra0 }; };
    const limpio = (w) => (w && Object.values(w).some(Boolean) ? w : null);
    const igual = (a, b) => JSON.stringify(Object.entries(a || {}).filter(([, v]) => v).sort()) === JSON.stringify(Object.entries(b || {}).filter(([, v]) => v).sort());
    const dirty = () => st.tema !== base.tema || ['fondo', 'tono'].some((k) => st[k] !== m[k]) || st.tono_notas !== (m.tono_notas || '') || !igual(st.web, m.web);
    const LETRA = /^[A-Za-z0-9 ]{2,60}$/;
    // Trae una letra de Google. Las de un solo grosor rechazan el «700»: se piden otra vez sin él. Responde si existe.
    const letras = (window.__mcLetras ||= new Map());
    const gf = (f) => {
      if (!LETRA.test(f || '')) return Promise.resolve(false);
      if (!letras.has(f)) letras.set(f, new Promise((ok) => {
        const pide = (peso, falla) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(f).replace(/%20/g, '+')}${peso}&display=swap`; l.onload = () => ok(true); l.onerror = () => { l.remove(); falla(); }; document.head.appendChild(l); };
        pide(':wght@400;700', () => pide('', () => { letras.delete(f); ok(false); }));
      }));
      return letras.get(f);
    };
    // Colores: contraste y mezcla (los mismos de /m/apariencia.js)
    const luz = (h) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((i, j) => j - i); return (x + 0.05) / (y + 0.05); };
    const mezcla = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
    const sobre = (c) => (contraste(c, '#ffffff') >= contraste(c, '#14161d') ? '#ffffff' : '#14161d');
    // El tema de la app más parecido a un color: lo usan las pantallas que no conocen los colores propios (ingreso, correos)
    const temaCercano = (hex) => { const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), a = n(hex); return O.temas.map((t) => [t.id, n(t.color).reduce((s, v, i) => s + (v - a[i]) ** 2, 0)]).sort((x, y) => x[1] - y[1])[0][0]; };
    // Paletas para escoger: la de hoy primero si es propia, luego las del catálogo y al final las de un solo color
    const PALETAS = [...W.paletas.map((p) => ({ id: p.id, nombre: p.nombre, c: p })), ...O.temas.map((t) => ({ id: `tema:${t.id}`, nombre: t.nombre, c: deTema(t), tema: t.id }))];
    const esActiva = (p) => { const w = ef(); return ['p', 's', 'bg', 'ink'].every((k) => String(w[k]).toLowerCase() === String(p.c[k]).toLowerCase()); };
    const dis = CAN ? '' : 'disabled';
    const GRUPO = { Sans: 'Sencillas', Serif: 'Clásicas', Display: 'Llamativas', Manuscrita: 'Manuscritas', Mono: 'De máquina' };
    let cual = 'h';   // la letra que se está cambiando: h = títulos, b = textos

    if (!document.getElementById('mc-col-css')) document.head.insertAdjacentHTML('beforeend', `<style id="mc-col-css">
      .mc-sec+.mc-sec{border-top:1px solid var(--dw-borde,var(--bs-border-color));margin-top:22px;padding-top:20px}
      .mc-pila{border-radius:16px;overflow:hidden;border:1px solid var(--dw-borde,var(--bs-border-color))}
      .mc-tira{position:relative;display:flex;align-items:center;gap:10px;min-height:74px;padding:10px 14px;cursor:pointer;margin:0}
      .mc-abre{position:absolute;inset:0;width:100%;height:100%;border:0;background:none;padding:0}
      .mc-sel{border:1px solid var(--dw-borde,var(--bs-border-color));border-radius:12px;padding:12px;margin-top:10px}.mc-sel label{display:block;font-size:.8rem;margin-top:10px}
      .mc-sel input[type=range]{appearance:none;-webkit-appearance:none;display:block;width:100%;height:18px;border-radius:9px;margin:4px 0 0;border:1px solid var(--dw-borde,var(--bs-border-color));cursor:pointer}
      .mc-sel input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;border-radius:50%;background:#fff;border:3px solid #333;box-shadow:0 1px 4px rgba(0,0,0,.4)}
      .mc-sel input[type=range]::-moz-range-thumb{width:18px;height:18px;border-radius:50%;background:#fff;border:3px solid #333}
      .mc-tira:focus-within{outline:3px solid var(--dw-p);outline-offset:-3px}
      .mc-tira small{display:block;opacity:.8;line-height:1.25}
      .mc-hex{position:relative;z-index:1;width:92px;flex:none;border:1px solid currentColor;border-radius:8px;background:transparent;color:inherit;font:500 .82rem ui-monospace,Menlo,monospace;padding:5px 8px;text-align:center}
      .mc-pals{display:grid;grid-template-columns:1fr 1fr;gap:12px;max-height:352px;overflow-y:auto;padding:4px}
      .mc-pal{border:0;background:none;color:inherit;padding:0;text-align:left;min-width:0}
      .mc-pal>span:first-child{display:block;border-radius:12px;overflow:hidden;border:1px solid var(--dw-borde,var(--bs-border-color))}
      .mc-pal i{display:block;height:22px}.mc-pal i:first-child{height:38px}
      .mc-pal[aria-pressed=true]>span:first-child{outline:3px solid var(--dw-p);outline-offset:2px}
      .mc-pers{padding:4px}.mc-pers>div{display:flex;border-radius:12px;overflow:hidden;border:1px solid var(--dw-borde,var(--bs-border-color))}
      .mc-pers[data-activa=true]>div{outline:3px solid var(--dw-p);outline-offset:2px}
      .mc-pers button{flex:1;min-width:0;height:48px;border:0;padding:0;font:500 .72rem ui-monospace,Menlo,monospace}
      .mc-pers button:focus-visible{outline:3px solid var(--dw-p);outline-offset:-3px}
      .mc-letra{display:block;width:100%;border:0;border-bottom:1px solid var(--dw-borde,var(--bs-border-color));background:transparent;color:inherit;text-align:left;padding:14px 16px;min-height:112px}
      .mc-letra:last-child{border-bottom:0}.mc-letra small{display:block;opacity:.8}
      .mc-letra[aria-pressed=true]{background:rgba(var(--dw-p-rgb),.12);box-shadow:inset 4px 0 0 var(--dw-p)}
      .mc-letra:focus-visible,.mc-fu:focus-visible{outline:2px solid var(--dw-p);outline-offset:-2px}
      .mc-letra span{display:block;overflow-wrap:anywhere}
      .mc-fus{display:grid;grid-template-columns:1fr 1fr;gap:8px;height:300px;overflow-y:auto;padding:4px;align-content:start}
      .mc-fu{border:1px solid var(--dw-borde,var(--bs-border-color));border-radius:12px;background:transparent;color:inherit;padding:8px 10px;min-height:62px;min-width:0;text-align:left}
      .mc-fu b{display:block;font-size:1.15rem;font-weight:400;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .mc-fu small{display:block;font-size:.72rem;color:var(--bs-secondary-color);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .mc-fu:hover{background:var(--bs-tertiary-bg)}.mc-fu[aria-pressed=true]{outline:3px solid var(--dw-p);outline-offset:-1px}
      .mc-pal:focus-visible{outline:2px solid var(--dw-p);outline-offset:2px;border-radius:12px}
      .mc-pal>span:last-child{display:block;font-size:.78rem;margin-top:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      @media(min-width:992px){.mc-vivo{position:sticky;top:12px}}
    </style>`);

    el.innerHTML = `<div class="row g-3"><div class="col-lg-7"><div class="dw-card">
        <section class="mc-sec"><h2 class="h6 mb-1">Colores de marca</h2><p class="small text-body-secondary mb-3">${CAN ? 'Pintan tu sitio web, tus tarjetas y tu chat. Tu app solo usa el principal. Toca un color para cambiarlo, o escoge una paleta si aún no tienes.' : 'Solo el propietario o un administrador pueden cambiarlos.'}</p>
          <div class="row g-3"><div class="col-sm-6"><div class="small fw-semibold mb-2">Tus 4 colores</div>
            <div class="mc-pila" data-pila>${PAPEL.map(([k, n, d]) => `<div class="mc-tira" data-tira="${k}"><button type="button" class="mc-abre" data-abre="${k}" aria-label="Cambiar ${n.toLowerCase()}" ${dis}></button><span class="flex-grow-1"><b>${n}</b><small>${d}</small></span><input type="text" class="mc-hex" data-x="${k}" maxlength="7" spellcheck="false" aria-label="Código HEX del color ${n.toLowerCase()}" ${dis}></div>`).join('')}</div>
            <div class="small text-danger mt-2" data-aviso hidden></div>
            ${CAN ? `<label class="form-label small mt-3 mb-1" for="mcHunt">¿Quieres otra paleta? Búscala en <a href="https://colorhunt.co" target="_blank" rel="noopener">Color Hunt <i class="bi bi-box-arrow-up-right"></i></a> y pega aquí su link</label>
            <input class="form-control form-control-sm" id="mcHunt" data-pers-x autocomplete="off" spellcheck="false" placeholder="https://colorhunt.co/palette/…"><div class="small text-danger mt-1" data-pers-err role="alert"></div>` : ''}</div>
          <div class="col-sm-6"><div class="small fw-semibold mb-2">Paletas para escoger</div><div class="mc-pals" data-pals></div>
            <div class="mc-pers mt-2" data-pers role="group" aria-label="Personalizado"><div>${PAPEL.map(([k, n]) => `<button type="button" data-pt="${k}" data-abre="${k}" title="${n}" aria-label="Personalizado: ${n.toLowerCase()}" ${dis}></button>`).join('')}</div>
              <span class="d-block small mt-1">Personalizado <span class="text-body-secondary">${CAN ? '· toca cada color para cambiarlo' : ''}</span></span></div></div></div></section>
        <section class="mc-sec"><h2 class="h6 mb-1">Letras</h2><p class="small text-body-secondary mb-3">Las usan tu sitio web, tus tarjetas, tu chat y tus documentos.</p>
          <div class="row g-3"><div class="col-sm-6"><div class="small fw-semibold mb-2">Tus 2 letras</div>
            <div class="mc-pila" role="group" aria-label="Letra que estás cambiando">${[['h', 'Títulos'], ['b', 'Textos']].map(([k, n]) => `<button type="button" class="mc-letra" data-l="${k}" ${dis}><small>${n}</small><span data-ln></span><span class="small" data-lm></span></button>`).join('')}</div>
            ${CAN ? '<p class="small text-body-secondary mt-2 mb-0">Toca Títulos o Textos y escoge su letra en la lista.</p>' : ''}</div>
          ${CAN ? `<div class="col-sm-6"><div class="small fw-semibold mb-2" data-l-para></div>
            <div class="d-flex gap-2 mb-2"><select class="form-select form-select-sm" data-fg aria-label="Tipo de letra"><option value="">Todas</option><option value="par">Combinaciones listas</option>${Object.keys(W.grupos || {}).map((g) => `<option value="${esc(g)}">${esc(GRUPO[g] || g)}</option>`).join('')}</select>
              <input type="search" class="form-control form-control-sm" data-fq placeholder="Buscar letra" aria-label="Buscar letra"></div>
            <div class="mc-fus" data-fus></div><div class="small text-danger mt-1" data-f-err role="alert"></div></div>` : ''}</div></section>
        <section class="mc-sec"><h2 class="h6 mb-1">Fondo de tarjetas y chat</h2><div class="btn-group flex-wrap mt-2" role="group" data-fondos>${O.fondos.map((x) => `<button type="button" class="btn btn-sm btn-outline-primary" data-fo="${x.id}" ${dis}>${esc(x.nombre)}</button>`).join('')}</div></section>
        <section class="mc-sec"><h2 class="h6 mb-1">Tono de conversación</h2><p class="small text-body-secondary mb-2">Cómo le hablan a tus clientes el chat y la IA.</p>
          <div class="btn-group flex-wrap" role="group" data-tonos>${O.tonos.map((x) => `<button type="button" class="btn btn-sm btn-outline-primary" data-t="${x.id}" ${dis}>${esc(x.nombre)}</button>`).join('')}</div>
          <p class="small fst-italic mt-2 mb-0" data-ejemplo></p>
          <label class="form-label small mt-3 mb-1" for="mcNotas">Indicaciones propias <span class="text-body-secondary">(opcional)</span></label>
          <textarea class="form-control" id="mcNotas" rows="2" maxlength="500" placeholder="Ej.: Siempre despídete con «Un abrazo». No uses la palabra «problema»." ${dis}>${esc(st.tono_notas)}</textarea></section>
        ${CAN ? '<div class="d-flex flex-wrap align-items-center gap-2 mt-4"><button class="btn btn-primary" data-save disabled><i class="bi bi-check-lg me-1"></i>Guardar</button><button class="btn btn-light" data-reset>Deshacer</button><span class="small text-danger" data-err></span></div>' : ''}
      </div></div>
      <div class="col-lg-5"><div class="mc-vivo dw-card"><h2 class="h6 mb-3">Así se ve en vivo</h2><div data-vivo></div></div></div></div>`;

    const nombre = D.negocio.nombre || me.business.name || 'Tu negocio';
    function vivo(w) {
      const f = (x) => `font-family:'${esc(x)}',system-ui,sans-serif`, claro = (st.fondo === 'app' ? (me.settings.modo === 'dark' ? 'oscuro' : 'claro') : st.fondo) === 'claro';
      const btn = (t) => `<span style="display:inline-block;background:${w.p};color:${sobre(w.p)};border-radius:999px;padding:7px 16px;font-size:.82rem;font-weight:600;${w.p.toLowerCase() === w.bg.toLowerCase() ? `outline:1px solid ${w.s}` : ''}">${t}</span>`;
      const cf = claro ? mezcla(w.p, '#ffffff', 0.96) : mezcla('#0b0d14', w.p, 0.14), ct = claro ? '#1f2937' : '#e6e9f2';
      $('[data-vivo]', el).innerHTML = `<div class="small text-body-secondary mb-1">Tu sitio web</div>
        <div class="rounded-4 overflow-hidden border mb-3" style="background:${w.bg};color:${w.ink};${f(w.b)}">
          <div class="d-flex align-items-center gap-2 px-3 py-2" style="border-bottom:1px solid ${mezcla(w.bg, w.ink, 0.15)}"><b class="flex-grow-1 text-truncate" style="${f(w.h)}">${esc(nombre)}</b><span style="width:26px;height:4px;border-radius:4px;background:${w.s}"></span></div>
          <div class="p-3"><div style="${f(w.h)};font-weight:700;font-size:1.45rem;line-height:1.15">${esc(m.lema || nombre)}</div><div style="width:44px;height:3px;background:${w.s};margin:10px 0"></div><p class="small mb-3">${esc((m.descripcion || 'Así se leen los textos de tu sitio web y tu blog.').slice(0, 130))}</p>${btn('Contáctanos')}</div></div>
        <div class="small text-body-secondary mb-1">Tu tarjeta</div>
        <div class="rounded-4 p-3 text-center border" style="background:${cf};color:${ct};${f(w.b)}"><div class="fw-semibold" style="font-size:1.1rem">${esc(nombre)}</div><div class="small mb-3" style="opacity:.75">${esc(m.lema || 'Tarjeta de presentación')}</div><span style="display:inline-block;background:${contraste(w.p, '#ffffff') < 4.5 ? mezcla(w.p, '#000000', 0.35) : w.p};color:#fff;border-radius:999px;padding:7px 16px;font-size:.82rem">Guardar contacto</span></div>
        <p class="small text-body-secondary mt-3 mb-0">Los botones de tu app ya usan el color principal. Queda para todos al guardar.</p>`;
    }
    // Marca en la lista la letra (o la combinación) que está puesta
    const marcaLetras = (w) => {
      if (!CAN) return;
      $('[data-l-para]', el).textContent = $('[data-fg]', el).value === 'par' ? 'Combinaciones para escoger' : `Letras para ${cual === 'h' ? 'los títulos' : 'los textos'}`;
      $$('[data-fu]', el).forEach((b) => b.setAttribute('aria-pressed', b.dataset.fu === w[cual]));
      $$('[data-par]', el).forEach((b) => { const p = W.pares.find((x) => x.id === b.dataset.par); b.setAttribute('aria-pressed', p.h === w.h && p.b === w.b); });
    };
    let alPintar = null;   // el selector de color abierto sigue los cambios hechos por otra vía (paleta, link, Deshacer)
    const pintar = () => {
      const w = ef(); gf(w.h); gf(w.b);
      for (const [k] of PAPEL) {
        const t = $(`[data-tira="${k}"]`, el), x = $(`[data-x="${k}"]`, el);
        t.style.background = w[k]; t.style.color = sobre(w[k]);
        if (x !== document.activeElement) x.value = w[k].toUpperCase();
      }
      const av = $('[data-aviso]', el), poco = contraste(w.ink, w.bg) < 4.5;
      av.hidden = !poco; av.textContent = poco ? 'El texto casi no se lee sobre ese fondo: escoge uno más claro o más oscuro.' : '';
      $$('[data-pal]', el).forEach((b) => b.setAttribute('aria-pressed', esActiva(PALETAS[+b.dataset.pal])));
      $('[data-pers]', el).dataset.activa = !PALETAS.some(esActiva);   // Personalizado = colores que no son de ninguna paleta de la lista
      for (const [k] of PAPEL) { const t = $(`[data-pt="${k}"]`, el); t.style.background = w[k]; t.style.color = sobre(w[k]); t.textContent = w[k].toUpperCase(); }
      $$('[data-l]', el).forEach((b) => {
        const k = b.dataset.l, n = $('[data-ln]', b), x = $('[data-lm]', b);
        b.setAttribute('aria-pressed', CAN && k === cual);
        n.textContent = w[k]; n.style.cssText = `font-family:'${w[k]}',system-ui,sans-serif;font-size:${k === 'h' ? '1.5rem;font-weight:700' : '1.1rem'};line-height:1.3`;
        x.textContent = k === 'h' ? nombre : 'Así se leen los textos de tu sitio.'; x.style.fontFamily = `'${w[k]}',system-ui,sans-serif`;
      });
      marcaLetras(w);
      $$('[data-fo]', el).forEach((b) => b.classList.toggle('active', b.dataset.fo === st.fondo));
      $$('[data-t]', el).forEach((b) => b.classList.toggle('active', b.dataset.t === st.tono));
      $('[data-ejemplo]', el).textContent = `“${O.tonos.find((x) => x.id === st.tono)?.ejemplo || ''}”`;
      alPintar?.(w);
      vivo(w);
      const b = $('[data-save]', el); if (b) b.disabled = !dirty();
      if (CAN) aApp(st.tema, st.web); // el menú y los botones cambian en vivo
    };
    const aApp = (tema, w, guardado = false) => window.DW?.applyTheme?.({ tema, modo: me.settings.modo, web: w?.p ? Object.fromEntries(COL.filter((k) => w[k]).map((k) => [k, w[k]])) : null, guardado });
    $('[data-pals]', el).innerHTML = PALETAS.map((p, i) => `<button type="button" class="mc-pal" data-pal="${i}" aria-pressed="false" title="${esc(p.nombre)}" ${dis}><span>${['p', 's', 'bg', 'ink'].map((k) => `<i style="background:${esc(p.c[k])}"></i>`).join('')}</span><span>${esc(p.nombre)}</span></button>`).join('');
    pintar();
    alModo = () => { if (el.isConnected && $('[data-pila]', el)) pintar(); };
    if (!CAN) return;

    const ponColor = (k, v) => {
      const w = ef(); v = v.toLowerCase();
      st.web = { ...(st.web || {}), ...Object.fromEntries(['p', 's', 'bg', 'ink'].map((x) => [x, w[x]])), [k]: v }; delete st.web.paleta;
      if (k === 'bg' || k === 'ink') { st.web.sf = mezcla(st.web.bg, st.web.ink, 0.06); st.web.mu = mezcla(st.web.ink, st.web.bg, 0.3); }   // superficie y texto tenue salen del fondo y el texto
      if (k === 'p') st.tema = temaCercano(v);
      pintar();
    };
    // Personalizado: un link de Color Hunt (colorhunt.co/palette/ + 4 códigos pegados) o 4 códigos sueltos. Cada color va solo a su lugar:
    // el más claro = fondo, el más oscuro = texto, el más vivo de los otros dos = principal y el que queda = acento.
    const leer4 = (t) => {
      const junto = t.match(/(?:^|[^0-9a-f])([0-9a-f]{24})(?![0-9a-f])/i);
      const l = junto ? junto[1].match(/.{6}/g) : (t.match(/(?:^|[^0-9a-f])[0-9a-f]{6}(?![0-9a-f])/gi) || []).map((x) => x.slice(-6));
      return l.length === 4 ? l.map((x) => `#${x.toLowerCase()}`) : null;
    };
    const viveza = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return Math.max(...c) - Math.min(...c); };
    const repartir = (l) => {
      const o = [...l].sort((a, b) => luz(b) - luz(a)), [p, s] = [o[1], o[2]].sort((a, b) => viveza(b) - viveza(a)), bg = o[0]; let ink = o[3];
      for (let i = 0; i < 40 && contraste(ink, bg) < 7; i++) ink = mezcla(ink, luz(bg) > 0.18 ? '#000000' : '#ffffff', 0.08);   // el texto siempre se lee
      return { p, s, bg, ink };
    };
    // Selector propio: código HEX y 3 barras (el del navegador muestra RGB y no se puede cambiar). Se abre debajo del color que se tocó.
    const aHsv = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), v = Math.max(r, g, b), d = v - Math.min(r, g, b); return [d ? ((v === r ? (g - b) / d + 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60) % 360 : 0, v ? d / v * 100 : 0, v * 100]; };
    const deHsv = ([h, q, v]) => `#${[5, 3, 1].map((n) => { const k = (n + h / 60) % 6; return Math.round(v / 100 * (1 - q / 100 * Math.max(0, Math.min(k, 4 - k, 1))) * 255).toString(16).padStart(2, '0'); }).join('')}`;
    const sel = document.createElement('div'); sel.className = 'mc-sel';
    let selK = null, hsv = [0, 0, 0];
    const pintaSel = () => {
      const [h, q, v] = hsv, fondo = [[0, 60, 120, 180, 240, 300, 360].map((x) => `hsl(${x} 100% 50%)`), [deHsv([h, 0, v]), deHsv([h, 100, v])], ['#000', deHsv([h, q, 100])]];
      $$('[data-hsv]', sel).forEach((i, n) => { i.value = hsv[n]; i.style.background = `linear-gradient(90deg,${fondo[n].join(',')})`; });
    };
    const cerrarSel = () => { selK = null; sel.remove(); };
    const abrir = (b) => {
      const k = b.dataset.abre, grupo = b.closest('.mc-pila') || b.parentElement;
      if (selK === k && grupo.nextElementSibling === sel) return cerrarSel();
      selK = k; hsv = aHsv(ef()[k]);
      sel.innerHTML = `<div class="d-flex align-items-center gap-2"><b class="small flex-grow-1">${PAPEL.find((x) => x[0] === k)[1]}</b><label class="small m-0" for="mcHexSel">HEX</label><input class="form-control form-control-sm font-monospace" style="width:100px" id="mcHexSel" maxlength="7" spellcheck="false" autocomplete="off" value="${ef()[k].toUpperCase()}"><button type="button" class="btn-close" data-sel-x aria-label="Cerrar"></button></div>
        ${[['Color', 360], ['Intensidad', 100], ['Claridad', 100]].map(([n, max]) => `<label>${n}<input type="range" data-hsv min="0" max="${max}" step="any"></label>`).join('')}`;
      grupo.after(sel); pintaSel();
    };
    sel.addEventListener('input', (e) => {
      if (e.target.id === 'mcHexSel') { const v = e.target.value.trim().replace(/^#?/, '#'); if (!/^#[0-9a-f]{6}$/i.test(v)) return; hsv = aHsv(v); ponColor(selK, v); }
      else { hsv = $$('[data-hsv]', sel).map((i) => +i.value); const v = deHsv(hsv); $('#mcHexSel', sel).value = v.toUpperCase(); ponColor(selK, v); }
      pintaSel();
    });
    sel.addEventListener('click', (e) => { if (e.target.closest('[data-sel-x]')) cerrarSel(); });
    alPintar = (w) => { const x = $('#mcHexSel', sel); if (selK && !sel.contains(document.activeElement) && x.value.toLowerCase() !== w[selK].toLowerCase()) { x.value = w[selK].toUpperCase(); hsv = aHsv(w[selK]); pintaSel(); } };
    $$('[data-abre]', el).forEach((b) => { b.onclick = () => abrir(b); });
    $('[data-pers-x]', el).addEventListener('input', (e) => {
      const t = e.target.value.trim(), l = leer4(t);
      $('[data-pers-err]', el).textContent = !t || l ? '' : 'Ahí no veo 4 colores. Abre la paleta en Color Hunt y copia la dirección completa.';
      if (!l) return;
      const c = repartir(l), w = { ...(st.web || {}) }; delete w.paleta;
      st.web = { ...w, ...c, sf: mezcla(c.bg, c.ink, 0.06), mu: mezcla(c.ink, c.bg, 0.3) }; st.tema = temaCercano(c.p);
      pintar();
    });
    $('[data-pila]', el).addEventListener('input', (e) => {
      if (e.target.dataset.x) { const v = e.target.value.trim().replace(/^#?/, '#'); if (HEX.test(v)) ponColor(e.target.dataset.x, v); }
    });
    $('[data-pila]', el).addEventListener('focusout', (e) => { if (e.target.dataset.x) e.target.value = ef()[e.target.dataset.x].toUpperCase(); });
    $('[data-pals]', el).addEventListener('click', (e) => {
      const b = e.target.closest('[data-pal]'); if (!b) return;
      const p = PALETAS[+b.dataset.pal], w = { ...(st.web || {}) }; for (const k of [...COL, 'paleta']) delete w[k];
      if (p.tema) { st.tema = p.tema; st.web = limpio(w); }
      else { st.tema = temaCercano(p.c.p); st.web = { ...w, paleta: p.id, ...Object.fromEntries(COL.filter((k) => p.c[k]).map((k) => [k, p.c[k]])) }; }
      pintar();
    });
    // Letras: se toca Títulos o Textos y se escoge en la lista; cada letra se ve con su propia forma (se baja solo al asomarse en la lista)
    const asoma = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { asoma.unobserve(x.target); (x.target.dataset.gf || '').split('|').forEach(gf); } }), { root: $('[data-fus]', el), rootMargin: '120px' });
    const listar = () => {
      const g = $('[data-fg]', el).value, q = $('[data-fq]', el).value.trim().replace(/\s+/g, ' '), busca = q.toLowerCase(), esta = (t) => t.toLowerCase().includes(busca), ff = (x) => `style="font-family:'${esc(x)}',system-ui,sans-serif"`;
      let h;
      if (g === 'par') h = W.pares.filter((p) => esta(`${p.nombre} ${p.h} ${p.b}`)).map((p) => `<button type="button" class="mc-fu" data-par="${esc(p.id)}" data-gf="${esc(p.h)}|${esc(p.b)}" title="${esc(p.nombre)}${p.ambiente ? ` — ${esc(p.ambiente)}` : ''}"><b ${ff(p.h)}>${esc(p.h)}</b><small ${ff(p.b)}>${esc(p.b)}</small></button>`).join('');
      else {
        h = (W.grupos?.[g] || W.fuentes).filter(esta).map((x) => `<button type="button" class="mc-fu" data-fu="${esc(x)}" data-gf="${esc(x)}" title="${esc(x)}"><b ${ff(x)}>${esc(x)}</b></button>`).join('');
        if (q && LETRA.test(q) && !W.fuentes.some((x) => x.toLowerCase() === busca)) h += `<button type="button" class="mc-fu" data-otra="${esc(q)}"><b>Usar «${esc(q)}»</b><small>Otra letra de Google Fonts</small></button>`;
      }
      const c = $('[data-fus]', el); asoma.disconnect(); c.innerHTML = h || '<p class="small text-body-secondary mb-0">No encontré esa letra.</p>'; c.scrollTop = 0;
      $$('[data-gf]', c).forEach((b) => asoma.observe(b));
      $('[data-f-err]', el).textContent = ''; marcaLetras(ef());
    };
    const ponLetra = (f) => { const w = { ...(st.web || {}), [cual]: f, [cual === 'h' ? 'b' : 'h']: ef()[cual === 'h' ? 'b' : 'h'] }; delete w.par; st.web = w; pintar(); };
    $$('[data-l]', el).forEach((b) => { b.onclick = () => { cual = b.dataset.l; pintar(); if ($('[data-fg]', el).value === 'par') { $('[data-fg]', el).value = ''; listar(); } }; });
    $('[data-fg]', el).onchange = listar; $('[data-fq]', el).addEventListener('input', listar);
    $('[data-fus]', el).addEventListener('click', async (e) => {
      const b = e.target.closest('.mc-fu'); if (!b) return;
      if (b.dataset.fu) ponLetra(b.dataset.fu);
      else if (b.dataset.par) { const p = W.pares.find((x) => x.id === b.dataset.par); st.web = { ...(st.web || {}), par: p.id, h: p.h, b: p.b }; pintar(); }
      else if (b.dataset.otra) {
        const f = b.dataset.otra.replace(/(^| )[a-z]/g, (x) => x.toUpperCase()), hay = await gf(f);   // Google distingue mayúsculas: «open sans» → «Open Sans»
        if (hay) ponLetra(f); $('[data-f-err]', el).textContent = hay ? '' : `No encontré «${f}» en Google Fonts. Revisa cómo se escribe.`;
      }
    });
    listar();
    $('[data-fondos]', el).addEventListener('click', (e) => { const b = e.target.closest('[data-fo]'); if (b) { st.fondo = b.dataset.fo; pintar(); } });
    $('[data-tonos]', el).addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) { st.tono = b.dataset.t; pintar(); } });
    $('#mcNotas', el).addEventListener('input', (e) => { st.tono_notas = e.target.value; $('[data-save]', el).disabled = !dirty(); });
    // Si se sale sin guardar, la app vuelve a los colores guardados
    alSalir = () => { if (dirty()) aApp(base.tema, m.web); };
    $('[data-reset]', el).onclick = () => { Object.assign(st, { tema: base.tema, fondo: m.fondo, tono: m.tono, tono_notas: m.tono_notas || '', web: copia() }); $('#mcNotas', el).value = st.tono_notas; pintar(); };
    $('[data-save]', el).onclick = async (e) => {
      const b = e.currentTarget; b.disabled = true; $('[data-err]', el).textContent = '';
      try {
        await api(B, { method: 'PUT', body: { color: 'app', fondo: st.fondo, tono: st.tono, tono_notas: st.tono_notas, ...(igual(st.web, m.web) ? {} : { web: st.web }) } });
        if (st.tema !== base.tema) me.settings = { ...me.settings, ...(await api('/api/settings/apariencia', { method: 'PUT', body: { tema: st.tema, modo: me.settings.modo } })) };
        alSalir = null; aApp(st.tema, st.web, true);
        toast('Guardado para todo el equipo'); await load();
      } catch (x) { $('[data-err]', el).textContent = x.message; b.disabled = false; }
    };
  }

  /* ---------- Estilo del sitio: bordes, espacio, botones, menú, portada y animaciones (los toma Sitio web) ---------- */
  async function estilo(el) {
    let R; try { R = await api(`${B}/estilo`); } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    const O = R.opciones, f = R.forma, aj = f.ajustes || {}, an = new Set(f.animaciones || []), dis = CAN ? '' : ' disabled', grupos = {};
    for (const a of O.animaciones) (grupos[a.categoria] ||= []).push(a);
    const op = (v, t, s) => `<option value="${esc(v)}"${v === s ? ' selected' : ''}>${esc(t)}</option>`;
    const sel = (n, t, ops, v, col) => `<div class="${col}"><label class="form-label small mb-1" for="me-${n}">${t}</label><select class="form-select" id="me-${n}" name="${n}"${dis}>${ops.map(([id, x]) => op(id, x, v)).join('')}</select>${['estilo', 'portada'].includes(n) ? `<div class="form-text" data-d="${n}"></div>` : ''}</div>`;
    el.innerHTML = `${R.a_la_medida ? '<div class="alert alert-info small py-2">Tu sitio de ahora tiene un diseño hecho a la medida: esto no lo cambia. Se usa si la IA lo vuelve a armar.</div>' : ''}
      <div class="row g-3"><div class="col-lg-7"><div class="dw-card" data-forma><h2 class="h6 mb-1">Estilo</h2><p class="small text-body-secondary mb-3">La forma de tu sitio web. Los colores y las letras están en «Colores y letras».</p>
        <div class="row g-3">${sel('estilo', 'Estilo', O.estilos.map((e) => [e.id, `${e.nombre}${e.referencia ? ` · ${e.referencia}` : ''}`]), f.estilo, 'col-12')}${sel('portada', 'Portada (foto y texto)', O.portadas.map((p) => [p.id, p.nombre]), f.portada, 'col-12')}
          ${sel('bot', 'Forma de los bordes y botones', O.botones, aj.bot, 'col-md-4')}${sel('dens', 'Espacio', O.densidad, aj.dens, 'col-md-4')}${sel('menu', 'Menú', O.menu, aj.menu, 'col-md-4')}
          <details class="col-12"><summary class="small fw-semibold">Animaciones</summary><div class="row g-1 small mt-1">${Object.entries(grupos).map(([g, l]) => `<div class="col-12 fw-semibold mt-2">${esc(g)}</div>${l.map((a) => `<div class="col-md-6"><label class="form-check"><input class="form-check-input" type="checkbox" data-anim="${esc(a.id)}"${an.has(a.id) ? ' checked' : ''}${dis}> ${esc(a.nombre)} <span class="text-body-secondary">— ${esc(a.descripcion)}</span></label></div>`).join('')}`).join('')}</div></details></div>
        ${CAN ? '<div class="d-flex align-items-center gap-2 mt-3"><button class="btn btn-primary" data-save><i class="bi bi-check-lg me-1"></i>Guardar</button><span class="small text-danger" data-err></span></div>' : ''}</div></div>
        <div class="col-lg-5"><div class="dw-card"><div class="small text-body-secondary mb-2">Así se ve la forma</div><div data-muestra></div></div></div></div>`;
    const w = D.marca.web || {}, c = { p: w.p || D.marca.paleta[500], bg: w.bg || '#ffffff', ink: w.ink || '#1f2937' }, v = (n) => $(`[name="${n}"]`, el).value;
    const pinta = () => {
      const r = { recto: 0, suave: 8, redondo: 16, pildora: 999 }[v('bot')] ?? 8, rc = Math.min(r, 22), g = { compacta: 12, normal: 22, airy: 36 }[v('dens')] ?? 22;
      $('[data-muestra]', el).innerHTML = `<div class="border overflow-hidden" style="border-radius:${rc}px;background:${esc(c.bg)};color:${esc(c.ink)};padding:${g}px"><div style="height:70px;border-radius:${rc}px;background:${esc(c.p)};opacity:.22;margin-bottom:${g}px"></div><div style="font-weight:700;font-size:1.2rem">${esc(D.marca.lema || 'Tu título aquí')}</div><div class="small" style="margin:${g / 2}px 0">Un texto corto de ejemplo, para ver el espacio.</div><span class="small" style="display:inline-block;background:${esc(w.p ? c.p : D.marca.paleta[600])};color:${pisa(c.p)};padding:9px 18px;border-radius:${r}px">Escríbenos</span></div>`;
      for (const [n, l] of [['estilo', O.estilos], ['portada', O.portadas]]) $(`[data-d="${n}"]`, el).textContent = l.find((x) => x.id === v(n))?.descripcion || '';
    };
    const pisa = (h) => { const [a, b, d] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return 0.299 * a + 0.587 * b + 0.114 * d > 150 ? '#111' : '#fff'; };
    pinta(); $('[data-forma]', el).onchange = pinta;
    $('[data-save]', el)?.addEventListener('click', async (e) => {
      const b = e.currentTarget; b.disabled = true; $('[data-err]', el).textContent = '';
      try { await api(`${B}/estilo`, { method: 'PUT', body: { estilo: v('estilo'), portada: v('portada'), ajustes: { bot: v('bot'), dens: v('dens'), menu: v('menu') }, animaciones: $$('[data-anim]', el).filter((i) => i.checked).map((i) => i.dataset.anim) } }); toast('Guardado'); } catch (x) { $('[data-err]', el).textContent = x.message; }
      b.disabled = false;
    });
  }

  /* ---------- Usar en otros lados: el kit de marca para webs, apps, chats y agentes ---------- */
  const copiar = async (t) => { try { await navigator.clipboard.writeText(t); toast('Copiado'); } catch { prompt('Copia el texto:', t); } };
  async function kit(el) {
    el.innerHTML = '<p class="text-body-secondary">Cargando…</p>';
    let K;
    try { K = await api(`${B}/kit`); } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    const piezas = [
      ['CSS de la marca', 'Pégalo en tu web o app: trae tus 4 colores y tus letras como variables.', K.css],
      ['Tipografía (HTML)', 'Va dentro del <head> de tu página.', K.tipografia.html],
      ['Prompt del chat', 'Para el asistente de IA dentro de una app o una web.', K.prompts.chat],
      ['Prompt del asistente externo (MCP)', 'Para Claude u otro asistente conectado al negocio.', K.prompts.mcp],
      ['Prompt de agentes y automatizaciones', 'Para agentes de IA que trabajan solos.', K.prompts.agente],
    ];
    // Con el logo incluido. Los 4 colores de la marca van tal cual, sin los tonos calculados
    const completo = async () => { const k = await api(`${B}/kit?logo=1`); return JSON.stringify({ ...k, color: { propios: k.color.propios, ...k.color.marca } }, null, 2); };
    const C4 = [['principal', 'Principal', 'botones y enlaces'], ['acento', 'Acento', 'detalles'], ['fondo', 'Fondo', 'fondo de la página'], ['texto', 'Texto', 'letra']].map(([k, n, u]) => [k, n, u, K.color.marca[k]]);
    el.innerHTML = `<div class="dw-card mb-3"><div class="d-flex flex-wrap align-items-center gap-3">
        <div class="flex-grow-1"><div class="fw-semibold">Tus 4 colores${K.color.propios ? '' : ' <span class="badge text-bg-light">salen del color de tu app</span>'}</div>
          <div class="small text-body-secondary">Letras: ${esc(K.tipografia.titulos)}${K.tipografia.titulos === K.tipografia.nombre ? '' : ` y ${esc(K.tipografia.nombre)}`} · tono ${esc(K.tono.nombre.toLowerCase())}${K.logo ? ' · con logo' : ''}</div></div>
        <div class="d-flex gap-2"><button class="btn btn-primary btn-sm" data-json><i class="bi bi-clipboard me-1"></i>Copiar kit completo (JSON)</button><button class="btn btn-outline-primary btn-sm" data-down><i class="bi bi-download me-1"></i>Descargar</button></div></div><div class="row g-2 mt-2">${C4.map(([, n, u, c]) => `<div class="col-6 col-lg-3"><button type="button" class="btn p-0 w-100 text-start border rounded-3 overflow-hidden" data-hex="${esc(c)}" title="Copiar ${esc(c)}"><span class="d-block" style="height:56px;background:${esc(c)}"></span><span class="d-block px-2 py-1 small"><b>${n}</b> <span class="font-monospace">${esc(c.toUpperCase())}</span><br><span class="text-body-secondary">${u}</span></span></button></div>`).join('')}</div></div>
      <div class="row g-3">${piezas.map(([t, a], i) => `<div class="col-lg-6"><div class="dw-card h-100"><div class="d-flex align-items-start gap-2"><div class="flex-grow-1"><h2 class="h6 mb-0">${esc(t)}</h2><div class="small text-body-secondary">${esc(a)}</div></div>
          <button class="btn btn-sm btn-outline-primary" data-cp="${i}"><i class="bi bi-clipboard me-1"></i>Copiar</button></div>
          <pre class="small mt-2 mb-0 p-2 rounded-3" style="white-space:pre-wrap;max-height:220px;overflow:auto;background:rgba(var(--bs-body-color-rgb),.06)">${esc(piezas[i][2])}</pre></div></div>`).join('')}
        <div class="col-lg-6"><div class="dw-card h-100"><h2 class="h6">Cómo sacar esta información</h2><ul class="small mb-0 ps-3 d-grid gap-1">
          <li><b>Aquí:</b> copia cada pieza o descarga el kit completo.</li>
          <li><b>API de la app:</b> <code>GET /api/marca/kit</code> con la sesión del negocio (<code>?logo=1</code> para incluir el logo).</li>
          <li><b>Asistente externo (MCP):</b> la herramienta <code>marca_kit_de_marca</code>; pídele «crea mi landing con la marca del negocio».</li>
          <li><b>Otro Worker de Diwilo</b> (generador de webs o de agentes): <code>env.MODULOS.marca(app, businessId)</code>.</li></ul></div></div></div>`;
    el.onclick = async (e) => {
      const hx = e.target.closest('[data-hex]'); if (hx) return copiar(hx.dataset.hex.toUpperCase());
      if (e.target.closest('[data-json]')) return copiar(await completo());
      if (e.target.closest('[data-down]')) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([await completo()], { type: 'application/json' })); a.download = 'kit-de-marca.json'; a.click(); URL.revokeObjectURL(a.href); return; }
      const b = e.target.closest('[data-cp]'); if (b) copiar(piezas[+b.dataset.cp][2]);
    };
  }

  /* ---------- Identidad: los datos del negocio (nombre, qué hace, contenido, contacto y Google) y todos sus logos ---------- */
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
      case 'compartir': return caja(190, `<rect x="5" y="5" width="180" height="90" rx="8" fill="${color}" opacity=".18"/>` + ico(20, 28, 22) + txt(72, 60, 20, 'currentColor'));
      case 'oscuro': return caja(220, ico(20, 28, 22) + txt(72, 62, 30, '#ffffff'));
      default: return '';
    }
  };
  const LOGO_INFO = {
    app: ['Logo de la app (cuadrado)', 'Sale en el menú de tu app y en el kit de marca. Una imagen cuadrada.'],
    horizontal: ['Horizontal', 'Ícono y nombre en una línea: encabezados, correos, facturas y documentos.'],
    vertical: ['Vertical', 'Ícono arriba y nombre abajo: portadas, carteles y publicaciones.'],
    icono: ['Solo ícono', 'Solo el símbolo, sin letras: foto de perfil, pestaña del navegador y sellos.'],
    letras: ['Solo letras', 'Solo el nombre escrito, sin símbolo: pies de página y firmas.'],
    oscuro: ['Para fondo oscuro', 'La versión clara de tu logo, para usarla sobre fondos oscuros.'],
    compartir: ['Imagen al compartir', 'La foto que sale al mandar tu sitio por WhatsApp o redes. Horizontal, ideal 1200×630.'],
  };
  async function identidad(el) {
    const m = D.marca, F = m.ficha || {}, O = D.opciones, nombre = D.negocio.nombre || me.business.name || '', dis = CAN ? '' : 'disabled';
    const campo = (id, t, ph = '', extra = '', col = 'col-sm-6') => `<div class="${col}"><label class="form-label small mb-1" for="mc-${id}">${t}</label><input class="form-control" id="mc-${id}" data-fi="${id}" value="${esc(F[id] || '')}" placeholder="${ph}" ${extra} ${dis}></div>`;
    const texto = (id, t, filas, ph, max = 12000) => `<label class="form-label small mb-1 mt-3" for="mc-${id}">${t}</label><textarea class="form-control" id="mc-${id}" data-fi="${id}" rows="${filas}" maxlength="${max}" placeholder="${ph}" ${dis}>${esc(F[id] || '')}</textarea>`;
    const color = (O.temas.find((t) => t.id === me.settings.tema) || O.temas[0]).color;
    let R, appLogo = me.settings.logo || null;
    try { R = await api(`${B}/logos`); } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    let verLogo = appLogo;
    if (!appLogo) { const r = await api(`${B}/logo`).catch(() => null); appLogo = r?.data_url || null; verLogo = r?.efectivo?.data_url || null; }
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
        <p class="small text-body-secondary mb-3">${CAN ? 'Todo lo de tu negocio se escribe aquí, una sola vez. De aquí lo toman tu sitio web, Google, el chat y la IA.' : 'Solo el propietario o un administrador pueden cambiarlo.'}</p>
        <label class="form-label small mb-1" for="mcNom">Nombre de la marca</label>
        <input class="form-control" id="mcNom" data-fi="nombre" maxlength="120" value="${esc(nombre)}" ${dis}>
        <label class="form-label small mb-1 mt-2" for="mcDesc">Qué hace el negocio <span class="text-body-secondary">(lo muestra Google)</span></label>
        <textarea class="form-control" id="mcDesc" rows="4" maxlength="600" placeholder="Ej.: Academia de idiomas con clases presenciales de inglés, francés y alemán para todas las edades." ${CAN ? '' : 'disabled'}>${esc(m.descripcion || '')}</textarea>
        <div class="form-text text-end"><span data-n>${(m.descripcion || '').length}</span>/600</div>
        <label class="form-label small mb-1 mt-2" for="mcLema">Lema</label>
        <input class="form-control" id="mcLema" maxlength="80" placeholder="Una frase corta que resuma tu marca" value="${esc(m.lema || '')}" ${CAN ? '' : 'disabled'}>
        ${texto('contenido', 'Contenido real', 12, 'Ej.: Somos una academia de idiomas en Medellín desde 2012. Más de 3.000 estudiantes han pasado por nuestras aulas.&#10;&#10;Servicios: inglés, francés y alemán, presencial y virtual. Grupos de máximo 10 personas. Clases para niños, jóvenes y empresas.&#10;&#10;Precios: curso mensual desde $280.000. Matrícula gratis en enero.&#10;&#10;Horarios: lunes a viernes de 6 a. m. a 9 p. m.; sábados de 8 a. m. a 2 p. m.&#10;&#10;Equipo: Ana Pérez, directora; 12 profesores certificados.&#10;&#10;Por qué elegirnos: clases de conversación desde el primer día y certificado internacional.&#10;&#10;Preguntas frecuentes: ¿necesito saber algo antes? No, empezamos desde cero.')}<div class="form-text">Con esto la IA escribe tu sitio web sin inventar nada.</div>
        ${texto('referencias', 'Referencias o notas para la IA', 12, 'Pon aquí todo lo que quieras, también links:&#10;&#10;Páginas que me gustan: https://… (me gusta su portada), https://… (me gustan sus colores)&#10;&#10;Mi página de ahora: https://…&#10;Mi Instagram: https://…&#10;Mis fotos o catálogo en Drive: https://…&#10;&#10;Notas: quiero que el botón principal lleve a WhatsApp.')}
        <div class="row g-2"><div class="col-sm-6">${texto('gusta', 'Qué te gusta', 4, 'Ej.: fotos grandes de personas, mucho espacio, textos cortos, colores suaves', 3000)}</div><div class="col-sm-6">${texto('no_gusta', 'Qué no te gusta', 4, 'Ej.: fotos de archivo, letras muy pequeñas, palabras en inglés, muchos efectos', 3000)}</div></div>
        <h2 class="h6 mt-4 mb-1">Contacto</h2><p class="small text-body-secondary mb-2">Es público: sale en tu sitio web y en su política de privacidad.</p>
        <div class="row g-2">${campo('correo', 'Correo', 'hola@tunegocio.com', 'type="email" maxlength="200"')}${campo('telefono', 'Teléfono', '', 'maxlength="200"')}${campo('whatsapp', 'WhatsApp', '57300…', 'inputmode="tel" maxlength="20"')}${campo('direccion', 'Dirección física', '', 'maxlength="200"')}</div>
        <h2 class="h6 mt-4 mb-1">Google</h2>
        <div class="row g-2"><div class="col-sm-6"><label class="form-label small mb-1" for="mc-tipo">Tipo de organización</label><select class="form-select" id="mc-tipo" data-fi="tipo" ${dis}>${Object.entries(O.tipos || {}).map(([k, t]) => `<option value="${k}"${k === (F.tipo || 'Organization') ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
          ${campo('google', 'Verificación de Google', 'código de Search Console', 'maxlength="200"')}</div>
        <div class="form-check form-switch mt-3"><input class="form-check-input" type="checkbox" id="mc-indexar" ${F.indexar === false ? '' : 'checked'} ${dis}><label class="form-check-label" for="mc-indexar">Que Google y los buscadores muestren tu sitio web</label></div>
        ${CAN ? '<div class="d-flex align-items-center gap-2 mt-3"><button class="btn btn-primary" data-save><i class="bi bi-check-lg me-1"></i>Guardar</button><span class="small text-danger" data-err></span></div>' : ''}
      </div></div>
      <div class="col-lg-5"><div class="dw-card h-100"><div class="small text-body-secondary mb-2">Así la ve la IA</div>
        <div class="d-flex align-items-center gap-2">${verLogo ? `<img src="${esc(verLogo)}" alt="" style="width:40px;height:40px;object-fit:contain;border-radius:8px">` : ''}<div class="fw-semibold" data-p-nombre>${esc(nombre)}</div></div>
        <div data-p-todo></div></div></div></div>
      <h2 class="h6 mt-4 mb-1">Logos</h2>
      <p class="small text-body-secondary">${CAN ? 'Sube cada versión de tu logo según dónde se use. Mientras falte una, ves un ejemplo de qué va en ella.' : 'Solo el propietario o un administrador cambian los logos.'}</p>
      <div class="row g-3" data-logos>${tipos.map(tarjetaLogo).join('')}</div>`;
    const d = $('#mcDesc', el), l = $('#mcLema', el);
    // «Así la ve la IA»: lo mismo que recibe, y cambia mientras se escribe
    const LEE = [['Lema', l], ['Qué hace', d], ['Contenido real', $('#mc-contenido', el)], ['Referencias y notas', $('#mc-referencias', el)], ['Le gusta', $('#mc-gusta', el)], ['No le gusta', $('#mc-no_gusta', el)]];
    const vivo = () => {
      $('[data-n]', el).textContent = d.value.length; $('[data-p-nombre]', el).textContent = $('#mcNom', el).value;
      $('[data-p-todo]', el).innerHTML = LEE.map(([t, i]) => `<div class="mt-3"><div class="small fw-semibold">${t}</div><div class="small text-break${i.value.trim() ? '' : ' text-body-secondary'}" style="white-space:pre-line;max-height:260px;overflow:auto">${esc(i.value.trim()) || 'Aún no lo has escrito'}</div></div>`).join('');
    };
    [$('#mcNom', el), ...LEE.map((x) => x[1])].forEach((i) => i.addEventListener('input', vivo)); vivo();
    $('[data-save]', el)?.addEventListener('click', async (e) => {
      const b = e.currentTarget; b.disabled = true; $('[data-err]', el).textContent = '';
      try { await api(B, { method: 'PUT', body: { descripcion: d.value, lema: l.value, ficha: { ...Object.fromEntries($$('[data-fi]', el).map((i) => [i.dataset.fi, i.value.trim()])), indexar: $('#mc-indexar', el).checked } } }); toast('Guardado'); await load(); } catch (x) { $('[data-err]', el).textContent = x.message; b.disabled = false; }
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
        } else { await api(`${B}/logos/${i.dataset.up}`, { method: 'PUT', body: { dataUrl: i.dataset.up === 'compartir' && file.type !== 'image/svg+xml' ? await paraCompartir(file) : await toDataUrl(file) } }); toast('Logo guardado'); identidad(el); espejando = false; logoALaApp(); }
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
    const [g, lg, ks, la] = await Promise.all([api(B).catch(() => null), api(`${B}/logos`).catch(() => ({ logos: [] })), api(`${MK}/cards`).catch(() => ({ rows: [] })), me.settings?.logo ? null : api(`${B}/logo`).catch(() => null)]);
    if (!g) { h.innerHTML = '<p class="text-danger">No se pudo leer la marca.</p>'; return; }
    const m = g.marca || {}, logos = lg.logos || lg.rows || [], temas = g.opciones?.temas || [], tarjetas = ks.rows || [];
    // Qué le falta, en dos usos: la web (lo que lee Google y arma el sitio) y la publicidad (redes, anuncios, impresos y mensajes).
    // Cada punto: [texto, listo, pestaña a la que lleva, para qué sirve]
    const hay = (...tipos) => tipos.some((x) => logos.some((l) => l.tipo === x)), tarjeta = tarjetas.length > 0;
    const WEB = (g.lista_web || []).map((p) => [p.texto, p.listo, p.tab, p.para]);   // la misma lista que pide Sitio web para crear el sitio
    const PUB = [['Logo vertical o solo ícono', hay('vertical', 'icono'), 'identidad', 'perfil de redes y publicaciones'], ['Logo para fondo oscuro', hay('oscuro'), 'identidad', 'piezas sobre fondo oscuro'],
      ['Logo horizontal', hay('horizontal', 'letras'), 'identidad', 'correos, facturas y anuncios'], ['Lema', !!m.lema, 'identidad', 'remate de los anuncios'],
      ['Tono de voz con notas', !!(m.tono && m.tono_notas), 'marca', 'cómo escriben la IA y los mensajes'], ['Tarjeta de presentación', tarjeta, 'tarjetas', 'el QR que reparte tu equipo']];
    const hechos = [...WEB, ...PUB].filter((p) => p[1]).length, total = WEB.length + PUB.length;
    const P = m.paleta || (temas.find((t) => t.id === m.color_efectivo) || temas.find((t) => t.id === me.settings?.tema) || temas[0] || {}).paleta || { 50: '#eef2ff', 100: '#e0e7ff', 500: '#6366f1', 700: '#4338ca', 800: '#3730a3' };
    const por = Object.fromEntries(logos.map((l) => [l.tipo, l.data_url])), appLogo = me.settings?.logo || la?.efectivo?.data_url || null;
    logoALaApp();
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
    const items = [['resumen', 'Resumen', 'bi-speedometer2'], ['identidad', 'Identidad', 'bi-card-text'], ...ext.map((e) => [e.id, e.label, e.icon || 'bi-grid']), ['marca', 'Colores y letras', 'bi-palette'], ['estilo', 'Estilo del sitio', 'bi-grid-1x2'], ...(TARJETAS_EN_SITIO ? [] : [['tarjetas', 'Tarjetas', 'bi-person-vcard']]), ['kit', 'Usar en otros lados', 'bi-box-arrow-up-right']];
    const ok = items.map((x) => x[0]);
    let cur = ok.includes(location.hash.slice(1)) ? location.hash.slice(1) : ok[0];
    const go = async (k) => {
      alSalir?.(); alSalir = null; cur = k; history.replaceState(null, '', `#${k}`);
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
