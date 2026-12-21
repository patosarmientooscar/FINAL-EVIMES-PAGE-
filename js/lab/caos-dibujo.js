/* ==========================================================================
   lab/caos-dibujo.js — zona 03 «Del caos a tu herramienta»: los lienzos.
   Las seis piezas sueltas (un chat, el correo, un Excel, una nota, la libreta, las llamadas perdidas), cada una
   con la pinta de lo que es, y el panel que las junta. Se dibujan una vez por negocio (y el panel al llegar una
   reserva nueva): nada de redibujar cada fotograma. Textos y datos: js/lab/caos-datos.js.
   ========================================================================== */

const LETRA = '"Schibsted Lateral", "Schibsted Grotesk", system-ui, sans-serif';   // css/lab-sala.css: the same file with the 400–900 axis (fonts.css stops at 600)
const MANO = '"Fraunces", Georgia, serif';
const ALTO = 640, PAD = 30;   // every loose piece: 640 px tall (plus room for its own shadow)
const TINTA = '#f1efea', MUT = 'rgba(241, 239, 234, .62)', NARANJA = '#ff7a22', PLANO = '#a9c9ff';

function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
const f = (peso, px, fam = LETRA) => `${peso} ${px}px ${fam}`;
function corta(g, s, max) { if (g.measureText(s).width <= max) return s; while (s.length > 1 && g.measureText(s + '…').width > max) s = s.slice(0, -1); return s + '…'; }
function envuelve(g, s, x, y, max, lh, lineas = 9) {
  const out = []; let l = '';
  for (const w of s.split(' ')) { const p = l ? l + ' ' + w : w; if (g.measureText(p).width > max && l) { out.push(l); l = w; } else l = p; }
  if (l) out.push(l);
  out.slice(0, lineas).forEach((t, i) => g.fillText(i === lineas - 1 && out.length > lineas ? corta(g, t + '…', max) : t, x, y + i * lh));
  return Math.min(out.length, lineas);
}
// the piece itself: its sheet, with a soft shadow under it (it floats)
function hoja(g, w, h, color, r) {
  g.save(); g.shadowColor = 'rgba(0, 0, 0, .5)'; g.shadowBlur = 34; g.shadowOffsetY = 14;
  g.fillStyle = color; g.beginPath(); g.roundRect(PAD, PAD, w - PAD * 2, h - PAD * 2, r); g.fill(); g.restore();
  g.save(); g.beginPath(); g.roundRect(PAD, PAD, w - PAD * 2, h - PAD * 2, r); g.clip();
}

