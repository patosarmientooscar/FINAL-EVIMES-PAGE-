/* ==========================================================================
   lab/plataforma-paneles.js — los seis programas de la zona 03 (js/lab/plataforma.js), cada uno dibujado en su lienzo.
   No son capturas: cada panel es un programa pequeño que se mueve solo (datos de ejemplo, generados aquí).
   Cada uno: { id, nombre, frase, color, crear(color) → pinta(g, t) } · el lienzo mide PW × PH (g ya viene escalado).
   ========================================================================== */
export const PW = 800, PH = 500;
const FUENTE = '"Schibsted Lateral", "Schibsted Grotesk", system-ui, sans-serif';
const fnt = (peso, px) => `${peso} ${px}px ${FUENTE}`;
const FONDO = '#06070b';
const euros = n => Math.round(n).toLocaleString('es-ES') + ' €';
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
function semilla(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function caja(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function lineas(g, txt, x, y, ancho, alto) {   // wraps a sentence into lines (word by word)
  const pal = txt.split(' '); let l = '', n = 0;
  for (const p of pal) { const prueba = l ? l + ' ' + p : p; if (g.measureText(prueba).width > ancho && l) { g.fillText(l, x, y + n * alto); n++; l = p; } else l = prueba; }
  if (l) g.fillText(l, x, y + n * alto); return n + 1;
}

/* ---------- reparto: furgonetas por un mapa de la ciudad ---------- */
function crearReparto(color) {
  const r = semilla(7), XS = [40, 130, 225, 300, 395, 470, 560, 655, 760], YS = [92, 170, 250, 318, 400, 470];
  const ruta = () => { let i = Math.floor(r() * XS.length), j = Math.floor(r() * YS.length); const pts = [[XS[i], YS[j]]];
    for (let k = 0; k < 9; k++) { if (r() < .5) i = Math.max(0, Math.min(XS.length - 1, i + (r() < .5 ? -1 : 1) * (1 + Math.floor(r() * 2))));
      else j = Math.max(0, Math.min(YS.length - 1, j + (r() < .5 ? -1 : 1))); const u = pts[pts.length - 1]; if (u[0] !== XS[i] || u[1] !== YS[j]) pts.push([XS[i], YS[j]]); }
    const lens = [0]; for (let k = 1; k < pts.length; k++) lens.push(lens[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    return { pts, lens, total: Math.max(1, lens[lens.length - 1]), v: 46 + r() * 26, f: r() }; };
  const rutas = Array.from({ length: 4 }, ruta);
  const en = (ru, d) => { const T = 2 * ru.total; d = ((d % T) + T) % T; if (d > ru.total) d = T - d;   // there and back
    let k = 1; while (k < ru.lens.length - 1 && ru.lens[k] < d) k++; if (ru.pts.length < 2) return ru.pts[0];
    const a = ru.pts[k - 1], b = ru.pts[k], s = (d - ru.lens[k - 1]) / ((ru.lens[k] - ru.lens[k - 1]) || 1);
    return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]; };
  const rio = x => 300 + Math.sin(x / 130) * 40;
  return function pinta(g, t) {
    g.fillStyle = FONDO; g.fillRect(0, 0, PW, PH);
    g.fillStyle = '#0a1322'; g.beginPath(); g.moveTo(0, rio(0) - 34);   // the river
    for (let x = 0; x <= PW; x += 20) g.lineTo(x, rio(x) - 34); for (let x = PW; x >= 0; x -= 20) g.lineTo(x, rio(x) + 22); g.fill();
    g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,.13)';   // the street grid, two avenues brighter
    for (const x of XS) { g.beginPath(); g.moveTo(x, 56); g.lineTo(x, PH); g.stroke(); }
    for (const y of YS) { g.beginPath(); g.moveTo(0, y); g.lineTo(PW, y); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 470); g.lineTo(560, 60); g.stroke(); g.beginPath(); g.moveTo(300, PH); g.lineTo(PW, 150); g.stroke();
    rutas.forEach((ru, n) => {
      const d = t * ru.v + ru.f * ru.total * 2;
      g.strokeStyle = rgba(color, .3); g.lineWidth = 2.5; g.beginPath(); ru.pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
      for (let k = 0; k < 26; k++) { const [x, y] = en(ru, d - k * 6); g.fillStyle = rgba(color, .55 * (1 - k / 26)); g.fillRect(x - 2, y - 2, 4, 4); }   // the trail
      const fin = ru.pts[ru.pts.length - 1], ph = (t * .8 + n * .3) % 1;   // where it's going: a ring that opens
      g.strokeStyle = rgba(color, (1 - ph) * .7); g.lineWidth = 2; g.beginPath(); g.arc(fin[0], fin[1], 6 + ph * 22, 0, 7); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(fin[0], fin[1], 3, 0, 7); g.fill();
      const [x, y] = en(ru, d); g.fillStyle = rgba(color, .22); g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill();
      g.fillStyle = color; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill();
      if (n === 0) {   // the first van carries its time to arrive
        const T = 2 * ru.total, pos = ((d % T) + T) % T, falta = pos < ru.total ? ru.total - pos : T - pos, min = Math.max(1, Math.round(falta / ru.v / 3));
        g.font = fnt(700, 15); const txt = `Llega en ${min} min`, w = g.measureText(txt).width + 22, bx = Math.min(PW - w - 8, x + 16), by = Math.max(60, y - 36);
        g.fillStyle = color; caja(g, bx, by, w, 28, 14); g.fill(); g.fillStyle = '#04121a'; g.fillText(txt, bx + 11, by + 19); }
    });
    g.fillStyle = color; g.font = fnt(800, 64); g.fillText('4', 32, PH - 34); g.fillStyle = 'rgba(241,239,234,.8)'; g.font = fnt(600, 17); g.fillText('furgonetas en ruta', 76, PH - 42);
  };
}

/* ---------- ventas: la caja del día, en el momento ---------- */
function crearVentas(color) {
  const r = semilla(11), N = 64, serie = []; let v = 40;
  for (let i = 0; i < N; i++) { v = Math.max(8, Math.min(92, v + (r() - .45) * 14)); serie.push(v); }
  let total = 1842, mostrado = 1842, proxima = 1.2, sube = [], paso = 0;
  return function pinta(g, t) {
    if (t < paso) { paso = t; proxima = t + 1; }   // the clock went back (reduced motion, a new visit)
    while (t > proxima) { const n = 14 + Math.round(r() * r() * 170); total += n; sube.push({ n, t0: proxima }); proxima += .7 + r() * 1.6; }
    while (t - paso > .45) { paso += .45; v = Math.max(8, Math.min(92, v + (r() - .42) * 16)); serie.push(v); serie.shift(); }
    mostrado += (total - mostrado) * .15; if (Math.abs(total - mostrado) < .5) mostrado = total;
    g.fillStyle = FONDO; g.fillRect(0, 0, PW, PH);
    g.fillStyle = 'rgba(241,239,234,.7)'; g.font = fnt(600, 17); g.fillText('Hoy, hasta ahora', 34, 96);
    g.fillStyle = '#f1efea'; g.font = fnt(800, 104); g.fillText(euros(mostrado), 28, 196);
    const y0 = 250, y1 = PH - 26, dx = PW / (N - 1), f = ((t - paso) / .45) * dx, Y = s => y1 - (s / 100) * (y1 - y0);
    const trazo = () => { g.beginPath(); serie.forEach((s, i) => { const x = i * dx - f; i ? g.lineTo(x, Y(s)) : g.moveTo(x, Y(s)); }); };
    trazo(); g.lineTo(PW, PH); g.lineTo(-f, PH); g.closePath(); g.fillStyle = rgba(color, .14); g.fill();
    trazo(); g.strokeStyle = color; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke();
    const xu = (N - 1) * dx - f, yu = Y(serie[N - 1]); g.fillStyle = color; g.beginPath(); g.arc(xu, yu, 7, 0, 7); g.fill();
    sube = sube.filter(s => t - s.t0 < 1.6);   // each sale floats up from the end of the line
    g.font = fnt(800, 26); sube.forEach(s => { const k = (t - s.t0) / 1.6; g.globalAlpha = 1 - k; g.fillStyle = color; g.fillText('+' + euros(s.n), PW - 190, Math.max(230, yu - 20) - k * 60); g.globalAlpha = 1; });
  };
}

/* ---------- automatización: cada pedido hace solo su camino ---------- */
function crearFlujo(color) {
  const N = [{ n: 'Pedido web', x: 110, y: 250 }, { n: 'La IA lo clasifica', x: 330, y: 250 }, { n: 'Factura', x: 560, y: 150 }, { n: 'Almacén', x: 560, y: 350 }, { n: 'Aviso al cliente', x: 712, y: 250 }];
  const A = [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4]];
  const curva = ([a, b], s) => { const p = N[a], q = N[b], mx = (p.x + q.x) / 2, u = 1 - s;
    return [u * u * u * p.x + 3 * u * u * s * mx + 3 * u * s * s * mx + s * s * s * q.x, u * u * u * p.y + 3 * u * u * s * p.y + 3 * u * s * s * q.y + s * s * s * q.y]; };
  let paquetes = [], prox = 0, luz = N.map(() => 0), hechos = 1204, ta = 0;
  return function pinta(g, t) {
    if (t < ta) { prox = t; paquetes = []; } const dt = Math.min(.1, t - ta); ta = t;
    if (t > prox) { paquetes.push({ a: 0, s: 0 }); prox = t + 1.15; }
    paquetes.forEach(p => { p.s += dt * .9; if (p.s < 1) return; const fin = A[p.a][1]; luz[fin] = 1; p.s = 0;
      if (fin === 1) { p.a = 1; paquetes.push({ a: 2, s: 0 }); } else if (fin === 4) { p.fuera = true; hechos += .5; } else p.a = fin === 2 ? 3 : 4; });
    paquetes = paquetes.filter(p => !p.fuera); luz = luz.map(l => Math.max(0, l - dt * 2.2));
    g.fillStyle = FONDO; g.fillRect(0, 0, PW, PH);
    g.lineWidth = 2; g.strokeStyle = rgba(color, .22);
    A.forEach(a => { g.beginPath(); for (let s = 0; s <= 1.001; s += .05) { const [x, y] = curva(a, s); s ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); });
    paquetes.forEach(p => { for (let k = 0; k < 10; k++) { const s = p.s - k * .018; if (s < 0) break; const [x, y] = curva(A[p.a], s);
      g.fillStyle = rgba(color, .9 * (1 - k / 10)); g.beginPath(); g.arc(x, y, 5 - k * .35, 0, 7); g.fill(); } });
    g.font = fnt(700, 16);
    N.forEach((n, i) => { const tw = g.measureText(n.n).width + 34, x = Math.min(PW - tw - 10, Math.max(10, n.x - tw / 2));
      g.fillStyle = '#0d0f15'; caja(g, x, n.y - 25, tw, 50, 25); g.fill(); g.lineWidth = 2; g.strokeStyle = rgba(color, .3 + luz[i] * .7); g.stroke();
      if (luz[i] > .01) { g.strokeStyle = rgba(color, luz[i] * .35); g.lineWidth = 8; caja(g, x - 4, n.y - 29, tw + 8, 58, 29); g.stroke(); }
      g.fillStyle = '#f1efea'; g.fillText(n.n, x + 17, n.y + 6); });
    const cifra = Math.floor(hechos).toLocaleString('es-ES');
    g.fillStyle = color; g.font = fnt(800, 54); g.fillText(cifra, 32, PH - 34);
    const ancho = g.measureText(cifra).width; g.fillStyle = 'rgba(241,239,234,.8)'; g.font = fnt(600, 17); g.fillText('pedidos hoy, ninguno a mano', 46 + ancho, PH - 42);
  };
}

/* ---------- reservas: la semana se llena sola ---------- */
function crearReservas(color) {
  const r = semilla(5), DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'], HORAS = [13, 14, 15, 20, 21, 22], C = DIAS.length * HORAS.length;
  let celdas = Array.from({ length: C }, () => (r() < .35 ? -9 : null)), prox = .5;   // null = free; a number = when it was booked (−9: already there)
  const peso = i => (i % 7 >= 4 ? 2.2 : 1) * (Math.floor(i / 7) >= 3 ? 1.8 : 1);   // weekends and evenings go first
  return function pinta(g, t) {
    if (t < prox - 1) prox = t;
    if (t > prox) { prox = t + .75;
      const libres = celdas.map((c, i) => (c === null ? i : -1)).filter(i => i >= 0);
      if (libres.length < 6) celdas = celdas.map(() => (r() < .3 ? -9 : null));   // a new week
      else { let x = r() * libres.reduce((s, i) => s + peso(i), 0); for (const i of libres) { x -= peso(i); if (x <= 0) { celdas[i] = t; break; } } } }
    g.fillStyle = FONDO; g.fillRect(0, 0, PW, PH);
    const x0 = 70, y0 = 104, cw = 60, ch = 54, gap = 8;
    g.font = fnt(700, 15); g.fillStyle = 'rgba(241,239,234,.6)';
    DIAS.forEach((d, i) => g.fillText(d, x0 + i * (cw + gap) + cw / 2 - 5, y0 - 14));
    HORAS.forEach((h, j) => g.fillText(h + 'h', 22, y0 + j * (ch + gap) + ch / 2 + 6));
    celdas.forEach((c, i) => { const x = x0 + (i % 7) * (cw + gap), y = y0 + Math.floor(i / 7) * (ch + gap);
      g.fillStyle = '#10121a'; caja(g, x, y, cw, ch, 10); g.fill(); if (c === null) return;
      const k = Math.min(1, Math.max(0, (t - c) / .35)), s = c < 0 ? 1 : .6 + .4 * (1 - Math.pow(1 - k, 3));
      g.fillStyle = c < 0 ? rgba(color, .5) : color; caja(g, x + cw / 2 * (1 - s), y + ch / 2 * (1 - s), cw * s, ch * s, 10 * s); g.fill();
      const ph = (t - c) / .9; if (c >= 0 && ph < 1) { g.strokeStyle = rgba(color, 1 - ph); g.lineWidth = 3; caja(g, x - ph * 14, y - ph * 14, cw + ph * 28, ch + ph * 28, 10 + ph * 10); g.stroke(); } });
    const ocup = celdas.filter(c => c !== null).length / C;
    g.fillStyle = '#f1efea'; g.font = fnt(800, 92); g.fillText(Math.round(ocup * 100) + '%', 566, 250);
    g.fillStyle = 'rgba(241,239,234,.75)'; g.font = fnt(600, 17); lineas(g, 'de la semana reservada, sin una llamada', 570, 286, 200, 24);
  };
}

/* ---------- agente de voz: coge el teléfono y apunta la reserva ---------- */
function crearAgente(color) {
  const DIALOGO = [['c', '¿Tenéis mesa para cuatro esta noche?'], ['a', 'Sí, a las 21:15 junto a la ventana. ¿A qué nombre?'], ['c', 'A nombre de Lucía.'], ['a', 'Hecho, Lucía. Te llega la confirmación por WhatsApp.']];
  const DUR = DIALOGO.map(([, s]) => 1 + s.length * .055), CICLO = DUR.reduce((a, b) => a + b, 0) + 1.6;
  return function pinta(g, t) {
    let c = t % CICLO, i = 0; while (i < DIALOGO.length && c > DUR[i]) { c -= DUR[i]; i++; }
    const habla = i < DIALOGO.length ? DIALOGO[i] : null, k = habla ? Math.min(1, c / (DUR[i] - .6)) : 1, agente = !!habla && habla[0] === 'a';
    g.fillStyle = FONDO; g.fillRect(0, 0, PW, PH);
    const cx = 200, cy = 270, amp = habla && k < 1 ? 1 : .15, base = agente ? color : '#f1efea';
    g.lineWidth = 4; g.lineCap = 'round';
    for (let j = 0; j < 72; j++) { const a = j / 72 * Math.PI * 2, v = amp * (.35 + .65 * Math.abs(Math.sin(t * 7 + j * .9) * Math.sin(t * 3.1 + j * .37)));
      const r0 = 92, r1 = r0 + 12 + v * 58; g.strokeStyle = rgba(base, .35 + v * .6);
      g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke(); }
    g.lineCap = 'butt';
    g.fillStyle = agente ? color : '#1a1d26'; g.beginPath(); g.arc(cx, cy, 70 + (agente ? Math.sin(t * 9) * 3 * amp : 0), 0, 7); g.fill();
    g.fillStyle = agente ? '#03160d' : 'rgba(241,239,234,.85)'; g.font = fnt(800, 20); const q = agente ? 'IA' : 'Cliente'; g.fillText(q, cx - g.measureText(q).width / 2, cy + 7);
    g.fillStyle = 'rgba(241,239,234,.6)'; g.font = fnt(600, 16); g.fillText(agente ? 'Contesta la IA' : 'Llama un cliente', 380, 110);
    const prev = habla ? DIALOGO[i - 1] : DIALOGO[DIALOGO.length - 1];   // the line before, faded, above
    g.font = fnt(600, 19); g.fillStyle = 'rgba(241,239,234,.42)'; if (prev) lineas(g, prev[1], 380, 152, 380, 26);
    if (habla) { g.font = fnt(800, 31); g.fillStyle = base; lineas(g, habla[1].slice(0, Math.ceil(habla[1].length * k)), 380, 250, 390, 38); }
  };
}

/* ---------- visión: una cámara revisa cada pieza ---------- */
function crearVision(color) {
  const r = semilla(3), MALO = '#ff5a52', piezas = []; let prox = 0, revisadas = 3412, malas = 27, ta = 0;
  return function pinta(g, t) {
    if (t < ta) { prox = t; piezas.length = 0; } const dt = Math.min(.1, t - ta); ta = t;
    if (t > prox) { piezas.push({ x: -80, tipo: r() < .5 ? 0 : 1, mala: r() < .14, conf: 90 + Math.floor(r() * 10), visto: false }); prox = t + .95 + r() * .5; }
    piezas.forEach(p => { p.x += dt * 120; if (!p.visto && p.x > 470) { p.visto = true; revisadas++; if (p.mala) malas++; } });
    while (piezas.length && piezas[0].x > PW + 80) piezas.shift();
    g.fillStyle = FONDO; g.fillRect(0, 0, PW, PH);
    const yb = 350; g.fillStyle = '#10131b'; g.fillRect(0, yb, PW, 46);   // the belt, moving
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2; for (let x = -40 + (t * 120) % 40; x < PW; x += 40) { g.beginPath(); g.moveTo(x, yb + 6); g.lineTo(x + 14, yb + 40); g.stroke(); }
    g.fillStyle = rgba(color, .12); g.fillRect(452, 86, 36, yb - 86); g.fillStyle = color; g.fillRect(468, 86, 4, yb - 86);   // the camera's scan line
    piezas.forEach(p => {
      const w = p.tipo ? 92 : 58, h = p.tipo ? 70 : 128, x = p.x - w / 2, y = yb - h;
      g.fillStyle = '#d9dde6'; if (p.tipo) { caja(g, x, y, w, h, 6); g.fill(); g.fillStyle = '#b9bfcc'; g.fillRect(x, y + 20, w, 8); }
      else { caja(g, x, y + 22, w, h - 22, 14); g.fill(); g.fillRect(x + w / 2 - 10, y, 20, 26); }
      if (p.mala) { g.strokeStyle = '#5a5f6b'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + w * .3, y + h * .45); g.lineTo(x + w * .55, y + h * .6); g.lineTo(x + w * .42, y + h * .8); g.stroke(); }
      if (!p.visto) return;
      const c = p.mala ? MALO : color, m = 10, bx = x - m, by = y - m, bw = w + m * 2, bh = h + m * 2, L = 18;
      g.strokeStyle = c; g.lineWidth = 3; g.beginPath();
      for (const [cx, cy, sx, sy] of [[bx, by, 1, 1], [bx + bw, by, -1, 1], [bx, by + bh, 1, -1], [bx + bw, by + bh, -1, -1]]) { g.moveTo(cx, cy + sy * L); g.lineTo(cx, cy); g.lineTo(cx + sx * L, cy); }
      g.stroke();
      g.font = fnt(800, 15); const txt = p.mala ? `Defecto ${p.conf}%` : `Bien ${p.conf}%`, tw = g.measureText(txt).width + 16;
      g.fillStyle = c; caja(g, bx, by - 30, tw, 24, 6); g.fill(); g.fillStyle = '#06070b'; g.fillText(txt, bx + 8, by - 13);
    });
    const cifra = revisadas.toLocaleString('es-ES');
    g.fillStyle = '#f1efea'; g.font = fnt(800, 54); g.fillText(cifra, 32, PH - 32);
    const a = g.measureText(cifra).width; g.font = fnt(600, 17); g.fillStyle = 'rgba(241,239,234,.8)'; g.fillText('piezas revisadas hoy', 46 + a, PH - 40);
    g.fillStyle = MALO; g.font = fnt(800, 17); g.fillText(`${malas} apartadas`, PW - 150, PH - 40);
  };
}

export const PANELES = [
  { id: 'ventas', nombre: 'Ventas en directo', frase: 'Lo que entra, en el momento en que entra. Sin abrir un Excel.', color: '#ff7a22', crear: crearVentas },
  { id: 'reparto', nombre: 'Rutas de reparto', frase: 'Reparte el día entre las furgonetas y avisa a cada cliente de la hora.', color: '#2de2ff', crear: crearReparto },
  { id: 'flujo', nombre: 'Pedidos automáticos', frase: 'Cada pedido hace solo su camino: lo clasifica, lo factura y avisa al cliente.', color: '#ffd84a', crear: crearFlujo },
  { id: 'agente', nombre: 'Agente de voz', frase: 'Coge el teléfono, contesta como tu equipo y apunta la reserva.', color: '#3dffb0', crear: crearAgente },
  { id: 'reservas', nombre: 'Agenda que se llena', frase: 'Las reservas entran solas y nunca se pisan dos en la misma hora.', color: '#ff3d7f', crear: crearReservas },
  { id: 'vision', nombre: 'Control por cámara', frase: 'Una cámara revisa cada pieza y aparta la que sale mal.', color: '#7c9bff', crear: crearVision },
];
