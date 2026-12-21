/* Zona 03 · Desarrollo y software: las pantallas SON la explicación.
   · Cinco puestos en la mesa, de izquierda a derecha: 01 Interfaz, 02 Código, el portátil (el resultado: todo junto),
     03 Datos y 04 Seguridad. Cada pantalla enseña su parte en vivo, con contenido real.
   · Sin cards flotando: al pasar el ratón, la pantalla se enciende y aparece solo su etiqueta (fondo oscuro sólido).
     En pantallas táctiles (sin ratón) se ven las cinco etiquetas, pequeñas.
   · Al tocar un puesto, la sala acerca la cámara hasta que el monitor llena la vista (sala.js: software.puesto(i, aspecto))
     y la pantalla se convierte en la explicación: el texto a la izquierda, dibujado en la propia pantalla con la letra
     de la web, y a la derecha la demostración, que empieza de cero:
       Interfaz: la app se construye, del boceto a la pantalla terminada · Código: el código se escribe ·
       Datos: la consulta se escribe y la tabla se rellena · Seguridad: el candado se cierra y se activan las protecciones ·
       El resultado: la app terminada, funcionando.
     En vertical (móvil) la pantalla no da para el texto: la pantalla enseña la demostración y el texto va en una hoja
     oscura abajo (.puesto-info).
   · Esc, la rueda, un clic fuera o la barra de zonas vuelven a los cinco; ← → pasan al puesto de al lado (sala.js).
   · EL FLUJO (desde backup-antes-flujo-software): cada reserva nueva de 01 Interfaz viaja por la mesa en un punto naranja
     y cada pantalla enseña su paso al recibirla (cartela grande de lejos; de cerca, en su propia demo): Código (la petición
     en el terminal), El resultado (la fila nueva), Datos (la franja suma uno) y Seguridad (la línea del registro).
   · prueba: una línea opcional por puesto con un proyecto o una cifra REAL ("En producción: …"). Vacía = no se dibuja.
   Datos de ejemplo (reservas de un restaurante inventado); nada de clientes ni cifras reales.        */
