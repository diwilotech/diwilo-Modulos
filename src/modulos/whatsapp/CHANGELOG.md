# WhatsApp — cambios

## 3.16.0 — Mensajes como CRM (estilo Kommo)
- **Responsable del chat:** se asigna a una persona del equipo; filtros «Mis chats», «Sin asignar» o por persona (`PATCH /chats/:id` `responsable`, `GET /equipo`).
- **Etiquetas** libres por chat (máx. 8) con filtro en la lista (`etiquetas`, `GET /etiquetas`).
- **Notas internas** dentro del hilo, solo para el equipo (`POST/DELETE /chats/:id/notas`).
- **Integración con Marketing:** crear una oportunidad (embudo) o una tarea de seguimiento ligadas al contacto del chat (`POST /chats/:id/oportunidad|tarea`); el chat muestra las oportunidades y tareas abiertas del contacto.
- IA: `asignar_responsable` y `agregar_nota`. Migración `0048_mensajes_crm.sql`.

## 3.15.0 — Embudo de chats y exportar
- Nueva vista «Embudo»: los chats en tres etapas (esperan a una persona · atiende la IA · respondidos); arrastrar un chat lo marca atendido o enciende/apaga la IA.
- Exportar a CSV la lista de chats (`GET /api/whatsapp/exportar`) y cada conversación (`GET /api/whatsapp/chats/:id/exportar`), con bitácora.

## 3.14.0 — Tablero de Mensajes
- Nueva vista «Tablero» (la primera): mensajes recibidos y enviados de 14 días, tiempo típico de respuesta, canales, horas de mayor escritura, % de chats que llegan a ser contacto y los chats que esperan a una persona (`GET /api/whatsapp/tablero`).

## 3.13.0 — Una bandeja de correo por cada cuenta de Google
- Al abrir Mensajes se crea sola la bandeja de correo de cada cuenta de Google conectada con Gmail que aún no la tenga (hola@, ventas@…). Cada dirección tiene su bandeja: de ahí salen sus correos y ahí llegan las respuestas.
- Los correos con adjuntos se pueden mandar desde `/api/whatsapp/correo/enviar` (`adjuntos`).

## 3.12.0 · 2026-11-03
- **Nueva herramienta de IA `crear_reunion`:** crea la reunión en Google Calendar con Meet y la invitación por correo (fecha y hora a elección del equipo). Antes la IA no podía y usaba otra herramienta con un chat inventado («No encontré ese chat»).
- **Asistente:** una propuesta con datos incompletos ya no se registra; la IA pregunta lo que falta. Tras «Sí» se muestra el resultado (número, total, enlace) y, si falla, se invita a corregir.

## 3.11.0 · 2026-10-29
- **Inicio:** Mensajes aporta su indicador (chats sin leer, con el detalle de cuántos necesitan a una persona o están sin responder, `GET /api/whatsapp/resumen`) y una alerta en el Inicio cuando hay chats en rojo.

## 3.10.0 · 2026-10-29
Frenos de producción del agente (guía `agente-whatsapp.md` de la fábrica de apps):
- **Tope diario por chat:** cada agente tiene «Tope de respuestas por chat al día» (100 por defecto, 0 = sin tope). Al llegar manda un aviso fijo una sola vez, deja el chat en rojo y la IA calla hasta el día siguiente.
- **Falla del modelo:** el cliente recibe un aviso neutro (nunca el error, y no más de uno por hora), el chat queda en rojo y el error se anota en `wa_errores`.
- **«No más mensajes»:** si la persona escribe STOP, «baja» o «no más mensajes», el chat queda bloqueado (sin IA ni plantillas), se le confirma una vez y se avisa en el chat; encender la IA levanta el bloqueo.
- **Ubicación** compartida por WhatsApp llega como texto con coordenadas y enlace al mapa; el mensaje se marca como leído y muestra «escribiendo…» mientras el agente prepara la respuesta; la memoria sube a los últimos 20 mensajes.
- Migración `0039_frenos_agente.sql`. Guía MCP actualizada (archivos, espera, tope, baja).
- Pendiente (de la guía): aviso por correo al operador cuando el modelo falla (por ahora solo el chat en rojo y `wa_errores`).

