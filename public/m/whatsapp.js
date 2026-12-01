// Mensajes (módulo «whatsapp»): chats de WhatsApp, Instagram y Messenger como WhatsApp Web (lista a la izquierda, conversación a la derecha),
// interruptor de IA por chat, contactos en Marketing, plantillas de WhatsApp, bandejas (conexión con Meta) y agentes de IA.
// Ver: todo el equipo; configurar: propietario y administrador.
DW.ready.then((me) => {
  if (!me.pageAllowed) return;
  const { api, esc, toast, confirm, modal, empty } = window.App;
  const B = '/api/whatsapp', CAN = me.canManage && !me.business.readOnly, RO = !!me.business.readOnly;
  const $ = (s, el = document) => el.querySelector(s);
  const CAN_ = { whatsapp: { n: 'WhatsApp', i: 'bi-whatsapp', c: '#25d366' }, instagram: { n: 'Instagram', i: 'bi-instagram', c: '#e4405f' }, messenger: { n: 'Messenger', i: 'bi-messenger', c: '#0a7cff' }, webhook: { n: 'Web / Webhook', i: 'bi-globe2', c: '#7c3aed' }, correo: { n: 'Correo', i: 'bi-envelope', c: '#f59e0b' } };
  const VIEWS = [['tablero', 'Tablero', 'bi-speedometer2'], ['chats', 'Chats', 'bi-chat-dots'], ['etapas', 'Embudo', 'bi-funnel'], ['todos', 'Todos los mensajes', 'bi-inboxes'], ['plantillas', 'Plantillas', 'bi-file-earmark-text'], ['bandejas', 'Bandejas', 'bi-mailbox'], ['archivos', 'Archivos', 'bi-folder2'], ['agentes', 'Agentes de IA', 'bi-robot'], ['google', 'Google', 'bi-google'], ...(CAN ? [['admin', 'Administrador', 'bi-shield-lock']] : [])];
  let view = (location.hash || '#tablero').slice(1), timers = [], abrirId = null;
  if (!VIEWS.some(([k]) => k === view)) view = 'tablero';
  const copiar = async (t) => { try { await navigator.clipboard.writeText(t); toast('Copiado'); } catch { prompt('Copia el texto:', t); } };
  const cab = (t) => `<div class="modal-header border-0 pb-0"><h2 class="modal-title h5">${t}</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button></div>`;
  const campo = (n, l, v = '', extra = '') => `<label class="small text-body-secondary d-grid gap-1">${l}<input class="form-control" name="${n}" value="${esc(v)}" ${extra}></label>`;
  const SCROLL = 'style="max-height:calc(100dvh - 130px);overflow-y:auto;align-content:start;overscroll-behavior:contain"';
  const hora = (ts) => { if (!ts) return ''; const d = new Date(ts), h = new Date(); return d.toDateString() === h.toDateString() ? d.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' }); };
  const horaLarga = (ts) => (ts ? new Date(ts).toLocaleString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
  // Teléfono con indicativo de país (+57 Colombia, +1 Estados Unidos…): lista de países y número nacional; se guarda como «+57 3001112233»
  const PAISES = [['57', 'CO', 'Colombia'], ['1', 'US', 'Estados Unidos / Canadá'], ['52', 'MX', 'México'], ['34', 'ES', 'España'], ['51', 'PE', 'Perú'], ['54', 'AR', 'Argentina'], ['56', 'CL', 'Chile'], ['593', 'EC', 'Ecuador'], ['58', 'VE', 'Venezuela'], ['507', 'PA', 'Panamá'], ['506', 'CR', 'Costa Rica'], ['502', 'GT', 'Guatemala'], ['503', 'SV', 'El Salvador'], ['504', 'HN', 'Honduras'], ['505', 'NI', 'Nicaragua'], ['591', 'BO', 'Bolivia'], ['595', 'PY', 'Paraguay'], ['598', 'UY', 'Uruguay'], ['55', 'BR', 'Brasil'], ['53', 'CU', 'Cuba'], ['1809', 'DO', 'Rep. Dominicana'], ['1787', 'PR', 'Puerto Rico'], ['44', 'GB', 'Reino Unido'], ['33', 'FR', 'Francia'], ['49', 'DE', 'Alemania'], ['39', 'IT', 'Italia'], ['351', 'PT', 'Portugal'], ['31', 'NL', 'Países Bajos'], ['41', 'CH', 'Suiza'], ['971', 'AE', 'Emiratos Árabes'], ['972', 'IL', 'Israel'], ['86', 'CN', 'China'], ['81', 'JP', 'Japón'], ['91', 'IN', 'India'], ['61', 'AU', 'Australia'], ['27', 'ZA', 'Sudáfrica']];
  const partirTel = (v) => {
    const d = String(v || '').replace(/\D/g, '').replace(/^00/, '');
    if (!d) return { cc: '57', iso: 'CO', num: '' };
    if (d.length === 10 && d[0] === '3') return { cc: '57', iso: 'CO', num: d };
    const p = [...PAISES].sort((a, b) => b[0].length - a[0].length).find(([cc]) => d.startsWith(cc));
    return p ? { cc: p[0], iso: p[1], num: d.slice(p[0].length) } : { cc: '57', iso: 'CO', num: d };
  };
  const telCampo = (nombre, etiqueta, valor = '') => { const p = partirTel(valor); return `<div class="small text-body-secondary d-grid gap-1">${etiqueta}<div class="d-flex gap-2"><select class="form-select" style="max-width:190px;flex:none" name="${nombre}_cc" aria-label="Indicativo del país">${PAISES.map(([cc, iso, n]) => `<option value="${cc}|${iso}" ${cc === p.cc && iso === p.iso ? 'selected' : ''}>${bandera(iso)} +${cc} ${n}</option>`).join('')}</select><input class="form-control" name="${nombre}_num" value="${esc(p.num)}" inputmode="tel" placeholder="300 123 4567" aria-label="Número"></div></div>`; };
  const leerTel = (f, nombre) => { const num = f[`${nombre}_num`].value.replace(/\D/g, '').replace(/^0+/, ''); return num ? `+${f[`${nombre}_cc`].value.split('|')[0]}${num}` : ''; };
  // De dónde escribe: país (por el indicativo del teléfono o lo que manda la web) y dispositivo. Instagram y Messenger no entregan ubicación.
  const bandera = (p) => String.fromCodePoint(...[...String(p).toUpperCase()].map((c) => 127397 + c.charCodeAt(0)));
  const paisNombre = (p) => { try { return new Intl.DisplayNames(['es'], { type: 'region' }).of(String(p).toUpperCase()); } catch { return p; } };
  const lugar = (c) => ((c.pais || c.dispositivo) ? `<span class="wa-lug" title="${esc([c.pais ? paisNombre(c.pais) : '', c.dispositivo ? `desde ${c.dispositivo === 'móvil' ? 'un celular' : 'un computador'}` : '', c.pagina || ''].filter(Boolean).join(' · '))}">${c.pais ? `${bandera(c.pais)} ${esc(String(c.pais).toUpperCase())}` : ''}${c.dispositivo ? `${c.pais ? ' · ' : ''}<i class="bi ${c.dispositivo === 'móvil' ? 'bi-phone' : 'bi-display'}"></i> ${esc(c.dispositivo)}` : ''}</span>` : '');
  const ico = (c) => `<i class="bi ${CAN_[c]?.i || 'bi-chat'}" style="color:${CAN_[c]?.c || 'inherit'}"></i>`;

  if (!document.getElementById('wa-css')) document.head.insertAdjacentHTML('beforeend', `<style id="wa-css">
.wa-box{display:grid;grid-template-columns:340px 1fr;height:calc(100dvh - 190px);min-height:480px;border:1px solid var(--bs-border-color);border-radius:14px;overflow:hidden;background:var(--bs-body-bg)}
.wa-list{display:flex;flex-direction:column;border-right:1px solid var(--bs-border-color);min-height:0}.wa-search{padding:10px}.wa-fil{display:flex;gap:6px;padding:0 10px 8px;flex-wrap:wrap}
.wa-items{overflow-y:auto;flex:1}.wa-it{display:flex;gap:10px;padding:10px 12px;border:0;border-bottom:1px solid var(--bs-border-color-translucent);background:none;width:100%;text-align:left;color:inherit}
.wa-it:hover{background:rgba(var(--bs-emphasis-color-rgb),.04)}.wa-it.on{background:rgba(var(--bs-primary-rgb),.12)}.wa-av{flex:none;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;font-weight:600;background:rgba(var(--bs-emphasis-color-rgb),.1);position:relative}
.wa-av i{position:absolute;right:-3px;bottom:-3px;font-size:14px;background:var(--bs-body-bg);border-radius:50%;line-height:1}.wa-it .t{min-width:0;flex:1}.wa-it.alerta{background:rgba(var(--bs-danger-rgb),.10);box-shadow:inset 4px 0 0 var(--bs-danger)}.wa-it.alerta.on{background:rgba(var(--bs-danger-rgb),.18)}.wa-pill-r{background:var(--bs-danger);color:#fff;border-radius:999px;font-size:.68rem;padding:1px 7px;white-space:nowrap}.wa-lug{font-size:.72rem;color:var(--bs-secondary-color);white-space:nowrap;font-weight:400}.wa-r{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex:none;max-width:110px}.wa-r small{color:var(--bs-secondary-color)}.wa-ag{display:inline-flex;gap:4px;align-items:center;max-width:110px;padding:1px 8px;border-radius:999px;border:1px solid var(--bs-border-color);font-size:.7rem;color:var(--bs-secondary-color);cursor:pointer}.wa-ag span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wa-ag:hover{border-color:var(--bs-primary);color:var(--bs-primary)}.wa-it .l1{display:flex;gap:6px;align-items:baseline}.wa-it .l1 b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
.wa-it .l2{display:flex;gap:6px;align-items:center;color:var(--bs-secondary-color);font-size:.85rem}.wa-it .l2 span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wa-n{background:var(--bs-primary);color:#fff;border-radius:999px;font-size:.7rem;padding:1px 7px}
.wa-chat{display:flex;flex-direction:column;min-width:0;min-height:0}.wa-chat{container-type:inline-size}.wa-cab{display:flex;flex-direction:column;gap:8px;padding:10px 14px;border-bottom:1px solid var(--bs-border-color);background:var(--bs-body-bg)}
.wa-cab1{display:flex;gap:10px;align-items:center;min-width:0}.wa-cab1 .t{flex:1;min-width:0}.wa-cab1 .t b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:1.02rem;line-height:1.2}
.wa-sub{display:block;font-size:.78rem;color:var(--bs-secondary-color);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wa-tb{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.wa-tb .btn{--bs-btn-padding-y:.22rem;--bs-btn-padding-x:.55rem;--bs-btn-font-size:.8rem;white-space:nowrap;display:inline-flex;align-items:center;gap:5px}
.wa-tb .wa-sp{flex:1}.wa-tb .wa-agb{max-width:180px}.wa-tb .wa-agb span{overflow:hidden;text-overflow:ellipsis}.wa-tb .form-check{margin:0;display:flex;align-items:center;gap:6px;padding-left:2.4em}
@container (max-width:640px){.wa-bt{display:none}}
.wa-log{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:6px;background:rgba(var(--bs-emphasis-color-rgb),.03)}
.wa-m{max-width:78%;padding:8px 12px;border-radius:14px;line-height:1.4;white-space:pre-wrap;word-wrap:break-word;background:var(--bs-body-bg);border:1px solid var(--bs-border-color-translucent)}.wa-m small{display:block;font-size:.68rem;opacity:.65;margin-top:2px}
.wa-m.nota{align-self:center;max-width:88%;background:rgba(245,158,11,.16);border:1px dashed rgba(245,158,11,.6)}.wa-etq{display:inline-block;font-size:.66rem;padding:0 7px;border-radius:999px;background:rgba(var(--bs-primary-rgb),.14);color:var(--bs-primary);white-space:nowrap}.wa-it .l3{display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin-top:2px;font-size:.7rem;color:var(--bs-secondary-color)}.wa-crm{display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:6px 10px;border-bottom:1px solid var(--bs-border-color-translucent);font-size:.8rem}.wa-m.me{align-self:flex-end;background:rgba(var(--bs-primary-rgb),.14);border-color:transparent}.wa-m.ia{align-self:flex-end;background:rgba(124,58,237,.14);border-color:transparent}
.wa-comp{display:flex;gap:8px;padding:10px;border-top:1px solid var(--bs-border-color);align-items:flex-end}.wa-comp textarea{resize:none;min-height:3.4rem;max-height:130px;border-radius:12px;line-height:1.35}.wa-comp{padding-bottom:calc(10px + env(safe-area-inset-bottom))}.wa-comp .btn{align-self:flex-end;height:2.6rem}.wa-comp{background:var(--bs-body-bg)}.wa-it{padding:11px 12px}
.wa-vacio{margin:auto;text-align:center;color:var(--bs-secondary-color);padding:24px}.wa-back{display:none}
@media (max-width:767px){.wa-box{grid-template-columns:1fr;height:calc(100dvh - 160px)}.wa-box.abierto{height:calc(100dvh - 76px)}.wa-box .wa-chat{display:none}.wa-box.abierto .wa-list{display:none}.wa-box.abierto .wa-chat{display:flex}.wa-back{display:inline-block}.wa-m{max-width:90%}}
</style>`);

  // Secciones de arriba: píldoras con ícono y palabra (las mismas en todos los módulos y apps, como los botones del Club)
  function segBtn(el, items, onPick, initial) {
    if (!document.getElementById('dw-pill-css')) document.head.insertAdjacentHTML('beforeend', '<style id="dw-pill-css">.dw-segb.dw-pill{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px;padding:0 0 2px;list-style:none}.dw-segb.dw-pill .btn{flex:none;display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:999px;border:1px solid var(--bs-border-color);background:transparent;color:inherit;font-size:.9rem;font-weight:500;white-space:nowrap}.dw-segb.dw-pill .btn:hover{background:var(--bs-tertiary-bg)}.dw-segb.dw-pill .btn.active{background:var(--dw-p);border-color:var(--dw-p);color:#fff}@media(max-width:767.98px){.dw-segb.dw-pill{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.dw-segb.dw-pill::-webkit-scrollbar{display:none}}</style>');
    el.className = 'dw-segb dw-pill'; el.hidden = false;
    el.innerHTML = items.map(([k, l, ic]) => `<button type="button" class="btn ${k === initial ? 'active' : ''}" data-k="${k}">${ic ? `<i class="bi ${ic}"></i>` : ''}${esc(l)}</button>`).join('');
    el.onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; el.querySelectorAll('.btn').forEach((x) => x.classList.toggle('active', x === b)); onPick(b.dataset.k); };
  }
  function nav() { segBtn($('[data-seg]'), VIEWS, (k) => { view = k; location.hash = view; render(); }, view); }
  function render() { timers.forEach(clearInterval); timers = []; const ph = $('.dw-page-head'); if (ph) ph.hidden = false; const sg0 = $('[data-seg]'); if (sg0) sg0.hidden = false; const old = $('[data-view]'), el = old.cloneNode(false); old.replaceWith(el); ({ tablero: tableroView, chats: chatsView, etapas: etapasView, todos: todosView, plantillas: plantillasView, enviar: enviarView, admin: adminView, archivos: archivosView, google: googleView, bandejas: bandejasView, agentes: agentesView, plantillas: plantillasView })[view](el); }
  const cada = (ms, f) => timers.push(setInterval(() => { if (!document.hidden) f(); }, ms));

  /* ---------- archivos ---------- */
  // Guarda una foto, video, audio o documento recibido en la biblioteca (y, si el chat tiene contacto en Marketing, lo deja anotado ahí)
  function guardarArchivo(mensajeId, det, listo) {
    const m = det.mensajes.find((x) => x.id === mensajeId), c = det.contact;
    const { el: mo, m: mm } = modal(`${cab('Guardar archivo')}<form class="modal-body d-grid gap-3">
      ${campo('nombre', 'Nombre del archivo', '', `maxlength="80" placeholder="${esc((m?.media_nombre || m?.contenido || 'Archivo').slice(0, 60))}"`)}
      ${c ? `<div class="form-check"><input class="form-check-input" type="checkbox" name="anotar" id="waan" checked><label class="form-check-label small" for="waan">Anotarlo en el contacto <b>${esc(c.name || c.email || c.phone || 'de Marketing')}</b></label></div>` : '<div class="small text-body-secondary">Queda en la pestaña <b>Archivos</b> de Mensajes.</div>'}
      <button class="btn btn-primary">Guardar</button></form>`);
    mo.querySelector('form').onsubmit = async (e) => {
      e.preventDefault(); const f = e.target, btn = f.querySelector('button.btn-primary'); btn.disabled = true;
      try { await api(`${B}/archivos`, { method: 'POST', body: { mensaje_id: mensajeId, nombre: f.nombre.value.trim() || undefined, contact_id: c && f.anotar?.checked ? c.id : undefined } }); mm.hide(); toast('Archivo guardado'); listo && listo(); }
      catch (x) { toast(x.message, false); btn.disabled = false; }
    };
  }
  async function archivosView(el) {
    let rows = []; try { rows = (await api(`${B}/archivos`)).rows; } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    const IC = { imagen: 'bi-image', video: 'bi-camera-video', audio: 'bi-mic', documento: 'bi-file-earmark-text', sticker: 'bi-emoji-smile' };
    el.innerHTML = `<div class="small text-body-secondary mb-2">Fotos, videos, audios y documentos que el equipo guardó desde un chat (botón «Guardar archivo» debajo de cada archivo recibido). También se pueden guardar mandándole el archivo al administrador por WhatsApp.</div>
      <div class="row g-2">${rows.length ? rows.map((r) => `<div class="col-md-6 col-xl-4"><div class="dw-card h-100" data-id="${r.id}">
        ${r.tipo === 'imagen' ? `<a href="${B}/media/${r.mensaje_id}" target="_blank" rel="noopener"><img src="${B}/media/${r.mensaje_id}" alt="${esc(r.nombre)}" loading="lazy" style="width:100%;max-height:170px;object-fit:cover;border-radius:10px;margin-bottom:8px"></a>` : ''}
        <div class="d-flex gap-2 align-items-start"><i class="bi ${IC[r.tipo] || 'bi-file-earmark'}"></i><b class="flex-grow-1" style="word-break:break-word">${esc(r.nombre)}</b></div>
        <div class="small text-body-secondary">${esc(horaLarga(r.created_at))}${r.contacto ? ` · ${esc(r.contacto)}` : ''}${r.media_bytes ? ` · ${r.media_bytes > 1048576 ? (r.media_bytes / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(r.media_bytes / 1024)) + ' KB'}` : ''}</div>
        ${r.media_texto ? `<div class="small mt-1" style="white-space:pre-wrap"><i class="bi bi-stars me-1"></i>${esc(r.media_texto.slice(0, 220))}</div>` : ''}
        <div class="d-flex gap-1 mt-2"><a class="btn btn-sm btn-outline-primary" href="${B}/media/${r.mensaje_id}" target="_blank" rel="noopener"><i class="bi bi-box-arrow-up-right me-1"></i>Abrir</a>${CAN ? '<button class="btn btn-sm btn-outline-danger" data-del><i class="bi bi-trash"></i></button>' : ''}</div></div></div>`).join('') : `<div class="col-12">${empty('bi-folder2-open', 'Aún no hay archivos guardados.')}</div>`}</div>`;
    el.onclick = async (e) => {
      const card = e.target.closest('[data-id]'); if (!card || !e.target.closest('[data-del]')) return;
      if (!(await confirm({ title: '¿Quitar este archivo de la biblioteca?', text: 'Sigue en el chat; solo sale de «Archivos».', ok: 'Quitar' }))) return;
      try { await api(`${B}/archivos/${card.dataset.id}`, { method: 'DELETE' }); toast('Archivo quitado'); archivosView(el); } catch (x) { toast(x.message, false); }
    };
  }

  /* ---------- chats ---------- */
  // Tablero: cuánto se escribe, quién responde y en cuánto tiempo, y qué chat espera a una persona
  async function tableroView(el) {
    await new Promise((ok) => { if (window.DwViz) return ok(); const j = document.createElement('script'); j.src = `${location.pathname.startsWith('/admin/m/') ? '/admin/m/' : '/m/'}dwviz.js`; j.onload = j.onerror = () => ok(); document.head.appendChild(j); });
    const V = window.DwViz; if (!V) return;
    const num = (v) => Number(v || 0).toLocaleString('es-CO');
    V.esqueleto(el, 3);
    let t; try { t = await api('/api/whatsapp/tablero'); } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    if (!t.recibidos_14d && !t.enviados_14d && !t.chats_nuevos_30d) { V.vacio(el, { icono: 'bi-chat-dots', titulo: 'Aún no hay conversaciones', texto: 'Conecta una bandeja (WhatsApp, Instagram, Messenger o correo) y aquí verás el volumen, los tiempos de respuesta y los chats pendientes.', accion: { texto: 'Ir a Bandejas', hacer: () => { view = 'bandejas'; location.hash = 'bandejas'; render(); } } }); return; }
    const dia = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', timeZone: 'UTC' }).replace('.', '');
    const resp = t.respuesta_mediana_min, fmtMin = (m) => (m == null ? 'Sin datos' : m < 1 ? '< 1 min' : m < 60 ? `${m} min` : m < 1440 ? `${(m / 60).toFixed(1)} h` : `${Math.round(m / 1440)} d`);
    const conv = t.chats_nuevos_30d ? Math.round((t.con_contacto_30d / t.chats_nuevos_30d) * 100) : null;
    el.innerHTML = `${t.sin_atender.length ? `<div class="alert alert-warning d-flex gap-2 align-items-center py-2"><i class="bi bi-person-raised-hand"></i><span>${t.sin_atender.length} ${t.sin_atender.length === 1 ? 'chat espera' : 'chats esperan'} a una persona: respóndelos primero.</span></div>` : ''}
      <div data-k></div><div class="dv-g"><div data-a></div><div data-b></div></div><div class="dv-g"><div data-c></div><div data-d></div></div>`;
    V.kpis($('[data-k]', el), [
      { titulo: 'Mensajes recibidos (14 días)', valor: num(t.recibidos_14d), icono: 'bi-inbox', serie: t.dias.map((x) => x.recibidos) },
      { titulo: 'Respuestas enviadas', valor: num(t.enviados_14d), icono: 'bi-send', serie: t.dias.map((x) => x.enviados) },
      { titulo: 'Tiempo típico de respuesta', valor: fmtMin(resp), icono: 'bi-stopwatch', tono: resp == null ? undefined : resp <= 15 ? 'ok' : resp <= 120 ? 'aviso' : 'mal', detalle: t.respuestas_medidas ? `${t.respuestas_medidas} respuestas medidas (30 días)` : 'Aún sin respuestas' },
      { titulo: 'Chats que llegaron a contacto', valor: conv == null ? '—' : `${conv}%`, icono: 'bi-person-check', detalle: `${t.con_contacto_30d} de ${t.chats_nuevos_30d} chats nuevos (30 días)` }]);
    const box = (id, titulo, sub) => { $(`[data-${id}]`, el).innerHTML = V.tarjeta(titulo, '<div data-in></div>', { sub }); return $('[data-in]', $(`[data-${id}]`, el)); };
    V.barras(box('a', 'Mensajes por día', 'Recibidos y enviados'), { etiquetas: t.dias.map((x) => dia(x.dia)), series: [{ nombre: 'Recibidos', datos: t.dias.map((x) => x.recibidos) }, { nombre: 'Enviados', datos: t.dias.map((x) => x.enviados), color: '#34D399' }], fmt: num });
    V.dona(box('b', 'Por dónde te escriben', 'Últimos 30 días'), t.por_canal.map((x) => ({ nombre: (CAN_[x.canal] || {}).n || x.canal, valor: x.n, color: (CAN_[x.canal] || {}).c })), { fmt: num, centro: 'Mensajes' });
    V.barras(box('c', 'A qué hora escriben', 'Mensajes recibidos por hora del día'), { etiquetas: t.horas.map((_, h) => `${h}h`), series: [{ nombre: 'Mensajes', datos: t.horas }], fmt: num });
    const w = box('d', 'Esperan respuesta', 'Chats donde el cliente escribió último y la IA está apagada');
    if (!t.sin_atender.length) V.vacio(w, { icono: 'bi-emoji-smile', titulo: 'Todo atendido', texto: 'No hay chats esperando a una persona.' });
    else { w.innerHTML = t.sin_atender.map((x) => `<button type="button" class="btn w-100 text-start d-flex gap-2 py-2 border-bottom rounded-0" data-chat="${x.id}"><i class="bi bi-chat-left-text"></i><span class="flex-grow-1 text-truncate"><b>${esc(x.nombre)}</b><span class="d-block small text-body-secondary text-truncate">${esc(x.texto)}</span></span><span class="small text-danger text-nowrap">${fmtMin(x.espera_min)}</span></button>`).join('');
      w.addEventListener('click', (e) => { const b = e.target.closest('[data-chat]'); if (b) { abrirId = +b.dataset.chat; view = 'chats'; location.hash = 'chats'; render(); } }); }
  }

  // Embudo: cada chat en su etapa; arrastrar lo cambia (marcar atendido, encender o apagar la IA)
  async function etapasView(el) {
    await new Promise((ok) => { if (window.DwViz) return ok(); const j = document.createElement('script'); j.src = `${location.pathname.startsWith('/admin/m/') ? '/admin/m/' : '/m/'}dwviz.js`; j.onload = j.onerror = () => ok(); document.head.appendChild(j); });
    const V = window.DwViz; if (!V) return;
    V.esqueleto(el, 3);
    let rows; try { rows = (await api(`${B}/chats`)).rows; } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    if (!rows.length) { V.vacio(el, { icono: 'bi-kanban', titulo: 'Aún no hay chats', texto: 'Cuando alguien escriba por una bandeja, su chat aparecerá aquí según quién lo atiende.' }); return; }
    const etapa = (x) => (x.atencion || (x.ultimo_rol === 'user' && !x.ia_activa) ? 'persona' : x.ia_activa ? 'ia' : 'listo');
    const COLS = [['persona', 'Esperan a una persona', '#F87171'], ['ia', 'Atiende la IA', '#60A5FA'], ['listo', 'Respondidos', '#34D399']];
    const ago = (ts) => { const m = Math.max(0, Math.round((Date.now() - ts) / 60000)); return m < 60 ? `${m} min` : m < 1440 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} d`; };
    el.innerHTML = `<div class="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2"><span class="small text-body-secondary">${RO ? '' : 'Arrastra un chat para cambiarlo de etapa. '}A <b>Respondidos</b> lo marca atendido; a <b>Atiende la IA</b> enciende la IA; a <b>Esperan a una persona</b> la apaga.</span><button class="btn btn-sm btn-outline-secondary" data-csv><i class="bi bi-download me-1"></i>Exportar CSV</button></div><div data-kb></div>`;
    $('[data-csv]', el).onclick = async () => { try { await window.App.Crud.download(`${B}/exportar`, 'chats.csv'); } catch (x) { toast(x.message, false); } };
    const pintar = () => V.kanban($('[data-kb]', el), {
      columnas: COLS.map(([id, titulo, color]) => ({ id, titulo, color, items: rows.filter((x) => etapa(x) === id).map((x) => ({ id: x.id, titulo: x.nombre || x.contacto, detalle: `${(CAN_[x.canal] || {}).n || x.canal} · ${x.ultimo_texto || ''}`.slice(0, 90), etiqueta: x.ultimo_ts ? `hace ${ago(x.ultimo_ts)}` : '' })) })),
      abrir: (id) => { abrirId = +id; view = 'chats'; location.hash = 'chats'; nav(); render(); },
      mover: RO ? undefined : async (id, desde, hasta) => {
        const x = rows.find((r) => String(r.id) === String(id)); if (!x || desde === hasta) return false;
        const cuerpo = hasta === 'listo' ? { atencion: false } : hasta === 'ia' ? { ia_activa: true, atencion: false } : { ia_activa: false };
        try { await api(`${B}/chats/${x.id}`, { method: 'PATCH', body: cuerpo }); } catch (e) { toast(e.message, false); return false; }
        if (hasta === 'listo') { x.atencion = null; if (x.ultimo_rol === 'user') x.ultimo_rol = 'assistant'; } else if (hasta === 'ia') { x.ia_activa = 1; x.atencion = null; } else { x.ia_activa = 0; x.atencion = x.atencion || 'pide_asesor'; }
        toast('Chat movido'); pintar();
      } });
    pintar();
  }

  async function chatsView(el) {
    el.innerHTML = `<div class="wa-box"><aside class="wa-list"><div class="wa-search d-flex gap-2"><input class="form-control form-control-sm" data-q placeholder="Buscar chats…" aria-label="Buscar chats">${RO ? '' : '<button class="btn btn-sm btn-primary text-nowrap" data-nuevo title="Escribir a un contacto: WhatsApp o correo"><i class="bi bi-plus-lg"></i> Nuevo</button>'}</div><div class="wa-fil" data-fil></div><div class="wa-items" data-items></div></aside><section class="wa-chat" data-chat></section></div>`;
    const box = $('.wa-box', el), cont = $('[data-chat]', el), lista = $('[data-items]', el);
    let items = [], sel = null, filtro = '', filtroB = '', filtroR = '', filtroE = '', etiquetas = [], equipo = [], q = '', det = null, firma = '';
    let bands = [], agentes = [], respuestas = [];
    try { [bands, agentes, respuestas] = await Promise.all([api(`${B}/bandejas`).then((r) => r.rows), api(`${B}/agentes`).then((r) => r.rows), api(`${B}/respuestas`).then((r) => r.rows).catch(() => [])]); } catch (_) {}
    try { [equipo, etiquetas] = await Promise.all([api(`${B}/equipo`).then((r) => r.equipo), api(`${B}/etiquetas`).then((r) => r.rows)]); } catch (_) {}
    const canales = [...new Set(bands.map((b) => b.canal))];
    // Filtros: por canal (WhatsApp, Instagram, Messenger, Web) y por bandeja (cada webhook o número con su nombre)
    $('[data-fil]', el).innerHTML = bands.length ? `${bands.length ? [['', 'Todos'], ...canales.map((c) => [c, CAN_[c]?.n || c])].map(([k, l]) => `<button class="btn btn-sm btn-outline-secondary ${k === filtro ? 'active' : ''}" data-f="${k}">${k ? ico(k) + ' ' : ''}${esc(l)}</button>`).join('') : ''}
      <select class="form-select form-select-sm" data-fr aria-label="Filtrar por responsable" style="max-width:100%"><option value="">Todos los responsables</option><option value="yo">Mis chats</option><option value="ninguno">Sin asignar</option>${equipo.map((p) => `<option value="${esc(p.email)}">${esc(p.nombre || p.email)}</option>`).join('')}</select>
      ${etiquetas.length ? `<select class="form-select form-select-sm" data-fe aria-label="Filtrar por etiqueta" style="max-width:100%"><option value="">Todas las etiquetas</option>${etiquetas.map((e) => `<option value="${esc(e.nombre)}">${esc(e.nombre)} (${e.chats})</option>`).join('')}</select>` : ''}
      ${bands.length > 1 ? `<select class="form-select form-select-sm" data-fb aria-label="Filtrar por bandeja" style="max-width:100%"><option value="">Todas las bandejas</option>${bands.map((b) => `<option value="${b.id}">${esc(b.nombre)} · ${esc(CAN_[b.canal]?.n || b.canal)}</option>`).join('')}</select>` : ''}` : '';
    const vacioChat = () => { cont.innerHTML = `<div class="wa-vacio"><i class="bi bi-chat-dots fs-1"></i><div class="mt-2">Elige un chat de la izquierda</div></div>`; };

    async function cargarLista() {
      try { items = (await api(`${B}/chats?${filtro ? `canal=${filtro}&` : ''}${filtroB ? `bandeja=${filtroB}&` : ''}${filtroR ? `responsable=${encodeURIComponent(filtroR)}&` : ''}${filtroE ? `etiqueta=${encodeURIComponent(filtroE)}&` : ''}${q ? `q=${encodeURIComponent(q)}` : ''}`)).rows; } catch (x) { lista.innerHTML = `<p class="text-danger p-3 small">${esc(x.message)}</p>`; return; }
      lista.innerHTML = items.length ? items.map((c) => `<button class="wa-it ${c.id === sel ? 'on' : ''}${c.atencion ? ' alerta' : ''}" data-id="${c.id}"><span class="wa-av">${esc((c.nombre || c.contacto).trim()[0]?.toUpperCase() || '?')}${ico(c.canal)}</span>
        <span class="t"><span class="l1"><b>${esc(c.nombre || (c.canal === 'whatsapp' ? '+' : '') + c.contacto)}</b>${lugar(c)}</span>
        <span class="l2">${c.admin ? '<b class="wa-pill-r" style="background:#0d9488" title="Chat de un administrador"><i class="bi bi-shield-lock me-1"></i>Admin</b>' : ''}${c.atencion ? `<b class="wa-pill-r" title="Una persona debe responder este chat">${c.atencion === 'no_sabe' ? 'No supo responder' : 'Pidió asesor'}</b>` : ''}<span>${c.ultimo_rol === 'assistant' ? 'IA: ' : c.ultimo_rol === 'humano' ? 'Tú: ' : ''}${esc(c.ultimo_texto || '')}</span>${c.ia_activa ? '' : '<i class="bi bi-person-fill" title="Atiende una persona (IA apagada)"></i>'}${c.no_leidos ? `<b class="wa-n">${c.no_leidos}</b>` : ''}</span>
        ${c.responsable || (c.etiquetas || []).length ? `<span class="l3">${c.responsable ? `<span title="Responsable"><i class="bi bi-person-check"></i> ${esc(String(c.responsable_nombre || c.responsable).split(' ')[0])}</span>` : ''}${(c.etiquetas || []).slice(0, 3).map((e) => `<span class="wa-etq">${esc(e)}</span>`).join('')}</span>` : ''}</span>
        <span class="wa-r"><small>${esc(hora(c.ultimo_ts))}</small>${RO ? '' : `<span class="wa-ag" data-ag="${c.id}" title="Cambiar el agente de este chat" role="button"><i class="bi bi-robot"></i><span>${esc(c.agente || 'Sin agente')}</span></span>`}</span></button>`).join('')
        : `<div class="wa-vacio">${q ? 'Sin resultados.' : 'Aún no hay chats. Cuando alguien escriba a una bandeja conectada aparecerá aquí.'}</div>`;
    }
    async function cargarChat(forzar) {
      if (!sel) return;
      let d; try { d = await api(`${B}/chats/${sel}`); } catch (x) { toast(x.message, false); return; }
      const f = `${sel}|${d.mensajes.length}|${d.mensajes.at(-1)?.id}|${d.chat.ia_activa}|${d.chat.agente_id}|${d.chat.atencion}|${d.chat.nombre}|${d.contact?.id}|${d.mensajes.at(-1)?.estado}|${d.chat.responsable}|${(d.chat.etiquetas || []).join(',')}|${d.notas.length}|${d.crm?.oportunidades?.length}|${d.crm?.tareas?.length}`;
      if (!forzar && f === firma && det) { det = d; return; }
      const nuevoChat = !det || det.chat.id !== d.chat.id || forzar === 'estructura'; firma = f; det = d;
      if (nuevoChat) armarChat();
      pintarCabecera(); pintarMensajes(nuevoChat);
    }
    function armarChat() {
      const c = det.chat;
      cont.innerHTML = `<div class="wa-cab"><div class="wa-cab1"><button class="btn btn-sm btn-outline-secondary wa-back" data-back aria-label="Volver"><i class="bi bi-arrow-left"></i></button><span class="wa-av">${esc((c.nombre || c.contacto).trim()[0]?.toUpperCase() || '?')}${ico(c.canal)}</span>
        <div class="t"><b>${esc(c.nombre || (c.canal === 'whatsapp' ? '+' : '') + c.contacto)}</b><span class="wa-sub">${esc(CAN_[c.canal]?.n || c.canal)} · ${esc(c.bandeja)} ${lugar(c)}${c.via_correo ? ` · vía ${esc(c.via_correo)}` : ''}${c.asunto ? ` · ✉ ${esc(c.asunto)}` : ''}</span></div>
        <div data-acc1 class="d-flex align-items-center gap-1"></div></div>
        <div class="wa-tb" data-acc></div></div>
        <div class="wa-crm" data-crm></div><div data-aviso></div><div class="wa-log" data-log></div>
        ${RO ? '' : `<form class="wa-comp" data-form><button type="button" class="btn btn-outline-secondary" data-plt title="Mis plantillas: respuestas guardadas para insertar" aria-label="Mis plantillas"><i class="bi bi-card-text"></i></button><textarea class="form-control" name="texto" rows="2" maxlength="4000" placeholder="Escribe un mensaje…" aria-label="Mensaje"></textarea><button class="btn btn-primary" aria-label="Enviar"><i class="bi bi-send-fill"></i></button></form>`}`;
      const form = $('[data-form]', cont);
      if (form) {
        const ta = form.texto;
        // En el celular, Enter hace un salto de línea (se envía con el botón); en el computador, Enter envía y Shift+Enter hace el salto
        const tactil = matchMedia('(pointer:coarse)').matches;
        const ajustar = () => { ta.style.height = 'auto'; ta.style.height = `${Math.min(ta.scrollHeight, 130)}px`; };
        ta.addEventListener('input', ajustar);
        ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !tactil) { e.preventDefault(); form.requestSubmit(); } });
        form.onsubmit = async (e) => {
          e.preventDefault(); const t = ta.value.trim(); if (!t) return; ta.value = ''; form.querySelector('button').disabled = true;
          try { await api(`${B}/chats/${sel}/enviar`, { method: 'POST', body: { texto: t } }); if (det.chat.ia_activa) toast('Respondiste tú: la IA se apagó en este chat'); } catch (x) { toast(x.message, false); }
          form.querySelector('button').disabled = false; ta.focus(); await cargarChat(true); cargarLista();
        };
      }
    }
    function pintarCabecera() {
      const c = det.chat, acc = $('[data-acc]', cont), conv = det.contact;
      const acc1 = $('[data-acc1]', cont);
      acc1.innerHTML = `<button class="btn btn-sm btn-outline-primary" data-cto title="Datos del contacto (Marketing)"><i class="bi bi-person-lines-fill"></i><span class="wa-bt ms-1 d-inline-block text-truncate align-bottom" style="max-width:130px">${conv ? esc(conv.name) : 'Contacto'}</span></button>
        ${c.canal === 'whatsapp' && !RO ? '<button class="btn btn-sm btn-outline-success" data-tpl title="Enviar una plantilla de Meta"><i class="bi bi-file-earmark-text"></i><span class="wa-bt ms-1">Plantilla</span></button>' : ''}
        <button class="btn btn-sm btn-outline-secondary" data-exp aria-label="Descargar conversación" title="Descargar esta conversación en CSV"><i class="bi bi-download"></i></button>
        ${CAN ? '<button class="btn btn-sm btn-outline-danger" data-del aria-label="Borrar chat" title="Borrar chat"><i class="bi bi-trash"></i></button>' : ''}`;
      acc.innerHTML = RO ? '' : `<button class="btn btn-outline-primary" data-sug title="La IA lee la conversación y te propone una respuesta para que la revises (no se envía)"><i class="bi bi-stars"></i><span class="wa-bt">Sugerir</span></button>
        <button class="btn btn-outline-warning" data-iaya title="La IA responde ya al último mensaje, aunque la IA de este chat esté apagada"><i class="bi bi-lightning-charge"></i><span class="wa-bt">Responder con IA</span></button>
        <button class="btn btn-outline-secondary wa-agb" data-agbtn title="Elegir qué agente atiende este chat"><i class="bi bi-robot"></i><span>${esc(det.agente?.nombre || 'Sin agente')}</span></button><span class="wa-sp"></span>
        <div class="form-check form-switch" title="Cuando está encendida, el agente responde solo en este chat"><input class="form-check-input" type="checkbox" role="switch" id="wa-ia" data-ia ${c.ia_activa ? 'checked' : ''}><label class="form-check-label small" for="wa-ia">IA</label></div>`;
      const crm = $('[data-crm]', cont), cr = det.crm, et = c.etiquetas || [];
      crm.innerHTML = `<span class="text-body-secondary"><i class="bi bi-person-check"></i></span><button class="btn btn-sm btn-outline-secondary py-0" data-resp ${RO ? 'disabled' : ''} title="Quién atiende este chat">${esc(c.responsable_nombre || (c.responsable ? c.responsable : 'Sin responsable'))}</button>
        ${et.map((e) => `<span class="wa-etq">${esc(e)}</span>`).join('')}${RO ? '' : '<button class="btn btn-sm btn-outline-secondary py-0" data-etq title="Etiquetas del chat"><i class="bi bi-tag"></i></button>'}
        <span class="wa-sp"></span>${RO ? '' : '<button class="btn btn-sm btn-outline-secondary py-0" data-nota title="Nota interna: solo la ve el equipo"><i class="bi bi-sticky"></i> Nota</button>'}
        ${det.marketing && !RO ? `<button class="btn btn-sm btn-outline-success py-0" data-opo title="Crear una oportunidad en el embudo de Marketing"><i class="bi bi-bullseye"></i> Oportunidad</button><button class="btn btn-sm btn-outline-primary py-0" data-tar title="Crear una tarea de seguimiento en Marketing"><i class="bi bi-check2-square"></i> Tarea</button>` : ''}
        ${cr ? [...cr.oportunidades.map((o) => `<span class="wa-etq" style="background:rgba(25,135,84,.15);color:#198754" title="Oportunidad: ${esc(o.stage)}"><i class="bi bi-bullseye"></i> ${esc(o.title)}${o.value ? ` · $${Number(o.value).toLocaleString('es-CO')}` : ''}</span>`), ...cr.tareas.map((t) => `<span class="wa-etq" style="background:rgba(245,158,11,.18);color:#b45309" title="Tarea pendiente"><i class="bi bi-check2-square"></i> ${esc(t.title)}${t.due_date ? ` · ${esc(t.due_date)}` : ''}</span>`)].join('') : ''}`;
      const av = $('[data-aviso]', cont);
      const rojo = c.atencion ? `<div class="alert alert-danger small m-2 py-2 d-flex flex-wrap gap-2 align-items-center"><span><i class="bi bi-exclamation-triangle-fill me-1"></i><b>${c.atencion === 'no_sabe' ? 'El agente no supo responder.' : 'El cliente pidió hablar con un asesor.'}</b> Una persona debe atender este chat.</span>${RO ? '' : '<button class="btn btn-sm btn-outline-danger ms-auto" data-ok>Ya lo atendí</button>'}</div>` : '';
      const cita = c.cita ? `<div class="alert alert-info small m-2 py-2 d-flex flex-wrap gap-2 align-items-center"><span><i class="bi bi-calendar-check me-1"></i><b>Cita agendada:</b> ${esc(c.cita.etiqueta)} (hora de Colombia)${c.cita.link ? ` · <a href="${esc(c.cita.link)}" target="_blank" rel="noopener">Enlace de Meet</a>` : ''}</span>${RO ? '' : '<button class="btn btn-sm btn-outline-danger ms-auto" data-cancel-cita>Cancelar cita</button>'}</div>` : '';
      av.innerHTML = rojo + (c.bloqueado ? '<div class="alert alert-secondary small m-2 py-2"><i class="bi bi-slash-circle me-1"></i>Esta persona pidió <b>no recibir más mensajes</b>: la IA y las plantillas están bloqueadas. Si enciendes la IA de nuevo, se levanta el bloqueo.</div>' : '') + cita + (!det.ventana_abierta ? `<div class="alert alert-warning small m-2 py-2">Pasaron más de 24 h desde el último mensaje de esta persona. ${c.canal === 'whatsapp' ? 'Solo puedes escribirle con una <b>plantilla</b>.' : 'Meta ya no deja escribirle en este canal hasta que ella escriba.'}</div>`
        : (c.ia_activa && !det.agente ? '<div class="alert alert-light border small m-2 py-2">Este chat no tiene agente: nadie responde solo. Elígelo con el botón del agente.</div>' : ''));
    }
    // Foto, video, audio o documento dentro de la burbuja, con lo que entendió la IA y los botones «Entender con IA» / «Guardar archivo»
    const ETQ = ['📷 Foto', '🎥 Video', '🎤 Audio', '📎 Documento', '🙂 Sticker'];
    const medio = (m) => {
      const u = `${B}/media/${m.id}`, ok = m.media_estado !== 'error' && m.media_estado !== 'grande';
      const cuerpo = !ok ? `<i class="small text-body-secondary">${esc(m.contenido)} · ${m.media_estado === 'grande' ? 'archivo muy grande (más de 25 MB)' : 'no se pudo descargar de Meta'}</i>`
        : m.tipo === 'imagen' || m.tipo === 'sticker' ? `<a href="${u}" target="_blank" rel="noopener"><img src="${u}" alt="${esc(m.contenido)}" loading="lazy" style="max-width:100%;max-height:280px;border-radius:10px;display:block"></a>`
        : m.tipo === 'video' ? `<video src="${u}" controls preload="metadata" style="max-width:100%;max-height:280px;border-radius:10px;display:block"></video>`
        : m.tipo === 'audio' ? `<audio src="${u}" controls preload="none" style="max-width:100%"></audio>`
        : `<a class="btn btn-sm btn-outline-secondary" href="${u}" target="_blank" rel="noopener"><i class="bi bi-file-earmark me-1"></i>${esc(m.media_nombre || 'Documento')}</a>`;
      const pie = m.contenido && !ETQ.includes(m.contenido) ? `<div class="mt-1">${esc(m.contenido)}</div>` : '';
      const ia = m.media_texto ? `<div class="small mt-1 ps-2 border-start border-2" style="white-space:pre-wrap"><i class="bi bi-stars me-1"></i>${esc(m.media_texto)}</div>`
        : ok && !RO && m.rol === 'user' && ['imagen', 'audio', 'documento'].includes(m.tipo) ? `<button class="btn btn-sm btn-link p-0 mt-1" data-ent="${m.id}"><i class="bi bi-stars me-1"></i>Entender con IA</button>` : '';
      const gu = ok && CAN && m.rol === 'user' ? (m.guardado ? '<span class="small text-success ms-2"><i class="bi bi-check2"></i> Guardado</span>' : `<button class="btn btn-sm btn-link p-0 mt-1 ms-2" data-gua="${m.id}"><i class="bi bi-bookmark-plus me-1"></i>Guardar archivo</button>`) : '';
      return `${cuerpo}${pie}${ia}${gu ? `<div>${gu}</div>` : ''}`;
    };
    function pintarMensajes(baja) {
      const log = $('[data-log]', cont), abajo = baja || log.scrollHeight - log.scrollTop - log.clientHeight < 80;
      log.innerHTML = [...det.mensajes, ...det.notas.map((n) => ({ ...n, rol: 'nota' }))].sort((a, b) => a.ts - b.ts).map((m) => m.rol === 'nota' ? `<div class="wa-m nota"><i class="bi bi-sticky me-1"></i>${esc(m.texto)}<small>Nota interna · ${esc(m.autor_nombre || 'Equipo')} · ${esc(horaLarga(m.ts))}${RO ? '' : ` · <a href="#" data-delnota="${m.id}">Borrar</a>`}</small></div>` : `<div class="wa-m ${m.rol === 'humano' ? 'me' : m.rol === 'assistant' ? 'ia' : ''}">${m.tipo ? medio(m) : esc(m.contenido)}<small>${m.rol === 'assistant' ? 'Agente IA · ' : m.rol === 'humano' ? 'Equipo · ' : ''}${esc(horaLarga(m.ts))}${m.estado && m.estado !== 'enviado' ? ` · ${m.estado === 'sin_clave' ? 'sin clave API' : 'no se envió'}` : ''}</small></div>`).join('') || '<div class="wa-vacio">Sin mensajes.</div>';
      if (abajo) log.scrollTop = log.scrollHeight;
    }
    const movil = () => matchMedia('(max-width:767px)').matches;
    const cabeza = (ocultar) => { if (!movil()) return; $('.dw-page-head') && ($('.dw-page-head').hidden = ocultar); const sg = $('[data-seg]'); if (sg) sg.hidden = ocultar; };
    async function abrir(id) { sel = id; det = null; firma = ''; box.classList.add('abierto'); cabeza(true); await cargarChat('estructura'); try { await api(`${B}/chats/${id}/leer`, { method: 'POST' }); } catch (_) {} cargarLista(); }

    // Elegir qué agente atiende un chat: los de su bandeja y los de todas las bandejas
    // Formulario corto en una ventana: campos = [nombre, etiqueta, valor, atributos]
    function pedir(titulo, ayuda, campos, ok) {
      const { el: mo, m: mm } = modal(`${cab(titulo)}<form class="modal-body d-grid gap-3"><div class="small text-body-secondary">${esc(ayuda)}</div>${campos.map(([n, l, v, x]) => campo(n, l, v, x)).join('')}<button class="btn btn-primary">Guardar</button></form>`);
      const f = $('form', mo); f.onsubmit = async (e) => { e.preventDefault(); f.querySelector('button').disabled = true; try { await ok(f); mm.hide(); await cargarChat(true); cargarLista(); } catch (x) { toast(x.message, false); f.querySelector('button').disabled = false; } };
    }
    function elegirResponsable() {
      const actual = det.chat.responsable || '';
      const { el: mo, m: mm } = modal(`${cab('Responsable del chat')}<div class="modal-body d-grid gap-2" ${SCROLL}>${[{ email: '', nombre: 'Sin responsable' }, ...det.equipo].map((p) => `<button type="button" class="btn ${p.email === actual ? 'btn-primary' : 'btn-outline-secondary'} text-start" data-p="${esc(p.email)}">${esc(p.nombre || p.email)}${p.nombre && p.email ? `<div class="small opacity-75">${esc(p.email)}</div>` : ''}</button>`).join('')}</div>`);
      mo.onclick = async (e) => { const b = e.target.closest('[data-p]'); if (!b) return; try { await api(`${B}/chats/${sel}`, { method: 'PATCH', body: { responsable: b.dataset.p } }); mm.hide(); toast(b.dataset.p ? 'Chat asignado' : 'Chat sin responsable'); await cargarChat(true); cargarLista(); } catch (x) { toast(x.message, false); } };
    }
    function editarEtiquetas() {
      pedir('Etiquetas del chat', 'Sepáralas con coma (máximo 8). Sirven para filtrar la lista.', [['etq', 'Etiquetas', (det.chat.etiquetas || []).join(', '), 'maxlength="300" placeholder="vip, cotización, reclamo" list="wa-etqs"']], async (f) => { await api(`${B}/chats/${sel}`, { method: 'PATCH', body: { etiquetas: f.etq.value.split(',').map((x) => x.trim()).filter(Boolean) } }); toast('Etiquetas guardadas'); try { etiquetas = (await api(`${B}/etiquetas`)).rows; } catch (_) {} });
    }
    async function elegirAgente(chat) {
      try { agentes = (await api(`${B}/agentes`)).rows; } catch (_) {}
      const ops = agentes.filter((a) => !(a.bandejas || []).length || a.bandejas.includes(chat.bandeja_id));
      const { el: mo, m: mm } = modal(`${cab('Agente de este chat')}<div class="modal-body d-grid gap-2" style="max-height:calc(100dvh - 130px);overflow-y:auto;align-content:start;overscroll-behavior:contain">
        <div class="small text-body-secondary mb-1">Chat de <b>${esc(chat.nombre || chat.contacto)}</b> · ${esc(chat.bandeja)}</div>
        ${ops.map((a) => `<button class="btn ${a.id === chat.agente_id ? 'btn-primary' : 'btn-outline-secondary'} text-start" data-a="${a.id}"><i class="bi bi-robot me-2"></i>${esc(a.nombre)}${a.id === chat.agente_id ? ' <i class="bi bi-check2 float-end"></i>' : ''}</button>`).join('') || '<div class="small text-body-secondary">No hay agentes para esta bandeja. Créalos en la pestaña «Agentes de IA».</div>'}
        <button class="btn ${chat.agente_id === 0 ? 'btn-primary' : 'btn-outline-secondary'} text-start" data-a="0"><i class="bi bi-person me-2"></i>Sin agente (lo atiende una persona)</button></div>`);
      mo.onclick = async (e) => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        try { await api(`${B}/chats/${chat.id}`, { method: 'PATCH', body: { agente_id: +b.dataset.a } }); mm.hide(); toast('Agente cambiado'); await cargarChat(true); cargarLista(); } catch (x) { toast(x.message, false); }
      };
    }
    // Mis plantillas: se elige una y queda en el cuadro de texto (con {nombre} y {empresa} llenos) para revisarla y enviarla
    async function insertarPlantilla() {
      try { respuestas = (await api(`${B}/respuestas`)).rows; } catch (_) {}
      const canal = det.chat.canal, rs = respuestas.filter((r) => !(r.canales || []).length || r.canales.includes(canal)), k = det.contact;
      const primero = String(k?.name || det.chat.nombre || '').split(/[\s(]/)[0];
      const llenar = (t) => String(t).replace(/\s*\{nombre\}/gi, primero ? ` ${primero}` : '').replace(/\{empresa\}/gi, k?.company || '').trim();
      const { el: mo, m: mm } = modal(`${cab('Mis plantillas')}<div class="modal-body d-grid gap-2" ${SCROLL}>
        ${rs.length ? rs.map((r) => `<button type="button" class="btn btn-outline-secondary text-start" data-r="${r.id}"><b>${esc(r.nombre)}</b><div class="small text-body-secondary text-truncate">${esc(r.cuerpo)}</div></button>`).join('') : `<div class="small text-body-secondary">No tienes plantillas para ${esc(CAN_[canal]?.n || canal)}. Créalas en la pestaña <b>Plantillas</b>.</div>`}
        ${canal === 'whatsapp' && !det.ventana_abierta ? '<div class="alert alert-warning small mb-0">Pasaron más de 24 h desde su último mensaje: WhatsApp solo deja enviarle plantillas de Meta (botón «Plantilla»).</div>' : ''}</div>`);
      mo.onclick = (e) => { const b = e.target.closest('[data-r]'); if (!b) return; const r = rs.find((x) => x.id === +b.dataset.r), ta = $('[name=texto]', cont); if (ta) { ta.value = llenar(r.cuerpo); ta.focus(); } mm.hide(); };
    }
    // «+ Nuevo»: escribir a contactos guardados (WhatsApp con plantilla de Meta, o correo)
    el.querySelector('[data-nuevo]')?.addEventListener('click', () => {
      const { el: mo } = modal(`${cab('Nuevo mensaje')}<div class="modal-body" data-caja style="max-height:calc(100dvh - 130px);overflow-y:auto"></div>`, { size: 'modal-xl' });
      enviarView($('[data-caja]', mo));
    });
    lista.onclick = (e) => {
      const ag = e.target.closest('[data-ag]');
      if (ag) { e.stopPropagation(); const c = items.find((x) => x.id === +ag.dataset.ag); if (c) elegirAgente(c); return; }
      const b = e.target.closest('[data-id]'); if (b) abrir(+b.dataset.id);
    };
    $('[data-fil]', el).onchange = (e) => { const s = e.target.closest('[data-fb]'), r = e.target.closest('[data-fr]'), t = e.target.closest('[data-fe]'); if (s) { filtroB = s.value; cargarLista(); } if (r) { filtroR = r.value; cargarLista(); } if (t) { filtroE = t.value; cargarLista(); } };
    $('[data-q]', el).oninput = (e) => { clearTimeout(el._t); el._t = setTimeout(() => { q = e.target.value.trim(); cargarLista(); }, 300); };
    $('[data-fil]', el).onclick = (e) => { const b = e.target.closest('[data-f]'); if (!b) return; filtro = b.dataset.f; el.querySelectorAll('[data-f]').forEach((x) => x.classList.toggle('active', x === b)); cargarLista(); };
    cont.onclick = async (e) => {
      if (e.target.closest('[data-back]')) { box.classList.remove('abierto'); cabeza(false); return; }
      const bEnt = e.target.closest('[data-ent]');
      if (bEnt) { bEnt.disabled = true; bEnt.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Analizando…'; try { await api(`${B}/mensajes/${bEnt.dataset.ent}/entender`, { method: 'POST', body: {} }); await cargarChat(true); } catch (x) { toast(x.message, false); bEnt.disabled = false; bEnt.textContent = 'Entender con IA'; } return; }
      const bGua = e.target.closest('[data-gua]');
      if (bGua) return guardarArchivo(+bGua.dataset.gua, det, () => cargarChat(true));
      if (e.target.closest('[data-sug]')) {
        const b = e.target.closest('[data-sug]'); b.disabled = true; b.innerHTML = '<span class="spinner-border spinner-border-sm"></span>';
        try { const r = await api(`${B}/chats/${sel}/sugerir`, { method: 'POST', body: {} }); const ta = $('[name=texto]', cont); if (ta) { ta.value = r.sugerencia; ta.focus(); } toast('Sugerencia lista: revísala y envíala'); } catch (x) { toast(x.message, false); }
        b.disabled = false; b.innerHTML = '<i class="bi bi-stars me-1"></i>Sugerir'; return;
      }
      if (e.target.closest('[data-iaya]')) {
        if (!(await confirm({ title: '¿Responder con IA ahora?', text: 'La IA leerá la conversación y le responderá a esta persona por el mismo canal. La IA de este chat sigue como está (si estaba apagada, se queda apagada).', ok: 'Responder' }))) return;
        const b = e.target.closest('[data-iaya]'); b.disabled = true;
        try { const r = await api(`${B}/chats/${sel}/responder-ia`, { method: 'POST', body: {} }); toast(r.enviado ? 'La IA respondió' : 'La IA redactó la respuesta pero no se pudo enviar (revisa la bandeja)', !!r.enviado); await cargarChat(true); cargarLista(); } catch (x) { toast(x.message, false); }
        b.disabled = false; return;
      }
      const dn = e.target.closest('[data-delnota]');
      if (dn) { e.preventDefault(); try { await api(`${B}/chats/${sel}/notas/${dn.dataset.delnota}`, { method: 'DELETE' }); await cargarChat(true); } catch (x) { toast(x.message, false); } return; }
      if (e.target.closest('[data-resp]')) return elegirResponsable();
      if (e.target.closest('[data-etq]')) return editarEtiquetas();
      if (e.target.closest('[data-nota]')) return pedir('Nota interna', 'Solo la ve el equipo; no se envía a la persona.', [['texto', 'Nota', '', 'maxlength="2000" required']], async (f) => { await api(`${B}/chats/${sel}/notas`, { method: 'POST', body: { texto: f.texto.value } }); toast('Nota guardada'); });
      if (e.target.closest('[data-opo]')) return pedir('Nueva oportunidad', 'Se crea en el embudo de Marketing, ligada al contacto de este chat.', [['titulo', 'Título', `Oportunidad: ${det.chat.nombre || det.chat.contacto}`, 'maxlength="120"'], ['valor', 'Valor estimado (opcional)', '', 'type="number" min="0" step="1000"']], async (f) => { await api(`${B}/chats/${sel}/oportunidad`, { method: 'POST', body: { titulo: f.titulo.value, valor: f.valor.value } }); toast('Oportunidad creada en Marketing'); });
      if (e.target.closest('[data-tar]')) return pedir('Nueva tarea', 'Una tarea de seguimiento en Marketing, ligada al contacto de este chat.', [['titulo', 'Qué hay que hacer', '', 'maxlength="160" required'], ['para', 'Para el día', new Date().toISOString().slice(0, 10), 'type="date"']], async (f) => { await api(`${B}/chats/${sel}/tarea`, { method: 'POST', body: { titulo: f.titulo.value, para: f.para.value } }); toast('Tarea creada en Marketing'); });
      if (e.target.closest('[data-plt]')) return insertarPlantilla();
      if (e.target.closest('[data-cancel-cita]')) {
        if (!(await confirm({ title: '¿Cancelar la cita?', text: 'Se elimina del Calendar y Google le avisa por correo a la persona.', ok: 'Cancelar cita' }))) return;
        try { await api(`${B}/chats/${sel}/cita/cancelar`, { method: 'POST', body: {} }); toast('Cita cancelada'); await cargarChat(true); } catch (x) { toast(x.message, false); } return;
      }
      if (e.target.closest('[data-ok]')) { try { await api(`${B}/chats/${sel}`, { method: 'PATCH', body: { atencion: false } }); toast('Marcado como atendido'); await cargarChat(true); cargarLista(); } catch (x) { toast(x.message, false); } return; }
      if (e.target.closest('[data-agbtn]')) return elegirAgente({ ...det.chat, agente_id: det.chat.agente_id });
      if (e.target.closest('[data-cto]')) return contacto(det, async () => { await cargarChat(true); cargarLista(); }, (id) => abrir(id));
      if (e.target.closest('[data-tpl]')) return plantillaChat(det, async () => { await cargarChat(true); cargarLista(); });
      if (e.target.closest('[data-exp]')) { try { await window.App.Crud.download(`${B}/chats/${sel}/exportar`, 'chat.csv'); } catch (x) { toast(x.message, false); } return; }
      if (e.target.closest('[data-del]')) {
        if (!(await confirm({ title: '¿Borrar este chat?', text: 'Se borran sus mensajes. No se puede deshacer.', ok: 'Borrar' }))) return;
        try { await api(`${B}/chats/${sel}`, { method: 'DELETE' }); toast('Chat borrado'); sel = null; det = null; vacioChat(); box.classList.remove('abierto'); cargarLista(); } catch (x) { toast(x.message, false); }
      }
    };
    cont.onchange = async (e) => {
      const sw = e.target.closest('[data-ia]'); if (!sw) return;
      try { await api(`${B}/chats/${sel}`, { method: 'PATCH', body: { ia_activa: sw.checked } }); toast(sw.checked ? 'IA encendida en este chat' : 'IA apagada: atiendes tú'); await cargarChat(true); cargarLista(); } catch (x) { toast(x.message, false); sw.checked = !sw.checked; }
    };
    vacioChat(); await cargarLista();
    if (abrirId) { const id = abrirId; abrirId = null; abrir(id); }
    cada(6000, cargarLista); cada(4000, () => cargarChat(false));
  }

  /* ---------- todos los mensajes ---------- */
  async function todosView(el) {
    let bands = []; try { bands = (await api(`${B}/bandejas`)).rows; } catch (_) {}
    const canales = [...new Set(bands.map((b) => b.canal))];
    el.innerHTML = `<div class="d-flex flex-wrap gap-2 mb-3 align-items-center"><input class="form-control form-control-sm" style="max-width:260px" data-q placeholder="Buscar en todos los mensajes…" aria-label="Buscar">
      <div class="d-flex flex-wrap gap-1" data-fil>${bands.length ? [['', 'Todos'], ...canales.map((c) => [c, CAN_[c]?.n || c])].map(([k, l]) => `<button class="btn btn-sm btn-outline-secondary ${k === '' ? 'active' : ''}" data-f="${k}">${k ? ico(k) + ' ' : ''}${esc(l)}</button>`).join('') : ''}</div>
      ${bands.length > 1 ? `<select class="form-select form-select-sm" style="max-width:240px" data-fb aria-label="Filtrar por bandeja"><option value="">Todas las bandejas</option>${bands.map((b) => `<option value="${b.id}">${esc(b.nombre)} · ${esc(CAN_[b.canal]?.n || b.canal)}</option>`).join('')}</select>` : ''}</div>
      <div class="list-group" data-lista></div>`;
    let canal = '', bandeja = '', q = '', rows = [];
    async function cargar() {
      try { rows = (await api(`${B}/mensajes?${canal ? `canal=${canal}&` : ''}${bandeja ? `bandeja=${bandeja}&` : ''}${q ? `q=${encodeURIComponent(q)}` : ''}`)).rows; } catch (x) { $('[data-lista]', el).innerHTML = `<p class="text-danger small">${esc(x.message)}</p>`; return; }
      $('[data-lista]', el).innerHTML = rows.length ? rows.map((m, i) => `<button type="button" class="list-group-item list-group-item-action" data-i="${i}">
        <div class="d-flex gap-2 align-items-baseline"><span>${ico(m.canal)}</span><b class="text-truncate">${esc(m.nombre || (m.canal === 'whatsapp' ? '+' : '') + m.contacto)}</b>${lugar(m)}<span class="small text-body-secondary ms-auto text-nowrap">${esc(horaLarga(m.ts))}</span></div>
        <div class="small text-body-secondary">${esc(m.bandeja)} · ${m.rol === 'assistant' ? 'Agente IA' : m.rol === 'humano' ? 'Equipo' : 'Cliente'}</div>
        <div class="text-truncate">${esc(m.contenido)}</div></button>`).join('') : empty('bi-chat-left-text', 'Aún no hay mensajes.');
    }
    $('[data-q]', el).oninput = (e) => { clearTimeout(el._t); el._t = setTimeout(() => { q = e.target.value.trim(); cargar(); }, 300); };
    $('[data-fil]', el).onclick = (e) => { const b = e.target.closest('[data-f]'); if (!b) return; canal = b.dataset.f; el.querySelectorAll('[data-f]').forEach((x) => x.classList.toggle('active', x === b)); cargar(); };
    const fb = $('[data-fb]', el); if (fb) fb.onchange = () => { bandeja = fb.value; cargar(); };
    $('[data-lista]', el).onclick = (e) => { const b = e.target.closest('[data-i]'); const m = b && rows[+b.dataset.i]; if (m?.chat_id) { abrirId = m.chat_id; view = 'chats'; location.hash = 'chats'; nav(); render(); } };
    await cargar(); cada(8000, cargar);
  }

  // Datos del contacto del chat: lo que capturó el agente o lo que escribe el equipo → contacto de Marketing (sin duplicar por teléfono)
  function contacto(det, listo, abrirChat) {
    const c = det.chat, k = det.contact, d = c.datos || {}, wa = c.canal === 'whatsapp';
    const opt = (v, l, sel) => `<option value="${v}" ${sel === v ? 'selected' : ''}>${l}</option>`;
    const cliente = k?.stage === 'cliente' || /^s[ií]/i.test(d.es_cliente || '') ? 'si' : 'no';
    const otros = det.otros_chats || [];
    const { el: mo, m: mm } = modal(`${cab('Contacto del chat')}<div class="modal-body" ${SCROLL}>
      ${!det.marketing ? '<div class="alert alert-warning small">Marketing no está activo en tu negocio: pídele a Diwilo que lo active para guardar contactos.</div>' : ''}
      ${k ? `<div class="alert alert-success small d-flex flex-wrap gap-2 align-items-center"><span><i class="bi bi-check-circle me-1"></i>Enlazado con <b>${esc(k.name)}</b> de Marketing${k.stage ? ` (${esc(k.stage)})` : ''}.</span>${RO ? '' : '<button class="btn btn-sm btn-outline-secondary ms-auto" data-desenlazar>Quitar enlace</button>'}</div>` : '<div class="alert alert-light border small">Este chat aún no está en tus contactos. Guárdalo como contacto nuevo o añádelo a uno que ya tengas (por ejemplo, si esta persona ya te escribió por otro canal).</div>'}
      ${otros.length ? `<div class="small mb-3"><div class="text-body-secondary mb-1">También escribe por:</div><div class="d-flex flex-wrap gap-2">${otros.map((o) => `<button type="button" class="btn btn-sm btn-outline-secondary" data-otro="${o.id}">${ico(o.canal)} ${esc(CAN_[o.canal]?.n || o.canal)} · ${esc(o.bandeja)}</button>`).join('')}</div></div>` : ''}
      <ul class="nav nav-pills mb-3 small" role="tablist"><li class="nav-item"><button class="nav-link active py-1" type="button" data-t="datos">${k ? 'Datos del contacto' : 'Guardar como contacto nuevo'}</button></li>${RO || !det.marketing ? '' : `<li class="nav-item"><button class="nav-link py-1" type="button" data-t="enlazar">Añadir a uno guardado</button></li>`}</ul>
      <form class="d-grid gap-3" data-datos>
        ${campo('nombre', 'Nombre de la persona', k?.name || d.nombre || c.nombre || '', 'maxlength="120" placeholder="Nombre y apellido"')}
        ${wa ? `<div class="small text-body-secondary">Teléfono: <b>+${esc(c.contacto)}</b> ${c.pais ? `${bandera(c.pais)} ${esc(paisNombre(c.pais))}` : ''} (el del chat)</div>` : c.canal === 'correo' ? `<div class="small text-body-secondary">Correo: <b>${esc(c.contacto)}</b> (el del chat)</div>${telCampo('tel', 'Teléfono (elige el indicativo del país)', k?.phone || d.telefono || '')}` : telCampo('tel', 'Teléfono (elige el indicativo del país)', k?.phone || d.telefono || '')}
        ${c.canal === 'correo' ? '' : campo('correo', 'Correo electrónico', k?.email || d.correo || '', 'type="email" placeholder="nombre@empresa.com"')}
        <div class="row g-2"><div class="col-sm-6">${campo('empresa', 'Negocio o empresa', k?.company || d.empresa || '', 'maxlength="120"')}</div>
          <div class="col-sm-6"><label class="small text-body-secondary d-grid gap-1">Escribe como<select class="form-select" name="tipo">${opt('', '—', d.tipo || '')}${opt('persona', 'Persona', d.tipo || '')}${opt('negocio', 'Negocio o empresa', d.tipo || '')}</select></label></div></div>
        <div class="row g-2"><div class="col-sm-6">${campo('ciudad', 'Ciudad', d.ciudad || '', 'maxlength="80"')}</div>
          <div class="col-sm-6"><label class="small text-body-secondary d-grid gap-1">¿Ya es cliente?<select class="form-select" name="es_cliente">${opt('no', 'No, es nuevo (lead)', cliente)}${opt('si', 'Sí, ya es cliente', cliente)}</select></label></div></div>
        ${campo('interes', 'Qué busca / notas', d.interes || '', 'maxlength="300"')}
        ${d.extras && Object.keys(d.extras).length ? `<div class="small text-body-secondary">${Object.entries(d.extras).map(([a, z]) => `${esc(a)}: <b>${esc(z)}</b>`).join('<br>')}</div>` : ''}
        <button class="btn btn-primary" ${det.marketing && !RO ? '' : 'disabled'}>${k ? 'Actualizar en Marketing' : 'Guardar contacto'}</button></form>
      <div data-enlazar hidden class="d-grid gap-2"><input class="form-control form-control-sm" data-bq placeholder="Buscar entre tus contactos guardados…"><div class="list-group" data-blista style="max-height:40vh;overflow:auto"></div></div></div>`);
    const tabs = mo.querySelectorAll('[data-t]'), pDatos = $('[data-datos]', mo), pEnl = $('[data-enlazar]', mo);
    let cargado = false;
    async function buscar(q = '') {
      let r; try { r = await api(`${B}/contactos?con=todos&q=${encodeURIComponent(q)}`); } catch (x) { return toast(x.message, false); }
      $('[data-blista]', mo).innerHTML = r.rows.length ? r.rows.map((x) => `<button type="button" class="list-group-item list-group-item-action d-flex gap-2 align-items-center" data-k="${x.id}"><span class="flex-grow-1" style="min-width:0"><b>${esc(x.name)}</b>${x.company ? ` <small class="text-body-secondary">· ${esc(x.company)}</small>` : ''}<br><small class="text-body-secondary">${esc([x.phone, x.email].filter(Boolean).join(' · ') || 'sin teléfono ni correo')}</small></span><span class="d-flex gap-1">${x.phone ? ico('whatsapp') : ''}${x.email ? ico('correo') : ''}${(x.canales || []).filter((q) => q !== 'whatsapp' && q !== 'correo').map((q) => ico(q)).join('')}</span></button>`).join('') : '<div class="p-3 small text-body-secondary">No encontré contactos.</div>';
    }
    tabs.forEach((t) => { t.onclick = () => { tabs.forEach((x) => x.classList.toggle('active', x === t)); const enl = t.dataset.t === 'enlazar'; pDatos.hidden = enl; pEnl.hidden = !enl; if (enl && !cargado) { cargado = true; buscar(); } }; });
    $('[data-bq]', mo).oninput = (e) => { clearTimeout(mo._t); mo._t = setTimeout(() => buscar(e.target.value.trim()), 300); };
    mo.onclick = async (e) => {
      const o = e.target.closest('[data-otro]'); if (o) { mm.hide(); abrirChat?.(+o.dataset.otro); return; }
      if (e.target.closest('[data-desenlazar]')) { try { await api(`${B}/chats/${c.id}/enlazar`, { method: 'POST', body: { contact_id: null } }); mm.hide(); toast('Enlace quitado'); listo?.(); } catch (x) { toast(x.message, false); } return; }
      const b = e.target.closest('[data-k]'); if (!b) return;
      if (!(await confirm({ title: '¿Añadir este chat a ese contacto?', text: `El chat de ${c.nombre || c.contacto} (${CAN_[c.canal]?.n || c.canal}) quedará enlazado a ese contacto de Marketing y se completará lo que le falte (teléfono, correo, canal).`, ok: 'Añadir' }))) return;
      try { await api(`${B}/chats/${c.id}/enlazar`, { method: 'POST', body: { contact_id: +b.dataset.k } }); mm.hide(); toast('Chat añadido al contacto'); listo?.(); } catch (x) { toast(x.message, false); }
    };
    pDatos.onsubmit = async (e) => {
      e.preventDefault(); const f = e.target, btn = f.querySelector('button.btn-primary'); btn.disabled = true;
      const body = { nombre: f.nombre.value.trim(), correo: c.canal === 'correo' ? c.contacto : f.correo.value.trim(), empresa: f.empresa.value.trim(), interes: f.interes.value.trim(), tipo: f.tipo.value, ciudad: f.ciudad.value.trim(), es_cliente: f.es_cliente.value, ...(d.extras ? { extras: d.extras } : {}), ...(wa ? {} : { telefono: leerTel(f, 'tel') }) };
      try { const r = await api(`${B}/chats/${c.id}/contacto`, { method: 'POST', body }); mm.hide(); toast(r.creado ? 'Contacto guardado en Marketing' : 'Contacto actualizado'); listo?.(); } catch (x) { toast(x.message, false); btn.disabled = false; }
    };
  }

  /* ---------- plantillas ---------- */
  // Formulario de variables de una plantilla (cuerpo con vista previa); `ctx` guarda lo que llenó la persona
  const formPlantilla = (rows, sel) => `<label class="small text-body-secondary d-grid gap-1">Plantilla aprobada<select class="form-select" name="plantilla">${rows.map((p, i) => `<option value="${i}" ${i === sel ? 'selected' : ''} ${p.soportada ? '' : 'disabled'}>${esc(p.nombre)} · ${esc(p.idioma)}${p.soportada ? '' : ' (envíala desde Meta)'}</option>`).join('')}</select></label>
    <div data-vars class="d-grid gap-2"></div><div class="small p-2 rounded-3" style="background:rgba(var(--bs-body-color-rgb),.06);white-space:pre-wrap" data-prev></div>`;
  function varsPlantilla(f, rows) {
    const p = rows[+f.plantilla.value], box = f.querySelector('[data-vars]'), prev = f.querySelector('[data-prev]');
    box.innerHTML = Array.from({ length: p?.variables || 0 }, (_, i) => campo(`v${i + 1}`, `Variable {{${i + 1}}} <span class="text-body-tertiary">(usa {nombre} para el nombre de cada contacto)</span>`, i === 0 ? '{nombre}' : '', 'required maxlength="500"')).join('');
    const pintar = () => { prev.textContent = (p?.cuerpo || '').replace(/\{\{(\d+)\}\}/g, (_, n) => f[`v${n}`]?.value || `{{${n}}}`); };
    box.oninput = pintar; pintar();
    return p;
  }
  const valores = (f, p) => Array.from({ length: p.variables }, (_, i) => f[`v${i + 1}`].value);
  async function plantillaChat(det, listo) {
    let rows; try { rows = (await api(`${B}/plantillas?bandeja=${det.chat.bandeja_id}`)).rows; } catch (x) { return toast(x.message, false); }
    if (!rows.length) return toast('Esta cuenta no tiene plantillas aprobadas. Créalas en WhatsApp Manager.', false);
    const { el: mo, m: mm } = modal(`${cab('Enviar plantilla')}<form class="modal-body d-grid gap-3" style="max-height:calc(100dvh - 130px);overflow-y:auto;align-content:start;overscroll-behavior:contain">${formPlantilla(rows, Math.max(0, rows.findIndex((r) => r.soportada)))}<button class="btn btn-success">Enviar a este chat</button></form>`);
    const f = mo.querySelector('form'); let p = varsPlantilla(f, rows); f.plantilla.onchange = () => { p = varsPlantilla(f, rows); };
    f.onsubmit = async (e) => {
      e.preventDefault(); const btn = f.querySelector('button.btn-success'); btn.disabled = true;
      try { const r = await api(`${B}/plantillas/enviar`, { method: 'POST', body: { bandeja_id: det.chat.bandeja_id, plantilla: p.nombre, idioma: p.idioma, variables: valores(f, p), chats: [det.chat.id] } }); if (r.fallidos?.length) throw new Error(r.fallidos[0].error); mm.hide(); toast('Plantilla enviada'); listo?.(); } catch (x) { toast(x.message, false); btn.disabled = false; }
    };
  }
  async function enviarWA(el) {
    let bands; try { bands = (await api(`${B}/bandejas`)).rows.filter((b) => b.canal === 'whatsapp' && b.activo); } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    if (!bands.length) { el.innerHTML = empty('bi-file-earmark-text', 'Necesitas una bandeja de WhatsApp activa para enviar plantillas.'); return; }
    el.innerHTML = `<div class="alert alert-light border small mb-3"><i class="bi bi-info-circle me-1"></i>Elige contactos de <b>Marketing</b> con teléfono y una plantilla aprobada por Meta. Envía solo a personas que aceptaron recibir tus mensajes (política de WhatsApp y Ley 1581). Máximo 50 por envío.</div>
      <form class="row g-3" data-f><div class="col-lg-5 d-grid gap-3 align-content-start">
        <label class="small text-body-secondary d-grid gap-1">Bandeja<select class="form-select" name="bandeja">${bands.map((b) => `<option value="${b.id}">${esc(b.nombre)} · ${esc(b.telefono)}</option>`).join('')}</select></label>
        <div data-tpl class="d-grid gap-3"><div class="small text-body-secondary">Cargando plantillas…</div></div>
        <button class="btn btn-success" data-send disabled><i class="bi bi-send me-1"></i>Enviar a <span data-cnt>0</span> contactos</button><div data-res></div></div>
        <div class="col-lg-7"><input class="form-control form-control-sm mb-2" data-q placeholder="Buscar contactos de Marketing…"><div class="list-group" data-lista style="max-height:55vh;overflow:auto"></div></div></form>`;
    const f = $('[data-f]', el), elegidos = new Map(); let rows = [], p = null;
    const cuenta = () => { $('[data-cnt]', el).textContent = elegidos.size; $('[data-send]', el).disabled = !elegidos.size || !p; };
    async function plantillas() {
      const t = $('[data-tpl]', el); t.innerHTML = '<div class="small text-body-secondary">Cargando plantillas…</div>'; p = null; cuenta();
      try { rows = (await api(`${B}/plantillas?bandeja=${f.bandeja.value}`)).rows; } catch (x) { t.innerHTML = `<div class="text-danger small">${esc(x.message)}</div>`; return; }
      if (!rows.length) { t.innerHTML = '<div class="text-danger small">Esta cuenta no tiene plantillas aprobadas.</div>'; return; }
      t.innerHTML = formPlantilla(rows, Math.max(0, rows.findIndex((r) => r.soportada))); p = varsPlantilla(f, rows); f.plantilla.onchange = () => { p = varsPlantilla(f, rows); cuenta(); }; cuenta();
    }
    async function contactos(q = '') {
      let r; try { r = await api(`${B}/contactos?q=${encodeURIComponent(q)}`); } catch (x) { return toast(x.message, false); }
      $('[data-lista]', el).innerHTML = !r.marketing ? '<div class="p-3 small text-body-secondary">Marketing no está activo en tu negocio: pídele a Diwilo que lo active para elegir contactos.</div>'
        : r.rows.length ? r.rows.map((c) => `<label class="list-group-item d-flex gap-2 align-items-center"><input class="form-check-input mt-0" type="checkbox" data-c="${c.id}" ${elegidos.has(c.id) ? 'checked' : ''}><span class="flex-grow-1"><b>${esc(c.name)}</b><br><small class="text-body-secondary">${esc(c.phone)}${c.email ? ` · ${esc(c.email)}` : ''}</small></span><span class="badge text-bg-light">${esc(c.stage || '')}</span></label>`).join('')
        : '<div class="p-3 small text-body-secondary">No hay contactos con teléfono.</div>';
    }
    $('[data-lista]', el).onchange = (e) => { const c = e.target.closest('[data-c]'); if (!c) return; c.checked ? elegidos.set(+c.dataset.c, 1) : elegidos.delete(+c.dataset.c); cuenta(); };
    $('[data-q]', el).oninput = (e) => { clearTimeout(el._t); el._t = setTimeout(() => contactos(e.target.value.trim()), 300); };
    f.bandeja.onchange = plantillas;
    f.onsubmit = async (e) => {
      e.preventDefault(); if (!p || !elegidos.size) return;
      if (!(await confirm({ title: `¿Enviar a ${elegidos.size} contacto${elegidos.size === 1 ? '' : 's'}?`, text: 'Confirma que aceptaron recibir mensajes tuyos por WhatsApp.', ok: 'Enviar' }))) return;
      const btn = $('[data-send]', el); btn.disabled = true;
      try {
        const r = await api(`${B}/plantillas/enviar`, { method: 'POST', body: { bandeja_id: +f.bandeja.value, plantilla: p.nombre, idioma: p.idioma, variables: valores(f, p), contactos: [...elegidos.keys()] } });
        $('[data-res]', el).innerHTML = `<div class="alert ${r.fallidos.length ? 'alert-warning' : 'alert-success'} small">Enviados: <b>${r.enviados}</b>${r.fallidos.length ? `<br>Con error (${r.fallidos.length}):<br>${r.fallidos.map((x) => `${esc(x.nombre || x.para)}: ${esc(x.error || '')}`).join('<br>')}` : ''}</div>`;
        if (r.enviados) toast('Plantillas enviadas');
      } catch (x) { toast(x.message, false); }
      btn.disabled = !elegidos.size;
    };
    await Promise.all([plantillas(), contactos()]);
  }

  /* ---------- Plantillas: las de Meta (se ven solas) y las mías (para cualquier canal) ---------- */
  async function plantillasView(el) {
    el.innerHTML = '<div class="d-grid gap-4"><section data-meta></section><section data-mias></section></div>';
    metaPlantillas($('[data-meta]', el)); misPlantillas($('[data-mias]', el));
  }
  async function metaPlantillas(el) {
    let bands = []; try { bands = (await api(`${B}/bandejas`)).rows.filter((b) => b.canal === 'whatsapp' && b.activo); } catch (_) {}
    el.innerHTML = `<div class="d-flex flex-wrap gap-2 align-items-center mb-1"><h2 class="h6 mb-0"><i class="bi bi-whatsapp text-success me-1"></i>Plantillas de WhatsApp (Meta)</h2>
      ${bands.length > 1 ? `<select class="form-select form-select-sm" style="max-width:220px" data-b>${bands.map((b) => `<option value="${b.id}">${esc(b.nombre)}</option>`).join('')}</select>` : ''}
      <button class="btn btn-sm btn-outline-secondary ms-auto" data-rec><i class="bi bi-arrow-clockwise me-1"></i>Recargar</button></div>
      <div class="small text-body-secondary mb-2">Se crean y editan en WhatsApp Manager y aparecen aquí; Meta tarda unos minutos en aprobarlas. La lista se actualiza sola cada minuto y con «Recargar». Solo las <b>aprobadas</b> se pueden enviar (desde el botón «Plantilla» de un chat o desde «Enviar mensajes»).</div>
      <div class="row g-2" data-lista>${bands.length ? '<div class="col-12 small text-body-secondary">Cargando…</div>' : `<div class="col-12">${empty('bi-whatsapp', 'Necesitas una bandeja de WhatsApp activa para ver tus plantillas de Meta.')}</div>`}</div>`;
    if (!bands.length) return;
    const ESTADO = { APPROVED: ['text-bg-success', 'Aprobada'], PENDING: ['text-bg-warning', 'Pendiente'], REJECTED: ['text-bg-danger', 'Rechazada'], PAUSED: ['text-bg-secondary', 'Pausada'], IN_APPEAL: ['text-bg-info', 'En apelación'] };
    async function cargar() {
      const id = ($('[data-b]', el)?.value) || bands[0].id, lista = $('[data-lista]', el);
      try {
        const rows = (await api(`${B}/plantillas?bandeja=${id}`)).rows.sort((a, b) => (a.estado === 'APPROVED' ? 0 : 1) - (b.estado === 'APPROVED' ? 0 : 1) || a.nombre.localeCompare(b.nombre));
        lista.innerHTML = rows.length ? rows.map((p) => { const [cl, tx] = ESTADO[p.estado] || ['text-bg-secondary', p.estado]; return `<div class="col-lg-6"><div class="dw-card h-100 ${p.soportada ? '' : 'opacity-75'}"><div class="d-flex gap-2 align-items-start"><div class="flex-grow-1" style="min-width:0"><div class="font-monospace fw-semibold text-break">${esc(p.nombre)}</div><div class="small text-body-secondary">${esc(p.idioma)} · ${esc(p.categoria || '')}${p.calidad ? ` · calidad ${esc(p.calidad)}` : ''}</div></div><span class="badge ${cl}">${esc(tx)}</span></div>
          <div class="small mt-2" style="white-space:pre-wrap">${esc(p.cuerpo.slice(0, 200))}${p.cuerpo.length > 200 ? '…' : ''}</div>
          <div class="small mt-2">${p.variables ? `<span class="text-body-secondary">${p.variables} variable${p.variables === 1 ? '' : 's'}</span> · ` : ''}${p.soportada ? '<span class="text-success"><i class="bi bi-check-circle me-1"></i>Lista para enviar</span>' : `<span class="text-body-secondary"><i class="bi bi-info-circle me-1"></i>${esc(p.aviso || '')}${p.motivo ? ` (${esc(p.motivo)})` : ''}</span>`}</div></div></div>`; }).join('') : '<div class="col-12 small text-body-secondary">Esta cuenta aún no tiene plantillas. Créalas en WhatsApp Manager.</div>';
      } catch (x) { lista.innerHTML = `<div class="col-12"><div class="alert alert-danger small mb-0">${esc(x.message)}<br>Si dice que el ID no existe o no tiene permisos, pon el <b>ID de la cuenta de mensajería</b> en Bandejas → Ajustes (es la cuenta donde Meta guarda tus plantillas).</div></div>`; }
    }
    $('[data-rec]', el).onclick = async (e) => { const b = e.currentTarget; b.disabled = true; await cargar(); b.disabled = false; toast('Plantillas actualizadas'); };
    const sb = $('[data-b]', el); if (sb) sb.onchange = cargar;
    await cargar(); cada(60000, cargar);
  }
  async function misPlantillas(el) {
    let rows = []; try { rows = (await api(`${B}/respuestas`)).rows; } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    el.innerHTML = `<div class="d-flex flex-wrap gap-2 align-items-center mb-1"><h2 class="h6 mb-0"><i class="bi bi-card-text me-1"></i>Mis plantillas</h2>${RO ? '' : '<button class="btn btn-sm btn-primary ms-auto" data-new><i class="bi bi-plus-lg me-1"></i>Nueva plantilla</button>'}</div>
      <div class="small text-body-secondary mb-2">Respuestas que escribes una vez y usas en cualquier canal: WhatsApp (dentro de las 24 h), Instagram, Messenger, correo y web. En un chat, el botón <i class="bi bi-card-text"></i> junto al cuadro de texto las inserta; en «Enviar mensajes» sirven para correos a contactos. Usa <b>{nombre}</b> y <b>{empresa}</b> para personalizar.</div>
      <div class="row g-2">${rows.length ? rows.map((r) => `<div class="col-lg-6"><div class="dw-card h-100" data-id="${r.id}"><div class="d-flex gap-2 align-items-start"><b class="flex-grow-1">${esc(r.nombre)}</b><span class="d-flex gap-1">${(r.canales.length ? r.canales : Object.keys(CAN_)).map((k) => `<span title="${esc(CAN_[k]?.n || k)}">${ico(k)}</span>`).join('')}</span></div>
        ${r.asunto ? `<div class="small mt-1"><span class="text-body-secondary">Asunto:</span> ${esc(r.asunto)}</div>` : ''}<div class="small text-body-secondary mt-1" style="white-space:pre-wrap">${esc(r.cuerpo.slice(0, 220))}${r.cuerpo.length > 220 ? '…' : ''}</div>
        ${RO ? '' : `<div class="d-flex gap-1 mt-2"><button class="btn btn-sm btn-outline-primary" data-edit><i class="bi bi-pencil me-1"></i>Editar</button>${CAN ? '<button class="btn btn-sm btn-outline-danger" data-del><i class="bi bi-trash"></i></button>' : ''}</div>`}</div></div>`).join('') : `<div class="col-12">${empty('bi-card-text', 'Aún no tienes plantillas propias.')}</div>`}</div>`;
    const form = (r) => {
      const { el: mo, m: mm } = modal(`${cab(r ? 'Editar plantilla' : 'Nueva plantilla')}<form class="modal-body d-grid gap-3" ${SCROLL}>
        ${campo('nombre', 'Nombre (para ti)', r?.nombre, 'required maxlength="80" placeholder="Seguimiento de cotización"')}
        <fieldset class="border rounded-3 p-3"><legend class="small fw-semibold float-none w-auto px-2 mb-0">¿En qué canales sirve?</legend><div class="small text-body-secondary mb-2">Si no marcas ninguno, sirve en todos.</div>
          <div class="d-flex flex-wrap gap-3">${Object.entries(CAN_).map(([k, v]) => `<div class="form-check"><input class="form-check-input" type="checkbox" name="c_${k}" id="rc-${k}" ${(r?.canales || []).includes(k) ? 'checked' : ''}><label class="form-check-label small" for="rc-${k}">${ico(k)} ${esc(v.n)}</label></div>`).join('')}</div></fieldset>
        ${campo('asunto', 'Asunto (solo para correos nuevos)', r?.asunto || '', 'maxlength="200" placeholder="Seguimiento a tu solicitud"')}
        <label class="small text-body-secondary d-grid gap-1">Mensaje<textarea class="form-control" name="cuerpo" rows="7" required maxlength="4000" placeholder="Hola{nombre}, te escribo para dar seguimiento a…">${esc(r?.cuerpo || '')}</textarea><span class="text-body-tertiary">{nombre} = nombre de la persona · {empresa} = su negocio</span></label>
        <button class="btn btn-primary">${r ? 'Guardar' : 'Crear plantilla'}</button></form>`);
      mo.querySelector('form').onsubmit = async (e) => {
        e.preventDefault(); const f = e.target, btn = f.querySelector('button.btn-primary'); btn.disabled = true;
        const body = { nombre: f.nombre.value.trim(), canales: JSON.stringify(Object.keys(CAN_).filter((k) => f[`c_${k}`].checked)), asunto: f.asunto.value.trim(), cuerpo: f.cuerpo.value.trim() };
        try { if (r) await api(`${B}/respuestas/${r.id}`, { method: 'PATCH', body }); else await api(`${B}/respuestas`, { method: 'POST', body }); mm.hide(); toast('Plantilla guardada'); misPlantillas(el); } catch (x) { toast(x.message, false); btn.disabled = false; }
      };
    };
    el.onclick = async (e) => {
      if (e.target.closest('[data-new]')) return form(null);
      const card = e.target.closest('[data-id]'); if (!card) return; const r = rows.find((x) => x.id === +card.dataset.id);
      if (e.target.closest('[data-edit]')) form(r);
      else if (e.target.closest('[data-del]')) { if (!(await confirm({ title: `¿Borrar «${r.nombre}»?`, text: 'No se puede deshacer.', ok: 'Borrar' }))) return; try { await api(`${B}/respuestas/${r.id}`, { method: 'DELETE' }); toast('Plantilla borrada'); misPlantillas(el); } catch (x) { toast(x.message, false); } }
    };
  }

  /* ---------- Enviar mensajes nuevos a contactos de Marketing: WhatsApp (plantilla de Meta) o correo ---------- */
  function enviarView(el) {
    el.innerHTML = `<div class="d-flex flex-wrap gap-2 mb-3 align-items-center"><div class="btn-group btn-group-sm" role="group"><button class="btn btn-outline-success active" data-m="wa"><i class="bi bi-whatsapp me-1"></i>WhatsApp</button><button class="btn btn-outline-warning" data-m="co"><i class="bi bi-envelope me-1"></i>Correo</button></div>
      <span class="small text-body-secondary">Instagram y Messenger no dejan iniciar conversaciones: solo se responde a quien escribe primero.</span></div><div data-caja></div>`;
    const caja = $('[data-caja]', el);
    const ir = (m) => { el.querySelectorAll('[data-m]').forEach((b) => b.classList.toggle('active', b.dataset.m === m)); timers.forEach(clearInterval); timers = []; m === 'wa' ? enviarWA(caja) : enviarCorreoView(caja); };
    el.querySelector('.btn-group').onclick = (e) => { const b = e.target.closest('[data-m]'); if (b) ir(b.dataset.m); };
    ir('wa');
  }
  async function enviarCorreoView(el) {
    let bands = [], rs = [];
    try { [bands, rs] = await Promise.all([api(`${B}/bandejas`).then((r) => r.rows.filter((b) => b.canal === 'correo' && b.activo)), api(`${B}/respuestas`).then((r) => r.rows.filter((x) => !(x.canales || []).length || x.canales.includes('correo')))]); } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    if (!bands.length) { el.innerHTML = empty('bi-envelope', 'Necesitas una bandeja de correo activa para enviar correos. Créala en Bandejas.'); return; }
    el.innerHTML = `<div class="alert alert-light border small mb-3"><i class="bi bi-info-circle me-1"></i>El correo sale por <b>Gmail</b> si conectaste Google (queda en «Enviados»), o por Cloudflare. Cada persona queda como un chat de la bandeja, y si responde, entra a Chats. Envía solo a quienes aceptaron recibir tus correos. Máximo 50 por envío.</div>
      <form class="row g-3" data-f><div class="col-lg-6 d-grid gap-3 align-content-start">
        ${bands.length > 1 ? `<label class="small text-body-secondary d-grid gap-1">Bandeja<select class="form-select" name="bandeja">${bands.map((b) => `<option value="${b.id}">${esc(b.nombre)} · ${esc(b.phone_number_id)}</option>`).join('')}</select></label>` : `<input type="hidden" name="bandeja" value="${bands[0].id}">`}
        ${rs.length ? `<label class="small text-body-secondary d-grid gap-1">Usar una de mis plantillas<select class="form-select" name="plt"><option value="">— Escribir desde cero —</option>${rs.map((r) => `<option value="${r.id}">${esc(r.nombre)}</option>`).join('')}</select></label>` : ''}
        ${campo('asunto', 'Asunto', '', 'required maxlength="200" placeholder="Seguimiento a tu solicitud"')}
        <label class="small text-body-secondary d-grid gap-1">Mensaje<textarea class="form-control" name="mensaje" rows="9" required maxlength="8000" placeholder="Hola{nombre},&#10;&#10;…"></textarea><span class="text-body-tertiary">{nombre} = nombre del contacto · {empresa} = su negocio</span></label>
        <button class="btn btn-warning" data-send disabled><i class="bi bi-send me-1"></i>Enviar a <span data-cnt>0</span> contactos</button><div data-res></div></div>
        <div class="col-lg-6"><input class="form-control form-control-sm mb-2" data-q placeholder="Buscar contactos de Marketing con correo…"><div class="list-group" data-lista style="max-height:60vh;overflow:auto"></div></div></form>`;
    const f = $('[data-f]', el), elegidos = new Set();
    const cuenta = () => { $('[data-cnt]', el).textContent = elegidos.size; $('[data-send]', el).disabled = !elegidos.size; };
    async function contactos(q = '') {
      let r; try { r = await api(`${B}/contactos?con=email&q=${encodeURIComponent(q)}`); } catch (x) { return toast(x.message, false); }
      $('[data-lista]', el).innerHTML = !r.marketing ? '<div class="p-3 small text-body-secondary">Marketing no está activo en tu negocio: pídele a Diwilo que lo active para elegir contactos.</div>'
        : r.rows.length ? r.rows.map((c) => `<label class="list-group-item d-flex gap-2 align-items-center"><input class="form-check-input mt-0" type="checkbox" data-c="${c.id}" ${elegidos.has(c.id) ? 'checked' : ''}><span class="flex-grow-1" style="min-width:0"><b>${esc(c.name)}</b>${c.company ? ` <small class="text-body-secondary">· ${esc(c.company)}</small>` : ''}<br><small class="text-body-secondary">${esc(c.email)}</small></span><span class="d-flex gap-1">${(c.canales || []).map((k) => `<span title="Tiene chat en ${esc(CAN_[k]?.n || k)}">${ico(k)}</span>`).join('')}</span><span class="badge text-bg-light">${esc(c.stage || '')}</span></label>`).join('')
        : '<div class="p-3 small text-body-secondary">No hay contactos con correo.</div>';
    }
    $('[data-lista]', el).onchange = (e) => { const c = e.target.closest('[data-c]'); if (!c) return; c.checked ? elegidos.add(+c.dataset.c) : elegidos.delete(+c.dataset.c); cuenta(); };
    $('[data-q]', el).oninput = (e) => { clearTimeout(el._t); el._t = setTimeout(() => contactos(e.target.value.trim()), 300); };
    if (f.plt) f.plt.onchange = () => { const r = rs.find((x) => x.id === +f.plt.value); if (r) { f.asunto.value = r.asunto || f.asunto.value; f.mensaje.value = r.cuerpo; } };
    f.onsubmit = async (e) => {
      e.preventDefault(); if (!elegidos.size) return;
      if (!(await confirm({ title: `¿Enviar el correo a ${elegidos.size} contacto${elegidos.size === 1 ? '' : 's'}?`, text: 'Confirma que aceptaron recibir correos tuyos.', ok: 'Enviar' }))) return;
      const btn = $('[data-send]', el); btn.disabled = true;
      try {
        const r = await api(`${B}/correo/enviar`, { method: 'POST', body: { bandeja_id: +f.bandeja.value, asunto: f.asunto.value.trim(), mensaje: f.mensaje.value.trim(), contactos: [...elegidos] } });
        $('[data-res]', el).innerHTML = `<div class="alert ${r.fallidos.length ? 'alert-warning' : 'alert-success'} small">Enviados: <b>${r.enviados}</b>${r.fallidos.length ? `<br>Con error (${r.fallidos.length}):<br>${r.fallidos.map((x) => `${esc(x.nombre)}: ${esc(x.error || '')}`).join('<br>')}` : ''}</div>`;
        if (r.enviados) toast('Correos enviados');
      } catch (x) { toast(x.message, false); }
      btn.disabled = !elegidos.size;
    };
    contactos();
  }

  /* ---------- Administrador: personas del equipo que controlan el sistema desde WhatsApp ---------- */
  async function adminView(el) {
    let rows, equipo = []; try { [rows, equipo] = await Promise.all([api(`${B}/admins`).then((r) => r.rows), api(`${B}/admins/equipo`).then((r) => r.equipo).catch(() => [])]); } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    const ROL = { owner: 'Propietario', admin: 'Administrador', staff: 'Personal', equipo: 'Equipo' };
    const deUsuario = (m) => rows.find((r) => (r.usuario || '').toLowerCase() === m.email);
    const sueltos = rows.filter((r) => !r.usuario || !equipo.some((m) => m.email === r.usuario.toLowerCase()));
    const inicial = (t) => esc(String(t || '?').trim()[0]?.toUpperCase() || '?');
    const fila = (r, titulo, sub, rol) => { const p = r ? partirTel(r.numero) : null; return `<div class="dw-card" data-id="${r?.id || ''}" data-email="${esc(sub || '')}"><div class="d-flex flex-wrap gap-3 align-items-center">
        <span class="wa-av" style="width:44px;height:44px">${inicial(titulo)}</span>
        <div class="flex-grow-1" style="min-width:180px"><div class="fw-semibold text-truncate">${esc(titulo)}${rol ? ` <span class="badge text-bg-light border ms-1">${esc(ROL[rol] || rol)}</span>` : ''}</div><div class="small text-body-secondary text-truncate">${esc(sub || '')}</div></div>
        ${r ? `<div class="small"><div>${bandera(p.iso)} +${esc(r.numero)}</div><div class="${r.tiene_pin ? 'text-success' : 'text-warning-emphasis'}"><i class="bi ${r.tiene_pin ? 'bi-lock-fill' : 'bi-unlock'} me-1"></i>${r.tiene_pin ? 'Con PIN (sesión de 12 h)' : 'Sin PIN'}</div></div>
          <span class="badge ${r.activo ? 'text-bg-success' : 'text-bg-secondary'}">${r.activo ? 'Activo' : 'Pausado'}</span>
          <div class="d-flex gap-1"><button class="btn btn-sm btn-outline-primary" data-edit title="Editar"><i class="bi bi-pencil"></i></button><button class="btn btn-sm btn-outline-secondary" data-act>${r.activo ? 'Pausar' : 'Activar'}</button><button class="btn btn-sm btn-outline-danger" data-del title="Quitar"><i class="bi bi-trash"></i></button></div>`
        : `<button class="btn btn-sm btn-outline-success" data-activar><i class="bi bi-whatsapp me-1"></i>Activar por WhatsApp</button>`}</div></div>`; };
    el.innerHTML = `<div class="alert alert-light border small mb-3"><i class="bi bi-shield-lock me-1"></i><b>Controla todo desde tu celular.</b> Cuando el número de una persona del equipo escribe a tu WhatsApp del negocio, no se trata como cliente: habla con el <b>asistente del negocio</b>, que consulta y hace cosas con los módulos que tengas activos y manda resúmenes. Lo que cambia datos o le escribe a un cliente se propone y solo se hace cuando responde <b>SÍ</b>.
        <div class="mt-2">Ejemplos: <i>«resumen»</i> · <i>«¿qué chats necesitan un asesor?»</i> · <i>«lee el chat de Ana»</i> · <i>«apaga la IA en el chat de Ana»</i> · <i>«envíale a Ana: te llamo en 10 min»</i> · <i>«cancela la cita de Ana»</i>. Escribe <i>ayuda</i> para ver la lista.</div>
        <div class="mt-2 text-warning-emphasis"><i class="bi bi-exclamation-triangle me-1"></i>Quien tenga ese celular controla el negocio: usa un <b>PIN</b> y pon el <b>secreto de la app de Meta</b> en tu bandeja de WhatsApp. El resumen llega cuando lo pides (WhatsApp no deja escribirte primero fuera de las 24 h).</div></div>
      ${equipo.length ? `<h2 class="h6 mb-2"><i class="bi bi-people me-1"></i>Equipo con acceso</h2><div class="d-grid gap-2 mb-4">${equipo.map((m) => fila(deUsuario(m), m.nombre || m.email.split('@')[0], m.email, m.rol)).join('')}</div>` : ''}
      <div class="d-flex flex-wrap gap-2 align-items-center mb-2"><h2 class="h6 mb-0"><i class="bi bi-phone me-1"></i>${equipo.length ? 'Otros números autorizados' : 'Números autorizados'}</h2><button class="btn btn-sm btn-primary ms-auto" data-new><i class="bi bi-plus-lg me-1"></i>Agregar un número</button></div>
      <div class="d-grid gap-2">${sueltos.length ? sueltos.map((r) => fila(r, r.nombre || 'Administrador', null, null)).join('') : `<div class="small text-body-secondary p-3 border rounded-3">${equipo.length ? 'Ningún otro número. Los de tu equipo se activan arriba.' : 'Aún no hay números autorizados. Agrega el tuyo para controlar el sistema desde WhatsApp.'}</div>`}</div>`;
    const form = (r, miembro) => {
      const { el: mo, m: mm } = modal(`${cab(r ? 'Editar administrador' : 'Activar administrador por WhatsApp')}<form class="modal-body d-grid gap-3" ${SCROLL} autocomplete="off">
        ${miembro ? `<div class="small text-body-secondary">Persona del equipo: <b>${esc(miembro.nombre || miembro.email)}</b> · ${esc(miembro.email)}</div>` : ''}
        ${campo('nombre', 'Nombre', r?.nombre || miembro?.nombre || '', 'maxlength="60" placeholder="Yomar"')}
        ${telCampo('tel', 'Número de WhatsApp (elige el indicativo del país)', r ? `+${r.numero}` : '')}
        ${campo('pin', r?.tiene_pin ? 'PIN nuevo (déjalo vacío para conservar el actual)' : 'PIN (recomendado, 4 a 12 letras o números)', '', 'type="password" autocomplete="new-password" maxlength="12"')}
        ${r?.tiene_pin ? '<div class="form-check"><input class="form-check-input" type="checkbox" name="quitar" id="adq"><label class="form-check-label small" for="adq">Quitar el PIN (el número bastará)</label></div>' : ''}
        <button class="btn btn-primary">${r ? 'Guardar' : 'Activar'}</button></form>`);
      mo.querySelector('form').onsubmit = async (e) => {
        e.preventDefault(); const f = e.target, btn = f.querySelector('button.btn-primary'); btn.disabled = true;
        const body = { nombre: f.nombre.value.trim(), numero: leerTel(f, 'tel'), ...(miembro ? { usuario: miembro.email } : {}) };
        if (f.pin.value.trim()) body.pin = f.pin.value.trim(); else if (f.quitar?.checked) body.pin = '';
        try { if (r) await api(`${B}/admins/${r.id}`, { method: 'PATCH', body }); else await api(`${B}/admins`, { method: 'POST', body }); mm.hide(); toast('Guardado'); render(); } catch (x) { toast(x.message, false); btn.disabled = false; }
      };
    };
    el.onclick = async (e) => {
      if (e.target.closest('[data-new]')) return form(null, null);
      const card = e.target.closest('[data-id]'); if (!card) return;
      const r = rows.find((x) => x.id === +card.dataset.id), miembro = equipo.find((m) => m.email === card.dataset.email);
      try {
        if (e.target.closest('[data-activar]')) form(null, miembro);
        else if (e.target.closest('[data-edit]')) form(r, miembro || (r.usuario ? equipo.find((m) => m.email === r.usuario.toLowerCase()) : null));
        else if (e.target.closest('[data-act]')) { await api(`${B}/admins/${r.id}`, { method: 'PATCH', body: { activo: !r.activo } }); toast(r.activo ? 'Pausado' : 'Activado'); render(); }
        else if (e.target.closest('[data-del]')) { if (!(await confirm({ title: '¿Quitar este administrador?', text: 'Ese número volverá a tratarse como un cliente más.', ok: 'Quitar' }))) return; await api(`${B}/admins/${r.id}`, { method: 'DELETE' }); toast('Quitado'); render(); }
      } catch (x) { toast(x.message, false); }
    };
  }

  /* ---------- Google (Gmail y Calendar) ---------- */
  async function googleView(el) {
    let g; try { g = await api(`${B}/google`); } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    const a = g.agenda, DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    el.innerHTML = `<div class="row g-3">
      <div class="col-lg-6"><div class="dw-card h-100 d-grid gap-3 align-content-start">
        <div class="d-flex align-items-center gap-2"><i class="bi bi-google fs-4"></i><h2 class="h6 mb-0">Conexión con Google</h2><span class="badge ms-auto ${g.conectado ? 'text-bg-success' : g.credenciales ? 'text-bg-warning' : 'text-bg-secondary'}">${g.conectado ? `${g.cuentas.length} cuenta${g.cuentas.length === 1 ? '' : 's'}` : g.credenciales ? 'Falta conectar' : 'Sin credenciales'}</span></div>
        <p class="small text-body-secondary mb-0">Aquí solo <b>vinculas tus cuentas de Google</b>. Después, en <b>Bandejas</b>, eliges con qué cuenta recibe y envía cada bandeja de correo (por la API de Gmail; quedan en «Enviados» y en el mismo hilo), y tus agentes pueden <b>agendar citas con Google Meet</b> en tu Calendar.</p>
        ${g.es_plataforma ? `<div><div class="small fw-semibold mb-1">Credenciales de la app de Google <span class="badge text-bg-secondary ms-1">solo Diwilo</span></div>
          <div class="small text-body-secondary mb-2">Son <b>una sola app de Google para todos los negocios</b>: Diwilo las sube aquí y cada negocio solo vincula sus propias cuentas. En Google Cloud: APIs y servicios → Credenciales → tu «ID de cliente de OAuth» → <b>Descargar JSON</b>. El secreto se guarda cifrado y no se vuelve a mostrar.</div>
          ${g.credenciales ? `<div class="small mb-2"><i class="bi bi-check-circle text-success me-1"></i>Guardadas: <span class="font-monospace">${esc(g.client_id)}</span></div>` : ''}
          ${CAN ? `<form data-cred class="d-grid gap-2"><input class="form-control form-control-sm" type="file" name="archivo" accept=".json,application/json" aria-label="Archivo JSON de credenciales"><textarea class="form-control form-control-sm font-monospace" name="json" rows="3" placeholder='o pega aquí el contenido del JSON: {"web":{"client_id":"…","client_secret":"…"}}'></textarea><button class="btn btn-sm btn-primary">${g.credenciales ? 'Reemplazar credenciales' : 'Guardar credenciales'}</button></form>` : ''}
          <div class="small text-body-secondary mt-2">URL de redirección que debe estar en el cliente de Google (una para todos): <button class="btn btn-sm btn-link p-0" data-cp="${esc(g.redirect)}"><i class="bi bi-clipboard"></i> Copiar</button><div class="font-monospace small text-break p-2 rounded-3 mt-1" style="background:rgba(var(--bs-body-color-rgb),.06)">${esc(g.redirect)}</div></div></div>`
          : `<div class="small ${g.credenciales ? 'text-body-secondary' : 'text-warning-emphasis'}"><i class="bi ${g.credenciales ? 'bi-check-circle text-success' : 'bi-exclamation-triangle'} me-1"></i>${g.credenciales ? 'La app de Google la administra Diwilo: aquí solo vinculas tus cuentas.' : 'Google aún no está listo: Diwilo debe configurar la app de Google antes de que puedas vincular tus cuentas.'}</div>`}
        <div><div class="small fw-semibold mb-1">${g.es_plataforma ? '' : '1. '}Cuentas de Google vinculadas</div>
          <div class="small text-body-secondary mb-2">Puedes conectar varias (por ejemplo una para el correo y otra para las citas con Meet). Cada una se autoriza con su propio inicio de sesión de Google.</div>
          ${g.cuentas.length ? `<div class="d-grid gap-1 mb-2">${g.cuentas.map((c) => `<div class="d-flex flex-wrap gap-2 align-items-center p-2 rounded-3" style="background:rgba(var(--bs-body-color-rgb),.06)"><i class="bi bi-person-check text-success"></i><b class="text-break">${esc(c.email)}</b>${c.id === g.cuenta_gmail ? '<span class="badge text-bg-primary">Correo</span>' : ''}${c.id === g.cuenta_calendario ? '<span class="badge text-bg-info">Calendario y Meet</span>' : ''}${CAN ? `<button class="btn btn-sm btn-outline-danger ms-auto" data-quitar="${c.id}" aria-label="Quitar cuenta"><i class="bi bi-trash"></i></button>` : ''}</div>`).join('')}</div>
            ${CAN ? `<div class="row g-2 mb-2"><div class="col-sm-6"><label class="small text-body-secondary d-grid gap-1">Envía y lee el correo<select class="form-select form-select-sm" data-uso="cuenta_gmail">${g.cuentas.map((c) => `<option value="${c.id}" ${c.id === g.cuenta_gmail ? 'selected' : ''}>${esc(c.email)}</option>`).join('')}</select></label></div>
              <div class="col-sm-6"><label class="small text-body-secondary d-grid gap-1">Agenda las citas con Meet<select class="form-select form-select-sm" data-uso="cuenta_calendario">${g.cuentas.map((c) => `<option value="${c.id}" ${c.id === g.cuenta_calendario ? 'selected' : ''}>${esc(c.email)}</option>`).join('')}</select></label></div></div>` : ''}` : '<div class="small text-body-secondary mb-2">Aún no hay cuentas conectadas.</div>'}
          ${CAN ? `<div class="d-flex flex-wrap gap-2 align-items-end"><label class="small text-body-secondary d-grid gap-1 flex-grow-1">Correo de la cuenta a conectar (opcional)<input class="form-control form-control-sm" data-hint type="email" placeholder="hola@tuempresa.com"></label><button class="btn btn-sm btn-success" data-conectar ${g.credenciales && g.puede_conectar ? '' : 'disabled'}><i class="bi bi-box-arrow-up-right me-1"></i>${g.cuentas.length ? 'Conectar otra cuenta' : 'Conectar con Google'}</button></div>` : ''}
          </div>
        ${g.conectado && CAN ? `<div><div class="small fw-semibold mb-1">Probar</div><div class="d-flex flex-wrap gap-2 align-items-end"><label class="small text-body-secondary d-grid gap-1 flex-grow-1">Enviar un correo de prueba a (opcional)<input class="form-control form-control-sm" data-para type="email" placeholder="tu-correo@gmail.com"></label><button class="btn btn-sm btn-outline-success" data-probar>Probar</button></div><div data-res class="mt-2"></div></div>` : ''}
      </div></div>
      <div class="col-lg-6"><form class="dw-card h-100 d-grid gap-3 align-content-start" data-agenda>
        <div class="d-flex align-items-center gap-2"><i class="bi bi-calendar-check fs-4"></i><h2 class="h6 mb-0">Citas con Meet</h2></div>
        <p class="small text-body-secondary mb-0">Horario en el que el agente puede ofrecer citas. Los horarios libres se calculan con tu Google Calendar (lo ocupado no se ofrece). Para que un agente agende, marca «Puede agendar citas» en su configuración.</p>
        <div class="small text-body-secondary">Días de atención<div class="d-flex flex-wrap gap-2 mt-1">${DIAS.map((d, i) => `<div class="form-check"><input class="form-check-input" type="checkbox" name="d${i}" id="gd${i}" ${a.dias.includes(i) ? 'checked' : ''}><label class="form-check-label" for="gd${i}">${d}</label></div>`).join('')}</div></div>
        <div class="row g-2"><div class="col-6">${campo('desde', 'Desde', a.desde, 'type="time"')}</div><div class="col-6">${campo('hasta', 'Hasta', a.hasta, 'type="time"')}</div>
          <div class="col-6">${campo('duracion', 'Duración de la cita (min)', a.duracion, 'type="number" min="10" max="240"')}</div><div class="col-6">${campo('buffer', 'Descanso entre citas (min)', a.buffer, 'type="number" min="0" max="120"')}</div>
          <div class="col-6">${campo('adelanto_dias', 'Ofrecer hasta (días)', a.adelanto_dias, 'type="number" min="1" max="60"')}</div><div class="col-6">${campo('minimo_horas', 'Aviso mínimo (horas)', a.minimo_horas, 'type="number" min="0" max="168"')}</div></div>
        ${campo('titulo', 'Título del evento ({nombre} = nombre de la persona)', a.titulo, 'maxlength="120"')}
        ${campo('copia', 'Enviar copia (Cc) de cada respuesta de correo e invitar a cada cita a (opcional)', a.copia || '', 'type="email" placeholder="hola@tuempresa.com"')}
        <div class="small text-body-secondary">Zona horaria: <b>Colombia (UTC-5)</b>. ${campo('calendario', 'Calendario (déjalo en «primary» para el principal)', a.calendario, 'maxlength="200"')}</div>
        <div class="form-check form-switch"><input class="form-check-input" type="checkbox" name="gmail_activo" id="ggm" ${g.gmail_activo ? 'checked' : ''}><label class="form-check-label small" for="ggm">Leer los correos nuevos de Gmail en las bandejas de correo${g.correos ? '' : ' (aún no tienes una bandeja de correo)'}</label></div>
        ${CAN && g.credenciales ? '<button class="btn btn-primary">Guardar</button>' : '<div class="small text-body-secondary">Sube las credenciales para poder guardar.</div>'}</form></div></div>`;
    el.onclick = async (e) => {
      const cp = e.target.closest('[data-cp]'); if (cp) return copiar(cp.dataset.cp);
      try {
        if (e.target.closest('[data-conectar]')) {
          const r = await api(`${B}/google/conectar`, { method: 'POST', body: { correo: ($('[data-hint]', el)?.value || '').trim() } }); window.open(r.url, '_blank', 'noopener');
          toast('Se abrió Google en otra pestaña: autoriza y vuelve aquí');
          for (let i = 0; i < 60 && view === 'google'; i++) { await new Promise((x) => setTimeout(x, 3000)); const s = await api(`${B}/google`); if (s.cuentas.length > g.cuentas.length || (s.cuentas.length && s.cuentas.some((c) => !g.cuentas.find((o) => o.id === c.id)))) { toast('Cuenta de Google conectada'); return render(); } }
        } else if (e.target.closest('[data-quitar]')) {
          if (!(await confirm({ title: '¿Quitar esta cuenta de Google?', text: 'Las bandejas de correo que usaban esta cuenta tendrán que elegir otra en sus ajustes.', ok: 'Quitar' }))) return;
          await api(`${B}/google/desconectar`, { method: 'POST', body: { cuenta: +e.target.closest('[data-quitar]').dataset.quitar } }); toast('Cuenta quitada'); render();
        } else if (e.target.closest('[data-probar]')) {
          const res = $('[data-res]', el); res.innerHTML = '<div class="small text-body-secondary">Probando…</div>';
          const r = await api(`${B}/google/probar`, { method: 'POST', body: { para: ($('[data-para]', el)?.value || '').trim() } });
          res.innerHTML = r.pasos.map((x) => `<div class="small d-flex gap-2 mb-1"><i class="bi ${x.ok ? 'bi-check-circle-fill text-success' : 'bi-x-circle-fill text-danger'}"></i><div><b>${esc(x.nombre)}</b><div class="text-body-secondary">${esc(x.detalle)}</div></div></div>`).join('');
        }
      } catch (x) { toast(x.message, false); }
    };
    el.onchange = async (e) => {
      const u = e.target.closest('[data-uso]'); if (!u) return;
      try { await api(`${B}/google/usos`, { method: 'PUT', body: { [u.dataset.uso]: +u.value } }); toast('Guardado'); render(); } catch (x) { toast(x.message, false); }
    };
    const fc = $('[data-cred]', el);
    if (fc) {
      fc.archivo.onchange = async () => { const f = fc.archivo.files[0]; if (f) fc.json.value = await f.text(); };
      fc.onsubmit = async (e) => { e.preventDefault(); if (g.cuentas.length && !(await confirm({ title: '¿Reemplazar las credenciales?', text: 'Si es el mismo cliente de Google, tus cuentas siguen conectadas. Si es otro cliente distinto, tendrás que volver a conectarlas. Para agregar otra cuenta NO hace falta subir credenciales: usa «Conectar otra cuenta».', ok: 'Reemplazar' }))) return; const btn = fc.querySelector('button'); btn.disabled = true; try { const r = await api(`${B}/google/credenciales`, { method: 'POST', body: { json: fc.json.value.trim() } }); toast(r.cuentas_conservadas ? 'Credenciales guardadas: tus cuentas siguen conectadas' : g.cuentas.length ? 'Credenciales guardadas: es otro cliente de Google, vuelve a conectar tus cuentas' : 'Credenciales guardadas'); render(); } catch (x) { toast(x.message, false); btn.disabled = false; } };
    }
    const fa = $('[data-agenda]', el);
    if (fa) fa.onsubmit = async (e) => {
      e.preventDefault(); const btn = fa.querySelector('button.btn-primary'); if (!btn) return; btn.disabled = true;
      const body = { dias: DIAS.map((_, i) => i).filter((i) => fa[`d${i}`].checked), desde: fa.desde.value, hasta: fa.hasta.value, duracion: +fa.duracion.value, buffer: +fa.buffer.value, adelanto_dias: +fa.adelanto_dias.value, minimo_horas: +fa.minimo_horas.value, titulo: fa.titulo.value.trim(), calendario: fa.calendario.value.trim() || 'primary', copia: fa.copia.value.trim(), gmail_activo: fa.gmail_activo.checked };
      try { await api(`${B}/google/agenda`, { method: 'PUT', body }); toast('Guardado'); } catch (x) { toast(x.message, false); }
      btn.disabled = false;
    };
  }

  /* ---------- bandejas ---------- */
  const AYUDA = {
    whatsapp: 'Número de WhatsApp Business (Cloud API). En Meta: WhatsApp → Configuración de la API.',
    instagram: 'Cuenta profesional de Instagram conectada a una página. Token de la página con permiso instagram_manage_messages; el ID es el de la cuenta de Instagram.',
    messenger: 'Página de Facebook. Token de la página con permiso pages_messaging; el ID es el de la página.',
    correo: 'Una dirección de tu dominio (hola@tuempresa.com): los correos que lleguen aparecen como chats y respondes desde aquí, en el mismo hilo. Se conecta con Cloudflare Email Routing.',
    webhook: 'Para el chat de tu web, n8n u otro sistema: tu sistema envía cada mensaje a la URL de abajo y aquí lo ves y lo atiendes. Puedes crear todas las que necesites, cada una con su nombre.',
  };
  const ejemplo = (b) => `curl -X POST "${b.webhook_url}?token=${b.verify_token}" \\\n  -H "content-type: application/json" \\\n  -d '{"contacto":"visitante-123","nombre":"Ana","mensaje":"Hola, quiero información","responder":true}'`;
  async function bandejasView(el) {
    let rows; try { rows = (await api(`${B}/bandejas`)).rows; } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    const cuentasG = {}; try { (await api(`${B}/google`)).cuentas.forEach((c) => { cuentasG[c.id] = c.email; }); } catch (_) {}
    el.innerHTML = `<div class="alert alert-light border small mb-3"><i class="bi bi-info-circle me-1"></i>Cada bandeja es una cuenta conectada a Meta: un número de <b>WhatsApp</b>, una cuenta de <b>Instagram</b> o una página de <b>Messenger</b>. Copia la <b>URL del webhook</b> y el <b>token de verificación</b> en Meta (Webhooks de cada producto) y suscríbete al campo <b>messages</b>. Instagram y Messenger solo atienden a clientes reales cuando Meta aprueba los permisos de tu app; antes funcionan con cuentas de prueba.</div>
      ${CAN ? '<div class="mb-3"><button class="btn btn-primary" data-new><i class="bi bi-plus-lg me-1"></i>Nueva bandeja</button></div>' : ''}
      <div class="row g-3">${rows.length ? rows.map((b) => `<div class="col-lg-6"><div class="dw-card h-100" data-id="${b.id}">
        <div class="d-flex align-items-start gap-2"><span class="fs-4">${ico(b.canal)}</span><div class="flex-grow-1" style="min-width:0"><h2 class="h6 mb-0 text-truncate">${esc(b.nombre)}</h2><span class="small text-body-secondary">${esc(CAN_[b.canal]?.n || b.canal)}${b.telefono ? ` · ${esc(b.telefono)}` : ''}</span></div>
          <span class="badge ${b.activo ? 'text-bg-success' : 'text-bg-secondary'}">${b.activo ? 'Activa' : 'En pausa'}</span></div>
        <div class="small mt-2 d-grid gap-1">
          ${b.canal === 'correo' ? `${b.cuenta_google && cuentasG[b.cuenta_google] ? `<div><i class="bi bi-google me-1"></i>Cuenta: <b class="font-monospace">${esc(cuentasG[b.cuenta_google])}</b></div><div class="text-body-secondary">Recibe todo lo que llega a la cuenta y a sus alias, y ${b.responder_desde === 'cuenta' ? 'responde siempre desde la cuenta' : 'responde desde la dirección a la que escribieron'}. Los correos nuevos entran al abrir Mensajes.</div>` : `<div class="font-monospace">${esc(b.phone_number_id)}</div><div class="text-warning-emphasis"><i class="bi bi-exclamation-triangle me-1"></i>Elige la cuenta de Google de esta bandeja: abre <b>Ajustes</b> y escógela. Antes vincula tus cuentas en la pestaña <b>Google</b>.</div>`}` : ''}
          ${b.canal === 'webhook' ? `<div>Respuestas a tu sistema: ${b.url_salida ? `<span class="font-monospace text-break">${esc(b.url_salida)}</span>` : '<span class="text-body-secondary">sin URL de salida</span>'}</div>`
            : b.canal === 'correo' ? '' : `<div>${b.canal === 'whatsapp' ? 'ID de número' : b.canal === 'instagram' ? 'ID de la cuenta de Instagram' : 'ID de la página'}: <span class="font-monospace">${esc(b.phone_number_id)}</span>${b.waba_id ? ` · Cuenta: <span class="font-monospace">${esc(b.waba_id)}</span>` : ''}</div>
          <div>Clave API: ${b.tiene_clave ? '<span class="text-success">guardada</span>' : '<span class="text-danger">falta</span>'}${b.tiene_secreto ? ' · firma del webhook validada' : ''}</div>`}
          <div class="d-flex align-items-center gap-1"><span class="text-body-secondary">URL del webhook</span><button class="btn btn-sm btn-link p-0 ms-auto" data-cp="${esc(b.webhook_url)}"><i class="bi bi-clipboard"></i> Copiar</button></div>
          <div class="font-monospace small text-break p-2 rounded-3" style="background:rgba(var(--bs-body-color-rgb),.06)">${esc(b.webhook_url)}</div>
          ${b.canal === 'webhook' && b.verify_token ? `<div class="d-flex align-items-center gap-1"><span class="text-body-secondary">Ejemplo de envío (copia y pega)</span><button class="btn btn-sm btn-link p-0 ms-auto" data-cp="${esc(ejemplo(b))}"><i class="bi bi-clipboard"></i> Copiar</button></div>
          <div class="font-monospace small text-break p-2 rounded-3" style="background:rgba(var(--bs-body-color-rgb),.06);white-space:pre-wrap">${esc(ejemplo(b))}</div>
          <div class="text-body-secondary">Con <b>responder:true</b> el agente contesta en la misma llamada ({ "respuesta": "…" }). Sin eso solo se guarda el mensaje (también puedes mandar <b>rol</b>: "assistant" para guardar lo que contestó tu propio agente).</div>` : ''}
          ${b.verify_token ? `<div class="d-flex align-items-center gap-1"><span class="text-body-secondary">${b.canal === 'webhook' ? 'Token (va en la URL como ?token=)' : 'Token de verificación'}</span><button class="btn btn-sm btn-link p-0 ms-auto" data-cp="${esc(b.verify_token)}"><i class="bi bi-clipboard"></i> Copiar</button></div>
          <div class="font-monospace small text-break p-2 rounded-3" style="background:rgba(var(--bs-body-color-rgb),.06)">${esc(b.verify_token)}</div>` : ''}</div>
        ${CAN ? `<div class="d-flex flex-wrap gap-1 mt-3"><button class="btn btn-sm btn-primary" data-edit><i class="bi bi-gear me-1"></i>Ajustes</button>
          <button class="btn btn-sm btn-outline-success" data-probar><i class="bi bi-patch-check me-1"></i>Probar conexión</button>
          <button class="btn btn-sm btn-outline-secondary" data-act>${b.activo ? 'Pausar' : 'Activar'}</button>
          <button class="btn btn-sm btn-outline-secondary" data-tok>Nuevo token</button><button class="btn btn-sm btn-outline-danger" data-del><i class="bi bi-trash"></i></button></div>` : ''}</div></div>`).join('')
        : `<div class="col-12">${empty('bi-chat-dots', 'Aún no tienes bandejas. Conecta tu primer canal.', CAN ? '<button class="btn btn-primary" data-new>Crear mi primera bandeja</button>' : '')}</div>`}</div>`;
    const form = (b) => {
      const canal0 = b?.canal || 'whatsapp';
      const { el: mo, m: mm } = modal(`${cab(b ? 'Ajustes de la bandeja' : 'Nueva bandeja')}<form class="modal-body d-grid gap-3" style="max-height:calc(100dvh - 130px);overflow-y:auto;align-content:start;overscroll-behavior:contain" autocomplete="off">
        ${b ? '' : `<label class="small text-body-secondary d-grid gap-1">Canal<select class="form-select" name="canal">${Object.entries(CAN_).map(([k, v]) => `<option value="${k}">${v.n}</option>`).join('')}</select></label>`}
        <div class="small text-body-secondary" data-ayuda>${AYUDA[canal0]}</div>
        ${campo('nombre', 'Nombre de la bandeja de entrada', b?.nombre, 'required maxlength="80" placeholder="Ventas"')}
        <div data-wa class="d-grid gap-3">${telCampo('tel', 'Número de teléfono de WhatsApp (elige el indicativo del país)', b?.telefono || '')}${campo('waba_id', 'ID de la cuenta de WhatsApp Business', b?.waba_id, 'inputmode="numeric"')}${campo('cuenta_plantillas', 'ID de la cuenta de mensajería (donde están tus plantillas de Meta; opcional)', b?.cuenta_plantillas || '', 'inputmode="numeric" placeholder="1468039218620641"')}</div>
        <div class="form-check form-switch" data-auto><input class="form-check-input" type="checkbox" name="autoguardar" id="baa" ${!b || b.autoguardar ? 'checked' : ''}><label class="form-check-label small" for="baa">Guardar en Marketing a quien escribe cuando traiga nombre y teléfono o correo (WhatsApp y correo)</label></div>
        <div data-meta class="d-grid gap-3">${campo('phone_number_id', `<span data-idl>${canal0 === 'whatsapp' ? 'ID del número de teléfono' : canal0 === 'instagram' ? 'ID de la cuenta de Instagram' : 'ID de la página'}</span>`, b?.phone_number_id, 'inputmode="numeric"')}
          ${campo('api_key', 'Clave API (token de acceso de Meta)', '', `type="password" autocomplete="new-password" placeholder="${b?.tiene_clave ? 'Guardada — déjalo vacío para conservarla' : 'EAAG…'}"`)}
          ${campo('app_secret', 'Secreto de la app de Meta (opcional, valida la firma del webhook)', '', `type="password" autocomplete="new-password" placeholder="${b?.tiene_secreto ? 'Guardado — déjalo vacío para conservarlo' : ''}"`)}</div>
        <div data-mail class="d-grid gap-3"><label class="small text-body-secondary d-grid gap-1">Cuenta de Google de esta bandeja (recibe y envía por la API de Gmail)<select class="form-select" name="cuenta"><option value="">Cargando tus cuentas…</option></select></label>
          <div class="small text-body-secondary" data-aliases></div>
          <label class="small text-body-secondary d-grid gap-1">Responder desde<select class="form-select" name="responder_desde"><option value="auto" ${(b?.responder_desde || 'auto') === 'auto' ? 'selected' : ''}>La dirección a la que te escribieron (recomendado)</option><option value="cuenta" ${b?.responder_desde === 'cuenta' ? 'selected' : ''}>Siempre desde la cuenta de Google</option></select></label>
          <div class="small text-body-secondary">La bandeja recibe <b>todo lo que llega a esa cuenta</b>, también lo que llega a sus alias (por ejemplo, a <i>hola@tuempresa.com</i> si esa dirección está en Gmail como «Enviar como»). Si te escribieron a un alias, la respuesta sale desde ese alias; si Gmail no lo permite, sale desde la cuenta y la respuesta de la persona vuelve al alias.</div></div>
        <div data-web class="d-grid gap-3">${campo('url_salida', 'URL de salida (opcional): aquí enviamos las respuestas del equipo y del agente', b?.url_salida || '', 'type="url" placeholder="https://tu-sistema.com/mensajes"')}</div>
        <button class="btn btn-primary">${b ? 'Guardar' : 'Crear bandeja'}</button></form>`);
      const f = mo.querySelector('form');
      const ver = () => { const c = b ? b.canal : f.canal.value; f.querySelector('[data-auto]').hidden = !['whatsapp', 'correo'].includes(c); f.querySelector('[data-wa]').hidden = c !== 'whatsapp'; f.querySelector('[data-meta]').hidden = c === 'webhook' || c === 'correo'; f.querySelector('[data-mail]').hidden = c !== 'correo'; f.querySelector('[data-web]').hidden = c !== 'webhook'; f.querySelector('[data-ayuda]').textContent = AYUDA[c]; f.querySelector('[data-idl]').textContent = c === 'whatsapp' ? 'ID del número de teléfono' : c === 'instagram' ? 'ID de la cuenta de Instagram' : 'ID de la página'; };
      let cuentasCargadas = false;
      async function cargarCuentas() {
        if (cuentasCargadas) return; cuentasCargadas = true;
        const sel = f.cuenta, info = f.querySelector('[data-aliases]');
        try {
          const g = await api(`${B}/google`), dirs = await api(`${B}/google/direcciones`).then((r) => r.cuentas).catch(() => []);
          sel.innerHTML = g.cuentas.length ? g.cuentas.map((c) => `<option value="${c.id}" ${(b?.cuenta_google === c.id) ? 'selected' : ''}>${esc(c.email)} · ${esc(c.email.split('@')[1] || '')}</option>`).join('') : '<option value="">Vincula primero una cuenta de Google (pestaña Google)</option>';
          const mostrar = () => { const d = dirs.find((x) => x.cuenta_id === +sel.value); info.innerHTML = d ? `Direcciones de esta cuenta: ${d.direcciones.map((x) => `<span class="badge text-bg-light border">${esc(x.email)}${x.alias ? ' (alias)' : ''}</span>`).join(' ')}` : ''; };
          sel.onchange = mostrar; mostrar();
        } catch { sel.innerHTML = '<option value="">No pude leer tus cuentas de Google</option>'; }
      }
      if (f.canal) f.canal.onchange = () => { ver(); if (f.canal.value === 'correo') cargarCuentas(); }; ver(); if ((b ? b.canal : f.canal?.value) === 'correo') cargarCuentas();
      f.onsubmit = async (e) => {
        e.preventDefault(); const v = (n) => f[n].value.trim(), btn = f.querySelector('button'), canal = b ? b.canal : v('canal'); btn.disabled = true;
        if (canal === 'correo' && !f.cuenta.value) { toast('Elige una cuenta de Google (vincúlala primero en la pestaña Google)', false); btn.disabled = false; return; }
        const core = canal === 'correo' ? { nombre: v('nombre'), cuenta_google: +f.cuenta.value, responder_desde: f.responder_desde.value } : canal === 'webhook' ? { nombre: v('nombre'), url_salida: v('url_salida') } : { nombre: v('nombre'), phone_number_id: v('phone_number_id'), ...(canal === 'whatsapp' ? { telefono: leerTel(f, 'tel'), waba_id: v('waba_id'), cuenta_plantillas: v('cuenta_plantillas') } : {}) };
        try {
          if (['whatsapp', 'correo'].includes(canal)) core.autoguardar = f.autoguardar.checked;
          if (b) {
            await api(`${B}/bandejas/${b.id}`, { method: 'PATCH', body: core });
            const cred = {}; if (canal !== 'webhook' && canal !== 'correo' && v('api_key')) cred.api_key = v('api_key'); if (canal !== 'webhook' && canal !== 'correo' && v('app_secret')) cred.app_secret = v('app_secret');
            if (Object.keys(cred).length) await api(`${B}/bandejas/${b.id}/credenciales`, { method: 'POST', body: cred });
          } else await api(`${B}/bandejas`, { method: 'POST', body: { ...core, canal, ...(canal !== 'webhook' && canal !== 'correo' && v('api_key') ? { api_key: v('api_key') } : {}), ...(canal !== 'webhook' && canal !== 'correo' && v('app_secret') ? { app_secret: v('app_secret') } : {}) } });
          mm.hide(); toast(b ? 'Bandeja guardada' : 'Bandeja creada'); render();
        } catch (x) { toast(x.message, false); btn.disabled = false; }
      };
    };
    // Verificador: revisa la clave y los IDs contra Meta y, en WhatsApp, si pones un número manda un mensaje de prueba
    const probar = (b) => {
      const wa = b.canal === 'whatsapp' || b.canal === 'correo', correo = b.canal === 'correo';
      const { el: mo } = modal(`${cab('Probar conexión')}<form class="modal-body d-grid gap-3" style="max-height:calc(100dvh - 130px);overflow-y:auto;align-content:start;overscroll-behavior:contain">
        <p class="small text-body-secondary mb-0">Revisa la clave API y los IDs con Meta${wa ? '. Si escribes un número, también le enviamos un mensaje de prueba (un texto si escribió en las últimas 24 h; si no, una plantilla aprobada).' : '.'}</p>
        ${correo ? campo('para', 'Correo que recibe la prueba (opcional)', '', 'type="email" placeholder="tu-correo@gmail.com"') : wa ? campo('para', 'Número que recibe el mensaje de prueba (opcional)', '+57', 'placeholder="+57 300 123 4567" inputmode="tel"') : ''}
        <button class="btn btn-success">Probar</button><div data-res></div></form>`);
      mo.querySelector('form').onsubmit = async (ev) => {
        ev.preventDefault(); const f = ev.target, btn = f.querySelector('button'), res = f.querySelector('[data-res]'), p = f.para ? f.para.value.trim() : '';
        btn.disabled = true; res.innerHTML = '<div class="small text-body-secondary">Probando…</div>';
        try {
          const r = await api(`${B}/bandejas/${b.id}/probar`, { method: 'POST', body: (correo ? p.includes('@') : p.replace(/\D/g, '').length > 3) ? { para: p } : {} });
          res.innerHTML = `<div class="alert ${r.ok ? 'alert-success' : 'alert-danger'} small mb-2">${r.ok ? 'Todo bien: la bandeja está conectada.' : 'Hay algo por corregir.'}</div>`
            + r.pasos.map((x) => `<div class="small d-flex gap-2 mb-1"><i class="bi ${x.ok ? 'bi-check-circle-fill text-success' : 'bi-x-circle-fill text-danger'}"></i><div><b>${esc(x.nombre)}</b><div class="text-body-secondary">${esc(x.detalle)}</div></div></div>`).join('')
            + '<div class="small text-body-secondary mt-2">El webhook se verifica desde Meta («Verificar y guardar»); los mensajes que lleguen aparecerán en Chats.</div>';
        } catch (x) { res.innerHTML = `<div class="text-danger small">${esc(x.message)}</div>`; }
        btn.disabled = false;
      };
    };
    el.onclick = async (e) => {
      const cp = e.target.closest('[data-cp]'); if (cp) return copiar(cp.dataset.cp);
      if (e.target.closest('[data-new]')) return form(null);
      const card = e.target.closest('[data-id]'); if (!card) return;
      const b = rows.find((x) => x.id === +card.dataset.id), id = b.id;
      try {
        if (e.target.closest('[data-edit]')) form(b);
        else if (e.target.closest('[data-probar]')) probar(b);
        else if (e.target.closest('[data-act]')) { await api(`${B}/bandejas/${id}`, { method: 'PATCH', body: { activo: !b.activo } }); toast(b.activo ? 'Bandeja en pausa' : 'Bandeja activada'); render(); }
        else if (e.target.closest('[data-tok]')) { if (!(await confirm({ title: '¿Generar otro token?', text: 'Tendrás que ponerlo también en Meta o la verificación del webhook fallará.', ok: 'Generar' }))) return; await api(`${B}/bandejas/${id}/token`, { method: 'POST' }); toast('Token nuevo'); render(); }
        else if (e.target.closest('[data-del]')) { if (!(await confirm({ title: `¿Borrar «${b.nombre}»?`, text: 'Se borran también sus agentes y chats. No se puede deshacer.', ok: 'Borrar' }))) return; await api(`${B}/bandejas/${id}`, { method: 'DELETE' }); toast('Bandeja borrada'); render(); }
      } catch (x) { toast(x.message, false); }
    };
  }

  /* ---------- agentes ---------- */
  // Datos que el agente puede pedir a quien quiere comprar (además del nombre); se guardan como contacto en Marketing
  const DATOS = { correo: 'Correo', telefono: 'Teléfono (en WhatsApp ya se conoce)', empresa: 'Nombre del negocio', tipo: 'Persona o negocio', ciudad: 'Ciudad', interes: 'Qué necesita', es_cliente: 'Si ya es cliente o es la primera vez' };
  const BASE = { campos: ['correo', 'interes'], extras: [] };
  const camposDe = (a) => { try { const x = JSON.parse(a.campos || 'null'); if (x && Array.isArray(x.campos)) return { campos: x.campos, extras: x.extras || [] }; } catch (_) {} return BASE; };
  async function agentesView(el) {
    let rows, bands; try { [rows, bands] = await Promise.all([api(`${B}/agentes`).then((r) => r.rows), api(`${B}/bandejas`).then((r) => r.rows)]); } catch (x) { el.innerHTML = `<p class="text-danger">${esc(x.message)}</p>`; return; }
    // Dónde sirve cada agente: las bandejas que se eligieron (varias) o todas
    const dondeSirve = (a) => ((a.bandejas || []).length ? a.bandejas.map((id) => bands.find((b) => b.id === id)).filter(Boolean).map((b) => `<span class="badge text-bg-light border">${ico(b.canal)} ${esc(b.nombre)}</span>`).join(' ') : '<span class="badge text-bg-light border"><i class="bi bi-collection"></i> Todas las bandejas</span>');
    el.innerHTML = `<div class="alert alert-light border small mb-3"><i class="bi bi-robot me-1"></i>Un agente de IA contesta con las instrucciones que le des y, si lo configuras, <b>pide los datos de contacto</b> a quien quiere comprar y los guarda en <b>Marketing</b>. El agente de cada chat se elige en la pestaña <b>Chats</b> (botón con su nombre); los chats nuevos empiezan con el primer agente de su bandeja.</div>
      ${CAN && bands.length ? '<div class="mb-3"><button class="btn btn-primary" data-new><i class="bi bi-plus-lg me-1"></i>Nuevo agente</button></div>' : ''}
      <div class="row g-3">${rows.length ? rows.map((a) => { const cd = camposDe(a); return `<div class="col-lg-6"><div class="dw-card h-100" data-id="${a.id}">
        <div class="d-flex align-items-start gap-2"><div class="flex-grow-1" style="min-width:0"><h2 class="h6 mb-0 text-truncate">${esc(a.nombre)}</h2><span class="small d-flex flex-wrap gap-1 mt-1">${dondeSirve(a)}</span></div></div>
        <p class="small text-body-secondary mt-2 mb-2" style="white-space:pre-wrap">${esc((a.instrucciones || 'Sin instrucciones: responde con el tono de la marca.').slice(0, 220))}</p>
        ${a.bienvenida ? `<div class="small mb-1"><span class="text-body-secondary">Bienvenida:</span> <i>${esc(a.bienvenida.slice(0, 90))}${a.bienvenida.length > 90 ? '…' : ''}</i></div>` : ''}<div class="small"><span class="text-body-secondary">Datos que pide:</span> ${cd.campos.length || cd.extras.length ? [...cd.campos.map((k) => DATOS[k]?.split(' (')[0] || k), ...cd.extras].map((t) => `<span class="badge text-bg-light border">${esc(t)}</span>`).join(' ') : '<span class="text-body-secondary">ninguno</span>'}</div>
        ${CAN ? '<div class="d-flex gap-1 mt-3"><button class="btn btn-sm btn-primary" data-edit><i class="bi bi-pencil me-1"></i>Editar</button><button class="btn btn-sm btn-outline-danger" data-del><i class="bi bi-trash"></i></button></div>' : ''}</div></div>`; }).join('')
        : `<div class="col-12">${empty('bi-robot', bands.length ? 'Aún no tienes agentes de IA.' : 'Crea primero una bandeja para poder ponerle un agente.')}</div>`}</div>`;
    const form = (a) => {
      const cd = a ? camposDe(a) : BASE;
      const { el: mo, m: mm } = modal(`${cab(a ? 'Editar agente' : 'Nuevo agente')}<form class="modal-body d-grid gap-3" style="max-height:calc(100dvh - 130px);overflow-y:auto;align-content:start;overscroll-behavior:contain">
        ${campo('nombre', 'Nombre del agente', a?.nombre, 'required maxlength="80" placeholder="Asesor de ventas"')}
        <fieldset class="border rounded-3 p-3"><legend class="small fw-semibold float-none w-auto px-2 mb-0">¿En qué bandejas puede servir?</legend>
          <div class="small text-body-secondary mb-2">Marca una o varias (WhatsApp, Instagram, Messenger, web…). Si no marcas ninguna, sirve en todas.</div>
          <div class="d-grid gap-1" data-bandejas>${bands.length ? bands.map((b) => `<div class="form-check"><input class="form-check-input" type="checkbox" name="b_${b.id}" id="wab-${b.id}" ${(a?.bandejas || []).includes(b.id) ? 'checked' : ''}><label class="form-check-label small" for="wab-${b.id}">${ico(b.canal)} ${esc(b.nombre)} <span class="text-body-secondary">· ${esc(CAN_[b.canal]?.n || b.canal)}</span></label></div>`).join('') : '<div class="small text-body-secondary">Aún no tienes bandejas.</div>'}</div></fieldset>
        <label class="small text-body-secondary d-grid gap-1">Instrucciones (qué sabe y cómo responde)<textarea class="form-control" name="instrucciones" rows="6" maxlength="4000" placeholder="Atiendes consultas sobre cursos. Horario: lunes a viernes 8-5. Si piden precio, ofrece que un asesor los contacte.">${esc(a?.instrucciones || '')}</textarea></label>
        <label class="small text-body-secondary d-grid gap-1">Mensaje de bienvenida (opcional)<textarea class="form-control" name="bienvenida" rows="4" maxlength="1500" placeholder="¡Hola{nombre}! Soy el asistente de mi negocio. ¿En qué te ayudo?&#10;1️⃣ Información&#10;2️⃣ Cotizar&#10;3️⃣ Hablar con un asesor">${esc(a?.bienvenida || '')}</textarea><span class="text-body-tertiary">Se envía cuando alguien inicia el chat. {nombre} se cambia por su nombre. Si ya preguntó algo, la bienvenida va seguida de la respuesta.</span></label>
        <fieldset class="border rounded-3 p-3"><legend class="small fw-semibold float-none w-auto px-2 mb-0">Si la persona ya está en Marketing</legend>
          <div class="form-check form-switch mb-2"><input class="form-check-input" type="checkbox" name="usar_conocido" id="wauc" ${!a || a.usar_conocido ? 'checked' : ''}><label class="form-check-label small" for="wauc">Saludarla distinto: «vimos la solicitud que presentaste…»</label></div>
          <label class="small text-body-secondary d-grid gap-1">Mensaje para quien ya presentó una solicitud (opcional)<textarea class="form-control" name="bienvenida_conocido" rows="3" maxlength="1500" placeholder="¡Hola{nombre}! 👋 Vimos la solicitud que presentaste{solicitud}. Gracias por escribirnos. ¿Quieres que sigamos con eso o tienes otra consulta?">${esc(a?.bienvenida_conocido || '')}</textarea><span class="text-body-tertiary">Si el teléfono del chat ya está en Marketing, este saludo reemplaza a la bienvenida. {nombre} = su nombre, {solicitud} = lo que pidió (de sus notas), {empresa}. Vacío = el mensaje de arriba. A quien ya es cliente le dice que da gusto saludarlo de nuevo.</span></label></fieldset>
        <fieldset class="border rounded-3 p-3"><legend class="small fw-semibold float-none w-auto px-2 mb-0">Datos de contacto que pide</legend>
          <div class="small text-body-secondary mb-2">Cuando alguien quiere comprar o que lo contacten, el agente le pide el nombre y estos datos, y los guarda como contacto en Marketing (sin duplicar). Si no marcas ninguno, no pide datos.</div>
          <div class="d-grid gap-1">${Object.entries(DATOS).map(([k, l]) => `<div class="form-check"><input class="form-check-input" type="checkbox" name="c_${k}" id="wc-${k}" ${cd.campos.includes(k) ? 'checked' : ''}><label class="form-check-label small" for="wc-${k}">${esc(l)}</label></div>`).join('')}</div>
          <label class="small text-body-secondary d-grid gap-1 mt-2">Preguntas propias (una por línea, máximo 5)<textarea class="form-control" name="extras" rows="2" placeholder="Cargo&#10;Cuántas personas tiene su equipo">${esc(cd.extras.join('\n'))}</textarea></label></fieldset>
        <div class="form-check form-switch"><input class="form-check-input" type="checkbox" name="usar_marca" id="wam" ${!a || a.usar_marca ? 'checked' : ''}><label class="form-check-label small" for="wam">Usar el tono de la marca</label></div>
        <div class="form-check form-switch"><input class="form-check-input" type="checkbox" name="agendar" id="waag" ${a?.agendar ? 'checked' : ''}><label class="form-check-label small" for="waag">Puede <b>agendar citas</b> con Google Meet (ofrece horarios libres de tu Calendar; requiere conectar Google)</label></div>
        <label class="small text-body-secondary d-grid gap-1">Esperar antes de responder (segundos)<input class="form-control" type="number" name="espera_seg" min="0" max="20" value="${a ? a.espera_seg : 5}"><span class="text-body-tertiary">Si la persona manda varios mensajes seguidos, el agente espera a que termine y responde todo en uno. 0 = responde a cada mensaje.</span></label>
        <label class="small text-body-secondary d-grid gap-1">Tope de respuestas por chat al día<input class="form-control" type="number" name="tope_diario" min="0" max="1000" value="${a ? a.tope_diario : 100}"><span class="text-body-tertiary">Al llegar al tope manda un aviso fijo una vez, deja el chat en rojo y la IA calla hasta el día siguiente. 0 = sin tope.</span></label>
        <div class="form-check form-switch"><input class="form-check-input" type="checkbox" name="insistir" id="wains" ${!a || a.insistir ? 'checked' : ''}><label class="form-check-label small" for="wains">Insistir con amabilidad hasta tener el nombre y el contacto (hasta 2 veces)</label></div>
        <div class="form-check form-switch"><input class="form-check-input" type="checkbox" name="alerta_asesor" id="waas" ${!a || a.alerta_asesor ? 'checked' : ''}><label class="form-check-label small" for="waas">Avisar en <b class="text-danger">rojo</b> cuando no sepa responder o pidan un asesor</label></div>
        <button class="btn btn-primary">${a ? 'Guardar' : 'Crear agente'}</button></form>`);
      mo.querySelector('form').onsubmit = async (e) => {
        e.preventDefault(); const f = e.target, btn = f.querySelector('button.btn-primary'); btn.disabled = true;
        const campos = JSON.stringify({ campos: Object.keys(DATOS).filter((k) => f[`c_${k}`].checked), extras: f.extras.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 5) });
        const body = { nombre: f.nombre.value.trim(), bandejas: JSON.stringify(bands.filter((b) => f[`b_${b.id}`]?.checked).map((b) => b.id)), instrucciones: f.instrucciones.value, usar_marca: f.usar_marca.checked, alerta_asesor: f.alerta_asesor.checked, insistir: f.insistir.checked, agendar: f.agendar.checked, tope_diario: Math.min(1000, Math.max(0, +f.tope_diario.value || 0)), espera_seg: Math.min(20, Math.max(0, +f.espera_seg.value || 0)), bienvenida: f.bienvenida.value.trim(), usar_conocido: f.usar_conocido.checked, bienvenida_conocido: f.bienvenida_conocido.value.trim(), campos };
        try { if (a) await api(`${B}/agentes/${a.id}`, { method: 'PATCH', body }); else await api(`${B}/agentes`, { method: 'POST', body }); mm.hide(); toast('Agente guardado'); render(); }
        catch (x) { toast(x.message, false); btn.disabled = false; }
      };
    };
    el.onclick = async (e) => {
      if (e.target.closest('[data-new]')) return form(null);
      const card = e.target.closest('[data-id]'); if (!card) return;
      const a = rows.find((x) => x.id === +card.dataset.id);
      try {
        if (e.target.closest('[data-edit]')) form(a);
        else if (e.target.closest('[data-del]')) { if (!(await confirm({ title: `¿Borrar «${a.nombre}»?`, text: 'Los chats que lo usaban quedan sin agente hasta que les asignes otro. No se puede deshacer.', ok: 'Borrar' }))) return; await api(`${B}/agentes/${a.id}`, { method: 'DELETE' }); toast('Agente borrado'); render(); }
      } catch (x) { toast(x.message, false); }
    };
  }

  nav(); render();
});
