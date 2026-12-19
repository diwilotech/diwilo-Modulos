// Apariencia común de las apps Diwilo: pone en la app el color principal de la marca (Marca → Colores de marca) y pone
// el botón claro/oscuro de la barra de arriba, junto al usuario ([data-modo-slot]). Lo carga el shell de cada app.
//   El shell avisa con el evento «dw-tema» ({ tema, modo, web? }); web = { p, s, bg, ink, sf, mu } o null (= el tema de la app).
//   Los colores quedan guardados en el navegador (dw_colores) para que la app abra ya pintada.
(function () {
  if (window.DwApariencia) return;
  const root = document.documentElement, EMBED = window.top !== window.self;
  // Barra inferior de Guardar, común a todas las pantallas (guardar.js, junto a este archivo)
  { const j = document.createElement('script'); j.src = (document.currentScript?.src || '/m/apariencia.js').replace('apariencia.js', 'guardar.js'); document.head.appendChild(j); }
  const HEX = /^#[0-9a-f]{6}$/i;
  const mezcla = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const luz = (h) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(', ');
  // Las que ya no se usan siguen en la lista para quitarlas de los navegadores que las tenían guardadas
  const NOMBRES = ['--dw-p', '--dw-p-rgb', '--dw-p-osc', '--dw-barra-activo', '--dw-acento', '--dw-activo-texto', '--dw-fondo', '--dw-tarjeta', '--bs-body-bg', '--bs-body-bg-rgb', '--bs-body-color', '--bs-body-color-rgb'];

  // La app solo toma el color principal de la marca: botones (--dw-p) y lo seleccionado en los menús (--dw-barra-activo). Los menús siguen
  // el modo claro u oscuro (diwilo.css) y el fondo es neutro; los otros 3 colores son del sitio, las tarjetas y el chat.
  // El principal se ajusta lo justo: el texto blanco encima se lee (4.5) y el botón se distingue del fondo oscuro.
  const BARRA = '#14161f';
  function variables(w, modo) {
    if (!w || !HEX.test(w.p || '')) return {};
    let p = w.p;
    for (let i = 0; i < 40 && contraste(p, '#ffffff') < 4.5; i++) p = mezcla(p, '#000000', 0.06);
    let act = p;
    for (let i = 0; i < 40 && contraste(act, BARRA) < 2; i++) { const q = mezcla(act, '#ffffff', 0.05); if (contraste(q, '#ffffff') < 4.5) break; act = q; }
    const b = modo === 'dark' ? act : p;
    return { '--dw-p': b, '--dw-p-rgb': rgb(b), '--dw-p-osc': mezcla(b, '#000000', 0.2), '--dw-barra-activo': act };
  }
  function poner(w, modo) {
    const v = variables(w, modo);
    for (const n of NOMBRES) if (v[n]) root.style.setProperty(n, v[n]); else root.style.removeProperty(n);
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = modo === 'dark' ? BARRA : '#ffffff';
  }
  // Modo claro u oscuro: por defecto el del navegador («auto»), y cambia con él. El sol o la luna dejan fijo el que escogió la persona
  // (dw_modo_mio, solo en su navegador); el botón del medio vuelve a seguir al navegador.
  const mq = matchMedia('(prefers-color-scheme: dark)'), delNavegador = () => (mq.matches ? 'dark' : 'light');
  const mio = () => { try { const m = localStorage.getItem('dw_modo_mio'); return /^(light|dark)$/.test(m || '') ? m : null; } catch (_) { return null; } };
  const modoDe = () => mio() || delNavegador();
  const elegirModo = (m) => { try { if (m === 'auto') localStorage.removeItem('dw_modo_mio'); else localStorage.setItem('dw_modo_mio', m); } catch (_) {} };
  const alCambiarNavegador = (cb) => mq.addEventListener('change', () => { if (!mio()) cb(delNavegador()); });
  const modoAct = () => (root.getAttribute('data-bs-theme') === 'dark' ? 'dark' : 'light');
  const API = window.DwApariencia = { web: undefined, variables, contraste, mezcla, luz, pintar: () => poner(API.web, modoAct()), botones, modoDe, elegirModo, alCambiarNavegador };

  const recordar = (biz) => { try { if (API.web) localStorage.setItem('dw_colores', JSON.stringify({ biz, light: variables(API.web, 'light'), dark: variables(API.web, 'dark') })); else localStorage.removeItem('dw_colores'); } catch (_) {} };

  document.addEventListener('dw-tema', (e) => {
    const s = e.detail || {};
    if (s.web !== undefined) API.web = s.web;
    if (API.web !== undefined) API.pintar();
    marcar();
    if (s.guardado) recordar(window.DW?.me?.business?.id);
  });

  /* ---------- Botón doble claro / oscuro ---------- */
  function marcar() { document.querySelectorAll('[data-modo-slot] [data-modo]').forEach((b) => { const on = b.dataset.modo === (mio() || 'auto'); b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); }); }
  function botones(host, alCambiar) {
    if (!host) return;
    if (!document.getElementById('dw-modo-css')) document.head.insertAdjacentHTML('beforeend', '<style id="dw-modo-css">.dw-modo{display:inline-flex;flex:none;padding:3px;gap:2px;border-radius:999px;border:1px solid var(--dw-borde,var(--bs-border-color))}.dw-modo button{width:30px;height:28px;border:0;border-radius:999px;background:transparent;color:var(--bs-secondary-color);display:grid;place-items:center;padding:0;font-size:.9rem;line-height:1}.dw-modo button.active{background:var(--dw-p);color:#fff}.dw-modo button:focus-visible{outline:2px solid var(--dw-p);outline-offset:2px}</style>');
    host.innerHTML = '<span class="dw-modo" role="group" aria-label="Modo claro, según el navegador u oscuro"><button type="button" data-modo="light" title="Modo claro" aria-label="Modo claro"><i class="bi bi-sun"></i></button><button type="button" data-modo="auto" title="Según el navegador (por defecto)" aria-label="Según el navegador"><i class="bi bi-window"></i></button><button type="button" data-modo="dark" title="Modo oscuro" aria-label="Modo oscuro"><i class="bi bi-moon"></i></button></span>';
    // alCambiar recibe siempre light o dark; lo escogido se guarda después, para que «auto» mande aunque quien llama guarde el modo
    host.onclick = (e) => {
      const b = e.target.closest('[data-modo]'); if (!b) return;
      const el = b.dataset.modo, modo = el === 'auto' ? delNavegador() : el;
      if (modo !== modoAct()) alCambiar(modo);
      elegirModo(el); marcar();
    };
    marcar();
  }

  // Dentro del marco: el botón vive en la barra del panel, que avisa aquí del modo nuevo
  if (EMBED) window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.source !== window.parent || e.data?.dw !== 'modo' || !['light', 'dark'].includes(e.data.modo)) return;
    root.setAttribute('data-bs-theme', e.data.modo);
    if (window.DW?.me?.settings) window.DW.me.settings.modo = e.data.modo;
    if (API.web !== undefined) API.pintar();
    document.dispatchEvent(new CustomEvent('dw-modo', { detail: e.data.modo }));
  });

  // Diwilo Admin monta sus botones y sus colores por su cuenta
  if (window.AdminShell || window.__DW_ME__) return;
  window.DW?.ready?.then(async (me) => {
    const aplicar = (m) => { me.settings.modo = m; window.DW.applyTheme({ tema: me.settings.tema, modo: m }); document.querySelectorAll('iframe').forEach((f) => { try { f.contentWindow.postMessage({ dw: 'modo', modo: m }, location.origin); } catch (_) {} }); };
    if (!EMBED) {
      botones(document.querySelector('[data-modo-slot]'), (modo) => {
        aplicar(modo);
        // Además queda en el negocio: lo usan las tarjetas y el chat con fondo «igual que la app»
        if (me.canManage && !me.business.readOnly) window.App.api('/api/settings/apariencia', { method: 'PUT', body: { modo } }).catch(() => {});
      });
      if (modoDe() !== me.settings.modo) aplicar(modoDe());
      alCambiarNavegador(aplicar);
    }
    // Colores: en el marco se toman del panel (ya los tiene); si no, se piden una vez
    const arriba = EMBED ? (() => { try { return window.parent.DwApariencia?.web; } catch (_) { return undefined; } })() : undefined;
    if (arriba !== undefined) API.web = arriba;
    else { try { API.web = (await window.App.api('/api/marca/colores')).web || null; } catch (_) { return; } }
    API.pintar(); recordar(me.business.id);
  }).catch(() => {});
})();