## 3.9.0 · 2026-10-29
- **Fotos, videos, audios y documentos en el chat:** llegan de WhatsApp, Instagram y Messenger, se guardan en R2 (hasta 25 MB) y se ven y reproducen en la conversación.
- **La IA los entiende:** si la IA del chat está activa, antes de responder transcribe los audios, describe las fotos y resume los PDF (Gemini; Workers AI de respaldo). Con la IA apagada, botón «Entender con IA» en cada archivo.
- **Responde una sola vez a varios mensajes seguidos:** cada agente tiene «Espera» (segundos, 5 por defecto, 0 = responde a cada mensaje); el agente aguarda a que la persona termine y contesta todo junto. En el historial los mensajes seguidos se juntan en uno.
- **Guardar archivos:** el propietario o un administrador puede guardar un archivo recibido en la biblioteca «Archivos» (con opción de anotarlo en un contacto de Marketing). El administrador por WhatsApp puede mandar una foto o documento y pedir que se guarde. Herramientas `guardar_archivo` y `ver_archivos`.
- Migración `0038_multimedia.sql` y bucket R2 `MEDIA`.

## 3.8.0 · 2026-10-28
- **La bandeja de correo es una cuenta de Google:** en Ajustes se elige la cuenta (la de diwilo.com o la de gmail.com, las que vinculaste). Recibe **todo lo que llega a esa cuenta y a sus alias** (p. ej. lo que llega a hola@ y se ve en diwilo.tech@gmail.com), sin pestañas de promociones ni redes, avisos automáticos ni copias de lo que enviamos.
- **Responde desde la dirección a la que escribieron:** cada chat recuerda a qué dirección (la cuenta o un alias) escribió la persona y se le responde desde ahí; si Gmail no tiene ese alias verificado como «Enviar como», sale desde la cuenta con Reply-To a esa dirección. Opción «Siempre desde la cuenta». El chat muestra «vía hola@…».
- Migración `0037_correo_por_cuenta.sql`.

## 3.7.1 · 2026-10-28
- **Bandeja de correo = cuenta de Google:** en Ajustes (al crear o editar) se elige el correo que recibe y envía entre las direcciones de las cuentas vinculadas; la pestaña Google es solo la conexión. Se quitó lo de Cloudflare de la tarjeta, del formulario y del verificador (sin webhook). Al cambiar de cuenta o dirección se valida que la dirección sea de esa cuenta.
- **Escribir en el celular:** el cuadro de texto del chat tiene dos líneas (y crece hasta cinco), en el celular Enter hace un salto de línea y se envía con el botón, y al abrir un chat se esconde el encabezado de la página para ganar espacio.

## 3.7.0 · 2026-10-28
- **Credenciales de Google solo de Diwilo:** una sola app de Google para todos los negocios; solo Diwilo las sube (pestaña Google) y cada negocio únicamente vincula sus cuentas. La vuelta de Google es una URL pública central (`https://diwilo.com/google/callback`, la misma para todos: hay que agregarla al cliente OAuth). Si se cambia de cliente, todos los negocios deben volver a vincular.
- **Bandeja de correo desde Google:** al crearla se elige la dirección entre las de las cuentas vinculadas (la cuenta y sus alias «Enviar como»); la bandeja queda asociada a esa cuenta, que envía y lee sus correos. La tarjeta dice si usa Gmail o Cloudflare.
- **Administrador con el equipo:** la pestaña lista a las personas del equipo con acceso (la app las entrega) para activar a cada una por WhatsApp con su número y PIN, y aparte otros números autorizados.
- **«+ Nuevo» en Chats** (reemplaza la pestaña «Enviar mensajes»): abre un modal con los contactos guardados para escribirles por WhatsApp (plantilla de Meta) o correo; muestra en qué canales tiene chat cada contacto.
- **Guardar o añadir a un contacto:** el contacto del chat se guarda como nuevo o se **añade a uno guardado** (p. ej. el chat de Instagram de alguien que ya tiene WhatsApp): se enlazan, se completa lo que falta y cada chat muestra los otros de la misma persona. Quien escribe por WhatsApp (nombre de perfil + teléfono) o correo (nombre + correo) se guarda solo en Marketing (se apaga por bandeja).
- «Vimos la solicitud que presentaste» solo se dice si el contacto ya existía antes del chat; un nombre más completo («Ana» → «Ana Pérez») actualiza el contacto.
- Corrección de pruebas: desde la 3.5.0 el archivo de pruebas de Mensajes tenía una variable repetida y no se ejecutaba; ya corre completo.
- Migración `0036_google_plataforma.sql`.

