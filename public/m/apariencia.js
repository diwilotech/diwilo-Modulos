// Apariencia común de las apps Diwilo: pinta la app con los colores de marca del negocio (Marca → Colores de marca) y pone
// el botón claro/oscuro de la barra de arriba, junto al usuario ([data-modo-slot]). Lo carga el shell de cada app.
//   El shell avisa con el evento «dw-tema» ({ tema, modo, web? }); web = { p, s, bg, ink, sf, mu } o null (= el tema de la app).
//   Los colores quedan guardados en el navegador (dw_colores) para que la app abra ya pintada.
(function () {
  if (window.DwApariencia) return;
  const root = document.documentElement, EMBED = window.top !== window.self;
  const HEX = /^#[0-9a-f]{6}$/i;
  const mezcla = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const luz = (h) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(', ');
  const NOMBRES = ['--dw-p', '--dw-p-rgb', '--dw-p-osc', '--dw-acento', '--dw-activo-texto', '--dw-fondo', '--dw-tarjeta', '--bs-body-bg', '--bs-body-bg-rgb', '--bs-body-color', '--bs-body-color-rgb'];

  // De los 4 colores a las variables de la app. El principal se ajusta lo justo para que el texto blanco encima se lea; el fondo
  // y el texto de la marca se usan en el modo que les toca (fondo claro → modo claro; fondo oscuro → modo oscuro).
  function variables(w, modo) {
    if (!w || !HEX.test(w.p || '')) return {};
    const osc = modo === 'dark', v = {}, hex = (x) => (HEX.test(x || '') ? x : null), bg = hex(w.bg), ink = hex(w.ink);
    let tarjeta = osc ? '#171a23' : '#ffffff';
    if (bg && (osc ? luz(bg) < 0.1 : luz(bg) > 0.7)) {
      v['--dw-fondo'] = bg;
      if (osc) { tarjeta = mezcla(bg, '#ffffff', 0.07); v['--dw-tarjeta'] = tarjeta; v['--bs-body-bg'] = mezcla(bg, '#ffffff', 0.04); v['--bs-body-bg-rgb'] = rgb(v['--bs-body-bg']); }
    }
    if (ink && contraste(ink, tarjeta) >= 7) { v['--bs-body-color'] = ink; v['--bs-body-color-rgb'] = rgb(ink); }
    let p = w.p;
    for (let i = 0; i < 40 && contraste(p, '#ffffff') < 4.5; i++) p = mezcla(p, '#000000', 0.06);
    if (osc) for (let i = 0; i < 40 && contraste(p, tarjeta) < 1.8; i++) { const q = mezcla(p, '#ffffff', 0.05); if (contraste(q, '#ffffff') < 4.5) break; p = q; }
    v['--dw-p'] = p; v['--dw-p-rgb'] = rgb(p); v['--dw-p-osc'] = mezcla(p, '#000000', 0.2);
    const s = hex(w.s);
    if (s) { v['--dw-acento'] = s; if (contraste(s, tarjeta) >= 4.5) v['--dw-activo-texto'] = s; }
    return v;
  }
  function poner(w, modo) {
    const v = variables(w, modo);
    for (const n of NOMBRES) if (v[n]) root.style.setProperty(n, v[n]); else root.style.removeProperty(n);
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta && modo !== 'dark' && v['--dw-p']) meta.content = v['--dw-p'];
  }
  const modoAct = () => (root.getAttribute('data-bs-theme') === 'dark' ? 'dark' : 'light');
  const API = window.DwApariencia = { web: undefined, variables, contraste, mezcla, luz, pintar: () => poner(API.web, modoAct()), botones };

  const recordar = (biz) => { try { if (API.web) localStorage.setItem('dw_colores', JSON.stringify({ biz, light: variables(API.web, 'light'), dark: variables(API.web, 'dark') })); else localStorage.removeItem('dw_colores'); } catch (_) {} };

  document.addEventListener('dw-tema', (e) => {
    const s = e.detail || {};
    if (s.web !== undefined) API.web = s.web;
    if (API.web !== undefined) API.pintar();
    marcar();
    if (s.guardado) recordar(window.DW?.me?.business?.id);
  });

  /* ---------- Botón doble claro / oscuro ---------- */
  function marcar() { document.querySelectorAll('[data-modo-slot] [data-modo]').forEach((b) => { const on = b.dataset.modo === modoAct(); b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); }); }
  function botones(host, alCambiar) {
    if (!host) return;
    if (!document.getElementById('dw-modo-css')) document.head.insertAdjacentHTML('beforeend', '<style id="dw-modo-css">.dw-modo{display:inline-flex;flex:none;padding:3px;gap:2px;border-radius:999px;border:1px solid var(--dw-borde,var(--bs-border-color))}.dw-modo button{width:30px;height:28px;border:0;border-radius:999px;background:transparent;color:var(--bs-secondary-color);display:grid;place-items:center;padding:0;font-size:.9rem;line-height:1}.dw-modo button.active{background:var(--dw-p);color:#fff}.dw-modo button:focus-visible{outline:2px solid var(--dw-p);outline-offset:2px}</style>');
    host.innerHTML = '<span class="dw-modo" role="group" aria-label="Modo claro u oscuro"><button type="button" data-modo="light" title="Modo claro" aria-label="Modo claro"><i class="bi bi-sun"></i></button><button type="button" data-modo="dark" title="Modo oscuro" aria-label="Modo oscuro"><i class="bi bi-moon"></i></button></span>';
    host.onclick = (e) => { const b = e.target.closest('[data-modo]'); if (b && b.dataset.modo !== modoAct()) alCambiar(b.dataset.modo); };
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
    // Propietario y administrador: el modo se guarda para el negocio. El resto del equipo: solo en su navegador.
    const jefe = me.canManage && !me.business.readOnly;
    botones(document.querySelector('[data-modo-slot]'), async (modo) => {
      const antes = me.settings.modo;
      const aplicar = (m) => { me.settings.modo = m; window.DW.applyTheme({ tema: me.settings.tema, modo: m }); document.querySelectorAll('iframe').forEach((f) => { try { f.contentWindow.postMessage({ dw: 'modo', modo: m }, location.origin); } catch (_) {} }); };
      aplicar(modo);
      if (!jefe) { try { localStorage.setItem('dw_modo_mio', modo); } catch (_) {} return; }
      try { localStorage.removeItem('dw_modo_mio'); await window.App.api('/api/settings/apariencia', { method: 'PUT', body: { modo } }); }
      catch (x) { aplicar(antes); window.App.toast?.(x.message, false); }
    });
    if (!jefe) {
      let mio = null; try { mio = localStorage.getItem('dw_modo_mio'); } catch (_) {}
      if (/^(light|dark)$/.test(mio || '') && mio !== me.settings.modo) { me.settings.modo = mio; window.DW.applyTheme({ tema: me.settings.tema, modo: mio }); }
    }
    // Colores: en el marco se toman del panel (ya los tiene); si no, se piden una vez
    const arriba = EMBED ? (() => { try { return window.parent.DwApariencia?.web; } catch (_) { return undefined; } })() : undefined;
    if (arriba !== undefined) API.web = arriba;
    else { try { API.web = (await window.App.api('/api/marca/colores')).web || null; } catch (_) { return; } }
    API.pintar(); recordar(me.business.id);
  }).catch(() => {});
})();
