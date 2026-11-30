/* Zona 03 · Desarrollo y software, en CUATRO PUESTOS (uno por monitor): 01 Interfaz, 02 Código, 03 Datos, 04 Seguridad.
   · Cada monitor enseña su pilar en vivo, con contenido real; encima flota su card translúcida (tipo Apple) unida a la
     pantalla por una línea fina. Al pasar el ratón, la pantalla se ilumina y la card se despliega.
   · Al tocar un puesto, la sala acerca la cámara a ese monitor (sala.js: software.puesto(i) da dónde ponerse) y la card
     se abre en grande a la izquierda. Volver / Esc / tocar fuera = vuelve a la vista de los cuatro.
   (Texto antiguo, de la versión de la torre:)
   · Del portátil sale un haz de luz y, encima, flota la plataforma isométrica: cuatro losas de cristal
     (SEGURIDAD, DATOS, CÓDIGO, INTERFAZ) con contenido real dibujado en cada una, unidas por haces y por
     paquetes de datos que suben. Al pasar el ratón por una losa, se eleva y su nombre se enciende.
   · Los cuatro monitores enseñan cosas de verdad: un editor con código que se escribe y se desplaza, un
     terminal con el despliegue, una consulta a la base de datos y un panel de monitorización en directo.
   · Todo en su propia escena, dibujada después de la sala y de la foto 360°.
   Datos de ejemplo (reservas de un restaurante inventado); nada de clientes ni cifras reales.        */