## 3.6.0 · 2026-10-28
- **El agente cancela y cambia citas:** si la persona pide cancelar su cita, el agente le pide confirmar y la cancela en Google Calendar (Google le avisa por correo); si pide cambiarla, le ofrece horarios libres y la mueve (mismo enlace de Meet). Antes solo decía que un asesor la contactaría. En el chat aparece una barra con la cita y el botón **Cancelar cita**.
- **Modo administrador por WhatsApp (pestaña «Administrador»):** números autorizados que, al escribir a tu WhatsApp del negocio, no son clientes: hablan con el asistente del negocio, que consulta y hace cosas con las herramientas de los módulos activos y manda resúmenes. Lo que cambia datos o escribe a clientes se propone y solo se ejecuta cuando responden «sí». PIN opcional (sesión de 12 horas, 5 fallos bloquean 30 min), comandos «ayuda» y «salir». Su chat se marca «Admin» y ningún agente le contesta.
- Herramientas nuevas para el asistente y el MCP: `whatsapp.resumen` (últimas 24 h), `whatsapp.enviar_mensaje`, `whatsapp.marcar_atendido`, `whatsapp.cancelar_cita`.
- Migración `0035_admin_whatsapp.sql`.

## 3.5.0 · 2026-10-27
- **Pantalla más clara:** la cabecera del chat va en dos filas (nombre y datos arriba; botones abajo), con textos que no se parten y botones solo con ícono cuando el espacio es poco.
- **Pestaña Plantillas:** (1) las plantillas de Meta con su estado (aprobada, pendiente, rechazada) y motivo, que se actualizan solas cada minuto y con «Recargar»; (2) «Mis plantillas», respuestas propias para cualquier canal (WhatsApp, Instagram, Messenger, correo, web) con {nombre} y {empresa}, que se insertan desde el botón junto al cuadro de texto del chat.
- Las plantillas de Meta se leen de la **cuenta de mensajería** (nuevo campo en la bandeja de WhatsApp); `hello_world` se marca como plantilla de ejemplo de Meta que solo se puede enviar desde números de prueba.
- **Enviar mensajes** (antes «Enviar plantillas»): a contactos de Marketing por **WhatsApp** (plantilla de Meta) o por **correo** (asunto y mensaje nuevos, con tus plantillas y {nombre}/{empresa}; sale por Gmail o Cloudflare y cada persona queda como chat). Instagram y Messenger no permiten iniciar conversaciones.
- Migración `0034_respuestas_plantillas.sql`.

## 3.4.1 · 2026-10-27
- **El agente sabe dónde conversa:** su instrucción ahora incluye «Dónde estás conversando»: el canal y la cuenta (WhatsApp con su número, Instagram, Messenger, el chat de la página web o un correo con su asunto), cómo hablar en cada uno (mensajes cortos en chats, formato de correo con saludo y firma), qué sabe y qué no de la persona (en WhatsApp ya tiene su número; en Instagram no), desde dónde escribe un visitante web (país, dispositivo y página), los otros canales del negocio para no inventar, la fecha y hora de Colombia y si es el primer mensaje o la conversación ya está avanzada.