/* ---------- the loose pieces ---------- */
function chat(d) {
  const W = 600, [c, g] = lienzo(W, ALTO); hoja(g, W, ALTO, '#0b141a', 34);
  g.fillStyle = '#1f2c33'; g.fillRect(0, 0, W, PAD + 104);
  g.fillStyle = '#25d366'; g.beginPath(); g.arc(PAD + 52, PAD + 52, 26, 0, Math.PI * 2); g.fill();
  g.fillStyle = TINTA; g.font = f(700, 34); g.fillText(d.t, PAD + 96, PAD + 50);
  g.fillStyle = '#25d366'; g.font = f(500, 24); g.fillText(d.sub, PAD + 96, PAD + 82);
  const colores = ['#ffb36b', '#7fd8ff', '#ff8fb1'];
  let y = PAD + 140;
  d.msgs.forEach(([quien, t, hora], i) => {
    g.font = f(400, 26); const lineas = Math.min(3, Math.ceil(g.measureText(t).width / (W - PAD * 2 - 90)));
    const bh = 64 + lineas * 34;
    g.fillStyle = '#202c33'; g.beginPath(); g.roundRect(PAD + 22, y, W - PAD * 2 - 60, bh, 18); g.fill();
    g.fillStyle = colores[i % 3]; g.font = f(700, 23); g.fillText(quien, PAD + 44, y + 36);
    g.fillStyle = '#e9edef'; g.font = f(400, 26); envuelve(g, t, PAD + 44, y + 72, W - PAD * 2 - 110, 34, 3);
    g.fillStyle = '#8696a0'; g.font = f(400, 19); g.textAlign = 'right'; g.fillText(hora, W - PAD - 52, y + bh - 14); g.textAlign = 'left';
    y += bh + 18;
  });
  g.restore(); return c;
}
function correo(d) {
  const W = 860, [c, g] = lienzo(W, ALTO); hoja(g, W, ALTO, '#ffffff', 22);
  g.fillStyle = '#f2f4f7'; g.fillRect(0, 0, W, PAD + 96);
  g.fillStyle = '#1f2328'; g.font = f(700, 34); g.fillText(d.t, PAD + 36, PAD + 60);
  const n = d.items.filter(x => x[3]).length;
  g.fillStyle = '#1a73e8'; g.beginPath(); g.roundRect(W - PAD - 150, PAD + 30, 116, 40, 20); g.fill();
  g.fillStyle = '#fff'; g.font = f(700, 22); g.textAlign = 'center'; g.fillText(n + ' nuevos', W - PAD - 92, PAD + 58); g.textAlign = 'left';
  let y = PAD + 96;
  d.items.forEach(([de, asunto, hora, nuevo]) => {
    g.fillStyle = '#e6e8eb'; g.fillRect(PAD, y + 150, W - PAD * 2, 2);
    if (nuevo) { g.fillStyle = '#1a73e8'; g.beginPath(); g.arc(PAD + 34, y + 58, 8, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#1f2328'; g.font = f(nuevo ? 700 : 500, 28); g.fillText(corta(g, de, 420), PAD + 60, y + 66);
    g.fillStyle = '#5f6368'; g.font = f(400, 22); g.textAlign = 'right'; g.fillText(hora, W - PAD - 34, y + 66); g.textAlign = 'left';
    g.fillStyle = nuevo ? '#1f2328' : '#5f6368'; g.font = f(nuevo ? 600 : 400, 26); g.fillText(corta(g, asunto, W - PAD * 2 - 100), PAD + 60, y + 110);
    y += 152;
  });
  g.restore(); return c;
}
function excel(d) {
  const W = 960, [c, g] = lienzo(W, ALTO); hoja(g, W, ALTO, '#ffffff', 14);
  g.fillStyle = '#1d6f42'; g.fillRect(0, 0, W, PAD + 82);
  g.fillStyle = '#fff'; g.font = f(600, 28); g.fillText(d.t, PAD + 30, PAD + 54);
  const x0 = PAD + 56, y0 = PAD + 82, cw = (W - PAD - x0) / d.cols.length, rh = 72;
  g.fillStyle = '#f1f3f4'; g.fillRect(PAD, y0, W - PAD * 2, 44); g.fillRect(PAD, y0, 56, ALTO);
  g.fillStyle = '#5f6368'; g.font = f(500, 20); g.textAlign = 'center';
  d.cols.forEach((_, i) => g.fillText(String.fromCharCode(65 + i), x0 + cw * i + cw / 2, y0 + 30));
  for (let r = 0; r <= d.rows.length; r++) g.fillText(String(r + 1), PAD + 28, y0 + 44 + rh * r + 46);
  g.textAlign = 'left';
  const rojo = new Set(d.rojo);
  [d.cols, ...d.rows].forEach((fila, r) => fila.forEach((v, i) => {
    const x = x0 + cw * i, y = y0 + 44 + rh * r;
    if (r > 0 && rojo.has(`${r - 1}:${i}`)) { g.fillStyle = '#fde7e9'; g.fillRect(x, y, cw, rh); }
    g.fillStyle = r === 0 ? '#1f2328' : rojo.has(`${r - 1}:${i}`) ? '#c5221f' : '#3c4043'; g.font = f(r === 0 ? 700 : 400, 24);
    g.fillText(corta(g, v, cw - 22), x + 12, y + 46);
  }));
  g.strokeStyle = '#dadce0'; g.lineWidth = 2; g.beginPath();
  for (let i = 0; i <= d.cols.length; i++) { g.moveTo(x0 + cw * i, y0); g.lineTo(x0 + cw * i, ALTO); }
  for (let r = 0; r <= d.rows.length + 1; r++) { g.moveTo(PAD, y0 + 44 + rh * r); g.lineTo(W - PAD, y0 + 44 + rh * r); }
  g.stroke();
  g.strokeStyle = '#1a73e8'; g.lineWidth = 4; g.strokeRect(x0 + cw * 4, y0 + 44 + rh * 2, cw, rh);   // the cell someone left selected
  g.restore(); return c;
}
function nota(d) {
  const W = 540, [c, g] = lienzo(W, ALTO); hoja(g, W, ALTO, '#ffe45c', 6);
  g.fillStyle = 'rgba(0, 0, 0, .05)'; g.fillRect(0, 0, W, PAD + 70);
  g.fillStyle = '#3d3200'; g.font = f('italic 500', 54, MANO);
  d.lineas.forEach((t, i) => g.fillText(t, PAD + 40, PAD + 190 + i * 92));
  g.restore();
  g.fillStyle = 'rgba(255, 255, 255, .42)'; g.save(); g.translate(W / 2, PAD + 6); g.rotate(-.05); g.fillRect(-90, -22, 180, 48); g.restore();   // the tape
  return c;
}
function libreta(d) {
  const W = 520, [c, g] = lienzo(W, ALTO); hoja(g, W, ALTO, '#f7f3ea', 10);
  g.strokeStyle = '#c9d6ea'; g.lineWidth = 2; g.beginPath(); for (let y = PAD + 150; y < ALTO - PAD; y += 78) { g.moveTo(PAD, y); g.lineTo(W - PAD, y); } g.stroke();
  g.strokeStyle = '#e8a0a0'; g.beginPath(); g.moveTo(PAD + 96, PAD); g.lineTo(PAD + 96, ALTO - PAD); g.stroke();
  g.fillStyle = '#2a2a3a'; g.font = f('italic 600', 50, MANO); g.fillText(d.t, PAD + 116, PAD + 110);
  d.lineas.forEach(([h, t, tachado], i) => {
    const y = PAD + 140 + 78 * (i + 1) - 18;
    g.fillStyle = '#2a2a3a'; g.font = f('italic 400', 30, MANO); if (h) g.fillText(h, PAD + 6, y);
    g.font = f('italic 500', 36, MANO); g.fillText(t, PAD + 116, y);
    if (tachado) { const w = g.measureText(t).width; g.strokeStyle = '#2a2a3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(PAD + 110, y - 12); g.lineTo(PAD + 122 + w, y - 14); g.stroke(); }
  });
  g.restore(); return c;
}
function llamadas(d) {
  const W = 760, [c, g] = lienzo(W, ALTO);
  g.fillStyle = TINTA; g.font = f(700, 30); g.shadowColor = 'rgba(0, 0, 0, .6)'; g.shadowBlur = 12; g.fillText(d.t, PAD + 10, PAD + 60); g.shadowBlur = 0;
  d.items.forEach(([quien, n, hora], i) => {
    const y = PAD + 100 + i * 230;
    g.save(); g.shadowColor = 'rgba(0, 0, 0, .5)'; g.shadowBlur = 30; g.shadowOffsetY = 12;
    g.fillStyle = 'rgba(38, 38, 42, .97)'; g.beginPath(); g.roundRect(PAD, y, W - PAD * 2, 200, 36); g.fill(); g.restore();
    g.fillStyle = '#ff453a'; g.beginPath(); g.roundRect(PAD + 30, y + 44, 76, 76, 20); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(PAD + 52, y + 70); g.quadraticCurveTo(PAD + 58, y + 98, PAD + 86, y + 100); g.stroke();
    g.fillStyle = TINTA; g.font = f(700, 30); g.fillText('Llamada perdida', PAD + 132, y + 72);
    g.fillStyle = 'rgba(235, 235, 245, .7)'; g.font = f(400, 27); g.fillText(quien + (n > 1 ? `  (${n})` : ''), PAD + 132, y + 116);
    g.font = f(400, 22); g.textAlign = 'right'; g.fillText(hora, W - PAD - 34, y + 72); g.textAlign = 'left';
  });
  return c;
}
const PIEZAS = { chat, correo, hoja: excel, nota, libreta, llamadas };
export const dibujaPieza = (tipo, datos) => PIEZAS[tipo](datos);

/* ---------- the tool: one panel, four modules ---------- */
// horizontal (escritorio): 1600 × 1000, módulos en 2 × 2 con su línea; vertical (móvil): 1000 × 1120, solo lo grande
export function dibujaPanel(neg, vertical, vivo = { extra: [], nueva: -1 }, elegido = -1) {
  const W = vertical ? 1000 : 1600, H = vertical ? 1120 : 1000, M = vertical ? 40 : 48, k = vertical ? 1.3 : 1;
  const [c, g] = lienzo(W, H);
  g.fillStyle = 'rgba(9, 13, 23, .97)'; g.beginPath(); g.roundRect(2, 2, W - 4, H - 4, 28); g.fill();
  g.strokeStyle = 'rgba(169, 201, 255, .32)'; g.lineWidth = 3; g.stroke();
  // header: what it is, and what it is connected to
  g.fillStyle = TINTA; g.font = f(800, 44 * k); g.fillText('Tu herramienta', M, M + 44 * k);
  const tw = g.measureText('Tu herramienta').width; g.fillStyle = MUT; g.font = f(500, 44 * k); g.fillText(' · ' + neg.nombre, M + tw, M + 44 * k);
  g.font = f(500, 22 * k); let cx = vertical ? M : W - M, cy = vertical ? M + 100 : M + 40;
  if (vertical) { g.fillStyle = MUT; g.fillText('Conectado con', cx, cy); cx += g.measureText('Conectado con  ').width; }
  const chips = vertical ? neg.conecta : [...neg.conecta].reverse();
  chips.forEach(n => { const w = g.measureText(n).width + 34;
    const x = vertical ? cx : cx - w; g.fillStyle = 'rgba(169, 201, 255, .1)'; g.beginPath(); g.roundRect(x, cy - 30 * k + 4, w, 40 * k, 20 * k); g.fill();
    g.fillStyle = '#3ddc84'; g.beginPath(); g.arc(x + 15, cy - 9 * k + 4, 5 * k, 0, Math.PI * 2); g.fill();
    g.fillStyle = PLANO; g.fillText(n, x + 26, cy); cx = vertical ? cx + w + 10 : cx - w - 10; });
  if (!vertical) { g.fillStyle = MUT; g.textAlign = 'right'; g.fillText('Conectado con', cx - 6, cy); g.textAlign = 'left'; }
  // the four modules
  const top = vertical ? M + 140 : M + 92, gap = 22, cols = 2, rows = 2;
  const mw = (W - M * 2 - gap) / cols, mh = (H - top - M - 30 - gap) / rows;
  const rects = neg.modulos.map((mod, i) => {
    const x = M + (i % cols) * (mw + gap), y = top + Math.floor(i / cols) * (mh + gap);
    g.fillStyle = i === elegido ? 'rgba(255, 122, 34, .1)' : 'rgba(169, 201, 255, .055)'; g.beginPath(); g.roundRect(x, y, mw, mh, 18); g.fill();
    if (i === elegido) { g.strokeStyle = NARANJA; g.lineWidth = 3; g.stroke(); }
    const p = vertical ? 30 : 30;
    g.fillStyle = TINTA; g.font = f(700, 30 * k); g.fillText(corta(g, mod.n, mw - p * 2), x + p, y + p + 28 * k);
    const cifra = i === 0 ? (typeof mod.cifra === 'number' ? mod.cifra + vivo.extra.length : mod.cifra) : mod.cifra;
    g.fillStyle = i === 0 ? NARANJA : TINTA; g.font = f(800, 84 * k); g.fillText(String(cifra), x + p, y + p + 28 * k + 96 * k);
    const cw = g.measureText(String(cifra)).width, base = y + p + 28 * k + 96 * k; g.fillStyle = MUT; g.font = f(500, 24 * k);
    if (vertical) g.fillText(corta(g, mod.unidad, mw - p * 2), x + p, base + 40 * k);   // narrow: the unit goes under the figure
    else g.fillText(corta(g, mod.unidad, mw - p * 2 - cw - 16), x + p + cw + 16, base);
    // rows (the first module takes the new ones on top)
    const filas = i === 0 ? [...vivo.extra, ...mod.filas].slice(0, vertical ? 2 : 3) : mod.filas.slice(0, vertical ? 1 : 3);   // narrow: a two-part row takes two lines
    let fy = base + (vertical ? 100 : 52) * k;
    filas.forEach((fila, j) => {
      const nueva = i === 0 && j < vivo.extra.length && j === 0 && vivo.nueva > 0;
      if (nueva) { g.fillStyle = `rgba(255, 122, 34, ${.16 * vivo.nueva})`; g.fillRect(x + p - 10, fy - 30 * k, mw - p * 2 + 20, 42 * k); }
      g.font = f(500, 24 * k);
      if (fila.length === 3 && vertical) {   // narrow: the time and the name only
        g.fillStyle = MUT; g.fillText(fila[0], x + p, fy); g.fillStyle = nueva ? NARANJA : TINTA; g.fillText(corta(g, fila[1], mw - p * 2 - 96 * k), x + p + 96 * k, fy);
      } else if (fila.length === 3) {
        g.fillStyle = MUT; g.fillText(fila[0], x + p, fy); g.fillStyle = TINTA; g.fillText(corta(g, fila[1], mw * .48), x + p + 96 * k, fy);
        g.fillStyle = nueva ? NARANJA : PLANO; g.textAlign = 'right'; g.fillText(nueva ? 'nueva' : fila[2], x + mw - p, fy); g.textAlign = 'left';
      } else if (vertical) {   // narrow: one under the other
        g.fillStyle = TINTA; g.fillText(corta(g, fila[0], mw - p * 2), x + p, fy); g.fillStyle = PLANO; g.fillText(corta(g, fila[1], mw - p * 2), x + p, fy + 34 * k); fy += 34 * k;
      } else { g.fillStyle = TINTA; g.fillText(corta(g, fila[0], mw * .5), x + p, fy); g.fillStyle = PLANO; g.textAlign = 'right'; g.fillText(corta(g, fila[1], mw * .45), x + mw - p, fy); g.textAlign = 'left'; }
      fy += 42 * k;
    });
    if (!vertical) { g.fillStyle = MUT; g.font = f(400, 22); envuelve(g, mod.linea, x + p, y + mh - p - 30, mw - p * 2, 30, 2); }
    return { x: x / W, y: y / H, w: mw / W, h: mh / H };
  });
  g.fillStyle = 'rgba(241, 239, 234, .45)'; g.font = f(400, 18 * k); g.textAlign = 'right'; g.fillText('Datos de ejemplo', W - M, H - M + 8); g.textAlign = 'left';
  return { canvas: c, rects };
}

/* ---------- a new request on its way into the tool (after «Automatízalo»): a small notification ---------- */
export function dibujaAviso(canal, texto) {
  const W = 560, H = 150, [c, g] = lienzo(W, H);
  g.save(); g.shadowColor = 'rgba(0, 0, 0, .5)'; g.shadowBlur = 24; g.shadowOffsetY = 8;
  g.fillStyle = 'rgba(14, 20, 34, .97)'; g.beginPath(); g.roundRect(16, 16, W - 32, H - 32, 26); g.fill(); g.restore();
  g.strokeStyle = 'rgba(169, 201, 255, .35)'; g.lineWidth = 2; g.beginPath(); g.roundRect(16, 16, W - 32, H - 32, 26); g.stroke();
  g.fillStyle = '#3ddc84'; g.beginPath(); g.arc(62, H / 2, 12, 0, Math.PI * 2); g.fill();
  g.fillStyle = PLANO; g.font = f(600, 22); g.fillText(canal, 92, 64);
  g.fillStyle = TINTA; g.font = f(700, 28); g.fillText(corta(g, texto, W - 130), 92, 100);
  return c;
}
