// Pruebas del módulo Proyectos: proyectos, cotizaciones con consecutivo y PDF, paso a cuenta de cobro en Finanzas, aislamiento y herramientas de IA.
export default async function ({ check, newBusiness }) {
  const A = await newBusiness('Proyectos A', { login: true });
  const B = await newBusiness('Proyectos B', { login: true });
  const hoy = new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10), P = '/api/proyectos';

  const pr = await A.app(`${P}/projects`, { method: 'POST', body: { name: 'Landing de campaña', client: 'DACH Institut', status: 'activo' } });
  check('Proyectos: crea un proyecto', pr.status === 201 && pr.data.id > 0);
  const q1 = await A.app(`${P}/quotes`, { method: 'POST', body: { project_id: pr.data.id, counterparty: 'DACH Institut', title: 'Landing de campaña', issue_date: hoy, items: [{ concepto: 'Rediseño y publicación', valor: 150000 }], conditions: 'Pago al publicar.' } });
  const q2 = await A.app(`${P}/quotes`, { method: 'POST', body: { counterparty: 'Otro', issue_date: hoy, items: [{ concepto: 'A', cantidad: 2, valor: 50000 }] } });
  check('Proyectos: cotizaciones con consecutivo COT-0001, COT-0002', q1.status === 201 && q2.status === 201);
  const lista = (await A.app(`${P}/quotes`)).data.rows;
  check('Proyectos: el total sale de las líneas y la vigencia es de 15 días', lista.find((x) => x.id === q1.data.id).total === 150000 && lista.find((x) => x.id === q2.data.id).total === 100000 && lista.map((x) => x.number).sort().join() === 'COT-0001,COT-0002' && !!lista[0].valid_until);
  check('Proyectos: una cotización sin valor se rechaza', (await A.app(`${P}/quotes`, { method: 'POST', body: { counterparty: 'X', issue_date: hoy, items: [] } })).status === 400);
  const pdf = await A.app(`${P}/quotes/${q1.data.id}/pdf`);
  const html = pdf.data?.text || '';
  check('Proyectos: PDF de la cotización', pdf.status === 200 && html.includes('COT-0001') && html.includes('Cotización') && html.includes('Pago al publicar') && !html.includes('Forma de pago'), String(pdf.status));

  // Aprobar → cuenta de cobro sin pagar en Finanzas, ligada al proyecto; solo una vez
  const cb = await A.app(`${P}/quotes/${q1.data.id}/cobrar`, { method: 'POST', body: {} });
  check('Proyectos: la cotización aprobada crea su cuenta de cobro', cb.status === 200 && cb.data.total === 150000 && !!cb.data.numero, JSON.stringify(cb.data));
  check('Proyectos: no se convierte dos veces', (await A.app(`${P}/quotes/${q1.data.id}/cobrar`, { method: 'POST', body: {} })).status === 409);
  const det = (await A.app(`${P}/projects/${pr.data.id}/detalle`)).data;
  check('Proyectos: el proyecto junta sus cotizaciones y cuentas de cobro', det.cotizaciones.length === 1 && det.cotizaciones[0].status === 'aprobada' && det.cuentas_de_cobro.length === 1 && det.cuentas_de_cobro[0].status === 'pendiente');
  check('Proyectos: no se cambia el valor de una cotización ya cobrada', (await A.app(`${P}/quotes/${q1.data.id}`, { method: 'PATCH', body: { items: [{ concepto: 'x', valor: 1 }] } })).status === 409);

  // Empresa = proyecto: se enlaza a Marketing y sus datos viajan a las cotizaciones y cuentas de cobro
  const em = await A.app(`${P}/projects`, { method: 'POST', body: { name: 'Madetableros', client_email: 'compras@madetableros.co' } });
  const ct = em.status === 201 ? (await A.app(`${P}/contactos?q=Madetab`)).data.rows : [];
  check('Proyectos: crear la empresa crea su contacto en Marketing', em.status === 201 && ct.length === 1 && ct[0].email === 'compras@madetableros.co');
  const qe = await A.app(`${P}/quotes`, { method: 'POST', body: { project_id: em.data.id, counterparty: 'x', title: 'Catálogo', issue_date: hoy, items: [{ concepto: 'Catálogo web', valor: 200000 }, { concepto: 'Soporte', valor: 50000 }],
    extra: JSON.stringify({ sugerencias: ['Campaña de correo mensual'], plazo: '2 semanas' }) } });
  await A.app(`${P}/projects/${em.data.id}`, { method: 'PATCH', body: { tax_id: '900.123.456-7', client_city: 'Medellín' } });
  const qd = (await A.app(`${P}/quotes/${qe.data.id}`)).data;
  check('Proyectos: los datos de la empresa se copian a su cotización', qd.counterparty === 'Madetableros' && qd.tax_id === '900.123.456-7' && qd.client_city === 'Medellín', JSON.stringify([qe.status, qe.data, qd]).slice(0, 300));
  const pe = await A.app(`${P}/quotes/${qe.data.id}/pdf`);
  const he = pe.data?.text || '';
  check('Proyectos: el PDF nuevo trae sugerencias aparte, plazo y los datos de la empresa', pe.status === 200 && he.includes('class="sug"') && he.includes('Campaña de correo mensual') && he.includes('2 semanas') && he.includes('900.123.456-7') && he.includes('Página '));
  const cbe = await A.app(`${P}/quotes/${qe.data.id}/cobrar`, { method: 'POST', body: { lineas: [0] } });
  const inve = (cbe.status === 200 ? ((await A.app('/api/finanzas/invoices')).data.rows || []).find((x) => x.id === cbe.data.id) : null) || {};
  check('Proyectos: se puede cobrar solo una línea y la cuenta lleva los datos de la empresa', cbe.status === 200 && inve.total === 200000 && inve.tax_id === '900.123.456-7');
  await A.app(`${P}/projects/${em.data.id}`, { method: 'PATCH', body: { tax_id: '900.999.999-1' } });
  check('Proyectos: cambiar el NIT de la empresa actualiza su cuenta de cobro', ((await A.app('/api/finanzas/invoices')).data.rows || []).find((x) => x.id === cbe.data.id).tax_id === '900.999.999-1');
  const cpe = await A.app(`/api/finanzas/invoices/${cbe.data.id}/pdf`);
  check('Proyectos: la cuenta de cobro sale con el diseño nuevo', cpe.status === 200 && (cpe.data?.text || '').includes('class="hero"') && (cpe.data?.text || '').includes('Madetableros') && (cpe.data?.text || '').includes('Valida este documento'));
  const bqe = await A.app(`${P}/correo/borrador?tipo=cotizacion&id=${qe.data.id}`), bce = await A.app(`${P}/correo/borrador?tipo=cuenta&id=${cbe.data.id}`);
  check('Proyectos: el borrador del correo trae destinatario, redacción y enlace público', bqe.status === 200 && bqe.data.para === 'compras@madetableros.co' && /\/validar\/[A-Z0-9]{8,}\/documento/.test(bqe.data.mensaje) && bce.status === 200 && bce.data.mensaje.includes(cbe.data.numero));
  check('Proyectos: enviar sin bandeja de correo da un aviso claro', (await A.app(`${P}/correo/enviar`, { method: 'POST', body: { tipo: 'cuenta', id: cbe.data.id } })).status === 400);

  // Varias cuentas de cobro por cotización y razón social
  const c2 = await A.app(`${P}/quotes/${qe.data.id}/cobrar`, { method: 'POST', body: { valor: 30000, concepto: 'Abono' } });
  const c3 = await A.app(`${P}/quotes/${qe.data.id}/cobrar`, { method: 'POST', body: { valor: 999999 } });
  const c4 = await A.app(`${P}/quotes/${qe.data.id}/cobrar`, { method: 'POST', body: { lineas: [0] } });
  const st = (await A.app(`${P}/quotes/${qe.data.id}/cobros`)).data;
  check('Proyectos: una cotización admite varias cuentas de cobro y no cobra de más', c2.status === 200 && c3.status === 400 && c4.status === 400 && st.cuentas.length === 2 && st.cobrado === 230000 && st.pendiente === 20000 && st.usadas.join() === '0');
  const c5 = await A.app(`${P}/quotes/${qe.data.id}/cobrar`, { method: 'POST', body: { valor: 20000 } });
  check('Proyectos: cobra el saldo que faltaba y la cotización queda completa', c5.status === 200 && (await A.app(`${P}/quotes/${qe.data.id}/cobrar`, { method: 'POST', body: {} })).status === 409);
  const dt = (await A.app(`${P}/projects/${em.data.id}/detalle`)).data;
  check('Proyectos: el detalle de la empresa lista todas las cuentas de la cotización', dt.cuentas_de_cobro.filter((x) => x.quote_id === qe.data.id).length === 3);
  await A.app(`${P}/projects/${em.data.id}`, { method: 'PATCH', body: { legal_name: 'Distribuciones Madetableros S.A.S.' } });
  const rz = (await A.app(`${P}/quotes/${qe.data.id}`)).data, mk = (await A.app(`${P}/contactos?q=Madetab`)).data.rows[0];
  check('Proyectos: la razón social va a las cotizaciones y a Marketing', rz.counterparty === 'Distribuciones Madetableros S.A.S.' && mk.legal_name === 'Distribuciones Madetableros S.A.S.' && mk.company === 'Madetableros');

  // RUT y certificación bancaria
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  const sr = await A.app(`${P}/documentos/rut`, { method: 'POST', body: { nombre: 'rut.png', data: png } });
  const sx = await A.app(`${P}/documentos/banco`, { method: 'POST', body: { nombre: 'x.exe', data: 'data:application/x-msdownload;base64,AAAA' } });
  const ls = (await A.app(`${P}/documentos`)).data.rows, gt = await A.app(`${P}/documentos/rut`);
  check('Proyectos: sube el RUT, rechaza archivos raros y lo puede ver', sr.status === 200 && sx.status === 400 && ls.length === 1 && ls[0].kind === 'rut' && gt.data?.data === png);
  const bd = await A.app(`${P}/correo/borrador?tipo=cotizacion&id=${qe.data.id}`);
  check('Proyectos: el correo menciona el RUT subido', /RUT: .*\/validar\/[A-Z0-9]+\/rut/.test(bd.data?.mensaje || ''));
  check('Proyectos: otro negocio no ve mis documentos', (await B.app(`${P}/documentos`)).data.rows.length === 0 && (await B.app(`${P}/documentos/rut`)).status === 404);
  check('Proyectos: quitar el RUT', (await A.app(`${P}/documentos/rut`, { method: 'DELETE' })).status === 200 && (await A.app(`${P}/documentos`)).data.rows.length === 0);

  const tb = (await A.app(`${P}/tablero`)).data, tbB = (await B.app(`${P}/tablero`)).data;
  check('Proyectos: el tablero resume lo cotizado, cobrado y por cobrar', tb.meses.length === 6 && tb.estados.length === 4 && tb.kpis.por_cobrar >= 0 && tb.estados.reduce((n, e) => n + e.cantidad, 0) > 0 && tbB.estados.every((e) => e.cantidad === 0) && tbB.kpis.por_cobrar === 0);

  // Aislamiento entre negocios
  check('Proyectos: otro negocio no ve ni toca nada', (await B.app(`${P}/quotes`)).data.rows.length === 0 && (await B.app(`${P}/quotes/${q2.data.id}/pdf`)).status === 404 && (await B.app(`${P}/quotes/${q2.data.id}/cobrar`, { method: 'POST', body: {} })).status === 404);

  // De la venta a la entrega: Marketing → Proyectos → caso de éxito en el blog
  const M = '/api/marketing', POST = { method: 'POST', body: {} };
  const kx = (await A.app(`${M}/contacts`, { method: 'POST', body: { name: 'Cliente Entrega', company: 'Entregas SAS', email: 'entrega@ejemplo.co', stage: 'lead' } })).data.id;
  const dl = (await A.app(`${M}/deals`, { method: 'POST', body: { title: 'Sitio web corporativo', contact_id: kx, value: 3000000 } })).data.id;
  check('Entrega: una oportunidad abierta no pasa a Proyectos', (await A.app(`${M}/deals/${dl}/proyecto`, POST)).status === 409);
  await A.app(`${M}/deals/${dl}`, { method: 'PATCH', body: { stage: 'ganado' } });
  const px = await A.app(`${M}/deals/${dl}/proyecto`, POST);
  check('Entrega: la oportunidad ganada pasa a Proyectos con su cliente', px.status === 200 && px.data.nuevo === true && (await A.app(`${P}/projects`)).data.rows.find((x) => x.id === px.data.project_id)?.contact_id === kx, JSON.stringify(px.data));
  check('Entrega: pasarla otra vez no duplica el proyecto', (await A.app(`${M}/deals/${dl}/proyecto`, POST)).data.project_id === px.data.project_id);
  check('Entrega: sin terminar el proyecto no hay caso de éxito', (await A.app(`${M}/deals/${dl}/caso-exito`, POST)).status === 409);
  await A.app(`${P}/projects/${px.data.project_id}`, { method: 'PATCH', body: { status: 'terminado' } });
  const dd = (await A.app(`${M}/deals?limit=500`)).data.rows.find((x) => x.id === dl) || {}, kk = (await A.app(`${M}/contacts?limit=500`)).data.rows.find((x) => x.id === kx) || {};
  const tareas = async () => (await A.app(`${M}/tasks?limit=500`)).data.rows.filter((t) => t.deal_id === dl);
  const tt = await tareas();
  check('Entrega: proyecto terminado = oportunidad entregada, contacto cliente y tarea de testimonio', dd.entregado_at > 0 && kk.stage === 'cliente' && tt.length === 1 && /testimonio/.test(tt[0].title), JSON.stringify({ e: dd.entregado_at, s: kk.stage, t: tt.map((x) => x.title) }));
  await A.app(`${P}/projects/${px.data.project_id}`, { method: 'PATCH', body: { notes: 'Entregado y facturado' } });
  check('Entrega: guardar otra vez el proyecto no repite la tarea', (await tareas()).length === 1);
  check('Entrega: sin sitio web el caso de éxito avisa', (await A.app(`${M}/deals/${dl}/caso-exito`, POST)).status === 409);
  await A.app('/api/sitios/sitios', { method: 'POST', body: { name: 'Sitio Proyectos A' } });
  const cx = await A.app(`${M}/deals/${dl}/caso-exito`, POST);
  const ent = cx.data.entrada_id ? (await A.app(`/api/sitios/sitios/${cx.data.site_id}/entradas/${cx.data.entrada_id}`)).data : null;
  check('Entrega: el caso de éxito queda como borrador en el blog del sitio', cx.status === 200 && ent?.status === 'borrador' && ent.title === 'Caso de éxito: Entregas SAS' && ent.category === 'Casos de éxito', JSON.stringify(cx.data));
  check('Entrega: otro negocio no toca la oportunidad', (await B.app(`${M}/deals/${dl}/proyecto`, POST)).status === 404);
}