## 3.4.0 · 2026-10-27
- **La IA lee el chat cuando está apagada:** en la cabecera de cada chat, **Sugerir** (la IA lee la conversación y deja una respuesta en el cuadro de texto para que la revises y envíes; no se envía ni se guarda nada) y **Responder con IA** (responde ya al último mensaje por el mismo canal, aunque la IA del chat esté apagada o sin agente; la IA del chat sigue como estaba). Usan el agente del chat o, si no tiene, el de la bandeja.

## 3.3.2 · 2026-10-27
- **Corrección:** volver a subir las credenciales de Google borraba todas las cuentas conectadas. Ahora, si el cliente (client_id) es el mismo, las cuentas se conservan; solo si es otro cliente hay que reconectarlas, y el panel avisa antes de reemplazar.

## 3.3.1 · 2026-10-27
- Si el permiso de una cuenta de Google venció o se revocó (en apps de Google en modo «Prueba» pasa a los 7 días), el mensaje dice que hay que volver a conectarla en vez de un error técnico.

## 3.3.0 · 2026-10-27
- **Varias cuentas de Google:** se pueden conectar todas las que se necesiten (con el mismo cliente OAuth) y asignar cuál envía y lee el correo y cuál agenda las citas con Meet (p. ej. diwilo.tech@gmail.com para el correo y hola@diwilo.com para las citas). Al conectar se puede indicar el correo de la cuenta; cada cuenta se puede quitar. La cuenta que ya estaba conectada pasa a la lista y sigue haciendo las dos cosas.
- **Correo de prueba:** en Google → Probar se escribe un correo de destino y se envía por Gmail; dice desde qué dirección salió (la de la bandeja si es un alias «Enviar como» verificado).
- Migración `0033_google_cuentas.sql`.

## 3.2.0 · 2026-10-27
- **Copia a otra dirección** (p. ej. hola@): se agrega como Cc a cada respuesta de correo por Gmail y como invitada a cada cita de Meet. Las copias que vuelven a la bandeja no crean un chat nuevo.
- **Con qué se envían los correos:** Gmail (desde la cuenta conectada, con Reply-To a la bandeja) o Cloudflare Email Sending (desde la dirección de la bandeja, con su propia firma de dominio).

## 3.1.1 · 2026-10-27
- Google → Probar: el paso «Calendario» usaba un permiso que no se pide; ahora comprueba que se pueden leer y crear eventos.

## 3.1.0 · 2026-10-27
- **Google (pestaña «Google»):** el equipo sube el JSON de credenciales del cliente OAuth de Google Cloud (el secreto se guarda cifrado y nunca se devuelve), conecta su cuenta y el módulo guarda el token permanente cifrado. Botones para probar, desconectar y ver la URL de redirección (`/admin/api/google/callback`). Por ahora solo en Diwilo.
- **Gmail:** con Google conectado, las respuestas del canal de correo salen **por Gmail** (quedan en «Enviados» y en el mismo hilo; desde la dirección de la bandeja si es un alias «Enviar como», o desde la cuenta conectada con Reply-To a la bandeja) y los correos nuevos de Gmail dirigidos a cada bandeja entran como chats (al abrir Mensajes, sin repetir los que ya entraron por Email Routing). Sin Google, se envía por Cloudflare Email Sending.
- **Calendar con Meet:** horario de atención configurable (días, horas, duración, descanso, aviso mínimo). Un agente con «Puede agendar citas» ve los horarios libres de tu Calendar, los ofrece, y al elegir uno crea la cita con enlace de Meet, invita a la persona, lo anota en su contacto de Marketing y se lo confirma en el chat.
- Los correos de Gmail se leen al abrir Mensajes (máximo cada 90 s) y en la tarea diaria: la cuenta gratis de Cloudflare ya usa sus 5 tareas programadas.
- Migración `0032_google.sql`.

