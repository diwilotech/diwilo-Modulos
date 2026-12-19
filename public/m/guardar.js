// Barra inferior de Guardar, igual en todas las apps y módulos Diwilo. La carga /m/apariencia.js: ninguna pantalla la llama.
// Busca el botón «Guardar» de la pantalla a la vista y lo muestra en una barra fija abajo, de borde a borde del contenido (con el menú
// lateral grande o pequeño), dejando libre a la derecha el sitio del botón «IA Diwilo». En celular queda encima del menú de abajo.
//   · Se reconoce por [data-save], [data-guardar] o su texto («Guardar», «Guardar cambios», «Guardar notas»…).
//   · Van con él los botones vecinos [data-reset], [data-barra], «Deshacer» y «Descartar»; y el texto de error [data-err].
//   · Un solo formulario: la barra está siempre. Varios en la misma página: aparece para el que se está editando.
//   · Excepciones: data-sin-barra en el botón (o en algo que lo contenga). No toca modales, tablas ni campos de una línea.
// El botón original sigue en su lugar, oculto: la barra lo toca por la persona, así que cada pantalla guarda como siempre.
(function () {
  if (window.DwGuardar) return;
  const ALTO = 68, MOV = 'dw-gb-mov', root = document.documentElement;
  const TEXTO = /^guardar( (cambios|todo|datos|configuraci|tarjeta|avisos|formulario|idiomas|plan|notas|asistencia|bloqueo|conciliaci|estilo|orden|enlaces|uso|horario|blog)\S*( .*)?)?$/i;
  const JUNTO = '[data-reset],[data-barra]', DESHACER = /^(deshacer|descartar|descartar cambios)$/i, CAMPO = 'input:not([type=hidden]),select,textarea,[contenteditable=true]';
  const limpio = (b) => (b.textContent || '').replace(/\s+/g, ' ').trim();
  const arriba = (() => { try { return window.top.document && window.top; } catch (_) { return window; } })();
  const CSS = `.${MOV}{display:none!important}
.dw-gb{position:fixed;z-index:1025;right:0;height:${ALTO}px;display:flex;align-items:center;gap:8px;background:var(--dw-tarjeta,var(--bs-body-bg,#fff));color:var(--bs-body-color,inherit);border-top:1px solid var(--dw-borde,var(--bs-border-color,#dee2e6));box-shadow:0 -6px 20px rgba(0,0,0,.07)}
.dw-gb[hidden]{display:none}.dw-gb__t{flex:1;min-width:0;font-size:.875rem;color:var(--bs-secondary-color,#6c757d);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dw-gb__t.mal{color:var(--bs-danger,#dc3545);white-space:normal;max-height:40px}
.dw-gb .btn{flex:none;white-space:nowrap;margin:0;width:auto}
html.dw-con-barra .dw-main,html.dw-con-barra body>main{padding-bottom:calc(var(--dw-gb-abajo,0px) + ${ALTO + 24}px)!important}
@media(max-width:575.98px){.dw-gb{gap:6px}.dw-gb .btn{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}.dw-gb__t:not(.mal){display:none}.dw-gb{justify-content:flex-start}}
@media print{.dw-gb{display:none!important}}`;
  // El botón de IA se alinea con la barra mientras está (vive en esta página o en el panel que la contiene)
  const CSS_IA = `html.dw-hay-barra .ia-fab{z-index:1040;bottom:8px}@media(max-width:991.98px){html.dw-hay-barra .ia-fab{bottom:calc(var(--dw-bottom-h,0px) + env(safe-area-inset-bottom,0px) + 8px)}}`;
  const estilo = (doc, id, css) => { if (!doc.getElementById(id)) { const s = doc.createElement('style'); s.id = id; s.textContent = css; doc.head.appendChild(s); } };
  estilo(document, 'dw-gb-css', CSS); estilo(arriba.document, 'dw-gb-ia-css', CSS_IA);

  let barra = null, actual = null, tocado = null, firma = '', cola = 0;
  const sucio = new WeakSet();

  function aLaVista(b) {
    if (b.closest('details:not([open])')) return false;
    if (b.hidden || b.classList.contains('d-none') || b.style.display === 'none') return false;
    let p = b; while (p && (p.classList.contains(MOV) || p.closest(`.${MOV}`))) p = p.parentElement;
    if (!p || !p.getClientRects().length) return false;
    for (let x = p; x && x !== document.body; x = x.parentElement) if (getComputedStyle(x).position === 'fixed') return false;   // ventanas propias de cada app
    return true;
  }
  function alcance(b) {
    const f = b.closest('form'); if (f) return f;
    for (let x = b.parentElement; x && x !== document.body; x = x.parentElement) if (x.querySelector(CAMPO)) return x;
    return null;
  }
  function esGuardar(b) {
    if (b.closest('.modal,.offcanvas,dialog,[role=dialog],table,.dropdown-menu,[data-sin-barra],.dw-gb')) return false;
    if (b.matches('[data-barra=guardar]')) return true;
    const marcado = b.matches('[data-save],[data-guardar]') && /^guardar/i.test(limpio(b));
    if (!marcado && !(TEXTO.test(limpio(b)) && (b.matches('.btn-primary,.btn-brand,.primary,[type=submit]') || !b.className))) return false;
    const p = b.parentElement;
    return !/(^| )col(-|$| )/.test(p.className) && ![...p.children].some((x) => x.matches(CAMPO) || x.matches('.input-group'));   // campo y botón en una línea: se queda ahí
  }
  const candidatos = () => [...document.querySelectorAll('main button,.dw-main button')].filter((b) => esGuardar(b) && aLaVista(b)).map((b) => ({ b, s: alcance(b) })).filter((x) => x.s);

  function soltar() { document.querySelectorAll(`.${MOV}`).forEach((x) => x.classList.remove(MOV)); }
  function botonesDe(b) {
    const vecinos = [...b.parentElement.children].filter((x) => x !== b && x.matches('button') && !x.hidden && (x.matches(JUNTO) || DESHACER.test(limpio(x))));
    return [b, ...vecinos];
  }
  const errorDe = (b) => [...b.parentElement.children].find((x) => x.matches('[data-err],.text-danger:not(button)')) || null;

  function ubicar() {
    if (!barra || barra.hidden) return;
    const m = document.querySelector('.dw-main') || document.querySelector('main'), nav = document.querySelector('.dw-bottom');
    const r = m.getBoundingClientRect(), ab = nav ? Math.round(nav.getBoundingClientRect().height) : 0, chico = innerWidth < 992;
    const pad = chico ? 16 : Math.max(16, parseFloat(getComputedStyle(m).paddingLeft) || 16);
    const fab = arriba.document.querySelector('.ia-fab'), f = fab?.getBoundingClientRect();
    barra.style.left = `${chico ? 0 : Math.max(0, Math.round(r.left))}px`; barra.style.bottom = `${ab}px`; barra.style.right = `${chico ? 0 : Math.max(0, Math.round(root.clientWidth - r.right))}px`;
    barra.style.paddingLeft = `${pad}px`; barra.style.paddingRight = `${fab ? Math.round(f.width ? arriba.innerWidth - f.left + 12 : innerWidth < 768 ? 78 : 200) : pad}px`;
    root.style.setProperty('--dw-gb-abajo', `${ab}px`);
  }
  const marcarArriba = (si) => { try { arriba.document.documentElement.classList.toggle('dw-hay-barra', si); } catch (_) {} };

  function pintar() {
    cola = 0;
    const l = candidatos();
    let c = l.length === 1 ? l[0] : l.find((x) => x.s === tocado) || null;
    if (!c) {
      if (actual) { soltar(); actual = null; firma = ''; }
      if (barra && !barra.hidden) { barra.hidden = true; root.classList.remove('dw-con-barra'); marcarArriba(false); }
      return;
    }
    if (!barra) { barra = document.createElement('div'); barra.className = 'dw-gb'; barra.setAttribute('role', 'region'); barra.setAttribute('aria-label', 'Guardar'); document.body.appendChild(barra); barra.addEventListener('click', tocar); }
    const bs = botonesDe(c.b), er = errorDe(c.b), error = er ? er.textContent.trim() : '', suc = sucio.has(c.s);
    const f = JSON.stringify([bs.map((x) => [x.innerHTML, x.className.replace(MOV, '').trim(), x.disabled, x.title]), error, suc]);
    if (actual !== c.b) { soltar(); actual = c.b; firma = ''; }
    bs.forEach((x) => x.classList.contains(MOV) || x.classList.add(MOV));
    // Si en su renglón no queda nada más, se quita también el renglón
    const p = c.b.parentElement;
    if (p !== c.s && !p.classList.contains(MOV) && [...p.children].every((x) => x.classList.contains(MOV) || x === er)) p.classList.add(MOV);
    if (f !== firma) {
      firma = f;
      const t = document.createElement('div'); t.className = `dw-gb__t${error ? ' mal' : ''}`; t.setAttribute('role', 'status'); t.textContent = error || (suc ? 'Cambios sin guardar' : '');
      const copia = (x, i) => { const n = document.createElement('button'); n.type = 'button'; n.className = `${x.className.replace(MOV, '').replace(/\b(w-100|btn-sm|ms-auto|mt-\d|d-none)\b/g, '').trim() || 'btn btn-primary'}`; n.innerHTML = x.innerHTML; n.disabled = x.disabled; if (x.title) n.title = x.title; n.dataset.i = i; return n; };
      barra.replaceChildren(t, ...bs.map(copia).reverse());   // Guardar queda al final, junto al botón de IA
      if (innerWidth < 576) barra.prepend(...[...barra.querySelectorAll('button')].reverse());   // en celular, Guardar primero
    }
    if (barra.hidden || !root.classList.contains('dw-con-barra')) { barra.hidden = false; root.classList.add('dw-con-barra'); marcarArriba(true); }
    ubicar();
  }
  function tocar(e) {
    const n = e.target.closest('button'); if (!n || !actual) return;
    const x = botonesDe(actual)[+n.dataset.i], s = alcance(actual); if (!x) return;
    if (s && (x === actual || DESHACER.test(limpio(x)) || x.matches('[data-reset]'))) sucio.delete(s);
    x.click(); pedir();
  }
  const pedir = () => { if (!cola) cola = setTimeout(pintar, 60); };
  const alEditar = (e) => {
    const t = e.target; if (!t?.closest || !t.closest('main,.dw-main') || t.matches('[type=search],[type=file],[data-sin-barra]')) return;
    const l = candidatos().filter((x) => x.s.contains(t)).sort((a, b) => (a.s.contains(b.s) ? 1 : -1));
    if (l[0]) { tocado = l[0].s; sucio.add(tocado); pedir(); }
  };
  document.addEventListener('input', alEditar, true); document.addEventListener('change', alEditar, true);

  function iniciar() {
    new MutationObserver((ms) => { if (ms.some((m) => !barra || !barra.contains(m.target))) pedir(); }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class', 'disabled', 'open', 'style'] });
    const m = document.querySelector('.dw-main') || document.querySelector('main');
    if (m && window.ResizeObserver) new ResizeObserver(pedir).observe(m);
    addEventListener('resize', pedir); addEventListener('pagehide', () => marcarArriba(false)); addEventListener('pageshow', pedir);
    pedir(); setTimeout(pedir, 1500); setTimeout(pedir, 4000);   // el botón de IA llega un poco después
  }
  window.DwGuardar = { actualizar: pedir };
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
})();
