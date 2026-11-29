/* Zona 03 · Desarrollo y software. Sin abrir nada: está vivo en la sala.
   · Del portátil sale un haz de luz y, encima, flota la plataforma isométrica: cuatro losas de cristal
     (SEGURIDAD, DATOS, CÓDIGO, INTERFAZ) con contenido real dibujado en cada una, unidas por haces y por
     paquetes de datos que suben. Al pasar el ratón por una losa, se eleva y su nombre se enciende.
   · Los cuatro monitores enseñan cosas de verdad: un editor con código que se escribe y se desplaza, un
     terminal con el despliegue, una consulta a la base de datos y un panel de monitorización en directo.
   · Todo en su propia escena, dibujada después de la sala y de la foto 360°.
   Datos de ejemplo (reservas de un restaurante inventado); nada de clientes ni cifras reales.        */
export function createSoftware({ THREE, renderer, P, RoundedBoxGeometry, RoomEnvironment, GLTFLoader, datosUrl = '', datosRot = 0 }) {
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
    const T = canvasTex(1024, 562), lines = src.split('\n'); let shown = 0, scroll = 0, acc = 0;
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
    const T = canvasTex(1024, 562); let n = 0, acc = 0;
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

  /* ---------- the four monitors and the laptop: screens laid over the room's ones ---------- */
  const screens = [];
  function onMonitor(y, app) {     // same transform as sala's monitor(7.62, y, -PI/2, .74, …, .6)
    const g = new THREE.Group(); g.position.copy(P(7.62, y, .74)); g.rotation.y = -Math.PI / 2; scene.add(g);
    const w = .6, hh = w * .58, m = new THREE.Mesh(new THREE.PlaneGeometry(w - .02, hh - .03), new THREE.MeshBasicMaterial({ map: app.tex, toneMapped: false }));
    m.position.set(0, .17 + hh / 2, .0115); g.add(m); screens.push(app); return m;
  }
  onMonitor(10.9, terminal()); onMonitor(10.2, editor(CODE_API, 'route.ts', 'app/api/reservas')); onMonitor(8.6, editor(CODE_UI, 'SalaEnDirecto.tsx', 'components/sala')); onMonitor(7.9, monitorizacion());
  const laptopApp = appUI(512, 318);
  const lap = new THREE.Group(); lap.position.copy(P(7.25, 9.4, .74)); lap.rotation.y = -Math.PI / 2; scene.add(lap);
  const lid = new THREE.Group(); lid.position.set(0, .012, -.11); lid.rotation.x = -.28; lap.add(lid);
  const lapScr = new THREE.Mesh(new THREE.PlaneGeometry(.29, .18), new THREE.MeshBasicMaterial({ map: laptopApp.tex, toneMapped: false })); lapScr.position.set(0, .105, .0062); lid.add(lapScr);
  screens.push(laptopApp);

  /* ---------- the isometric platform, coming out of the laptop: four real objects, each turning on its own axis ---------- */
  // a photo studio for the metal and the glass (soft boxes above, a bright horizon strip)
  const studio = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, 512); bg.addColorStop(0, '#4a4c52'); bg.addColorStop(.5, '#141518'); bg.addColorStop(1, '#060607'); g.fillStyle = bg; g.fillRect(0, 0, 1024, 512);
    const box = (x, y, w, h, a, col = '255,255,255') => { const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(.5, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x, y, w, h); };
    box(80, 20, 480, 140, 1); box(620, 40, 300, 100, .85); box(0, 218, 1024, 36, .7); box(300, 300, 460, 40, .3, '255,170,110');
    const tx = new THREE.CanvasTexture(c); tx.mapping = THREE.EquirectangularReflectionMapping; tx.colorSpace = THREE.SRGBColorSpace;
    const p2 = new THREE.PMREMGenerator(renderer), e = p2.fromEquirectangular(tx).texture; p2.dispose(); tx.dispose(); return e; })();
  scene.environment = studio; scene.environmentIntensity = 1;
  const key = new THREE.DirectionalLight(0xfff4ea, 1.6); key.position.copy(P(6.2, 8.6, 3)); scene.add(key);
  const brushed = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 64);
    for (let i = 0; i < 1400; i++) { const y = Math.random() * 64, a = .04 + Math.random() * .1; g.fillStyle = Math.random() < .5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.fillRect(0, y, 512, Math.random() < .2 ? 1 : .5); }
    const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(2, 8); return tx; })();
  const tilt = new THREE.Group(); tilt.position.copy(P(7.05, 9.4, 1.1)); tilt.rotation.z = .5; scene.add(tilt);
  const stack = new THREE.Group(); stack.rotation.y = Math.PI / 4; tilt.add(stack);
  const S = .5, GAP = .25, glowLine = new THREE.MeshBasicMaterial({ color: 0xff8a3a, toneMapped: false });
  const halo = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 8; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 8);
    gr.addColorStop(0, 'rgba(255,140,60,0)'); gr.addColorStop(.5, 'rgba(255,140,60,1)'); gr.addColorStop(1, 'rgba(255,140,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 8); return new THREE.CanvasTexture(c); })();
  const haloM = new THREE.MeshBasicMaterial({ map: halo, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  function glowFrame(parent, inset, y, w = .0035) {   // a thin orange line around the slab, with a soft halo (the glow of the render)
    const L = S - inset * 2;
    for (const [x, z, rot] of [[0, L / 2, 0], [0, -L / 2, 0], [L / 2, 0, Math.PI / 2], [-L / 2, 0, Math.PI / 2]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(L + w, w, w), glowLine); b.position.set(x, y, z); b.rotation.y = rot; parent.add(b);
      const h = new THREE.Mesh(new THREE.PlaneGeometry(L, .03), haloM); h.position.set(x, y + .001, z); h.rotation.set(-Math.PI / 2, 0, rot); parent.add(h); }
  }
  const plate = (m, h = .026) => new THREE.Mesh(new RoundedBoxGeometry(S, h, S, 4, .006), m);
  const LAYERS = [
    { k: 'SEGURIDAD', sub: 'lo que lo protege', app: secLayer(), spin: .18 },
    { k: 'DATOS', sub: 'donde se guarda todo', app: dataLayer(), spin: -.13 },
    { k: 'CÓDIGO', sub: 'lo que lo hace funcionar', app: codeLayer(), spin: .1 },
    { k: 'INTERFAZ', sub: 'lo que ves y tocas', app: appUI(512, 512), spin: -.16 },
  ];
  LAYERS.forEach((L, i) => { L.g = new THREE.Group(); L.g.position.y = i * GAP; L.base = i * GAP; L.lift = 0; stack.add(L.g);
    L.s = new THREE.Group(); L.g.add(L.s); L.ang = i * .7;
    L.hit = new THREE.Mesh(new THREE.BoxGeometry(S, .06, S), new THREE.MeshBasicMaterial({ visible: false })); L.s.add(L.hit); });
  // 1 · SEGURIDAD: anodised graphite aluminium, laser-etched hex grid that glows, orange line round the edge
  { const s = LAYERS[0].s;
    s.add(plate(new THREE.MeshPhysicalMaterial({ color: 0x2a2c31, metalness: 1, roughness: .34, roughnessMap: brushed, clearcoat: .35, clearcoatRoughness: .3 }), .03));
    const top = new THREE.Mesh(new THREE.PlaneGeometry(S - .05, S - .05), new THREE.MeshStandardMaterial({ color: 0x1a1b1f, metalness: .9, roughness: .4, emissive: 0xffffff, emissiveMap: LAYERS[0].app.tex, emissiveIntensity: .85, map: LAYERS[0].app.tex }));
    top.rotation.set(-Math.PI / 2, 0, Math.PI); top.position.y = .0152; s.add(top); glowFrame(s, .014, .016); }
  // 2 · DATOS: the Higgsfield model (server modules, database cylinders, status lights); a plate meanwhile
  const datosHold = plate(new THREE.MeshPhysicalMaterial({ color: 0x3a3c41, metalness: 1, roughness: .3, roughnessMap: brushed }), .022); LAYERS[1].s.add(datosHold);
  if (datosUrl && GLTFLoader) new GLTFLoader().load(datosUrl, gl => {
    const o = gl.scene; o.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(o), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
    const k = S / Math.max(sz.x, sz.z); o.position.set(-c.x * k, -bb.min.y * k - .012, -c.z * k); o.scale.setScalar(k); o.rotation.y = datosRot;
    o.traverse(m => { if (m.isMesh && m.material) { m.material.envMapIntensity = .9; if (m.material.normalScale) m.material.normalScale.setScalar(.5); if (m.material.map) m.material.map.anisotropy = 8; } });   // softer: the generated base plate isn't perfectly flat
    LAYERS[1].s.remove(datosHold); LAYERS[1].s.add(o); });
  // 3 · CÓDIGO: smoked glass with real code glowing inside
  { const s = LAYERS[2].s;
    const g = plate(new THREE.MeshPhysicalMaterial({ color: 0x23262c, metalness: .1, roughness: .05, transparent: true, opacity: .42, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 2.2, depthWrite: false }), .026);
    g.renderOrder = 3; s.add(g);
    const code = new THREE.Mesh(new THREE.PlaneGeometry(S - .04, S - .04), new THREE.MeshBasicMaterial({ map: LAYERS[2].app.tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    code.rotation.set(-Math.PI / 2, 0, Math.PI); code.position.y = -.002; code.renderOrder = 2; s.add(code);
    const edgeM = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .35 }); const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(S - .002, .026, S - .002)), edgeM); s.add(e); }
  // 4 · INTERFAZ: frosted white glass with the real app lit from within, on four polished posts
  { const s = LAYERS[3].s;
    const ui = new THREE.Mesh(new THREE.PlaneGeometry(S - .05, S - .05), new THREE.MeshBasicMaterial({ map: LAYERS[3].app.tex, toneMapped: false }));
    ui.rotation.set(-Math.PI / 2, 0, Math.PI); ui.position.y = .004; s.add(ui);
    const g = plate(new THREE.MeshPhysicalMaterial({ color: 0xf2f3f5, metalness: 0, roughness: .38, transparent: true, opacity: .34, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.8, depthWrite: false }), .03);
    g.renderOrder = 4; s.add(g);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(S - .002, .03, S - .002)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 })); s.add(e);
    const post = new THREE.MeshPhysicalMaterial({ color: 0xd9dce0, metalness: 1, roughness: .12 });
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, .018, 16), post); p.position.set(x * (S / 2 - .025), .024, z * (S / 2 - .025)); s.add(p); } }
  // light at the corners joining the slabs, the beam out of the laptop, packets of light rising
  const colM = new THREE.MeshBasicMaterial({ color: 0xff9a55, transparent: true, opacity: .3, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.0015, .0015, GAP * 3, 6), colM); c.position.set(x * S / 2, GAP * 1.5, z * S / 2); stack.add(c); }
  const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { uT: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform float uT; varying vec2 vUv; void main(){ float a = smoothstep(0.,.3,vUv.y) * (1.-vUv.y) * .26; a *= .8 + .2*sin(vUv.y*40. - uT*6.); gl_FragColor = vec4(vec3(1.,.58,.26)*a, 1.); }' });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(S * .7, .12, .3, 4, 1, true), beamM); beam.rotation.y = Math.PI / 4; beam.position.y = -.17; stack.add(beam);
  const NP = 80, pPos = new Float32Array(NP * 3), pSeed = new Float32Array(NP * 3);
  for (let i = 0; i < NP; i++) { const k = i % 4; pSeed[i * 3] = Math.random(); pSeed[i * 3 + 1] = (k % 2 ? 1 : -1) * S / 2; pSeed[i * 3 + 2] = (k > 1 ? 1 : -1) * S / 2; }
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,225,190,1)'); gr.addColorStop(.3, 'rgba(255,140,60,.8)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const pts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: .014, map: dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  stack.add(pts);

  /* ---------- names: dot on the slab corner, line, name + what it is ---------- */
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'piezas-svg soft-svg'); svg.setAttribute('aria-hidden', 'true'); document.body.appendChild(svg);
  LAYERS.forEach(L => {
    L.el = document.createElement('div'); L.el.className = 'soft-tag'; L.el.innerHTML = `<b>${L.k}</b><span>${L.sub}</span>`; document.body.appendChild(L.el);
    L.line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'); L.dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); L.dot.setAttribute('r', '3'); svg.append(L.line, L.dot);
  });

  /* ---------- hover: a slab lifts and its name lights up ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let hover = -1, mx = 0, my = 0;
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
  let activeK = 0, T = 0;
  const v = new THREE.Vector3(), q = new THREE.Vector3();
  function render(cam, dt, activo) {
    T += dt; activeK += ((activo ? 1 : 0) - activeK) * (1 - Math.exp(-dt * 4));
    const near = cam.position.distanceTo(tilt.position) < 4.2;
    if (near) screens.forEach(s => s.step(dt));                    // the screens only work when you're in the office
    if (near) LAYERS.forEach(L => L.app.step(dt));
    // hover
    hover = -1;
    if (activo) { ndc.set(mx / innerWidth * 2 - 1, -(my / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam);
      const hits = ray.intersectObjects(LAYERS.map(L => L.hit), false); if (hits.length) hover = LAYERS.findIndex(L => L.hit === hits[0].object); }
    document.body.classList.toggle('soft-hot', hover >= 0);
    LAYERS.forEach((L, i) => {
      L.lift += ((i === hover ? .06 : 0) - L.lift) * (1 - Math.exp(-dt * 8));
      L.g.position.y = L.base + L.lift + (reduce ? 0 : Math.sin(T * .9 + i * .8) * .01);
      if (!reduce) L.ang += L.spin * dt * (i === hover ? 2.2 : 1);          // each slab turns on its own axis, its own speed and way
      L.s.rotation.y = L.ang; L.s.rotation.z = reduce ? 0 : Math.sin(T * .6 + i) * .02;
    });
    beamM.uniforms.uT.value = T;
    for (let i = 0; i < NP; i++) { const ph = (pSeed[i * 3] + T * .12) % 1; pPos[i * 3] = pSeed[i * 3 + 1]; pPos[i * 3 + 1] = -.25 + ph * (GAP * 3 + .27); pPos[i * 3 + 2] = pSeed[i * 3 + 2]; }
    pGeo.attributes.position.needsUpdate = true;
    renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = ac;
    // labels: right of the stack, one per slab, a little line to the slab's right corner
    svg.style.opacity = activeK; const show = activeK > .02;
    tilt.updateMatrixWorld(true);
    LAYERS.forEach((L, i) => {
      L.el.style.opacity = show ? activeK * (hover < 0 || hover === i ? 1 : .45) : 0; L.el.classList.toggle('on', hover === i);
      if (!show) return;
      let x = -1e9, y = 0;                                                    // the slab corner furthest right on screen
      for (const [cx, cz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { v.set(cx * S / 2, 0, cz * S / 2); L.g.localToWorld(v); v.project(cam);
        const sx = (v.x + 1) / 2 * innerWidth; if (sx > x) { x = sx; y = (1 - v.y) / 2 * innerHeight; } }
      const lx = x + 70, ly = y;
      L.line.setAttribute('points', `${x},${y} ${x + 24},${y} ${lx},${ly}`); L.dot.setAttribute('cx', x); L.dot.setAttribute('cy', y);
      L.el.style.transform = `translate(${lx + 8}px, ${ly}px) translateY(-50%)`;
    });
  }
  return { scene, render, get hover() { return hover; } };
}