## 3.0.0 · 2026-10-27
- **Canal de correo:** una dirección de tu dominio (hola@…) como bandeja. Cloudflare Email Routing entrega cada correo al Worker (`email()`); cada remitente es un chat, con su asunto, sin la cita de lo anterior, y se responde desde Mensajes en el mismo hilo (Re:, In-Reply-To) por Cloudflare Email Sending. Siempre se reenvía una copia a la dirección «reenviar a» (o al respaldo) para que ningún correo se pierda; los avisos automáticos, listas y rebotes se reenvían y no se guardan.
- La IA queda **apagada** en los chats nuevos de correo (se enciende por chat con el interruptor).
- También acepta correos por webhook (`POST /wa/<código>?token=…` con `{ de, mensaje, asunto, nombre, id }`) para Postmark, n8n, etc.
- Dependencia nueva: `postal-mime`. Binding nuevo: `send_email` (EMAIL). Migración `0031_correo.sql`.

## 2.6.0 · 2026-10-27
- **Saludo para quien ya presentó una solicitud:** si el teléfono del chat nuevo ya está en Marketing, el primer mensaje le dice «vimos la solicitud que presentaste» (con lo que pidió, de sus notas), le agradece y le pregunta si quiere seguir con eso o tiene otra consulta; a quien ya es cliente le dice que da gusto saludarlo de nuevo. Cada agente puede cambiar el texto ({nombre}, {solicitud}, {empresa}) o apagarlo. Si solo saludó, ese es el mensaje; si ya preguntó algo, va seguido de la respuesta.
- **Formularios mejorados:** el formulario de datos del contacto del chat ahora pide nombre, teléfono con **indicativo de país** (lista con bandera: +57 Colombia, +1 Estados Unidos, +52 México…), correo, negocio, si escribe como persona o negocio, ciudad y si ya es cliente; lo que guarda el equipo reemplaza lo que había. El teléfono de la bandeja de WhatsApp también usa el selector de indicativo.
- **Teléfonos con indicativo:** se guardan en Marketing como «+57…», «+1…»; un celular colombiano de 10 dígitos sin indicativo recibe +57. El agente pide el teléfono con indicativo cuando el canal no lo trae (Instagram, Messenger, web).
- Migración `0030_bienvenida_conocido.sql`.

## 2.5.1 · 2026-10-27
- **El agente ve el contacto de Marketing:** si el teléfono del chat ya está en Marketing, el chat se enlaza en cada mensaje (no solo el primero), muestra el nombre del contacto (no el del perfil de WhatsApp) y la bienvenida lo saluda por ese nombre. El agente recibe sus datos (nombre, correo, teléfono, empresa, etapa y notas), lo trata por su nombre, retoma lo que ya pidió y **solo pide lo que falta**; si ya está completo no le pide nada y, si pide un asesor, confirma que lo contactarán a su correo o teléfono registrado.

## 2.5.0 · 2026-10-27
- **Contactos que ya existían:** si el teléfono ya está en Marketing, lo que la persona dice en el chat completa y corrige el contacto en vez de dejarlo igual: el nombre que da reemplaza al guardado (el anterior pasa a «empresa» si está vacía y queda en las notas), el correo distinto se anota y, si dice que ya es cliente, pasa a «cliente». El chat muestra el nombre que dio. Antes un contacto enlazado por teléfono nunca se identificaba.
- **Mensaje de bienvenida** por agente: se envía cuando alguien inicia el chat ({nombre} se cambia por su nombre). Si solo saluda, es la respuesta (sin gastar IA); si ya preguntó algo, va seguido de la respuesta. Una sola vez por chat.
- **Insistir:** el agente vuelve a pedir nombre y contacto con amabilidad (hasta 2 veces) si la persona no los da; si no quiere o pide un asesor, lo respeta y avisa en rojo.
- Nuevo dato que puede pedir: si ya es cliente o es nuevo (define la etapa en Marketing).
- Migración `0029_bienvenida_insistir.sql`.

## 2.4.1 · 2026-10-27
- En IA, el chat del sitio de Diwilo ya no edita sus instrucciones: las maneja el agente «Asistente del sitio» de Mensajes.

