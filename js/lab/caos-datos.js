/* ==========================================================================
   lab/caos-datos.js — zona 03 «Del caos a tu herramienta» (desde backup-antes-caos): los textos.
   Por negocio: cómo trabaja hoy (seis papeles y pantallas sueltas) y la herramienta que lo junta (cuatro módulos).
   Cada papel va a un módulo: CARTAS[i] → MODULO_DE[i]. Todo son datos de ejemplo de la interfaz (el panel lo dice).
   ========================================================================== */

// the six loose things, in this order on every business; where each one ends up in the tool
export const CARTAS = ['chat', 'correo', 'hoja', 'nota', 'libreta', 'llamadas'];
export const MODULO_DE = [0, 0, 1, 1, 2, 3];

export const NEGOCIOS = {
  restaurante: {
    nombre: 'Restaurante',
    antes: 'Así lleva hoy un restaurante sus reservas: por WhatsApp, por correo, en un Excel y en notas pegadas en la barra.',
    despues: 'Lo mismo, en una herramienta hecha para él: las reservas entran solas, los clientes y sus alergias están en una base de datos y los recordatorios salen sin que nadie los mande.',
    chat: { t: 'WhatsApp', sub: '3 sin leer', msgs: [['Marta', '¿Tenéis mesa para 4 el sábado a las 21:00?', '19:42'], ['Javi', 'Somos 6, ¿hay sitio en terraza?', '19:51'], ['+34 655…', 'Hola, ¿para hoy a las 14, dos personas?', '20:03']] },
    correo: { t: 'Correo', items: [['Laura P.', 'Re: Re: Re: Cena de empresa, 18 personas', 'ayer', true], ['Pablo', 'Cambio de hora de la reserva', '10:12', true], ['Web', 'Nueva solicitud sin confirmar', '09:30', false]] },
    hoja: { t: 'reservas_FINAL_v3.xlsx', cols: ['Fecha', 'Nombre', 'Pers.', 'Teléfono', '¿Conf.?'],
      rows: [['sáb 14', 'García', '4', '612 48…', 'sí'], ['sáb 14', 'Marta', '4', '¿?', '¿?'], ['dom 15', 'Empresa L.', '18', '—', 'pdte.'], ['dom 15', '', '2', '655 10…', ''], ['lun 16', 'Ruiz', '3', '', 'sí']], rojo: ['1:3', '1:4', '2:4', '3:1'] },
    nota: { lineas: ['Marta: alergia', 'a frutos secos.', '¡Avisar a cocina!'] },
    libreta: { t: 'Sábado', lineas: [['21:00', 'García · 4', 0], ['21:30', '¿Javi? · 6 terraza', 0], ['22:00', 'Pérez · 2', 1], ['', 'llamar a Laura', 0]] },
    llamadas: { t: 'Llamadas perdidas', items: [['612 34 …', 3, '20:14'], ['Número oculto', 1, '20:20']] },
    conecta: ['WhatsApp', 'Google Calendar', 'Correo'],
    modulos: [
      { n: 'Reservas', cifra: 21, unidad: 'hoy', filas: [['21:00', 'García · 4', 'confirmada'], ['21:30', 'Javi · 6', 'terraza'], ['22:00', 'Marta · 4', 'confirmada']],
        linea: 'Entran por WhatsApp, correo y la web, y se confirman solas.', mas: ['Lucía · 2', 'Ortega · 5', 'Sanz · 3', 'Iris · 2'], hora: 22 },
      { n: 'Clientes', cifra: '1.248', unidad: 'fichas', filas: [['Marta', 'alergia: frutos secos'], ['García', 'mesa 12, habitual'], ['Laura P.', 'cenas de empresa']],
        linea: 'Lo del Excel y las notas, en una base de datos.' },
      { n: 'Sala de hoy', cifra: '86 %', unidad: 'ocupada', filas: [['Terraza', '6 de 8 mesas'], ['Interior', '12 de 14'], ['Barra', 'libre']],
        linea: 'La libreta, ahora a la vista de todo el equipo.' },
      { n: 'Avisos', cifra: 21, unidad: 'recordatorios hoy', filas: [['24 h antes', 'por WhatsApp'], ['Al día siguiente', 'pide una reseña']],
        linea: 'Las llamadas de confirmar, hechas sin llamar.' }] },

  barberia: {
    nombre: 'Barbería',
    antes: 'Así organiza hoy una barbería sus citas: mensajes a cualquier hora, una agenda de papel y huecos que nadie llena.',
    despues: 'Lo mismo, en una herramienta hecha para ella: los clientes eligen hueco solos, les llega un recordatorio y la agenda se llena sin coger el móvil.',
    chat: { t: 'WhatsApp', sub: '4 sin leer', msgs: [['Adri', '¿Tienes hueco mañana para corte y barba?', '22:48'], ['Sergio', 'Llego 10 min tarde, ¿vale?', '09:52'], ['Iván', '¿El sábado por la mañana?', '11:05']] },
    correo: { t: 'Mensajes directos', items: [['@dani.cuts', '¿Cuánto cuesta un degradado?', 'ayer', true], ['@marcos_r', '¿Abrís el lunes?', '10:20', true], ['@lu.peluquería', 'Colaboración', 'lun', false]] },
    hoja: { t: 'clientes.xlsx', cols: ['Nombre', 'Teléfono', 'Último corte', 'Notas'],
      rows: [['Sergio', '611 20…', '12 mar', 'degradado 1'], ['Adri', '', '¿?', 'barba'], ['Iván', '622 31…', 'feb', ''], ['Marcos', '¿?', '', 'no vino'], ['Pablo', '633 90…', '3 mar', 'tijera']], rojo: ['1:1', '1:2', '3:1', '3:3'] },
    nota: { lineas: ['Pedir cuchillas', 'y aceite de barba.', '¡Antes del viernes!'] },
    libreta: { t: 'Jueves', lineas: [['10:00', 'Sergio · corte', 0], ['10:30', '¿Adri? · barba', 0], ['11:00', 'Iván · no vino', 1], ['', '¿hueco a las 12?', 0]] },
    llamadas: { t: 'Llamadas perdidas', items: [['Número oculto', 2, '12:40'], ['Pablo', 1, '13:15']] },
    conecta: ['WhatsApp', 'Google Calendar', 'Instagram'],
    modulos: [
      { n: 'Citas', cifra: 14, unidad: 'hoy', filas: [['10:00', 'Sergio · corte', 'confirmada'], ['10:30', 'Adri · barba', 'confirmada'], ['12:00', 'Pablo · tijera', 'online']],
        linea: 'El cliente elige hueco desde el móvil, a cualquier hora.', mas: ['Hugo · corte', 'Leo · barba', 'Dani · degradado', 'Raúl · corte'], hora: 12 },
      { n: 'Clientes', cifra: 362, unidad: 'fichas', filas: [['Sergio', 'degradado del 1'], ['Adri', 'corte y barba'], ['Iván', 'cada 3 semanas']],
        linea: 'Quién viene, qué se hace y cada cuánto.' },
      { n: 'Agenda', cifra: 3, unidad: 'huecos libres', filas: [['Javi', '6 citas'], ['Toni', '5 citas'], ['Sábado', 'casi lleno']],
        linea: 'Los huecos libres, a la vista y reservables.' },
      { n: 'Recordatorios', cifra: 14, unidad: 'enviados hoy', filas: [['El día antes', 'por WhatsApp'], ['Hueco libre', 'aviso a la lista']],
        linea: 'El aviso que antes no daba tiempo a mandar.' }] },

  tienda: {
    nombre: 'Tienda',
    antes: 'Así lleva hoy una tienda sus pedidos: preguntas por WhatsApp, pedidos por correo, el stock en un Excel y notas para reponer.',
    despues: 'Lo mismo, en una herramienta hecha para ella: los pedidos entran en un solo sitio, el stock se descuenta solo y cada cliente sabe dónde va su paquete.',
    chat: { t: 'WhatsApp', sub: '3 sin leer', msgs: [['Ana', '¿Lo tenéis en talla M?', '18:20'], ['Rubén', '¿Cuándo llega mi pedido?', '18:41'], ['Carmen', '¿Hacéis envíos a Valencia?', '19:02']] },
    correo: { t: 'Correo', items: [['Pedido 1043', 'Nuevo pedido · 2 artículos', '10:02', true], ['Pedido 1042', '¿Se puede cambiar la dirección?', '09:15', true], ['Proveedor', 'Albarán de marzo', 'ayer', false]] },
    hoja: { t: 'stock_marzo.xlsx', cols: ['Ref.', 'Producto', 'Talla', 'Uds.', 'Dónde'],
      rows: [['C-102', 'Camiseta negra', 'M', '0', 'almacén'], ['C-102', 'Camiseta negra', 'L', '¿?', ''], ['S-220', 'Sudadera', 'S', '4', 'tienda'], ['P-031', 'Pantalón', '40', '-1', '¿?'], ['G-007', 'Gorra', '—', '12', 'tienda']], rojo: ['0:3', '1:3', '3:3', '3:4'] },
    nota: { lineas: ['Reponer camiseta', 'negra M y L.', '(¿quedan?)'] },
    libreta: { t: 'Envíos', lineas: [['1039', 'enviado', 0], ['1040', '¿enviado?', 0], ['1041', 'pendiente', 1], ['', 'llamar a Rubén', 0]] },
    llamadas: { t: 'Llamadas perdidas', items: [['Rubén', 2, '17:30'], ['Transporte', 1, '18:05']] },
    conecta: ['Tienda online', 'WhatsApp', 'Transportista'],
    modulos: [
      { n: 'Pedidos', cifra: 12, unidad: 'hoy', filas: [['1043', 'Ana · 2 artículos', 'pagado'], ['1042', 'Rubén · 1', 'preparando'], ['1041', 'Carmen · 3', 'enviado']],
        linea: 'Web, WhatsApp y correo, en una sola lista.', mas: ['Elena · 1', 'Tomás · 2', 'Noa · 4', 'Gil · 1'], hora: 1044 },
      { n: 'Stock', cifra: 438, unidad: 'referencias', filas: [['Camiseta negra M', 'reponer'], ['Sudadera S', '4 uds.'], ['Gorra', '12 uds.']],
        linea: 'Se descuenta solo con cada venta y avisa al quedar poco.' },
      { n: 'Envíos', cifra: 9, unidad: 'en camino', filas: [['1041', 'llega mañana'], ['1040', 'en reparto'], ['1039', 'entregado']],
        linea: 'Cada pedido con su seguimiento, sin libreta.' },
      { n: 'Avisos', cifra: 12, unidad: 'clientes avisados', filas: [['Pedido enviado', 'por correo'], ['Ya hay talla', 'por WhatsApp']],
        linea: 'Las preguntas de «¿dónde está?», contestadas antes.' }] },

  agencia: {
    nombre: 'Agencia',
    antes: 'Así lleva hoy una agencia sus proyectos: cambios por correo, horas en un Excel, el cliente por WhatsApp y facturas que se olvidan.',
    despues: 'Lo mismo, en una herramienta hecha para ella: cada proyecto con sus cambios y sus horas, el cliente ve el avance en su portal y las facturas salen a tiempo.',
    chat: { t: 'WhatsApp', sub: '5 sin leer', msgs: [['Lumen', '¿Podemos ver la v3 hoy?', '16:10'], ['Norte', 'El logo, un poco más grande', '16:44'], ['Bea (diseño)', '¿Cuál es la versión buena?', '17:02']] },
    correo: { t: 'Correo', items: [['Lumen', 'Re: Re: Cambios v7 FINAL (2)', 'ayer', true], ['Norte', 'Feedback de la presentación', '11:20', true], ['Gestoría', 'Facturas pendientes', '09:00', false]] },
    hoja: { t: 'horas_T1.xlsx', cols: ['Proyecto', 'Persona', 'Horas', '¿Fact.?'],
      rows: [['Lumen web', 'Bea', '42', 'no'], ['Lumen web', 'Óscar', '¿?', ''], ['Norte marca', 'Bea', '18', 'sí'], ['Norte marca', '', '7', '¿?'], ['Interno', 'Todos', '12', '—']], rojo: ['0:3', '1:2', '3:1', '3:3'] },
    nota: { lineas: ['Facturar a Lumen', 'el hito 2.', '¿Enviado?'] },
    libreta: { t: 'Semana', lineas: [['lun', 'entrega Norte', 0], ['mié', 'revisión Lumen', 1], ['vie', '¿presentación?', 0], ['', 'pedir los textos', 0]] },
    llamadas: { t: 'Llamadas perdidas', items: [['Lumen', 2, '15:30'], ['Norte', 1, '16:05']] },
    conecta: ['Correo', 'Google Drive', 'Facturación'],
    modulos: [
      { n: 'Proyectos', cifra: 7, unidad: 'activos', filas: [['Lumen web', 'v3 en revisión', 'cliente'], ['Norte marca', 'entrega lunes', 'a tiempo'], ['Interno', 'web nueva', 'en curso']],
        linea: 'Cada cambio pedido, con su versión y su estado.', mas: ['Lumen · cambio 8', 'Norte · cambio 3', 'Lumen · cambio 9', 'Norte · cambio 4'], hora: 9 },
      { n: 'Horas', cifra: '312 h', unidad: 'este trimestre', filas: [['Lumen web', '42 h'], ['Norte marca', '25 h'], ['Interno', '12 h']],
        linea: 'Se apuntan al trabajar, no al final del mes.' },
      { n: 'Portal del cliente', cifra: 3, unidad: 'versiones para revisar', filas: [['Lumen', 'v3 · comentarios'], ['Norte', 'presentación']],
        linea: 'El cliente ve el avance y comenta en un solo sitio.' },
      { n: 'Facturas', cifra: 2, unidad: 'listas para enviar', filas: [['Lumen', 'hito 2'], ['Norte', 'anticipo']],
        linea: 'Salen solas al cerrar cada hito.' }] },
};
export const ORDEN = ['restaurante', 'barberia', 'tienda', 'agencia'];