// Where the 360° photo of the zone 03 stop has each screen: [Δ plan y (− = to the right), Δ height, width ×, height ×], measured
// against the photo at 1440 × 900 (screens edge to edge). The 3D monitors (sala.js) use the same table, so up close the screen
// still sits in its bezel. Without it every monitor looked doubled: the photo's own peeking out 15–27 px to the right and above.
import { createHolomesa } from './holomesa.js';   // desde backup-antes-holomesa: cristal, mesa de luz y haces (js/lab/holomesa.js)
export const AJUSTE_03 = { 10.9: [-.052, .034, .94, 1], 10.2: [-.047, .030, 1, 1.01], 8.6: [-.058, .021, 1.11, 1.02], 7.9: [-.079, .014, 1.16, 1.035], lap: [-.034, .023, 1, 1] };
export function createSoftware({ THREE, renderer, P, RoomEnvironment }) {
  const scene = new THREE.Scene();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(renderer), .04).texture; pm.dispose();
  scene.environmentIntensity = .7;
  scene.add(new THREE.HemisphereLight(0xfff3e6, 0x1a1512, .5));
  const ac = renderer.autoClear;
  const holo = createHolomesa({ THREE, renderer, P, scene });
  const OR = '#ff7a22', INK = '#f1efea', MONO = "500 {s}px 'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, Consolas, monospace";
  const mono = s => MONO.replace('{s}', s);
  const SANS = (w, px) => `${w} ${px}px 'Schibsted Lateral', 'Schibsted Grotesk', system-ui, sans-serif`;
  let emitir = () => {};   // a new booking leaves 01 Interfaz: the flow (below) carries it to the other screens
  const clamp01 = v => Math.max(0, Math.min(1, v)), ease = v => 1 - Math.pow(1 - clamp01(v), 3);

  /* ---------- real-looking content ---------- */
  const CODE_API = `import { z } from 'zod';
import { db } from '@/lib/db';
import { sendWhatsApp } from '@/lib/whatsapp';
import { rateLimit } from '@/lib/rate-limit';

const Reserva = z.object({
  nombre: z.string().min(2).max(80),
  telefono: z.string().regex(/^\\+?\\d{9,15}$/),
  personas: z.number().int().min(1).max(12),
  hora: z.string().datetime(),
  canal: z.enum(['web', 'whatsapp', 'telefono']),
});

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for') ?? 'anon';
  if (!(await rateLimit(ip, { max: 10, window: '1m' }))) {
    return Response.json({ error: 'Demasiadas peticiones' }, { status: 429 });
  }

  const datos = Reserva.safeParse(await req.json());
  if (!datos.success) {
    return Response.json({ error: datos.error.flatten() }, { status: 400 });
  }

  const mesa = await db.mesa.findFirst({
    where: {
      capacidad: { gte: datos.data.personas },
      reservas: { none: { hora: datos.data.hora } },
    },
    orderBy: { capacidad: 'asc' },
  });
  if (!mesa) return Response.json({ error: 'Completo' }, { status: 409 });

  const reserva = await db.reserva.create({
    data: { ...datos.data, mesaId: mesa.id, estado: 'confirmada' },
  });

  await sendWhatsApp(datos.data.telefono, {
    plantilla: 'confirmacion_reserva',
    variables: [datos.data.nombre, formatHora(reserva.hora), mesa.numero],
  });

  return Response.json(reserva, { status: 201 });
}

function formatHora(fecha: Date) {
  return new Intl.DateTimeFormat('es-ES', {
    weekday: 'long', hour: '2-digit', minute: '2-digit',
  }).format(fecha);
}`;
  const SQL = `-- Ocupación por franja, esta semana
SELECT date_trunc('hour', r.hora)        AS franja,
       count(*)                           AS reservas,
       sum(r.personas)                    AS comensales,
       round(avg(r.personas), 1)          AS media_mesa
FROM   reservas r
JOIN   mesas m ON m.id = r.mesa_id
WHERE  r.hora >= date_trunc('week', now())
  AND  r.estado = 'confirmada'
GROUP  BY 1
ORDER  BY 1;`;
  const SQL_ROWS = [['13:00', '14', '41', '2.9'], ['14:00', '22', '67', '3.0'], ['15:00', '9', '24', '2.7'], ['20:00', '11', '30', '2.7'],
    ['21:00', '26', '83', '3.2'], ['21:30', '19', '58', '3.1'], ['22:00', '17', '49', '2.9'], ['22:30', '8', '21', '2.6']];
  const KW = new Set('import from export async function const let return if await new await type interface default use client of in as true false null undefined'.split(' '));
  const SQLKW = new Set('SELECT FROM JOIN ON WHERE AND GROUP BY ORDER AS date_trunc count sum round avg now'.split(' '));
  function paintCode(g, x, y, line, size, sql) {
    // tiny tokenizer: strings, comments, keywords, numbers, punctuation
    const re = /(\/\/.*|--.*)|('[^']*'|`[^`]*`|"[^"]*")|(\b\d+(?:\.\d+)?\b)|([A-Za-z_@$][\w$]*)|(\s+)|([^\sA-Za-z_@$\d'"`]+)/g;
    let m, cx = x; g.font = mono(size);
    while ((m = re.exec(line))) {
      const t = m[0];
      g.fillStyle = m[1] ? '#6b7280' : m[2] ? '#e9c38a' : m[3] ? '#f3a46a' : m[4] ? ((sql ? SQLKW : KW).has(t) ? OR : /^[A-Z]/.test(t) ? '#e7e3da' : '#c9c4ba') : m[6] ? '#8d8a84' : '#c9c4ba';
      if (m[4] && line[re.lastIndex] === '(' && !(sql ? SQLKW : KW).has(t)) g.fillStyle = '#f1efea';
      g.fillText(t, cx, y); cx += g.measureText(t).width;
    }
  }
  const canvasTex = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, g: c.getContext('2d'), t }; };

  /* ---------- the screens. Each one: { c (its canvas), tex, step(dt), reset() } — reset() = the demo starts from zero ---------- */
  // 02 Código: VS Code-like editor; up close the code is written from the first line
  function editor(src, file, lang) {
    const T = canvasTex(1024, 562), lines = src.split('\n'); let shown = 20, scroll = 0, acc = 0; const reqs = [];
    const draw = () => {
      const g = T.g, W = 1024, H = 562, lh = 19, top = 52;
      g.fillStyle = '#14151a'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#0f1014'; g.fillRect(0, 0, W, 34); g.fillRect(0, H - 24, W, 24);
      g.fillStyle = '#1b1c22'; g.fillRect(0, 0, 230, 34); g.fillStyle = OR; g.fillRect(0, 32, 230, 2);
      g.font = mono(14); g.fillStyle = '#e7e3da'; g.fillText(file, 18, 22); g.fillStyle = '#6b6e76'; g.fillText('reservas — ' + lang, 260, 22);
      const first = Math.floor(scroll), off = (scroll - first) * lh;
      for (let i = 0; i < 26; i++) {
        const n = first + i; if (n >= shown) break; const y = top + i * lh - off + 14;
        g.font = mono(13); g.fillStyle = n === shown - 1 ? '#c9c4ba' : '#4a4d55'; g.textAlign = 'right'; g.fillText(String(n + 1), 54, y); g.textAlign = 'left';
        if (n === shown - 1) { g.fillStyle = 'rgba(255,122,34,.07)'; g.fillRect(64, y - 14, 840, lh); }
        let ln = lines[n] || ''; if (n === shown - 1) ln = ln.slice(0, Math.floor(acc * ln.length));
        paintCode(g, 72, y, ln, 14, lang === 'sql');
        if (n === shown - 1 && Math.floor(performance.now() / 500) % 2) { g.font = mono(14); g.fillStyle = OR; g.fillRect(72 + g.measureText(ln).width + 1, y - 13, 2, 17); }
      }
      g.fillStyle = '#18191f'; g.fillRect(920, 34, 104, H - 58);        // minimap
      for (let i = 0; i < lines.length; i++) { const L = lines[i].length; if (!L) continue; g.fillStyle = i < shown ? 'rgba(201,196,186,.35)' : 'rgba(201,196,186,.12)';
        g.fillRect(930 + (lines[i].search(/\S/) * 1.2), 40 + i * 6, Math.min(80, L * 1.1), 3); }
      g.fillStyle = 'rgba(255,122,34,.18)'; g.fillRect(920, 40 + scroll * 6, 104, 26 * 6);
      // the terminal: each booking that arrives is a request the server answers
      const ty = H - 24 - 112; g.fillStyle = '#0f1014'; g.fillRect(0, ty, 920, 112); g.fillStyle = 'rgba(241,239,234,.08)'; g.fillRect(0, ty, 920, 1);
      g.font = '700 11px ' + MONO.split('px ')[1]; g.fillStyle = '#8d8a84'; g.fillText('TERMINAL · servidor en marcha', 18, ty + 22);
      if (!reqs.length) { g.font = mono(13); g.fillStyle = '#4a4d55'; g.fillText('esperando reservas…', 18, ty + 50); }
      reqs.slice(-3).forEach((q, i, a) => { const y = ty + 50 + i * 22; if (i === a.length - 1 && q.t < 1.6) { g.fillStyle = `rgba(255,122,34,${.22 * (1 - q.t / 1.6)})`; g.fillRect(8, y - 15, 904, 21); }
        g.font = mono(13); g.fillStyle = '#7bd88f'; g.fillText('201', 18, y); g.fillStyle = INK; g.fillText('POST /api/reservas', 62, y); g.fillStyle = '#8d8a84'; g.fillText(`${q.ms} ms    ${q.r.h} · mesa ${q.r.m} · ${q.r.p} personas · confirmada`, 236, y); });
      g.font = mono(12); g.fillStyle = '#8d8a84'; g.fillText(`Ln ${shown}, Col ${Math.floor(acc * 40) + 1}   UTF-8   TypeScript`, 18, H - 8);
      g.fillStyle = OR; g.fillText('● main', W - 90, H - 8);
    };
    return { c: T.c, tex: T.t,
      reset() { shown = 1; scroll = 0; acc = 0; },
      recibir(r) { reqs.push({ r, t: 0, ms: 24 + Math.floor(Math.random() * 40) }); if (reqs.length > 3) reqs.shift(); },
      step(dt) { reqs.forEach(q => { q.t += dt; }); acc += dt * 2.2; if (acc >= 1) { acc = 0; shown++; if (shown > lines.length + 6) { shown = 1; scroll = 0; } }
        const target = Math.max(0, Math.min(shown, lines.length) - 18); scroll += (target - scroll) * Math.min(1, dt * 3); draw(); } };
  }
  // 03 Datos: the query is written, then the result fills row by row
  function sqlPanel() {
    const T = canvasTex(1024, 562), q = SQL.split('\n'), total = SQL.length; let hi = 0, acc = 0, escrito = 1, filas = SQL_ROWS.length, accF = 0, nuevo = null; const barra = SQL_ROWS.map(() => 1);
    const rows = SQL_ROWS.map(r => r.slice());   // this screen's copy: each booking that arrives adds to its slot
    const draw = () => { const g = T.g; g.fillStyle = '#121317'; g.fillRect(0, 0, 1024, 562);
      let quedan = Math.floor(escrito * total);
      q.forEach((l, i) => { if (quedan <= 0) return; const t = l.slice(0, quedan); quedan -= l.length + 1; paintCode(g, 22, 34 + i * 19, t, 14, true); });
      const y0 = 268, cols = [['franja', 22], ['reservas', 220], ['comensales', 420], ['media_mesa', 640]];
      if (escrito >= 1) {
        g.fillStyle = '#1b1c22'; g.fillRect(14, y0 - 22, 996, 30); g.font = '700 13px ' + MONO.split('px ')[1];
        cols.forEach(([c, x]) => { g.fillStyle = '#8d8a84'; g.fillText(c, x, y0); });
      }
      rows.slice(0, filas).forEach((r, i) => { const y = y0 + 30 + i * 27; if (filas === SQL_ROWS.length && i === hi) { g.fillStyle = nuevo && nuevo.i === i ? `rgba(255,122,34,${.12 + .22 * Math.max(0, 1 - nuevo.t / 2)})` : 'rgba(255,122,34,.12)'; g.fillRect(14, y - 18, 996, 26); }
        g.font = mono(14); r.forEach((v, j) => { g.fillStyle = j === 0 ? INK : filas === SQL_ROWS.length && i === hi ? OR : '#c9c4ba'; g.fillText(v, cols[j][1], y); });
        g.fillStyle = 'rgba(255,122,34,.55)'; g.fillRect(820, y - 12, +r[1] * 6 * ease(barra[i]), 10); });
      g.font = mono(12);
      if (escrito < 1) { g.fillStyle = '#8d8a84'; g.fillText('escribiendo la consulta…', 22, 548); }
      else if (filas < SQL_ROWS.length) { g.fillStyle = '#e9c38a'; g.fillText(`ejecutando… ${filas} de ${SQL_ROWS.length} filas`, 22, 548); }
      else if (nuevo && nuevo.t < 2.6) { g.fillStyle = OR; g.fillText(`INSERT INTO reservas · ${nuevo.r.h} · mesa ${nuevo.r.m} → la franja ${rows[nuevo.i][0]} suma una`, 22, 548); }
      else { g.fillStyle = '#7bd88f'; g.fillText('8 filas · 14 ms', 22, 548); } };
    return { c: T.c, tex: T.t,
      reset() { escrito = 0; filas = 0; accF = 0; barra.fill(0); },
      recibir(r) { const [hh, mm] = r.h.split(':'), i = rows.findIndex(x => x[0] === `${hh}:${+mm >= 30 ? '30' : '00'}`); if (i < 0) return;
        const x = rows[i]; x[1] = String(+x[1] + 1); x[2] = String(+x[2] + r.p); x[3] = (+x[2] / +x[1]).toFixed(1); nuevo = { r, i, t: 0 }; hi = i; acc = -1.6; },
      step(dt) { if (nuevo) nuevo.t += dt; if (escrito < 1) escrito = Math.min(1, escrito + dt / 2.2);
        else if (filas < SQL_ROWS.length) { accF += dt; if (accF > .32) { accF = 0; filas++; } }
        else { acc += dt; if (acc > .7) { acc = 0; hi = (hi + 1) % SQL_ROWS.length; } }
        for (let i = 0; i < filas; i++) barra[i] = Math.min(1, barra[i] + dt * 2.5); draw(); } };
  }
  // the app on the laptop: the result, everything together
  function appUI(w, h) {
    const T = canvasTex(w, h); let t = 0, nueva = 0;
    const filas = [['21:00', 'Mesa 4 · 2 personas', 'WhatsApp'], ['21:30', 'Mesa 6 · 4 personas', 'Web'], ['22:00', 'Mesa 1 · 3 personas', 'WhatsApp'], ['22:15', 'Mesa 7 · 2 personas', 'Web']];
    const ocup = [0, 1, 0, 0, 1, 0, 1, 0];
    const draw = () => { const g = T.g, s = w / 512; g.save(); g.scale(s, s * (h / w) / (h / w));
      g.fillStyle = '#f5f3ef'; g.fillRect(0, 0, 512, h / s);
      g.fillStyle = '#14161b'; g.font = '700 13px system-ui, sans-serif'; g.fillText('EVIMES Reservas', 24, 30); g.fillStyle = '#8a857c'; g.font = '600 11px system-ui, sans-serif'; g.fillText('LUNES 23 · SALA PRINCIPAL', 24, 62);
      g.fillStyle = '#14161b'; g.font = '800 34px system-ui, sans-serif'; g.fillText('Hoy', 24, 100);
      g.font = '600 12px system-ui, sans-serif'; g.fillStyle = '#14161b'; g.fillText(`${8 - ocup.filter(Boolean).length} libres · ${ocup.filter(Boolean).length} ocupadas`, 330, 96);
      ocup.forEach((o, i) => { const x = 24 + (i % 4) * 118, y = 120 + Math.floor(i / 4) * 78; g.fillStyle = o ? OR : '#e3dfd7';
        g.beginPath(); g.roundRect(x, y, 106, 66, 12); g.fill(); g.fillStyle = o ? '#fff' : '#8a857c'; g.font = '700 16px system-ui, sans-serif'; g.fillText(String(i + 1), x + 12, y + 26); });
      g.fillStyle = '#8a857c'; g.font = '600 11px system-ui, sans-serif'; g.fillText('PRÓXIMAS', 24, 296);
      filas.forEach((f, i) => { const y = 312 + i * 52 - (i === 0 ? (1 - Math.min(1, nueva)) * 20 : 0); g.globalAlpha = i === 0 ? Math.min(1, nueva) : 1;
        g.fillStyle = '#fff'; g.beginPath(); g.roundRect(24, y, 464, 42, 10); g.fill();
        g.fillStyle = '#14161b'; g.font = '700 15px system-ui, sans-serif'; g.fillText(f[0], 40, y + 27); g.font = '500 14px system-ui, sans-serif'; g.fillText(f[1], 112, y + 27);
        g.fillStyle = f[2] === 'WhatsApp' ? '#1f9d55' : '#8a857c'; g.font = '600 12px system-ui, sans-serif'; g.textAlign = 'right'; g.fillText(f[2], 472, y + 27); g.textAlign = 'left'; g.globalAlpha = 1; });
      g.restore(); T.t.needsUpdate = true; };
    return { c: T.c, tex: T.t, reset() {},
      recibir(r) { nueva = 0; ocup[(r.m - 1) % 8] = 1; filas.unshift([r.h, `Mesa ${r.m} · ${r.p} personas`, r.c]); filas.length = 4; },
      step(dt) { t += dt; nueva += dt * 1.5; draw(); } };
  }
  // 01 Interfaz: the admin of a reservations app (example data, invented restaurant). From afar it lives on its own.
  // Up close it builds itself (first the dashed outline of each piece, then the piece) and then it WORKS: the menu changes
  // view, the tables free up and fill, the bookings get checked in, "+ Nueva reserva" adds one, the chat confirms, the
  // settings switch. hit(x, y) / hover(x, y) take canvas pixels: the screen maps the pointer through the texture's own
  // UV, so what you click is exactly what is drawn there.
  function appWide() {
    const W = 1024, H = 562, T = canvasTex(W, H); let t = 0, nueva = 1, hecho = 1, manual = false;
    const UI = "system-ui, -apple-system, 'Segoe UI', sans-serif", F = (w, px) => `${w} ${px}px ${UI}`;
    const ocup = [0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0];
    const PLAZAS = [2, 4, 4, 2, 6, 4, 2, 2, 8, 4, 2, 4];
    const filas = [['21:00', 4, 2, 'WhatsApp'], ['21:30', 6, 4, 'Web'], ['22:00', 1, 3, 'WhatsApp'], ['22:15', 7, 2, 'Web'], ['22:30', 2, 5, 'Teléfono']].map(([h, m, p, c]) => ({ h, m, p, c, llego: false, k: 1 }));
    const CLIENTES = [['Lucía M.', 14, 'Ventana'], ['Javier R.', 9, 'Sin gluten'], ['Marta G.', 7, 'Terraza'], ['Andrés P.', 5, 'Cumpleaños el 12'], ['Sara L.', 4, 'Mesa tranquila'], ['Diego F.', 3, 'Trona para bebé']];
    const AJUSTES = [['Recordatorio por WhatsApp 24 h antes', true], ['Lista de espera automática', true], ['Confirmar a mano grupos de más de 8', false], ['Pedir señal en fechas especiales', false]].map(([l, v]) => ({ l, v, k: v ? 1 : 0 }));
    const SEMANA = [['Lun', 42], ['Mar', 55], ['Mié', 48], ['Jue', 61], ['Vie', 74], ['Sáb', 92], ['Dom', 88]];
    const chat = [['in', '¡Hola! ¿Tenéis mesa para 4 el sábado a las 21:30?']]; let chatEstado = 0;   // 0 pending · 1 confirmed · 2 another time offered
    let vista = 'hoy', sel = 5, cliente = -1, hov = '', toast = null, R = [];
    const PLANO = [[300, 170, 'r'], [380, 170, 'r'], [460, 170, 'r'], [540, 170, 'r'], [300, 280, 's'], [400, 280, 's'], [500, 280, 's'], [300, 390, 'r'], [400, 400, 'l'], [520, 390, 'r'], [640, 170, 'r'], [640, 280, 's']];

    const reg = (id, x, y, w, h) => R.push({ id, x, y, w, h });
    const rr = (g, x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); };
    const libres = () => ocup.filter(o => !o).length;
    const aviso = txt => { toast = { txt, t: 0 }; };
    const nuevaReserva = () => { const libre = ocup.map((o, i) => o ? -1 : i).filter(i => i >= 0); const m = (libre[0] ?? 0) + 1;
      const h = `${21 + Math.floor(Math.random() * 2)}:${['00', '15', '30', '45'][Math.floor(Math.random() * 4)]}`;
      filas.unshift({ h, m, p: Math.min(PLAZAS[m - 1], 2 + (filas.length % 3)), c: 'Web', llego: false, k: 0 }); filas.length = Math.min(filas.length, 5); nueva = 0; aviso(`Reserva añadida · ${h} · Mesa ${m}`); emitir({ h, m, p: filas[0].p, c: 'Web' }); };

    function hit(x, y) {
      if (hecho < 1) return false;
      const r = R.slice().reverse().find(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h); if (!r) return false;
      const [k, v] = r.id.split(':'), i = +v;
      if (k === 'nav') { vista = v; }
      else if (k === 'mesa') { ocup[i] ^= 1; sel = i; aviso(`Mesa ${i + 1} ${ocup[i] ? 'ocupada' : 'libre'}`); }
      else if (k === 'fila') { const f = filas[i]; f.llego = !f.llego; if (f.llego) ocup[f.m - 1] = 1; aviso(f.llego ? `Mesa ${f.m}: han llegado` : `Mesa ${f.m}: pendiente`); }
      else if (k === 'nueva') nuevaReserva();
      else if (k === 'plano') { sel = i; }
      else if (k === 'ocupar') { ocup[sel] ^= 1; aviso(`Mesa ${sel + 1} ${ocup[sel] ? 'ocupada' : 'libre'}`); }
      else if (k === 'cliente') { cliente = cliente === i ? -1 : i; }
      else if (k === 'confirmar') { if (chatEstado === 0) { chatEstado = 1; chat.push(['out', 'Hecho: sábado a las 21:30, mesa para 4. ¡Os esperamos!']); aviso('Reserva confirmada por WhatsApp'); } }
      else if (k === 'otra') { if (chatEstado === 0) { chatEstado = 2; chat.push(['out', 'A las 21:30 estamos completos. ¿Os va bien a las 22:00?']); aviso('Propuesta enviada'); } }
      else if (k === 'reiniciar') { chat.length = 1; chatEstado = 0; }
      else if (k === 'ajuste') { AJUSTES[i].v = !AJUSTES[i].v; aviso(`${AJUSTES[i].l}: ${AJUSTES[i].v ? 'sí' : 'no'}`); }
      else return false;
      draw(); return true;
    }
    function hover(x, y) { const r = hecho < 1 ? null : R.slice().reverse().find(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h); hov = r ? r.id : ''; return !!r; }

    // ---- the views ----
    const VISTAS = { hoy: 'Hoy', sala: 'Sala', clientes: 'Clientes', mensajes: 'Mensajes', ajustes: 'Ajustes' };
    function cabecera(g, titulo, sub) { g.fillStyle = '#14161b'; g.font = F(800, 30); g.fillText(titulo, 222, 52); g.font = F(600, 13); g.fillStyle = '#8a857c'; g.fillText(sub, 222, 78); }
    function vistaHoy(g, B) {
      B(.1, 216, 22, 440, 66, 10, () => cabecera(g, 'Hoy · Sala principal', `${libres()} libres · ${12 - libres()} ocupadas · cierre 00:30`));
      B(.12, 852, 30, 148, 40, 10, () => { const on = hov === 'nueva:0'; rr(g, 852, 30, 148, 40, 10, on ? '#e86a14' : OR); g.fillStyle = '#fff'; g.font = F(700, 14); g.textAlign = 'center'; g.fillText('+ Nueva reserva', 926, 55); g.textAlign = 'left'; reg('nueva:0', 852, 30, 148, 40); });
      ocup.forEach((o, i) => { const x = 222 + (i % 4) * 106, y = 100 + Math.floor(i / 4) * 96, on = hov === 'mesa:' + i;
        B(.2 + i * .022, x, y, 94, 84, 14, () => { rr(g, x, y, 94, 84, 14, o ? (on ? '#e86a14' : OR) : (on ? '#d9d4ca' : '#e5e1d9'));
          if (on) { g.strokeStyle = 'rgba(20,22,27,.5)'; g.lineWidth = 2; g.beginPath(); g.roundRect(x + 1, y + 1, 92, 82, 13); g.stroke(); }
          g.fillStyle = o ? '#fff' : '#8a857c'; g.font = F(700, 18); g.fillText(String(i + 1), x + 12, y + 28); g.font = F(600, 11); g.fillText(o ? 'ocupada' : 'libre', x + 12, y + 70);
          g.textAlign = 'right'; g.fillText(`${PLAZAS[i]} p.`, x + 82, y + 28); g.textAlign = 'left'; reg('mesa:' + i, x, y, 94, 84); }); });
      B(.46, 668, 98, 330, 20, 4, () => { g.fillStyle = '#8a857c'; g.font = F(700, 11); g.fillText('PRÓXIMAS', 668, 112); });
      filas.forEach((f, i) => { const y0 = 128 + i * 64, y = y0 - (1 - ease(f.k)) * 24, on = hov === 'fila:' + i;
        B(.5 + i * .045, 668, y0, 330, 54, 12, () => { g.globalAlpha *= ease(f.k);
          rr(g, 668, y, 330, 54, 12, on ? '#fbfaf7' : '#fff'); if (on) { g.strokeStyle = 'rgba(20,22,27,.22)'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(668.75, y + .75, 328.5, 52.5, 11.5); g.stroke(); }
          g.fillStyle = f.llego ? '#8a857c' : '#14161b'; g.font = F(800, 17); g.fillText(f.h, 684, y + 33); g.font = F(600, 14); g.fillStyle = '#14161b'; g.fillText(`Mesa ${f.m}`, 756, y + 25);
          g.fillStyle = '#8a857c'; g.font = F(500, 12); g.fillText(`${f.p} personas`, 756, y + 42);
          g.textAlign = 'right'; g.font = F(700, 12);
          if (f.llego) { g.fillStyle = '#1f9d55'; g.fillText('✓ Han llegado', 984, y + 33); }
          else if (on) { g.fillStyle = '#14161b'; g.fillText('Marcar llegada', 984, y + 33); }
          else { g.fillStyle = f.c === 'WhatsApp' ? '#1f9d55' : '#8a857c'; g.fillText(f.c, 984, y + 33); }
          if (i === 0 && nueva < 2.5 && !f.llego) { g.textAlign = 'left'; rr(g, 820, y + 18, 46, 18, 9, 'rgba(255,122,34,.14)'); g.fillStyle = OR; g.font = F(700, 10); g.fillText('Nueva', 828, y + 31); g.textAlign = 'right'; }
          g.textAlign = 'left'; reg('fila:' + i, 668, y0, 330, 54); }); });
      B(.76, 222, 404, 412, 132, 14, () => { rr(g, 222, 404, 412, 132, 14, '#14161b');
        g.fillStyle = 'rgba(241,239,234,.6)'; g.font = F(600, 12); g.fillText('Ocupación de la semana (ejemplo)', 240, 430);
        const k = ease((hecho - .84) / .16);
        SEMANA.forEach(([d, v], i) => { const x = 244 + i * 54, h = v * .8 * k, on = hov === 'bar:' + i;
          rr(g, x, 512 - h, 34, Math.max(.01, h), 6, on || i === 5 && !hov.startsWith('bar') ? OR : 'rgba(241,239,234,.28)');
          g.fillStyle = 'rgba(241,239,234,.45)'; g.font = F(600, 10); g.textAlign = 'center'; g.fillText(d, x + 17, 528); g.textAlign = 'left';
          if (on) { g.fillStyle = INK; g.font = F(700, 12); g.textAlign = 'center'; g.fillText(`${v} %`, x + 17, 504 - h); g.textAlign = 'left'; }
          reg('bar:' + i, x - 6, 440, 46, 92); }); });
    }
    function vistaSala(g) {
      cabecera(g, 'Sala', 'Toca una mesa para verla · plano de ejemplo');
      rr(g, 222, 100, 560, 436, 16, '#ebe7df');
      g.fillStyle = '#d6d0c4'; g.fillRect(232, 110, 18, 416); g.fillStyle = '#8a857c'; g.font = F(700, 10); g.save(); g.translate(245, 330); g.rotate(-Math.PI / 2); g.fillText('VENTANAL', 0, 0); g.restore();
      rr(g, 600, 470, 170, 52, 10, '#d6d0c4'); g.fillStyle = '#8a857c'; g.font = F(700, 11); g.fillText('BARRA', 664, 501);
      g.fillStyle = '#8a857c'; g.fillText('ENTRADA →', 690, 128);
      PLANO.forEach(([x, y, f], i) => { const o = ocup[i], on = hov === 'plano:' + i || sel === i, c = o ? OR : '#fff';
        g.fillStyle = c; g.strokeStyle = on ? '#14161b' : 'rgba(20,22,27,.16)'; g.lineWidth = on ? 2.5 : 1.5;
        g.beginPath(); if (f === 'r') g.arc(x, y, 30, 0, Math.PI * 2); else if (f === 'l') g.roundRect(x - 60, y - 30, 120, 60, 10); else g.roundRect(x - 32, y - 32, 64, 64, 10); g.fill(); g.stroke();
        g.fillStyle = o ? '#fff' : '#14161b'; g.font = F(800, 16); g.textAlign = 'center'; g.fillText(String(i + 1), x, y + 6); g.textAlign = 'left';
        reg('plano:' + i, x - (f === 'l' ? 62 : 34), y - 34, f === 'l' ? 124 : 68, 68); });
      // the selected table
      rr(g, 800, 100, 200, 436, 16, '#fff'); const o = ocup[sel];
      g.fillStyle = '#8a857c'; g.font = F(700, 11); g.fillText('MESA', 820, 132); g.fillStyle = '#14161b'; g.font = F(800, 44); g.fillText(String(sel + 1), 818, 180);
      g.font = F(600, 14); g.fillStyle = '#14161b'; g.fillText(`${PLAZAS[sel]} plazas`, 820, 214); g.fillStyle = o ? OR : '#1f9d55'; g.fillText(o ? '● Ocupada' : '● Libre', 820, 238);
      const f = filas.find(f => f.m === sel + 1); g.fillStyle = '#8a857c'; g.font = F(500, 12); g.fillText(f ? `Reserva a las ${f.h} · ${f.p} p.` : 'Sin reservas esta noche', 820, 268);
      const on = hov === 'ocupar:0'; rr(g, 820, 470, 160, 44, 10, o ? (on ? '#e5e1d9' : '#efece6') : (on ? '#e86a14' : OR));
      g.fillStyle = o ? '#14161b' : '#fff'; g.font = F(700, 14); g.textAlign = 'center'; g.fillText(o ? 'Liberar mesa' : 'Sentar aquí', 900, 497); g.textAlign = 'left'; reg('ocupar:0', 820, 470, 160, 44);
    }
    function vistaClientes(g) {
      cabecera(g, 'Clientes', 'Los habituales · datos de ejemplo');
      rr(g, 222, 100, 778, 436, 16, '#fff');
      g.fillStyle = '#8a857c'; g.font = F(700, 11); ['NOMBRE', 'VISITAS', 'PREFERENCIA'].forEach((h, j) => g.fillText(h, [246, 520, 640][j], 132));
      let y = 146; CLIENTES.forEach(([n, v, p], i) => { const ab = cliente === i, hh = ab ? 92 : 56, on = hov === 'cliente:' + i;
        if (on || ab) rr(g, 234, y, 754, hh - 6, 10, ab ? '#f4f2ee' : '#faf9f6');
        const ini = n.split(' ').map(s => s[0]).join(''); g.beginPath(); g.arc(266, y + 25, 17, 0, Math.PI * 2); g.fillStyle = ['#e5e1d9', '#14161b'][i % 2]; g.fill();
        g.fillStyle = i % 2 ? INK : '#14161b'; g.font = F(700, 12); g.textAlign = 'center'; g.fillText(ini, 266, y + 29); g.textAlign = 'left';
        g.fillStyle = '#14161b'; g.font = F(700, 15); g.fillText(n, 294, y + 30); g.font = F(600, 14); g.fillText(String(v), 520, y + 30); g.fillStyle = '#5c5850'; g.fillText(p, 640, y + 30);
        g.fillStyle = '#8a857c'; g.font = F(700, 12); g.textAlign = 'right'; g.fillText(ab ? '−' : '+', 968, y + 30); g.textAlign = 'left';
        if (ab) { g.fillStyle = '#5c5850'; g.font = F(500, 13); g.fillText(`Última visita hace ${3 + i * 4} días · prefiere reservar por ${i % 2 ? 'web' : 'WhatsApp'}`, 294, y + 64); }
        reg('cliente:' + i, 234, y, 754, hh - 6); y += hh; });
    }
    function vistaMensajes(g) {
      cabecera(g, 'Mensajes', 'WhatsApp · las reservas entran solas');
      rr(g, 222, 100, 778, 436, 16, '#ece5dc');
      let y = 136; chat.forEach(([q, m]) => { g.font = F(500, 15); const w = Math.min(460, g.measureText(m).width + 32), x = q === 'in' ? 246 : 976 - w;
        rr(g, x, y, w, 46, 14, q === 'in' ? '#fff' : '#d9fdd3'); g.fillStyle = '#14161b'; g.fillText(m, x + 16, y + 29);
        g.fillStyle = '#8a857c'; g.font = F(500, 10); g.textAlign = 'right'; g.fillText(q === 'in' ? '20:14' : '20:15 ✓✓', x + w - 10, y + 42); g.textAlign = 'left'; y += 64; });
      if (chatEstado === 0) {
        const b = (id, x, w, txt, prim) => { const on = hov === id; rr(g, x, 468, w, 46, 12, prim ? (on ? '#e86a14' : OR) : (on ? '#fff' : '#f7f4ef')); if (!prim) { g.strokeStyle = 'rgba(20,22,27,.18)'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x + .75, 468.75, w - 1.5, 44.5, 11.5); g.stroke(); }
          g.fillStyle = prim ? '#fff' : '#14161b'; g.font = F(700, 14); g.textAlign = 'center'; g.fillText(txt, x + w / 2, 497); g.textAlign = 'left'; reg(id, x, 468, w, 46); };
        b('confirmar:0', 246, 230, 'Confirmar reserva', true); b('otra:0', 490, 210, 'Proponer otra hora', false);
        g.fillStyle = '#8a857c'; g.font = F(500, 12); g.fillText('Mesa 6 libre a las 21:30', 716, 496);
      } else { const on = hov === 'reiniciar:0'; g.fillStyle = on ? '#14161b' : '#8a857c'; g.font = F(600, 13); g.fillText('↺ Volver a probar', 246, 498); reg('reiniciar:0', 240, 476, 140, 34); }
    }
    function vistaAjustes(g) {
      cabecera(g, 'Ajustes', 'Cómo trabaja la app por ti');
      rr(g, 222, 100, 778, 436, 16, '#fff');
      AJUSTES.forEach((a, i) => { const y = 124 + i * 84, on = hov === 'ajuste:' + i; if (on) rr(g, 234, y, 754, 72, 12, '#faf9f6');
        g.fillStyle = '#14161b'; g.font = F(700, 16); g.fillText(a.l, 258, y + 32); g.fillStyle = '#8a857c'; g.font = F(500, 13);
        g.fillText(['Menos mesas vacías por olvidos.', 'Si alguien cancela, avisa al siguiente.', 'Para eventos y celebraciones.', 'Nochevieja, San Valentín…'][i], 258, y + 54);
        const k = ease(a.k), sx = 912; rr(g, sx, y + 22, 56, 30, 15, k > .5 ? OR : '#d6d0c4'); g.beginPath(); g.arc(sx + 15 + 26 * k, y + 37, 11, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
        reg('ajuste:' + i, 234, y, 754, 72); });
    }

    const draw = () => { const g = T.g; R = []; g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, W, H);
      // one piece of the screen: while it isn't there yet, its outline; then it comes in
      const B = (t0, x, y, w, h, r, fn) => { const p = ease((hecho - t0) / .16);
        if (p < 1) { g.save(); g.setLineDash([7, 6]); g.lineWidth = 1.5; g.strokeStyle = `rgba(20,22,27,${.4 * (1 - p)})`; g.beginPath(); g.roundRect(x + .75, y + .75, w - 1.5, h - 1.5, r); g.stroke(); g.restore(); }
        if (p <= 0) return; g.save(); g.globalAlpha = p; g.translate(0, (1 - p) * 12); fn(); g.restore(); };
      B(0, 0, 0, 190, 562, 0, () => { g.fillStyle = '#16181d'; g.fillRect(0, 0, 190, 562);
        g.fillStyle = INK; g.font = F(800, 17); g.fillText('Reservas', 24, 40); g.fillStyle = 'rgba(241,239,234,.4)'; g.font = F(500, 11); g.fillText('Restaurante de ejemplo', 24, 58);
        Object.entries(VISTAS).forEach(([id, s], i) => { const y = 102 + i * 44, act = vista === id, on = hov === 'nav:' + id;
          if (act || on) rr(g, 12, y - 24, 166, 36, 9, act ? 'rgba(255,122,34,.16)' : 'rgba(241,239,234,.06)');
          g.fillStyle = act ? OR : on ? INK : 'rgba(241,239,234,.62)'; g.font = F(600, 14); g.fillText(s, 28, y);
          if (id === 'mensajes' && chatEstado === 0) { g.beginPath(); g.arc(160, y - 5, 5, 0, Math.PI * 2); g.fillStyle = OR; g.fill(); }
          reg('nav:' + id, 12, y - 24, 166, 36); }); });
      if (vista === 'hoy') vistaHoy(g, B); else if (vista === 'sala') vistaSala(g); else if (vista === 'clientes') vistaClientes(g); else if (vista === 'mensajes') vistaMensajes(g); else vistaAjustes(g);
      if (toast) { const a = Math.min(1, toast.t * 6, (2.4 - toast.t) * 3); if (a > 0) { g.save(); g.globalAlpha = a; g.font = F(600, 13); const w = g.measureText(toast.txt).width + 36;
        // at the top, between the title and "+ Nueva reserva": never over what you just touched
        const tx = 690 - w / 2, ty = 30 - (1 - a) * 8; rr(g, tx, ty, w, 40, 10, '#14161b'); g.fillStyle = INK; g.fillText(toast.txt, tx + 18, ty + 25); g.restore(); } }
    };
    return { c: T.c, tex: T.t, hit, hover,
      get interactivo() { return hecho >= 1; },
      reset() { hecho = 0; t = 0; vista = 'hoy'; hov = ''; toast = null; cliente = -1; },
      set manual(v) { manual = v; },
      step(dt) { if (hecho < 1) { hecho = Math.min(1, hecho + dt / 3.4); draw(); return; }
        nueva += dt * 1.6; filas.forEach(f => { f.k = Math.min(1, f.k + dt * 2.2); }); AJUSTES.forEach(a => { a.k += ((a.v ? 1 : 0) - a.k) * Math.min(1, dt * 12); });
        if (toast) { toast.t += dt; if (toast.t > 2.4) toast = null; }
        // from afar it lives on its own; up close (manual) it only changes when you touch it
        if (!manual) { t += dt; if (t > 6.5) { t = 0; ocup[Math.floor(Math.random() * 12)] ^= 1; nuevaReserva(); toast = null; } }
        draw(); } };
  }
  // 04 Seguridad: up close the lock closes, then the protections switch on one by one and the live log starts
  function seguridad() {
    const T = canvasTex(1024, 562); let t = 30, acc = 0, ultimo = null; const log = [];
    const evts = [['BLOQUEADO', 'demasiadas peticiones · 185.***.***.12', 'warn'], ['OK', 'login con 2FA · panel', 'ok'], ['BLOQUEADO', 'inyección SQL en /api/reservas', 'warn'], ['OK', 'copia de seguridad cifrada · 3,2 GB', 'ok'],
      ['OK', 'certificado TLS renovado · 89 días', 'ok'], ['BLOQUEADO', 'origen no permitido (CORS)', 'warn'], ['OK', 'dependencias auditadas · 0 vulnerabilidades', 'ok'], ['BLOQUEADO', 'bot sin user-agent · /contacto', 'warn']];
    for (let i = 0; i < 8; i++) log.push(evts[i]);
    const checks = ['TLS 1.3 + HSTS', 'Cabeceras CSP y CORS', 'Límite: 10 peticiones/min', 'Contraseñas con Argon2', 'Copias cifradas cada noche', 'Auditoría de dependencias'];
    const draw = () => { const g = T.g; g.fillStyle = '#0f1013'; g.fillRect(0, 0, 1024, 562);
      const cierra = ease((t - .5) / .55), cerrado = t > 1.05;
      // hex mesh with a scan (only once it's closed)
      const R = 16, hx = R * Math.sqrt(3), scan = ((t - 1) * 90) % 560 - 40;
      g.save(); g.beginPath(); g.rect(0, 0, 400, 562); g.clip();
      for (let row = -1; row < 25; row++) for (let col = -1; col < 9; col++) { const x = col * hx + (row % 2) * hx / 2, y = row * R * 1.5, k = cerrado ? Math.max(0, 1 - Math.abs(y - scan) / 70) : 0;
        g.beginPath(); for (let a = 0; a < 6; a++) { const an = Math.PI / 6 + a * Math.PI / 3; g.lineTo(x + Math.cos(an) * (R - 2), y + Math.sin(an) * (R - 2)); } g.closePath();
        g.strokeStyle = `rgba(255,${122 + 80 * k},${34 + 60 * k},${(.04 + .06 * cierra) + .6 * k})`; g.lineWidth = 1.2; g.stroke(); }
      if (cerrado) { g.fillStyle = 'rgba(255,122,34,.4)'; g.fillRect(0, scan - 1, 400, 2); } g.restore();
      g.fillStyle = 'rgba(15,16,19,.86)'; g.beginPath(); g.roundRect(70, 196, 260, 170, 18); g.fill(); g.strokeStyle = cerrado ? 'rgba(255,122,34,.6)' : 'rgba(241,239,234,.18)'; g.lineWidth = 1.5; g.stroke();
      // the lock: the shackle comes down and clicks shut
      const col = cerrado ? OR : '#8d8a84', sube = (1 - cierra) * 18 + (cerrado ? 0 : 0);
      g.strokeStyle = col; g.lineWidth = 6; g.beginPath(); g.moveTo(178, 262 - sube); g.arc(200, 262 - sube, 22, Math.PI, 0); g.lineTo(222, 262 - sube + (cierra > .98 ? 0 : -6)); g.stroke();
      g.fillStyle = col; g.beginPath(); g.roundRect(170, 262, 60, 46, 8); g.fill();
      g.textAlign = 'center'; g.font = '700 15px system-ui, sans-serif'; g.fillStyle = INK; g.fillText(cerrado ? 'Protegido' : 'Cerrando…', 200, 338);
      if (cerrado) { g.font = '500 12px system-ui, sans-serif'; g.fillStyle = '#7bd88f'; g.fillText('● todo en orden', 200, 356); } g.textAlign = 'left';
      // the protections, one by one
      g.font = '700 12px system-ui, sans-serif'; g.fillStyle = '#8d8a84'; g.fillText('PROTECCIONES ACTIVAS', 430, 40);
      checks.forEach((c, i) => { const p = ease((t - 1.1 - i * .22) / .25), y = 72 + i * 30; g.globalAlpha = .25 + .75 * p;
        g.fillStyle = p >= 1 ? '#7bd88f' : '#4a4d55'; g.font = mono(15); g.fillText(p >= 1 ? '✓' : '·', 430, y); g.fillStyle = '#e7e3da'; g.font = '500 15px system-ui, sans-serif'; g.fillText(c, 456, y); g.globalAlpha = 1; });
      g.font = '700 12px system-ui, sans-serif'; g.fillStyle = '#8d8a84'; g.fillText('REGISTRO EN DIRECTO', 430, 278);
      log.slice(-8).forEach((e, i) => { const [k, m, s] = e, y = 306 + i * 30; if (ultimo && e === ultimo.e && ultimo.t < 2) { g.fillStyle = `rgba(123,216,143,${.16 * (1 - ultimo.t / 2)})`; g.fillRect(420, y - 20, 596, 28); } g.fillStyle = s === 'warn' ? OR : '#7bd88f'; g.font = '700 12px ' + MONO.split('px ')[1];
        g.fillText(k, 430, y); g.fillStyle = '#c9c4ba'; g.font = mono(13); g.fillText(m, 540, y); });
    };
    return { c: T.c, tex: T.t,
      reset() { t = 0; acc = 0; log.length = 0; },
      recibir(r) { const e = ['OK', `reserva ${r.h} · mesa ${r.m}: datos validados`, 'ok']; log.push(e); if (log.length > 30) log.shift(); ultimo = { e, t: 0 }; acc = -1; },
      step(dt) { if (ultimo) ultimo.t += dt; t += dt; if (t > 2.6) { acc += dt; if (acc > 2.2) { acc = 0; log.push(evts[Math.floor(Math.random() * evts.length)]); if (log.length > 30) log.shift(); } } draw(); } };
  }

  /* ---------- the five posts, left to right as you look at the desk ---------- */
  const PUESTOS = [
    { y: 10.9, n: '01', k: 'Interfaz', d: 'Lo que ves y tocas.', p: ['Diseño de pantallas a medida', 'Experiencia de usuario', 'Animación e interacción'], paso: 'Nueva reserva', prueba: '', app: appWide(), demo: .62, pista: 'Pruébala: funciona de verdad' },
    { y: 10.2, n: '02', k: 'Código', d: 'Lo que lo hace funcionar.', p: ['Programación a medida', 'Rápido y fácil de mantener', 'Webs, apps y software'], paso: 'Petición recibida', flujo: 'Cada reserva nueva llega aquí: mira el terminal.', prueba: '', app: editor(CODE_API, 'route.ts', 'app/api/reservas'), vel: 2.6 },
    { lap: true, n: '', k: 'El resultado', d: 'Todo junto, funcionando.', p: ['Interfaz, código, datos y seguridad', 'Una sola pieza, hecha a medida', 'Lista para tus clientes'], paso: 'Confirmada al cliente', flujo: 'Cada reserva nueva aparece aquí al momento.', prueba: '', app: appUI(1024, 636) },
    { y: 8.6, n: '03', k: 'Datos', d: 'Donde se guarda todo.', p: ['Bases de datos', 'Paneles y métricas', 'Automatizaciones'], paso: 'Guardada en la base', flujo: 'Cada reserva nueva suma en su franja.', prueba: '', app: sqlPanel() },
    { y: 7.9, n: '04', k: 'Seguridad', d: 'Lo que lo protege.', p: ['Cifrado de extremo a extremo', 'Copias de seguridad', 'Protección frente a ataques'], paso: 'Revisada: sin riesgos', flujo: 'Cada reserva nueva pasa por aquí: mira el registro.', prueba: '', app: seguridad() },
  ];

  // what each screen shows: from afar, its app; up close (o → 1), the explanation and the demo
  function pantalla(s, W, H) {
    const T = canvasTex(W, H), u = W / 1400; let o = 0, k = 0, espera = 0; const rect = { x: 0, y: 0, w: W, h: H };   // where the app is drawn on this screen (canvas px)
    const lineas = (g, txt, ancho) => { const out = []; let l = ''; for (const w of txt.split(' ')) { const t = l ? l + ' ' + w : w; if (g.measureText(t).width > ancho && l) { out.push(l); l = w; } else l = t; } if (l) out.push(l); return out; };
    // the flow's banner: big, at the top, so it reads from the desk; it goes as you come close (the demo shows it there)
    const banda = g => { const v = s.aviso; if (!v || o > .5) return; const a = Math.min(1, v.t * 5, (3 - v.t) * 2.5) * (1 - o * 2); if (a <= 0) return;
      const bh = H * .26, y = -(1 - Math.min(1, v.t * 5)) * bh * .35;
      g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(12,13,16,.95)'; g.fillRect(0, y, W, bh); g.fillStyle = OR; g.fillRect(0, y, W * .014, bh);
      g.font = SANS(800, bh * .38); g.fillStyle = INK; g.fillText(s.paso, W * .05, y + bh * .52);
      g.font = SANS(600, bh * .2); g.fillStyle = OR; g.fillText(`${v.r.h} · mesa ${v.r.m} · ${v.r.p} personas`, W * .05, y + bh * .84); g.restore(); };
    const draw = vertical => { const g = T.g; g.globalAlpha = 1;
      if (o === 0 || vertical) { g.drawImage(s.app.c, 0, 0, W, H); Object.assign(rect, { x: 0, y: 0, w: W, h: H }); if (!vertical) banda(g); return; }   // from afar the app; in portrait the text goes in the sheet below (DOM)
      g.fillStyle = '#0c0d10'; g.fillRect(0, 0, W, H);
      if (o < 1) { g.globalAlpha = 1 - o; g.drawImage(s.app.c, 0, 0, W, H); }
      g.save(); g.globalAlpha = o;
      // the demo on the right, framed
      const aw = s.app.c.width, ah = s.app.c.height, dw = W * (s.demo || .6), dh = Math.min(H * .84, dw * ah / aw), dW = dh * aw / ah, dx = W - W * .04 - dW, dy = (H - dh) / 2;
      g.save(); g.beginPath(); g.roundRect(dx, dy, dW, dh, 14 * u); g.clip(); g.drawImage(s.app.c, dx, dy, dW, dh); g.restore(); Object.assign(rect, { x: dx, y: dy, w: dW, h: dh });
      g.strokeStyle = 'rgba(241,239,234,.1)'; g.lineWidth = 1.5 * u; g.beginPath(); g.roundRect(dx, dy, dW, dh, 14 * u); g.stroke();
      // the explanation on the left, in the web's type, coming in line by line
      const x = W * .05, ancho = dx - x - W * .04, items = []; let y = H * .25;
      const a = i => ease((k - .35 - i * .08) / .45);
      if (s.n) items.push(() => { g.font = SANS(700, 19 * u); if ('letterSpacing' in g) g.letterSpacing = 3 * u + 'px'; g.fillStyle = OR; g.fillText(s.n, x, y); if ('letterSpacing' in g) g.letterSpacing = '0px'; y += 82 * u; });
      else y += 62 * u;
      items.push(() => { let px = 76; g.font = SANS(800, px * u); while (g.measureText(s.k).width > ancho && px > 40) { px -= 2; g.font = SANS(800, px * u); } g.fillStyle = INK; g.fillText(s.k, x, y); y += 56 * u; });
      items.push(() => { g.font = SANS(500, 27 * u); g.fillStyle = 'rgba(241,239,234,.66)'; lineas(g, s.d, ancho).forEach(l => { g.fillText(l, x, y); y += 36 * u; }); y += 34 * u; });
      s.p.forEach(t => items.push(() => { g.font = SANS(500, 23 * u); g.fillStyle = 'rgba(241,239,234,.42)'; g.fillRect(x, y - 8 * u, 14 * u, 1.5 * u);
        g.fillStyle = 'rgba(241,239,234,.9)'; lineas(g, t, ancho - 28 * u).forEach(l => { g.fillText(l, x + 28 * u, y); y += 31 * u; }); y += 12 * u; }));
      if (s.flujo) items.push(() => { y += 26 * u; g.fillStyle = OR; g.fillRect(x, y - 8 * u, 16 * u, 2 * u); g.font = SANS(600, 20 * u); g.fillStyle = 'rgba(241,239,234,.78)';
        lineas(g, s.flujo, ancho - 28 * u).forEach(l => { g.fillText(l, x + 28 * u, y); y += 28 * u; }); });   // the flow: what to watch on this screen
      if (s.prueba) items.push(() => { y += 26 * u; g.font = SANS(600, 15 * u); g.fillStyle = 'rgba(241,239,234,.5)'; g.fillText('EN PRODUCCIÓN', x, y); y += 32 * u;
        g.font = SANS(600, 22 * u); g.fillStyle = INK; lineas(g, s.prueba, ancho).forEach(l => { g.fillText(l, x, y); y += 30 * u; }); });
      if (s.pista && s.app.interactivo) items.push(() => { y += 30 * u; g.fillStyle = OR; g.beginPath(); g.arc(x + 6 * u, y - 7 * u, 6 * u, 0, Math.PI * 2); g.fill();
        g.font = SANS(600, 20 * u); g.fillText(s.pista, x + 24 * u, y); });   // orange: it's something you can touch
      items.forEach((fn, i) => { const p = a(i); if (p <= 0) return; g.save(); g.globalAlpha = o * p; g.translate(0, (1 - p) * 14 * u); fn(); g.restore(); });
      if (o < .5) { g.restore(); g.save(); banda(g); g.restore(); g.save(); g.globalAlpha = o; }
      g.globalAlpha = o * a(items.length); g.font = SANS(500, 16 * u); g.fillStyle = 'rgba(241,239,234,.4)'; g.fillText('Esc · volver        ← →  otro puesto', x, H - H * .08);
      g.restore();
    };
    // a point of the texture (uv, as the raycast gives it) → pixels of the app, or null if it's outside the app
    const enApp = uv => { const cx = uv.x * W, cy = (1 - uv.y) * H; if (cx < rect.x || cy < rect.y || cx > rect.x + rect.w || cy > rect.y + rect.h) return null;
      return { x: (cx - rect.x) / rect.w * s.app.c.width, y: (cy - rect.y) / rect.h * s.app.c.height }; };
    return { tex: T.t, enApp, rect, W, H, abrir() { k = 0; s.app.reset(); },
      // the open one and the one under the cursor at full speed; the rest, 8 times a second (each upload is a 1400 px texture)
      step(dt, abierto, vertical, prisa) { o += ((abierto ? 1 : 0) - o) * (1 - Math.exp(-dt * 6)); if (o < .002) o = 0; if (o > .995) o = 1;
        k += dt; espera += dt; if (s.aviso) { s.aviso.t += dt; if (s.aviso.t > 3) s.aviso = null; }
        if (!prisa && !s.aviso && o === 0 && espera < .125) return; s.app.manual = abierto; s.app.step(abierto ? espera * (s.vel || 1) : espera); espera = 0; draw(vertical); T.t.needsUpdate = true; } };
  }

  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 18, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.6, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  PUESTOS.forEach(s => {
    let g, w, h, cx = 0, cy, cz;
    if (s.lap) {      // laptop, open, screen facing the chair (same transform as sala's)
      const a = AJUSTE_03.lap, lap = new THREE.Group(); lap.position.copy(P(7.25, 9.4 + a[0], .74 + a[1])); lap.rotation.y = -Math.PI / 2; scene.add(lap);
      g = new THREE.Group(); g.position.set(0, .012, -.11); g.rotation.x = -.28; lap.add(g); w = .29; h = .18; cy = .105; cz = .0062;
    } else {          // same transform as sala's monitor(7.62, y, -PI/2, .74, …, .6)
      const a = AJUSTE_03[s.y]; g = new THREE.Group(); g.position.copy(P(7.62, s.y + a[0], .74 + a[1])); g.scale.set(a[2], a[3], 1); g.rotation.y = -Math.PI / 2; scene.add(g);
      const hh = .6 * .58; w = .58; h = hh - .03; cy = .17 + hh / 2; cz = .0115;
    }
    s.w = w * (s.lap ? 1 : AJUSTE_03[s.y][2]); s.scr = pantalla(s, 1400, Math.round(1400 * h / w));   // s.w: real width, for the close-up distance
    s.mat = holo.pantalla(s.scr.tex);   // the holomesa's screen: glass wherever the app is dark
    s.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), s.mat); s.mesh.position.set(cx, cy, cz); g.add(s.mesh);
    holo.panel(g, s, w, h, cx, cy, cz);
    s.glow = new THREE.Mesh(new THREE.PlaneGeometry(w + .14 * w / .58, h + .14 * w / .58), new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, map: glowTex }));
    s.glow.position.set(cx, cy, cz - .005); g.add(s.glow);
    s.top = new THREE.Object3D(); s.top.position.set(cx, cy + h / 2 + .012, cz); g.add(s.top);   // where the label sits
    s.h = 0;
  });
  holo.mesa(PUESTOS.map(s => ({ y: s.lap ? 9.4 : s.y, n: s.n, k: s.k })));
  scene.updateMatrixWorld(true);

  /* ---------- the flow: a booking leaves 01 Interfaz and travels the desk, left to right, as an orange point with a
     tail along a thin line; each screen it passes gets it (its banner from afar; in its demo up close). Only in the office.
     Movimiento reducido: no point; every screen gets it at once. ---------- */
  const Y0 = 10.9, Y1 = 7.9, XL = 7.5, ZL = .765, VEL = 1.25;   // plan coords: the line runs in front of the stands
  const yDe = s => s.lap ? 9.4 : s.y;
  const linea = new THREE.Line(new THREE.BufferGeometry().setFromPoints([P(XL, Y0, ZL), P(XL, Y1, ZL)]),
    new THREE.LineBasicMaterial({ color: 0xff7a22, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
  scene.add(linea);
  const puntoTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const cola = Array.from({ length: 8 }, (_, i) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puntoTex, color: i ? 0xff7a22 : 0xffe0c4, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    sp.scale.setScalar(.055 * (1 - i * .1)); sp.visible = false; scene.add(sp); return sp; });
  let viaje = null;   // { r, y, hecho: Set of posts already reached }
  const llegar = (i, r) => { const s = PUESTOS[i]; s.aviso = { r, t: 0 }; s.flash = 1; if (s.app.recibir) s.app.recibir(r); };
  emitir = r => { PUESTOS[0].aviso = { r, t: 0 }; PUESTOS[0].flash = 1;
    if (reduce) { PUESTOS.forEach((s, i) => { if (i) llegar(i, r); }); return; }
    viaje = { r, y: Y0, hecho: new Set([0]) }; };
  function flujo(dt, near) {
    if (!near) viaje = null; const ver = near && abierto < 0;   // up close the line and the point would cross the screen
    if (viaje) { viaje.y -= dt * VEL;
      PUESTOS.forEach((s, i) => { if (!viaje.hecho.has(i) && viaje.y <= yDe(s)) { viaje.hecho.add(i); llegar(i, viaje.r); } });
      if (viaje.y < Y1 - .35) viaje = null; }
    linea.material.opacity += ((!ver ? 0 : viaje ? .5 : .14) - linea.material.opacity) * Math.min(1, dt * 5);
    cola.forEach((sp, i) => { const y = viaje ? Math.min(Y0, viaje.y + i * .05) : 0, on = ver && !!viaje && y >= Y1;
      sp.visible = on; if (!on) return; sp.position.copy(P(XL, y, ZL + .006)); sp.material.opacity = 1 - i / cola.length; });
  }

  /* ---------- the label of the post under the cursor (DOM, solid dark) and, on phones, the sheet with the text ---------- */
  const tactil = matchMedia('(hover: none)').matches;
  PUESTOS.forEach((s, i) => {
    s.el = document.createElement('button'); s.el.type = 'button'; s.el.className = 'puesto-tag'; s.el.setAttribute('aria-label', `${s.k}: ${s.d} Ver de cerca`);
    s.el.innerHTML = (s.n ? `<span>${s.n}</span>` : '') + s.k;
    s.el.addEventListener('pointerenter', () => { hoverTag = i; }); s.el.addEventListener('pointerleave', () => { if (hoverTag === i) hoverTag = -1; });
    s.el.addEventListener('focus', () => { focoTag = i; }); s.el.addEventListener('blur', () => { if (focoTag === i) focoTag = -1; });
    s.el.addEventListener('click', e => { e.stopPropagation(); onPick && onPick(i); });
    for (const ev of ['wheel', 'pointerdown']) s.el.addEventListener(ev, e => e.stopPropagation());
    document.body.appendChild(s.el);
  });
  const info = document.createElement('div'); info.className = 'puesto-info'; info.hidden = true; info.setAttribute('aria-live', 'polite'); document.body.appendChild(info);
  for (const ev of ['wheel', 'pointerdown']) info.addEventListener(ev, e => e.stopPropagation());
  let hoverTag = -1, focoTag = -1, onPick = null, onCerrar = null, abierto = -1, infoDe = -1;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let mx = -1, my = -1;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX; my = e.clientY; } }, { passive: true });
  // the open screen, if its app can be used (01 Interfaz): where the pointer lands on the app, through the screen's UV
  function enPantalla(e, cam) { if (abierto < 0) return null; const s = PUESTOS[abierto]; if (!s.app.hit) return null;
    ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam);
    const h = ray.intersectObject(s.mesh, false)[0]; return h && h.uv ? { s, p: s.scr.enApp(h.uv) } : null; }
  function click(e, cam) { const r = enPantalla(e, cam); return !!(r && r.p && r.s.app.hit(r.p.x, r.p.y)); }
  function pick(e, cam) { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam);
    const h = ray.intersectObjects(PUESTOS.map(s => s.mesh), false); return h.length ? PUESTOS.findIndex(s => s.mesh === h[0].object) : -1; }
  // where the camera goes for post i: straight in front of its screen, close enough for the screen to fill the view
  const c0 = new THREE.Vector3(), nrm = new THREE.Vector3(), q = new THREE.Quaternion();
  function puesto(i, aspecto = innerWidth / innerHeight) {
    const s = PUESTOS[i]; s.mesh.getWorldPosition(c0); nrm.set(0, 0, 1).applyQuaternion(s.mesh.getWorldQuaternion(q));
    const medioH = aspecto >= 1 ? Math.atan(Math.tan(THREE.MathUtils.degToRad(29)) * aspecto) : THREE.MathUtils.degToRad(26);
    const d = s.w / (aspecto >= 1 ? .8 : .9) / (2 * Math.tan(medioH));
    // a little high on the page (the zone bar below it; in portrait, the sheet): camera and target move down TOGETHER —
    // the camera keeps looking along the screen's normal, square to it, with no keystone
    const baja = new THREE.Vector3(0, -s.w * (aspecto < 1 ? .2 : .03), 0);
    return { pos: c0.clone().addScaledVector(nrm, d).add(baja), look: c0.clone().add(baja) };
  }
  function pintarInfo(i) { const s = PUESTOS[i]; infoDe = i;
    info.innerHTML = `<button class="puesto-info__x" type="button" aria-label="Volver a los puestos">×</button>${s.n ? `<span class="puesto-info__n">${s.n}</span>` : ''}<b>${s.k}</b><p>${s.d}</p><ul>${s.p.map(x => `<li>${x}</li>`).join('')}</ul>${s.prueba ? `<p class="puesto-info__prueba"><span>En producción</span>${s.prueba}</p>` : ''}${s.pista ? `<p class="puesto-info__pista">${s.pista}: toca la pantalla</p>` : ''}${s.flujo ? `<p class="puesto-info__flujo">${s.flujo}</p>` : ''}`;
    info.querySelector('.puesto-info__x').onclick = e => { e.stopPropagation(); onCerrar && onCerrar(); }; }

  let activeK = 0; const v = new THREE.Vector3();
  function render(cam, dt, activo, holoK = 0) {
    activo = activo || abierto >= 0;                                   // flying to or from a post keeps it on
    activeK += ((activo ? 1 : 0) - activeK) * (1 - Math.exp(-dt * 4));
    const near = cam.position.distanceTo(P(7.2, 9.4, 1)) < 4.2, vertical = innerWidth < innerHeight;
    let hov = hoverTag >= 0 ? hoverTag : focoTag; if (hov < 0 && activo && abierto < 0 && mx >= 0) hov = pick({ clientX: mx, clientY: my }, cam);
    let usa = false;   // up close to a screen you can use: the pointer works the app
    if (abierto >= 0) { hov = -1; if (mx >= 0 && PUESTOS[abierto].app.hover) { const r = enPantalla({ clientX: mx, clientY: my }, cam); usa = PUESTOS[abierto].app.hover(r && r.p ? r.p.x : -1, r && r.p ? r.p.y : -1); } }
    if (near) PUESTOS.forEach((s, i) => s.scr.step(dt, abierto === i, vertical, hov === i));
    flujo(dt, near);   // the screens only work when you're in the office
    document.body.classList.toggle('soft-hot', activo && (hov >= 0 || usa));
    PUESTOS.forEach((s, i) => { const on = abierto === i || hov === i; s.h += ((on ? 1 : 0) - s.h) * (1 - Math.exp(-dt * 7));
      s.flash = Math.max(0, (s.flash || 0) - dt * 1.4);   // the screen the booking just reached lights up a moment
      s.mat.color.setScalar(.8 + .2 * Math.max(s.h, s.flash)); s.glow.material.opacity = abierto === i ? 0 : .5 * Math.max(s.h, s.flash * .7); });
    document.body.classList.toggle('puesto-on', abierto >= 0);
    if (near) holo.antes(cam, holoK, PUESTOS, dt, abierto);   // copies the frame for the glass to blur, then the glass is drawn with the rest
    renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = ac;
    // the label: only the post under the cursor (on touch screens, all five, small); none up close
    PUESTOS.forEach((s, i) => {
      const vis = activeK > .5 && abierto < 0 && (tactil || hov === i);
      s.el.classList.toggle('is-on', vis); s.el.tabIndex = activeK > .5 && abierto < 0 ? 0 : -1;
      if (activeK < .02) return;
      s.top.getWorldPosition(v); v.project(cam);
      s.el.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px, ${(1 - v.y) / 2 * innerHeight}px) translate(-50%, calc(-100% - 10px))`;
    });
    // the sheet (portrait only; CSS hides it in landscape)
    if (abierto >= 0 && infoDe !== abierto) pintarInfo(abierto);
    info.hidden = !(abierto >= 0 && vertical); info.classList.toggle('is-on', abierto >= 0 && vertical);
  }
  // where a pixel of post i's app is on the page (client px): for checking that the app and the screen line up
  function donde(i, ax, ay, cam) { const s = PUESTOS[i], r = s.scr.rect, a = s.app.c, pw = s.mesh.geometry.parameters;
    const u = (r.x + ax / a.width * r.w) / s.scr.W, vv = 1 - (r.y + ay / a.height * r.h) / s.scr.H;
    const w = s.mesh.localToWorld(new THREE.Vector3((u - .5) * pw.width, (vv - .5) * pw.height, 0)).project(cam);
    return { x: (w.x + 1) / 2 * innerWidth, y: (1 - w.y) / 2 * innerHeight }; }
  return { scene, render, pick, click, donde, puesto, total: PUESTOS.length,
    set onPick(f) { onPick = f; }, set onCerrar(f) { onCerrar = f; },
    set abierto(i) { if (i >= 0 && i !== abierto) PUESTOS[i].scr.abrir(); abierto = i; if (i < 0) infoDe = -1; }, get abierto() { return abierto; } };
}