## 2.4.0 · 2026-10-27
- **Aviso en rojo:** si el agente no supo responder o el cliente pide un asesor, el chat se marca en rojo en la lista («No supo responder» / «Pidió asesor») y con un aviso en la cabecera, con el botón «Ya lo atendí». Se quita solo cuando una persona responde. Cada agente puede apagar este aviso. El agente avisa con una marca interna que no se le muestra al cliente; además se detectan frases como «quiero hablar con un asesor».
- **Chat de la web con agente:** nuevo RPC `mensajesResponder(app, negocio, datos)`: un chat web (el sitio de Diwilo) le pasa el mensaje al agente de su bandeja y recibe la respuesta, con un `contexto` opcional que se suma a las instrucciones.
- Migración `0028_atencion_asesor.sql`.

## 2.3.2 · 2026-10-27
- Los formularios de Mensajes (agente, bandeja, contacto, plantillas) ahora hacen scroll cuando no caben en la pantalla.

## 2.3.1 · 2026-10-27
- Instagram y Messenger: el nombre de quien escribe («Nombre (@usuario)») se pide a Meta con el token de la página, al llegar el mensaje y al abrir un chat que no lo tenga. Si Meta no lo entrega, se reintenta cada 10 minutos.

## 2.3.0 · 2026-10-27
- **Un agente puede servir en varias bandejas:** al crear o editar un agente se marcan las bandejas (WhatsApp, Instagram, Messenger, web…) donde puede usarse; sin marcar ninguna, sirve en todas. Los chats solo ofrecen los agentes de su bandeja.
- Migración `0027_agente_varias_bandejas.sql` (los agentes existentes conservan su bandeja). La herramienta de IA `crear_agente` recibe `bandejas` (lista de ids) en vez de `bandeja_id`.

## 2.2.2 · 2026-10-27
- Instagram y Messenger: el envío busca solo el token de la PÁGINA vinculada (GET /me/accounts) cuando la clave guardada es la de un usuario del sistema, y envía por `/{página}/messages`; si la clave ya es la de la página, se usa tal cual. El verificador indica si encontró la página.

## 2.2.1 · 2026-10-27
- Instagram y Messenger: si el evento llega con otro ID pero el negocio tiene una sola bandeja de ese canal, se enruta a ella; Instagram también con el formato nuevo (`entry.changes`); el envío usa `/me/messages` (token de la página); el verificador muestra de quién es el token; el webhook deja registro de lo que recibe y de lo que no pudo enrutar.

## 2.2.0 · 2026-10-27
- **De dónde escribe cada persona:** en los chats web, país y dispositivo (ej. «CO · escritorio», «US · móvil») y la página; en WhatsApp, el país por el indicativo del teléfono (+57 → CO). Instagram y Messenger no entregan ubicación y quedan sin ella. El webhook acepta `pais`, `dispositivo` (o `ua`) y `pagina`.
- **Pestaña «Todos los mensajes»:** cada mensaje de todos los canales, con búsqueda y filtros por canal y bandeja; al tocar uno se abre su chat. El filtro «Todos» de Chats ahora siempre aparece.
- **Los chats de IA pasan a Mensajes:** las conversaciones de los chats de clientes del módulo IA (y las ya guardadas) se ven y se atienden en Mensajes, en una bandeja web «Chat: <nombre>» por chat. En IA queda solo su configuración, con un enlace a Mensajes (si el negocio no tiene Mensajes, todo sigue como antes).
- **Chat del sitio de diwilo.com:** cada mensaje se registra en Mensajes (bandeja «Chat del sitio»); el chat sigue respondiendo como siempre. Nuevo RPC `mensajesRegistrar(app, negocio, datos)`.
- Migración `0026_mensajes_origen.sql` (país, dispositivo y página por chat; pasa los chats de IA existentes de los negocios con Mensajes).