export function createSoftware({ THREE, renderer, P, RoomEnvironment }) {
  const scene = new THREE.Scene();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(renderer), .04).texture; pm.dispose();
  scene.environmentIntensity = .7;
  scene.add(new THREE.HemisphereLight(0xfff3e6, 0x1a1512, .5));
  const ac = renderer.autoClear;
  const OR = '#ff7a22', MONO = "500 {s}px 'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, Consolas, monospace";
  const mono = s => MONO.replace('{s}', s);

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
  const CODE_UI = `'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mesa } from '@/components/sala/mesa';

export function SalaEnDirecto({ salaId }: { salaId: string }) {
  const [mesas, setMesas] = useState<MesaEstado[]>([]);

  useEffect(() => {
    const ws = new WebSocket(\`\${WS_URL}/salas/\${salaId}\`);
    ws.onmessage = (e) => {
      const cambio = JSON.parse(e.data) as CambioMesa;
      setMesas((prev) => prev.map((m) =>
        m.id === cambio.mesaId ? { ...m, estado: cambio.estado } : m));
    };
    return () => ws.close();
  }, [salaId]);

  const libres = mesas.filter((m) => m.estado === 'libre').length;

  return (
    <section className="grid gap-4">
      <header className="flex items-baseline justify-between">
        <h2 className="text-2xl font-semibold tracking-tight">Hoy</h2>
        <span className="text-sm text-neutral-500">{libres} libres</span>
      </header>
      <div className="grid grid-cols-4 gap-2">
        <AnimatePresence>
          {mesas.map((m) => (
            <motion.div key={m.id} layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}>
              <Mesa {...m} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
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
  const TERM = [
    ['$ ', 'git push origin main'], ['', 'Enumerating objects: 24, done.'], ['', 'Writing objects: 100% (13/13), 4.12 KiB | 4.12 MiB/s'],
    ['', 'To github.com:estudio/reservas.git   8f3c2a1..b71e9d4  main -> main'], ['$ ', 'npm run test'],
    ['ok', '✓ reservas › crea una reserva y asigna la mesa más pequeña (38 ms)'], ['ok', '✓ reservas › rechaza teléfonos no válidos (4 ms)'],
    ['ok', '✓ reservas › devuelve 409 si la sala está completa (12 ms)'], ['ok', '✓ seguridad › limita a 10 peticiones por minuto (51 ms)'],
    ['ok', '✓ whatsapp › envía la plantilla de confirmación (9 ms)'], ['', 'Tests: 24 passed, 24 total · Time: 2.31 s'],
    ['$ ', 'npm run build'], ['', '▲ Next.js · Creating an optimized production build ...'], ['ok', '✓ Compiled successfully'],
    ['', 'Route (app)                    Size     First Load JS'], ['', '┌ ○ /                          5.2 kB          92 kB'],
    ['', '├ ƒ /api/reservas              0 B             0 B'], ['', '└ ○ /sala                      8.9 kB          97 kB'],
    ['$ ', 'deploy --prod'], ['', 'Uploading build ... done'], ['ok', '✓ Production: listo en 41 s'], ['', ''],
  ];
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

  /* editor (VS Code-like): tabs, gutter, code typing and scrolling, minimap, status bar */
  function editor(src, file, lang) {
    const T = canvasTex(1024, 562), lines = src.split('\n'); let shown = 20, scroll = 0, acc = 0;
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
      // minimap
      g.fillStyle = '#18191f'; g.fillRect(920, 34, 104, H - 58);
      for (let i = 0; i < lines.length; i++) { const L = lines[i].length; if (!L) continue; g.fillStyle = i < shown ? 'rgba(201,196,186,.35)' : 'rgba(201,196,186,.12)';
        g.fillRect(930 + (lines[i].search(/\S/) * 1.2), 40 + i * 6, Math.min(80, L * 1.1), 3); }
      g.fillStyle = 'rgba(255,122,34,.18)'; g.fillRect(920, 40 + scroll * 6, 104, 26 * 6);
      g.font = mono(12); g.fillStyle = '#8d8a84'; g.fillText(`Ln ${shown}, Col ${Math.floor(acc * 40) + 1}   UTF-8   ${lang === 'sql' ? 'SQL' : 'TypeScript'}`, 18, H - 8);
      g.fillStyle = OR; g.fillText('● main', W - 90, H - 8);
      T.t.needsUpdate = true;
    };
    return { tex: T.t, step(dt) {
      acc += dt * 2.2; if (acc >= 1) { acc = 0; shown++; if (shown > lines.length + 6) { shown = 1; scroll = 0; } }
      const target = Math.max(0, Math.min(shown, lines.length) - 20); scroll += (target - scroll) * Math.min(1, dt * 3); draw(); } };
  }
  function terminal() {
    const T = canvasTex(1024, 562); let n = 12, acc = 0;
    const draw = () => { const g = T.g; g.fillStyle = '#0d0e11'; g.fillRect(0, 0, 1024, 562);
      g.fillStyle = '#17181d'; g.fillRect(0, 0, 1024, 34); for (const [i, c] of [['#ff5f57'], ['#febc2e'], ['#28c840']].entries()) { g.fillStyle = c[0]; g.beginPath(); g.arc(22 + i * 22, 17, 6, 0, 7); g.fill(); }
      g.font = mono(13); g.fillStyle = '#8d8a84'; g.fillText('zsh — ~/estudio/reservas', 420, 22);
      const vis = TERM.slice(Math.max(0, n - 24), n);
      vis.forEach(([k, t], i) => { const y = 62 + i * 20; g.font = mono(15);
        if (k === '$ ') { g.fillStyle = OR; g.fillText('❯', 20, y); g.fillStyle = '#f1efea'; g.fillText(t, 42, y); }
        else { g.fillStyle = k === 'ok' ? '#7bd88f' : '#a9a59c'; g.fillText(t, 20, y); } });
      if (Math.floor(performance.now() / 500) % 2) { g.fillStyle = OR; g.fillRect(20, 62 + vis.length * 20 - 14, 9, 18); }
      T.t.needsUpdate = true; };
    return { tex: T.t, step(dt) { acc += dt; if (acc > .55) { acc = 0; n++; if (n > TERM.length + 4) n = 0; } draw(); } };
  }
  function sqlPanel() {
    const T = canvasTex(1024, 562); let hi = 0, acc = 0;
    const draw = () => { const g = T.g; g.fillStyle = '#121317'; g.fillRect(0, 0, 1024, 562);
      SQL.split('\n').forEach((l, i) => paintCode(g, 22, 34 + i * 19, l, 14, true));
      const y0 = 268, cols = [['franja', 22], ['reservas', 220], ['comensales', 420], ['media_mesa', 640]];
      g.fillStyle = '#1b1c22'; g.fillRect(14, y0 - 22, 996, 30); g.font = '700 13px ' + MONO.split('px ')[1];
      cols.forEach(([c, x]) => { g.fillStyle = '#8d8a84'; g.fillText(c, x, y0); });
      SQL_ROWS.forEach((r, i) => { const y = y0 + 30 + i * 27; if (i === hi) { g.fillStyle = 'rgba(255,122,34,.12)'; g.fillRect(14, y - 18, 996, 26); }
        g.font = mono(14); r.forEach((v, j) => { g.fillStyle = j === 0 ? '#f1efea' : i === hi ? OR : '#c9c4ba'; g.fillText(v, cols[j][1], y); });
        g.fillStyle = 'rgba(255,122,34,.55)'; g.fillRect(820, y - 12, +r[1] * 6, 10); });
      g.font = mono(12); g.fillStyle = '#7bd88f'; g.fillText('8 filas · 14 ms', 22, 548); T.t.needsUpdate = true; };
    return { tex: T.t, step(dt) { acc += dt; if (acc > .7) { acc = 0; hi = (hi + 1) % SQL_ROWS.length; } draw(); } };
  }
  function monitorizacion() {
    const T = canvasTex(1024, 562), N = 120, rps = Array.from({ length: N }, (_, i) => 40 + 18 * Math.sin(i / 9) + Math.random() * 10), lat = rps.map(v => 60 + v * .4 + Math.random() * 12); let acc = 0;
    const chart = (g, x, y, w, h, d, col, min, max, title, unit) => {
      g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(x, y + h * k / 4); g.lineTo(x + w, y + h * k / 4); g.stroke(); }
      const px = i => x + w * i / (N - 1), py = v => y + h - h * (v - min) / (max - min);
      const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, col.replace('1)', '.28)')); gr.addColorStop(1, col.replace('1)', '0)'));
      g.beginPath(); g.moveTo(px(0), y + h); d.forEach((v, i) => g.lineTo(px(i), py(v))); g.lineTo(px(N - 1), y + h); g.fillStyle = gr; g.fill();
      g.beginPath(); d.forEach((v, i) => i ? g.lineTo(px(i), py(v)) : g.moveTo(px(i), py(v))); g.strokeStyle = col; g.lineWidth = 2; g.stroke();
      g.font = mono(13); g.fillStyle = '#8d8a84'; g.fillText(title, x, y - 12); g.font = '700 22px ' + MONO.split('px ')[1]; g.fillStyle = '#f1efea'; g.textAlign = 'right'; g.fillText(d[N - 1].toFixed(0) + unit, x + w, y - 10); g.textAlign = 'left';
    };
    const draw = () => { const g = T.g; g.fillStyle = '#111216'; g.fillRect(0, 0, 1024, 562);
      g.font = mono(13); g.fillStyle = '#7bd88f'; g.fillText('● Producción · todo operativo', 22, 30); g.fillStyle = '#8d8a84'; g.fillText('últimos 10 min', 870, 30);
      chart(g, 22, 84, 980, 170, rps, 'rgba(255,122,34,1)', 0, 90, 'Peticiones por segundo', ' rps');
      chart(g, 22, 330, 620, 170, lat, 'rgba(231,227,218,1)', 0, 140, 'Latencia p95', ' ms');
      const kpi = [['Disponibilidad', '99.98%'], ['Errores', '0.02%'], ['Caché', '94%']];
      kpi.forEach(([k, v], i) => { const y = 340 + i * 62; g.fillStyle = '#17181d'; g.fillRect(672, y - 24, 330, 50); g.font = mono(12); g.fillStyle = '#8d8a84'; g.fillText(k, 688, y - 4);
        g.font = '700 20px ' + MONO.split('px ')[1]; g.fillStyle = i === 0 ? '#7bd88f' : '#f1efea'; g.fillText(v, 688, y + 18); });
      T.t.needsUpdate = true; };
    return { tex: T.t, step(dt) { acc += dt; if (acc > .25) { acc = 0; rps.shift(); rps.push(Math.max(8, rps[N - 1] + (Math.random() - .48) * 9)); lat.shift(); lat.push(60 + rps[N - 1] * .4 + Math.random() * 14); } draw(); } };
  }
  // the app the stack comes out of (laptop) and its top layer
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
    return { tex: T.t, step(dt) { t += dt; nueva += dt * 1.5; if (t > 5) { t = 0; nueva = 0; ocup[Math.floor(Math.random() * 8)] ^= 1;
      const h2 = 21 + Math.floor(Math.random() * 3), mm = ['00', '15', '30', '45'][Math.floor(Math.random() * 4)]; filas.unshift([`${h2}:${mm}`, `Mesa ${1 + Math.floor(Math.random() * 8)} · ${2 + Math.floor(Math.random() * 4)} personas`, Math.random() < .5 ? 'WhatsApp' : 'Web']); filas.length = 4; } draw(); } };
  }
  function codeLayer() {   // the CÓDIGO slab: code scrolling under glass
    const T = canvasTex(512, 512), lines = CODE_API.split('\n'); let s = 0;
    const draw = () => { const g = T.g; g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
      const first = Math.floor(s), off = (s - first) * 17;
      for (let i = 0; i < 32; i++) { const n = (first + i) % lines.length; const y = 18 + i * 17 - off; g.font = mono(11); g.fillStyle = '#4a4d55'; g.fillText(String(n + 1).padStart(3), 10, y); paintCode(g, 44, y, lines[n], 11.5); }
      const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.12, 'rgba(0,0,0,0)'); gr.addColorStop(.88, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
      g.fillStyle = gr; g.fillRect(0, 0, 512, 512); T.t.needsUpdate = true; };
    return { tex: T.t, step(dt) { s = (s + dt * 1.6) % lines.length; draw(); } };
  }
  function dataLayer() {
    const T = canvasTex(512, 512); let hi = 0, acc = 0;
    const rows = [['r_8f21', '21:00', 'M4', '2', 'whatsapp'], ['r_8f22', '21:30', 'M6', '4', 'web'], ['r_8f23', '22:00', 'M1', '3', 'whatsapp'], ['r_8f24', '22:15', 'M7', '2', 'web'],
      ['r_8f25', '22:30', 'M2', '5', 'telefono'], ['r_8f26', '22:45', 'M3', '2', 'web'], ['r_8f27', '23:00', 'M8', '4', 'whatsapp'], ['r_8f28', '23:15', 'M5', '2', 'web'], ['r_8f29', '23:30', 'M4', '3', 'web']];
    const draw = () => { const g = T.g; g.fillStyle = '#121317'; g.fillRect(0, 0, 512, 512);
      g.font = mono(12); g.fillStyle = OR; g.fillText('reservas', 20, 30); g.fillStyle = '#8d8a84'; g.fillText('· 9 filas · índice (hora, mesa_id)', 92, 30);
      const cx = [20, 116, 196, 262, 330]; ['id', 'hora', 'mesa', 'pax', 'canal'].forEach((c, j) => { g.fillStyle = '#6b6e76'; g.fillText(c, cx[j], 62); });
      g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(16, 70, 480, 1);
      rows.forEach((r, i) => { const y = 96 + i * 44; if (i === hi) { g.fillStyle = 'rgba(255,122,34,.14)'; g.fillRect(16, y - 22, 480, 36); }
        r.forEach((v, j) => { g.font = mono(13); g.fillStyle = i === hi && j === 0 ? OR : j === 0 ? '#8d8a84' : '#e7e3da'; g.fillText(v, cx[j], y); });
        g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(16, y + 13, 480, 1); });
      T.t.needsUpdate = true; };
    return { tex: T.t, step(dt) { acc += dt; if (acc > .45) { acc = 0; hi = (hi + 1) % rows.length; } draw(); } };
  }
  function secLayer() {
    const T = canvasTex(512, 512); let t = 0;
    const draw = () => { const g = T.g; g.fillStyle = '#101115'; g.fillRect(0, 0, 512, 512);
      const R = 22, hx = R * Math.sqrt(3), scan = (t * 120) % 640 - 64;
      for (let row = -1; row < 15; row++) for (let col = -1; col < 13; col++) {
        const x = col * hx + (row % 2) * hx / 2, y = row * R * 1.5, d = Math.abs(y - scan), k = Math.max(0, 1 - d / 60);
        g.beginPath(); for (let a = 0; a < 6; a++) { const an = Math.PI / 6 + a * Math.PI / 3; g.lineTo(x + Math.cos(an) * (R - 2), y + Math.sin(an) * (R - 2)); } g.closePath();
        g.strokeStyle = `rgba(255,${122 + 80 * k},${34 + 60 * k},${.12 + .7 * k})`; g.lineWidth = 1.2; g.stroke(); }
      g.fillStyle = 'rgba(16,17,21,.86)'; g.beginPath(); g.roundRect(96, 186, 320, 140, 14); g.fill(); g.strokeStyle = 'rgba(255,122,34,.5)'; g.stroke();
      // lock
      g.strokeStyle = OR; g.lineWidth = 4; g.beginPath(); g.arc(150, 240, 14, Math.PI, 0); g.stroke(); g.fillStyle = OR; g.fillRect(130, 240, 40, 32);
      g.font = '700 14px ' + MONO.split('px ')[1]; g.fillStyle = '#f1efea'; g.fillText('TLS 1.3 · AES-256-GCM', 186, 232);
      g.font = mono(12); g.fillStyle = '#a9a59c'; g.fillText('CSP · HSTS · rate limit 10/min', 186, 256); g.fillText('datos cifrados en reposo', 186, 278);
      g.fillStyle = '#7bd88f'; g.fillText('✓ 0 vulnerabilidades', 186, 304);
      g.fillStyle = 'rgba(255,122,34,.35)'; g.fillRect(0, scan - 1, 512, 2); T.t.needsUpdate = true; };
    return { tex: T.t, step(dt) { t += dt; draw(); } };
  }

  /* ---------- two more screens: the app in wide (admin) and the security console ---------- */
  function appWide() {
    const T = canvasTex(1024, 562); let t = 0, nueva = 1;
    const ocup = [0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0];
    const filas = [['21:00', 'Mesa 4', '2 personas', 'WhatsApp'], ['21:30', 'Mesa 6', '4 personas', 'Web'], ['22:00', 'Mesa 1', '3 personas', 'WhatsApp'], ['22:15', 'Mesa 7', '2 personas', 'Web'], ['22:30', 'Mesa 2', '5 personas', 'Teléfono']];
    const draw = () => { const g = T.g; g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, 1024, 562);
      g.fillStyle = '#16181d'; g.fillRect(0, 0, 190, 562);
      g.fillStyle = '#f1efea'; g.font = '800 17px system-ui, sans-serif'; g.fillText('Reservas', 24, 40);
      ['Hoy', 'Sala', 'Clientes', 'Mensajes', 'Ajustes'].forEach((s, i) => { const y = 92 + i * 44; if (!i) { g.fillStyle = 'rgba(255,122,34,.16)'; g.beginPath(); g.roundRect(12, y - 24, 166, 36, 9); g.fill(); }
        g.fillStyle = i ? 'rgba(241,239,234,.62)' : OR; g.font = '600 14px system-ui, sans-serif'; g.fillText(s, 28, y); });
      g.fillStyle = '#14161b'; g.font = '800 30px system-ui, sans-serif'; g.fillText('Hoy · Sala principal', 222, 52);
      const libres = ocup.filter(o => !o).length; g.font = '600 13px system-ui, sans-serif'; g.fillStyle = '#8a857c'; g.fillText(`${libres} libres · ${12 - libres} ocupadas · cierre 00:30`, 222, 78);
      ocup.forEach((o, i) => { const x = 222 + (i % 4) * 106, y = 100 + Math.floor(i / 4) * 96; g.fillStyle = o ? OR : '#e5e1d9'; g.beginPath(); g.roundRect(x, y, 94, 84, 14); g.fill();
        g.fillStyle = o ? '#fff' : '#8a857c'; g.font = '700 18px system-ui, sans-serif'; g.fillText(String(i + 1), x + 12, y + 28); g.font = '600 11px system-ui, sans-serif'; g.fillText(o ? 'ocupada' : 'libre', x + 12, y + 70); });
      g.fillStyle = '#8a857c'; g.font = '700 11px system-ui, sans-serif'; g.fillText('PRÓXIMAS', 668, 112);
      filas.forEach((f, i) => { const y = 128 + i * 64 - (i === 0 ? (1 - Math.min(1, nueva)) * 24 : 0); g.globalAlpha = i === 0 ? Math.min(1, nueva) : 1;
        g.fillStyle = '#fff'; g.beginPath(); g.roundRect(668, y, 330, 54, 12); g.fill();
        g.fillStyle = '#14161b'; g.font = '800 17px system-ui, sans-serif'; g.fillText(f[0], 684, y + 33); g.font = '600 14px system-ui, sans-serif'; g.fillText(f[1], 756, y + 25);
        g.fillStyle = '#8a857c'; g.font = '500 12px system-ui, sans-serif'; g.fillText(f[2], 756, y + 42);
        g.fillStyle = f[3] === 'WhatsApp' ? '#1f9d55' : '#8a857c'; g.font = '700 12px system-ui, sans-serif'; g.textAlign = 'right'; g.fillText(f[3], 984, y + 33); g.textAlign = 'left'; g.globalAlpha = 1; });
      g.fillStyle = '#14161b'; g.beginPath(); g.roundRect(222, 404, 412, 120, 14); g.fill();
      g.fillStyle = 'rgba(241,239,234,.6)'; g.font = '600 12px system-ui, sans-serif'; g.fillText('Ocupación de la semana (ejemplo)', 240, 430);
      [42, 55, 48, 61, 74, 92, 88].forEach((v, i) => { const h = v * .8; g.fillStyle = i === 5 ? OR : 'rgba(241,239,234,.28)'; g.beginPath(); g.roundRect(244 + i * 54, 510 - h, 34, h, 6); g.fill(); });
      T.t.needsUpdate = true; };
    return { tex: T.t, step(dt) { t += dt; nueva += dt * 1.6; if (t > 4.5) { t = 0; nueva = 0; ocup[Math.floor(Math.random() * 12)] ^= 1;
      const hh = 21 + Math.floor(Math.random() * 3), mm = ['00', '15', '30', '45'][Math.floor(Math.random() * 4)];
      filas.unshift([`${hh}:${mm}`, `Mesa ${1 + Math.floor(Math.random() * 12)}`, `${2 + Math.floor(Math.random() * 4)} personas`, Math.random() < .5 ? 'WhatsApp' : 'Web']); filas.length = 5; } draw(); } };
  }
  function seguridad() {
    const T = canvasTex(1024, 562); let t = 0, acc = 0; const log = [];
    const evts = [['BLOQUEADO', 'demasiadas peticiones · 185.***.***.12', 'warn'], ['OK', 'login con 2FA · panel', 'ok'], ['BLOQUEADO', 'inyección SQL en /api/reservas', 'warn'], ['OK', 'copia de seguridad cifrada · 3,2 GB', 'ok'],
      ['OK', 'certificado TLS renovado · 89 días', 'ok'], ['BLOQUEADO', 'origen no permitido (CORS)', 'warn'], ['OK', 'dependencias auditadas · 0 vulnerabilidades', 'ok'], ['BLOQUEADO', 'bot sin user-agent · /contacto', 'warn']];
    const checks = ['TLS 1.3 + HSTS', 'Cabeceras CSP y CORS', 'Límite: 10 peticiones/min', 'Contraseñas con Argon2', 'Copias cifradas cada noche', 'Auditoría de dependencias'];
    const draw = () => { const g = T.g; g.fillStyle = '#0f1013'; g.fillRect(0, 0, 1024, 562);
      // shield with a scan over a hex mesh
      const R = 16, hx = R * Math.sqrt(3), scan = (t * 90) % 560 - 40;
      g.save(); g.beginPath(); g.rect(0, 0, 400, 562); g.clip();
      for (let row = -1; row < 25; row++) for (let col = -1; col < 9; col++) { const x = col * hx + (row % 2) * hx / 2, y = row * R * 1.5, k = Math.max(0, 1 - Math.abs(y - scan) / 70);
        g.beginPath(); for (let a = 0; a < 6; a++) { const an = Math.PI / 6 + a * Math.PI / 3; g.lineTo(x + Math.cos(an) * (R - 2), y + Math.sin(an) * (R - 2)); } g.closePath();
        g.strokeStyle = `rgba(255,${122 + 80 * k},${34 + 60 * k},${.1 + .6 * k})`; g.lineWidth = 1.2; g.stroke(); }
      g.fillStyle = 'rgba(255,122,34,.4)'; g.fillRect(0, scan - 1, 400, 2); g.restore();
      g.fillStyle = 'rgba(15,16,19,.82)'; g.beginPath(); g.roundRect(70, 196, 260, 170, 18); g.fill(); g.strokeStyle = 'rgba(255,122,34,.6)'; g.lineWidth = 1.5; g.stroke();
      g.strokeStyle = OR; g.lineWidth = 6; g.beginPath(); g.arc(200, 262, 22, Math.PI, 0); g.stroke(); g.fillStyle = OR; g.beginPath(); g.roundRect(170, 262, 60, 46, 8); g.fill();
      g.font = '700 15px system-ui, sans-serif'; g.fillStyle = '#f1efea'; g.textAlign = 'center'; g.fillText('Protegido', 200, 338); g.font = '500 12px system-ui, sans-serif'; g.fillStyle = '#7bd88f'; g.fillText('● todo en orden', 200, 356); g.textAlign = 'left';
      // checks
      g.font = '700 12px system-ui, sans-serif'; g.fillStyle = '#8d8a84'; g.fillText('PROTECCIONES ACTIVAS', 430, 40);
      checks.forEach((c, i) => { const y = 72 + i * 30; g.fillStyle = '#7bd88f'; g.font = mono(15); g.fillText('✓', 430, y); g.fillStyle = '#e7e3da'; g.font = '500 15px system-ui, sans-serif'; g.fillText(c, 456, y); });
      // live log
      g.font = '700 12px system-ui, sans-serif'; g.fillStyle = '#8d8a84'; g.fillText('REGISTRO EN DIRECTO', 430, 278);
      log.slice(-8).forEach(([k, m, s], i) => { const y = 306 + i * 30; g.fillStyle = s === 'warn' ? OR : '#7bd88f'; g.font = '700 ' + MONO.split('500 ')[1].replace('{s}', 12);
        g.fillText(k, 430, y); g.fillStyle = '#c9c4ba'; g.font = mono(13); g.fillText(m, 540, y); });
      T.t.needsUpdate = true; };
    return { tex: T.t, step(dt) { t += dt; acc += dt; if (acc > 1.1) { acc = 0; log.push(evts[Math.floor(Math.random() * evts.length)]); if (log.length > 30) log.shift(); } draw(); } };
  }

  /* ---------- the four posts ---------- */
  const PUESTOS = [
    { y: 10.9, n: '01', k: 'Interfaz', d: 'Lo que ves y tocas.', p: ['Diseño de pantallas a medida', 'Experiencia de usuario', 'Animación e interacción'], app: appWide() },
    { y: 10.2, n: '02', k: 'Código', d: 'Lo que lo hace funcionar.', p: ['Programación a medida', 'Rápido y fácil de mantener', 'Webs, apps y software'], app: editor(CODE_API, 'route.ts', 'app/api/reservas') },
    { y: 8.6, n: '03', k: 'Datos', d: 'Donde se guarda todo.', p: ['Bases de datos', 'Paneles y métricas', 'Automatizaciones'], app: sqlPanel() },
    { y: 7.9, n: '04', k: 'Seguridad', d: 'Lo que lo protege.', p: ['Cifrado de extremo a extremo', 'Copias de seguridad', 'Protección frente a ataques'], app: seguridad() },
  ];
  const screens = [];
  PUESTOS.forEach((s, i) => {      // same transform as sala's monitor(7.62, y, -PI/2, .74, …, .6)
    const g = new THREE.Group(); g.position.copy(P(7.62, s.y, .74)); g.rotation.y = -Math.PI / 2; scene.add(g);
    const w = .6, hh = w * .58;
    s.mat = new THREE.MeshBasicMaterial({ map: s.app.tex, toneMapped: false, color: 0xd8d8d8 });
    s.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w - .02, hh - .03), s.mat); s.mesh.position.set(0, .17 + hh / 2, .0115); g.add(s.mesh);
    // a soft glow round the screen when you're on it
    s.glow = new THREE.Mesh(new THREE.PlaneGeometry(w + .14, hh + .14), new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
      map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 18, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.0)'); gr.addColorStop(.6, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })() }));
    s.glow.position.set(0, .17 + hh / 2, .006); g.add(s.glow);
    s.top = new THREE.Object3D(); s.top.position.set(0, .17 + hh + .01, .01); g.add(s.top);          // where the card's line lands
    s.left = new THREE.Object3D(); s.left.position.set(-(w / 2), .17 + hh / 2, .01); g.add(s.left);
    screens.push(s.app); s.h = 0;
  });
  const laptopApp = appUI(512, 318);
  const lap = new THREE.Group(); lap.position.copy(P(7.25, 9.4, .74)); lap.rotation.y = -Math.PI / 2; scene.add(lap);
  const lid = new THREE.Group(); lid.position.set(0, .012, -.11); lid.rotation.x = -.28; lap.add(lid);
  const lapScr = new THREE.Mesh(new THREE.PlaneGeometry(.29, .18), new THREE.MeshBasicMaterial({ map: laptopApp.tex, toneMapped: false })); lapScr.position.set(0, .105, .0062); lid.add(lapScr);
  screens.push(laptopApp);

  /* ---------- the cards (DOM, translucent) and their lines ---------- */
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'puesto-svg'); svg.setAttribute('aria-hidden', 'true'); document.body.appendChild(svg);
  PUESTOS.forEach((s, i) => {
    s.el = document.createElement('button'); s.el.type = 'button'; s.el.className = 'puesto'; s.el.setAttribute('aria-label', `${s.k}: ${s.d} Ver de cerca`);
    s.el.innerHTML = `<span class="puesto__n">${s.n}</span><b class="puesto__k">${s.k}</b><span class="puesto__d">${s.d}</span><ul class="puesto__p">${s.p.map(x => `<li>${x}</li>`).join('')}</ul>`;
    s.el.addEventListener('pointerenter', () => { hoverCard = i; }); s.el.addEventListener('pointerleave', () => { if (hoverCard === i) hoverCard = -1; });
    s.el.addEventListener('click', e => { e.stopPropagation(); onPick && onPick(i); });
    for (const ev of ['wheel', 'pointerdown']) s.el.addEventListener(ev, e => e.stopPropagation());
    document.body.appendChild(s.el);
    s.line = document.createElementNS('http://www.w3.org/2000/svg', 'line'); s.dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); s.dot.setAttribute('r', '3'); svg.append(s.line, s.dot);
  });
  let hoverCard = -1, onPick = null, abierto = -1;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let mx = -1, my = -1;
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
  function pick(e, cam) { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam);
    const h = ray.intersectObjects(PUESTOS.map(s => s.mesh), false); return h.length ? PUESTOS.findIndex(s => s.mesh === h[0].object) : -1; }
  // where the camera goes to look at post i up close (the monitor sits right of centre, the card opens on the left)
  const puesto = i => ({ pos: P(6.98, PUESTOS[i].y + .05, 1.12), look: P(7.62, PUESTOS[i].y + .2, 1.06) });

  let activeK = 0, T = 0; const v = new THREE.Vector3();
  function render(cam, dt, activo) {
    activo = activo || abierto >= 0;                                   // flying to or from a post keeps the cards on
    T += dt; activeK += ((activo ? 1 : 0) - activeK) * (1 - Math.exp(-dt * 4));
    const near = cam.position.distanceTo(P(7.2, 9.4, 1)) < 4.2;
    if (near) screens.forEach(s => s.step(dt));                       // the screens only work when you're in the office
    let hov = hoverCard; if (hov < 0 && activo && abierto < 0 && mx >= 0) hov = pick({ clientX: mx, clientY: my }, cam);
    document.body.classList.toggle('soft-hot', activo && hov >= 0 && abierto < 0);
    PUESTOS.forEach((s, i) => { const on = abierto === i || (abierto < 0 && hov === i); s.h += ((on ? 1 : 0) - s.h) * (1 - Math.exp(-dt * 7));
      s.mat.color.setScalar(.84 + .16 * s.h); s.glow.material.opacity = .55 * s.h; });
    document.body.classList.toggle('puesto-on', abierto >= 0);
    renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = ac;
    // cards: above their monitor; the open one goes big on the left
    svg.style.opacity = activeK;
    PUESTOS.forEach((s, i) => {
      const vis = activeK > .02 && (abierto < 0 || abierto === i);
      s.el.style.opacity = vis ? (abierto === i ? Math.min(1, activeK * 1.4) : activeK) : 0; s.el.style.pointerEvents = vis && activeK > .5 ? '' : 'none';
      s.el.classList.toggle('is-on', abierto < 0 && hov === i); s.el.classList.toggle('is-open', abierto === i);
      if (!vis) { s.line.style.opacity = 0; s.dot.style.opacity = 0; return; }
      s.top.getWorldPosition(v); v.project(cam); const tx = (v.x + 1) / 2 * innerWidth, ty = (1 - v.y) / 2 * innerHeight;
      let cx, cy;
      if (abierto === i) { s.left.getWorldPosition(v); v.project(cam); const lx = (v.x + 1) / 2 * innerWidth, ly = (1 - v.y) / 2 * innerHeight;
        cx = 32; cy = innerHeight / 2; s.el.style.transform = `translate(${cx}px, ${cy}px) translateY(-50%)`;
        s.line.setAttribute('x1', cx + s.el.offsetWidth); s.line.setAttribute('y1', cy); s.line.setAttribute('x2', lx); s.line.setAttribute('y2', ly); s.dot.setAttribute('cx', lx); s.dot.setAttribute('cy', ly); }
      else { cx = tx; cy = ty - 92; s.el.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -100%)`;
        s.line.setAttribute('x1', tx); s.line.setAttribute('y1', cy); s.line.setAttribute('x2', tx); s.line.setAttribute('y2', ty); s.dot.setAttribute('cx', tx); s.dot.setAttribute('cy', ty); }
      s.line.style.opacity = 1; s.dot.style.opacity = 1;
    });
  }
  return { scene, render, pick, puesto, set onPick(f) { onPick = f; }, set abierto(i) { abierto = i; }, get abierto() { return abierto; } };
}