## 2.1.0 · 2026-10-27
- **El agente se elige por chat:** botón con el nombre del agente en cada chat (en la lista, bajo la hora, y en la cabecera). Se quita el «agente activo» por bandeja de la pestaña Agentes; los chats nuevos empiezan con el primer agente de su bandeja y se puede elegir «Sin agente». Un agente puede servir en una bandeja o en todas (`bandeja_id` 0).
- **Datos que pide el agente:** al crear el agente se marca qué pide además del nombre (correo, teléfono, negocio, persona o negocio, ciudad, qué necesita) y hasta 5 preguntas propias. Se guardan en Marketing (empresa y notas), sin duplicar por teléfono.
- **Canal «Web / Webhook»:** para el chat de tu web, n8n u otro sistema. Se crean las bandejas que se necesiten, cada una con su nombre, URL y token; `POST /wa/<código>?token=…` con `{ contacto, mensaje, nombre?, rol?, id?, responder? }`. Con `responder: true` el agente contesta en la misma llamada; con `rol: "assistant"` se guarda lo que contestó tu propio agente. URL de salida opcional para recibir las respuestas del equipo.
- **Filtros en Chats:** por canal (WhatsApp, Instagram, Messenger, Web) y por bandeja con su nombre.
- Migración `0025_agente_por_chat.sql`. La herramienta de IA `activar_agente` pasa a `asignar_agente_al_chat`.

## 2.0.0 · 2026-10-27
- **El módulo pasa a llamarse «Mensajes»** (conserva el id `whatsapp` y las activaciones): ahora es multicanal, con bandejas de **WhatsApp, Instagram y Messenger**. Los tres usan la misma URL de webhook y token; cada evento se enruta por el ID del número / página / cuenta de Instagram.
- **Chats como WhatsApp Web:** lista de chats a la izquierda (con canal, sin leer y filtro) y la conversación a la derecha; se actualiza sola. En celular se abre uno a la vez.
- **Interruptor de IA por chat**: apaga o enciende al agente en un chat concreto. Cuando una persona responde, la IA se apaga en ese chat.
- **Contactos en Marketing:** el agente pide y guarda los datos de quien quiere compra (nombre, correo, teléfono, interés) como contacto de Marketing, sin duplicar por teléfono; el equipo también puede guardarlos o editarlos desde el chat. Si el negocio no tiene Marketing, el chat funciona igual.
- **Plantillas de WhatsApp:** se envían desde un chat o a varios contactos de Marketing a la vez (hasta 50), con variables y `{nombre}`.
- Nuevas herramientas de IA: cambiar la IA de un chat; las de lectura ahora son por chat.
- Migración `0024_mensajes_canales.sql` (canal en las bandejas, tabla de chats; reparte los chats ya existentes).
- Nota: Instagram y Messenger solo atienden clientes reales cuando Meta aprueba los permisos de la app (`instagram_manage_messages`, `pages_messaging`); antes funcionan con cuentas de prueba.

## 1.1.1 · 2026-10-27
- El verificador ya no usa «hello_world» (Meta solo la deja en números de prueba): fuera de las 24 h manda una plantilla aprobada de la cuenta sin variables; si no hay, explica cómo probar con texto.

## 1.1.0 · 2026-10-27
- El verificador explica cómo corregir el ID de la cuenta equivocado y la falta de acceso del usuario del sistema.
- **Probar conexión** (como el verificador de Chatwoot): comprueba la clave API, el ID del número, que el teléfono coincida y que la cuenta sea dueña del número; con un número de destino manda un mensaje de prueba (plantilla hello_world) y muestra el error exacto de Meta si falla.

## 1.0.0 · 2026-10-27
- Módulo nuevo: bandejas de entrada de WhatsApp (Cloud API de Meta) con nombre, teléfono +57, id del número, id de la cuenta de negocio y clave API (cifrada).
- URL de webhook (`/wa/<slug>` en el dominio de la app) y token de verificación por bandeja; si se guarda el secreto de la app, se valida la firma del webhook.
- Agentes de IA por bandeja, con interruptor activar/desactivar (solo uno responde por bandeja).
- Conversaciones por contacto y respuesta manual del equipo.
- Migración `0023_whatsapp.sql`. La app debe reenviar `/wa/*` al RPC `whatsapp()` (ver README).
