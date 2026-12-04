/* ==========================================================================
   lab/tuweb-pantalla.js — «Tu web, aquí mismo»: el monitor de la derecha de la zona 01.
   El visitante escribe el nombre de su negocio, elige sector y color (en el panel gris, webs-puestos.js) y en la
   pantalla se monta SU web delante de él, sección a sección, con un «diseñador» invisible: un cursor y una caja de
   selección que van colocando cada pieza. Es un boceto honesto: sin fotos, sin cifras, sin clientes; solo su nombre,
   sus colores y una estructura pensada para su sector.
   · Cuatro esqueletos muy distintos: Restaurante (plato en cenital), Barbería (poste a rayas, cita), Tienda
     (producto flotando, cesta) y Estudio (marcos de portfolio en fila).
   · Sin nadie delante, hace de escaparate: «Tu negocio» y los sectores pasando solos.
   API: { id, alto, pintar(g, s, hov, reg), click(id) → bool, step(dt), poner({ nombre, sector, color }),
          get irA, get estado, SECTORES, COLORES }
   ========================================================================== */
export const W = 1400, H = 768;
export const SECTORES = [
  { id: 'restaurante', nombre: 'Restaurante' },
  { id: 'barberia', nombre: 'Barbería' },
  { id: 'tienda', nombre: 'Tienda' },
  { id: 'estudio', nombre: 'Estudio' },
];
export const COLORES = [
  { id: 'tomate', nombre: 'Tomate', hex: '#e2432a' },
  { id: 'oliva', nombre: 'Oliva', hex: '#5f7a35' },
  { id: 'tinta', nombre: 'Azul tinta', hex: '#2a46d1' },
  { id: 'mostaza', nombre: 'Mostaza', hex: '#e9b72a' },
  { id: 'rosa', nombre: 'Rosa', hex: '#ee8fb1' },
  { id: 'carbon', nombre: 'Carbón', hex: '#1d1d1f' },
];
const SANS = (w, px) => `${w} ${px}px 'Schibsted Lateral', 'Schibsted Grotesk', system-ui, sans-serif`;
const SERIF = (w, px, it) => `${it ? 'italic ' : ''}${w} ${px}px 'Fraunces', Georgia, serif`;
const SEL = '#ff7a22';                                         // the designer's selection: the one orange thing (what's active)
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const esp = (g, v) => { if ('letterSpacing' in g) g.letterSpacing = v + 'px'; };
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = x => 1 - Math.pow(1 - cl(x), 3);
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = c => '#' + c.map(v => Math.round(cl(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => v + (B[i] - v) * t)); };
const lum = h => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
const alfa = (h, a) => { const [r, g, b] = rgb(h); return `rgba(${r},${g},${b},${a})`; };
// the palette of each skeleton, from the visitor's colour
function paleta(sector, c) {
  const sobreC = lum(c) > .42 ? '#141210' : '#ffffff';
  if (sector === 'barberia') { const a = c === '#1d1d1f' ? '#c9c2b4' : c; return { bg: '#111111', ink: '#f2efe9', mut: 'rgba(242,239,233,.58)', a, sobre: lum(a) > .42 ? '#111111' : '#ffffff', lin: 'rgba(242,239,233,.14)', a2: mix(a, '#000000', .35) }; }
  if (sector === 'tienda') return { bg: mix(c, '#ffffff', .86), ink: '#16130f', mut: 'rgba(22,19,15,.6)', a: c, sobre: sobreC, lin: 'rgba(22,19,15,.12)', a2: mix(c, '#000000', .28), a3: mix(c, '#ffffff', .55) };
  if (sector === 'estudio') return { bg: '#ebe8e2', ink: '#0f0f0f', mut: 'rgba(15,15,15,.58)', a: c, sobre: sobreC, lin: 'rgba(15,15,15,.14)', a2: mix(c, '#000000', .4), a3: mix(c, '#ffffff', .45) };
  return { bg: '#f3ece1', ink: '#1e1813', mut: 'rgba(30,24,19,.6)', a: c, sobre: sobreC, lin: 'rgba(30,24,19,.14)', a2: mix(c, '#1e1813', .4), a3: mix(c, '#ffffff', .6) };
}
// a title that fits: the biggest size (≤ max) at which the text is ≤ ancho
function cabe(g, txt, fuente, ancho, max) { g.font = fuente(100); const w = g.measureText(txt).width || 1; return Math.min(max, 100 * ancho / w); }
function boton(g, x, y, txt, fondo, tinta, on, reg, id, fuente = SANS(700, 17)) {
  g.font = fuente; const w = g.measureText(txt).width + 64, h = 54, yy = y - (on ? 2 : 0);
  g.save(); g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = on ? 30 : 18; g.shadowOffsetY = 8; g.fillStyle = fondo; rr(g, x, yy, w, h, h / 2); g.fill(); g.restore();
  g.fillStyle = tinta; g.textBaseline = 'middle'; g.fillText(txt, x + 32, yy + h / 2 + 1); g.textBaseline = 'alphabetic'; reg(id, x, y, w, h); return w;
}
const enlace = (g, x, y, txt, c, on, reg, id) => { g.font = SANS(600, 16); g.fillStyle = c; g.fillText(txt, x, y); const w = g.measureText(txt).width; g.fillRect(x, y + 7, on ? w : w * .55, 1.5); reg(id, x, y - 20, w, 34); return w; };

export function crearTuWeb() {
  let nombre = '', sector = 0, color = 0, edad = 0, t = 0, tecleo = 9, foco = 'titulo', propio = false, demoT = 0, irA = -1;
  let cesta = 0, hora = 1, tick = 0, aviso = 0;
  const alto = H + 520 + 300 + 84;
  const nom = () => nombre.trim() || 'Tu negocio';
  const marcas = {};                                           // where each piece is (screen px), for the designer's box
  const marca = (id, x, y, w, h, et) => { marcas[id] = { x, y, w, h, et }; };
  // the build: each piece comes in at its time (s from the start)
  const ap = (t0, d = .55) => ease((edad - t0) / d);
  const letras = (t0, txt) => txt.slice(0, Math.max(0, Math.floor((edad - t0) / .045)));
  const PASOS = [['nav', 0, .45], ['titulo', .45, 1.25], ['sub', 1.25, 1.55], ['cta', 1.55, 1.9], ['visual', 1.9, 2.6]];
  const cursor = { x: W * .7, y: H * .8, bx: 0, by: 0, bw: 0, bh: 0, a: 0, et: '' };

  /* ---------- the four skeletons (hero + one section + a closing band + footer) ---------- */
  let sAct = 0;
  function nav(g, P, links, cta) {
    if (sAct > 4) { g.globalAlpha = cl(sAct / 90); g.fillStyle = P.bg; g.fillRect(0, 0, W, 92); g.fillStyle = P.lin; g.fillRect(0, 92, W, 1); }
    const a = ap(0, .5), y = 46 - (1 - a) * 30; g.globalAlpha = a;
    g.fillStyle = P.ink; g.font = P.logo; esp(g, P.logoEsp || 0); const n = P.mayus ? nom().toUpperCase() : nom(); g.fillText(n.length > 22 ? n.slice(0, 21) + '…' : n, 56, y + 6); esp(g, 0);
    g.font = SANS(500, 15); let x = 560; links.forEach(l => { g.fillStyle = P.mut; g.fillText(l, x, y + 5); x += g.measureText(l).width + 40; });
    g.font = SANS(700, 14); const w = g.measureText(cta).width + 40; rr(g, W - 56 - w, y - 18, w, 40, 20); g.fillStyle = P.ink; g.fill(); g.fillStyle = P.bg; g.fillText(cta, W - 56 - w + 20, y + 7);
    g.globalAlpha = 1; marca('nav', 40, y - 30, W - 80, 64, 'Menú');
  }
  function pie(g, P, y) { g.fillStyle = P.lin; g.fillRect(56, y, W - 112, 1); g.font = SANS(500, 13); g.fillStyle = P.mut;
    g.fillText(`${nom()} · boceto hecho en el Laboratorio de Evimes`, 56, y + 46); g.textAlign = 'right'; g.fillText('Tu web de verdad, la diseñamos contigo', W - 56, y + 46); g.textAlign = 'left'; }
  function banda(g, P, y, frase, cta, hov, reg) {
    if (y > H || y + 300 < 0) return; g.fillStyle = P.a; g.fillRect(0, y, W, 300);
    g.fillStyle = P.sobre; g.font = SANS(600, 13); esp(g, 3); g.globalAlpha = .7; g.fillText(P.mayus ? nom().toUpperCase() : nom().toUpperCase(), 56, y + 70); g.globalAlpha = 1; esp(g, 0);
    const f = cabe(g, frase, px => P.titulo(px), 860, 76); g.font = P.titulo(f); esp(g, -f * .03); g.fillText(frase, 56, y + 70 + f * 1.05 + 20); esp(g, 0);
    boton(g, W - 56 - 260, y + 180, cta, P.sobre, P.a, hov === 'cta2', reg, 'cta2');
  }

  const DIBUJA = {
    restaurante(g, P, s, hov, reg) {
      g.fillStyle = P.bg; g.fillRect(0, 0, W, H);
      // the plate, from above, on a disc of the visitor's colour
      const v = ap(1.9, .9), cx = 1020, cy = 420 - s * .85, R = 282 * (.6 + .4 * v);
      if (v > 0) { g.save(); g.globalAlpha = v; g.fillStyle = P.a; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
        g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 50; g.shadowOffsetY = 24; g.fillStyle = '#fbf8f3'; g.beginPath(); g.arc(cx, cy, R * .7, 0, Math.PI * 2); g.fill(); g.restore();
        g.save(); g.globalAlpha = v; g.strokeStyle = 'rgba(30,24,19,.08)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R * .56, 0, Math.PI * 2); g.stroke();
        // fork and knife either side of the plate: it reads as a table at once
        g.fillStyle = '#fbf8f3'; const fx = cx - R * .84, kx = cx + R * .84;
        rr(g, fx - 5, cy - R * .02, 10, R * .44, 5); g.fill(); rr(g, fx - 14, cy - R * .36, 28, R * .38, [4, 4, 12, 12]); g.fill();
        g.fillStyle = P.a; for (const d of [-7, 0, 7]) g.fillRect(fx + d - 1.6, cy - R * .37, 3.2, R * .2);
        g.fillStyle = '#fbf8f3'; rr(g, kx - 5, cy - R * .02, 10, R * .44, 5); g.fill(); g.beginPath(); g.moveTo(kx - 5, cy); g.lineTo(kx - 5, cy - R * .36); g.quadraticCurveTo(kx + 14, cy - R * .3, kx + 7, cy); g.closePath(); g.fill();
        // the dish, from above: a swoosh of sauce, something round, a few leaves (breathing a little, never spinning)
        g.translate(cx, cy); g.rotate(Math.sin(t * .35) * .05);
        g.strokeStyle = alfa(P.a, .85); g.lineCap = 'round'; g.lineWidth = R * .1; g.beginPath(); g.arc(-R * .02, R * .04, R * .3, 2.5, 5.2); g.stroke();
        g.fillStyle = P.a3; g.beginPath(); g.arc(R * .08, -R * .02, R * .17, 0, Math.PI * 2); g.fill();
        g.fillStyle = alfa('#ffffff', .45); g.beginPath(); g.arc(R * .03, -R * .08, R * .06, 0, Math.PI * 2); g.fill();
        [[-.22, -.16, .5, 1], [.27, .14, -.6, .8], [.2, -.24, 1.9, .7], [-.08, .24, 2.6, .9], [.32, -.04, .2, .6]].forEach(([x, y, a, sc]) => { g.save(); g.translate(x * R, y * R); g.rotate(a);
          g.fillStyle = P.a2; g.beginPath(); g.ellipse(0, 0, R * .085 * sc, R * .038 * sc, 0, 0, Math.PI * 2); g.fill();
          g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-R * .07 * sc, 0); g.lineTo(R * .07 * sc, 0); g.stroke(); g.restore(); });
        g.fillStyle = 'rgba(30,24,19,.5)'; for (let i = 0; i < 12; i++) { const an = i * 2.4 + .3, r2 = R * (.36 + (i % 3) * .04); g.beginPath(); g.arc(Math.cos(an) * r2, Math.sin(an) * r2, 1.8, 0, Math.PI * 2); g.fill(); }
        g.restore(); marca('visual', cx - R, cy - R, R * 2, R * 2, 'Imagen · plato'); }
      // the words
      const y0 = 190 - s; g.fillStyle = P.mut; g.font = SANS(600, 13); esp(g, 3.5); g.globalAlpha = ap(.3); g.fillText('RESTAURANTE · COCINA DE TEMPORADA', 56, y0); g.globalAlpha = 1; esp(g, 0);
      const f = cabe(g, nom(), px => SERIF(400, px), 600, 132), tx = letras(.45, nom());
      g.fillStyle = P.ink; g.font = SERIF(400, f); esp(g, -f * .035); g.fillText(tx, 52, y0 + f * .95 + 10); esp(g, 0);
      g.font = SERIF(400, f); marca('titulo', 46, y0 + 10, Math.max(80, g.measureText(nom()).width + 12), f * 1.1, `H1 · ${Math.round(f)} px`);
      g.font = SERIF(400, 40, true); g.fillStyle = P.a2; g.globalAlpha = ap(.9); g.fillText('se come despacio.', 56, y0 + f * .95 + 64); g.globalAlpha = 1;
      const ys = y0 + f * .95 + 128; g.globalAlpha = ap(1.25); g.fillStyle = P.mut; g.font = SANS(500, 18);
      g.fillText('Una mesa, buena compañía y una carta que cambia', 56, ys); g.fillText('con lo que trae el mercado.', 56, ys + 28); g.globalAlpha = 1; marca('sub', 50, ys - 24, 440, 66, 'Texto');
      g.globalAlpha = ap(1.55); const bw = boton(g, 56, ys + 64, 'Reservar mesa', P.a, P.sobre, hov === 'cta', reg, 'cta');
      enlace(g, 56 + bw + 32, ys + 96, 'Ver la carta', P.ink, hov === 'carta', reg, 'carta'); g.globalAlpha = 1; marca('cta', 50, ys + 58, bw + 170, 66, 'Botón · reservar');
      // the menu
      const y2 = H - s; if (y2 < H && y2 + 520 > 0) { const r = cl((s - 120) / 260);
        g.globalAlpha = r; g.fillStyle = P.mut; g.font = SANS(600, 13); esp(g, 3.5); g.fillText('LA CARTA', 56, y2 + 100); esp(g, 0);
        g.fillStyle = P.ink; g.font = SERIF(400, 64); esp(g, -2); g.fillText('Para compartir,', 56, y2 + 176); const pcw = g.measureText('Para compartir,').width; g.font = SERIF(400, 64, true); g.fillStyle = P.a2; g.fillText('o no.', 56 + pcw + 20, y2 + 176); esp(g, 0);
        [['Entrantes', ['Del mercado', 'Para compartir', 'Lo de siempre']], ['Principales', ['De la brasa', 'Del día', 'De la casa']], ['Postres', ['Casero', 'De temporada', 'Para dos']]].forEach(([cab, its], i) => {
          const x = 56 + i * 440, yy = y2 + 250 + (1 - r) * 30; g.fillStyle = P.a; g.fillRect(x, yy, 28, 3); g.fillStyle = P.ink; g.font = SANS(800, 22); g.fillText(cab.toUpperCase(), x, yy + 44);
          its.forEach((it, j) => { const ly = yy + 96 + j * 52; g.font = SERIF(400, 24); g.fillStyle = P.ink; g.fillText(it, x, ly); g.fillStyle = P.lin; for (let d = x + g.measureText(it).width + 14; d < x + 380; d += 8) g.fillRect(d, ly - 4, 2, 2); });
        }); g.globalAlpha = 1; }
      banda(g, P, H + 520 - s, `Reserva mesa en ${nom()}.`, 'Reservar ahora', hov, reg); pie(g, P, H + 820 - s);
      nav(g, P, ['La carta', 'Reservas', 'Nosotros'], 'Reservar');
    },

    barberia(g, P, s, hov, reg) {
      g.fillStyle = P.bg; g.fillRect(0, 0, W, H);
      // the pole: stripes going up, inside a tall capsule
      const v = ap(1.9, .8), px = 1150, pw = 150, py = 120 - s, ph = 560 * v;
      if (v > 0) { g.save(); rr(g, px, py, pw, ph, pw / 2); g.clip(); g.fillStyle = '#f2efe9'; g.fillRect(px, py, pw, ph);
        g.translate(px + pw / 2, py); const off = (t * 40) % 120; g.fillStyle = P.a;
        for (let yy = -200 - off; yy < ph + 200; yy += 120) { g.beginPath(); g.moveTo(-pw, yy); g.lineTo(pw, yy - 150); g.lineTo(pw, yy - 100); g.lineTo(-pw, yy + 50); g.fill(); }
        g.restore(); g.fillStyle = 'rgba(0,0,0,.18)'; rr(g, px + pw * .62, py, pw * .38, ph, [0, pw / 2, pw / 2, 0]); g.fill(); marca('visual', px - 8, py - 8, pw + 16, ph + 16, 'Imagen · poste'); }
      // the next free slot (a card that works)
      const vc = ap(2.2, .6); if (vc > 0) { const cx = 760, cy = 470 - s; g.globalAlpha = vc; rr(g, cx, cy, 330, 186, 18); g.fillStyle = '#1b1b1b'; g.fill(); g.strokeStyle = P.lin; g.stroke();
        g.fillStyle = P.mut; g.font = SANS(600, 12); esp(g, 2.5); g.fillText('PRÓXIMO HUECO · HOY', cx + 26, cy + 42); esp(g, 0);
        ['10:00', '12:30', '17:15'].forEach((h, i) => { const bx = cx + 26 + i * 98, on = hora === i; rr(g, bx, cy + 64, 86, 44, 22); g.fillStyle = on ? P.a : 'transparent'; g.fill(); g.strokeStyle = on ? P.a : P.lin; g.lineWidth = 1.5; g.stroke();
          g.fillStyle = on ? P.sobre : P.ink; g.font = SANS(700, 16); g.textAlign = 'center'; g.fillText(h, bx + 43, cy + 92); g.textAlign = 'left'; reg('hora:' + i, bx, cy + 64, 86, 44); });
        g.fillStyle = P.ink; g.font = SANS(600, 15); g.fillText('Corte + barba', cx + 26, cy + 150); g.textAlign = 'right'; g.fillStyle = hov === 'cita' ? P.a : P.ink; g.fillText('Reservar →', cx + 304, cy + 150); g.textAlign = 'left'; reg('cita', cx + 200, cy + 128, 110, 32); g.globalAlpha = 1; }
      const y0 = 200 - s; g.fillStyle = P.a; g.font = SANS(700, 13); esp(g, 4); g.globalAlpha = ap(.3); g.fillText('BARBERÍA · CORTE Y BARBA', 56, y0); g.globalAlpha = 1; esp(g, 0);
      const n = nom().toUpperCase(), cond = px => SANS(900, px), f = cabe(g, n, cond, 1000 / .86, 190);
      g.save(); g.translate(52, y0 + f * .86 + 14); g.scale(.86, 1); g.fillStyle = P.ink; g.font = cond(f); esp(g, -f * .02); g.fillText(letras(.45, n), 0, 0); esp(g, 0); g.restore();
      g.font = cond(f); marca('titulo', 46, y0 + 14, Math.max(80, g.measureText(n).width * .86 + 12), f * .92, `H1 · ${Math.round(f)} px`);
      const ys = y0 + f * .86 + 80; g.globalAlpha = ap(1.25); g.fillStyle = P.mut; g.font = SANS(500, 19); g.fillText('Corte, barba y afeitado a navaja.', 56, ys); g.fillText('Tu cita, en dos toques.', 56, ys + 30); g.globalAlpha = 1; marca('sub', 50, ys - 26, 360, 70, 'Texto');
      g.globalAlpha = ap(1.55); const bw = boton(g, 56, ys + 66, 'Pedir cita', P.a, P.sobre, hov === 'cta', reg, 'cta'); g.globalAlpha = 1; marca('cta', 50, ys + 60, bw + 12, 66, 'Botón · cita');
      // services
      const y2 = H - s; if (y2 < H && y2 + 520 > 0) { const r = cl((s - 120) / 260); g.globalAlpha = r;
        g.fillStyle = P.a; g.font = SANS(700, 13); esp(g, 4); g.fillText('SERVICIOS', 56, y2 + 100); esp(g, 0);
        g.fillStyle = P.ink; g.font = SANS(900, 70); esp(g, -2); g.fillText('LO DE SIEMPRE, BIEN HECHO.', 56, y2 + 178); esp(g, 0);
        ['Corte', 'Barba', 'Corte + barba', 'Afeitado a navaja'].forEach((sv, i) => { const yy = y2 + 236 + i * 64 + (1 - r) * 20, on = hov === 'sv:' + i;
          g.fillStyle = P.lin; g.fillRect(56, yy, W - 112, 1); g.fillStyle = on ? P.a : P.ink; g.font = SANS(700, 26); g.fillText(sv, on ? 72 : 56, yy + 42);
          g.font = SANS(600, 15); g.textAlign = 'right'; g.fillText('Reservar →', W - 56, yy + 40); g.textAlign = 'left'; reg('sv:' + i, 56, yy, W - 112, 64); });
        g.globalAlpha = 1; }
      banda(g, P, H + 520 - s, `Tu sitio en ${nom()}.`, 'Pedir cita', hov, reg); pie(g, P, H + 820 - s);
      nav(g, P, ['Servicios', 'Equipo', 'Dónde'], 'Pedir cita');
    },

    tienda(g, P, s, hov, reg) {
      g.fillStyle = P.bg; g.fillRect(0, 0, W, H);
      // the name, huge, behind the product
      const n = nom(), big = cabe(g, n, px => SANS(900, px), W - 80, 330); g.save(); g.fillStyle = alfa(P.a, .16); g.font = SANS(900, big); g.textAlign = 'center'; esp(g, -big * .04);
      g.globalAlpha = ap(.45, .8); g.fillText(n, W / 2, H - 56 - s); g.restore(); esp(g, 0);
      // the product: a tall rounded pack with its label, floating
      const v = ap(1.9, .8), bob = Math.sin(t * 1.6) * 8, cx = W / 2, cy = 410 - s * .7 + bob + (1 - v) * 60;
      if (v > 0) { g.save(); g.globalAlpha = v * .5; g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(cx, 668 - s * .7, 110 - bob * 2, 16, 0, 0, Math.PI * 2); g.filter = 'blur(10px)'; g.fill(); g.restore();
        g.save(); g.globalAlpha = v; g.translate(cx, cy); g.rotate(Math.sin(t * .9) * .04);
        const pw = 200, ph = 330, gr = g.createLinearGradient(-pw / 2, 0, pw / 2, 0); gr.addColorStop(0, P.a2); gr.addColorStop(.35, P.a); gr.addColorStop(.7, P.a); gr.addColorStop(1, P.a2);
        g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 40; g.shadowOffsetY = 20; rr(g, -pw / 2, -ph / 2, pw, ph, 34); g.fillStyle = gr; g.fill(); g.shadowColor = 'transparent';
        rr(g, -pw / 2 + 22, -ph / 2 + 22, 30, ph - 44, 15); g.fillStyle = 'rgba(255,255,255,.22)'; g.fill();
        g.fillStyle = '#fbfaf7'; g.fillRect(-pw / 2, -30, pw, 92); g.fillStyle = P.ink; g.textAlign = 'center';
        const lf = cabe(g, n.toUpperCase(), px => SANS(900, px), pw - 36, 30); g.font = SANS(900, lf); g.fillText(n.toUpperCase(), 0, 12); g.font = SANS(600, 11); esp(g, 2.5); g.fillStyle = 'rgba(22,19,15,.55)'; g.fillText('EDICIÓN 01', 0, 40); esp(g, 0); g.textAlign = 'left';
        g.restore(); marca('visual', cx - 120, cy - 180, 240, 360, 'Producto'); }
      // left column
      const y0 = 250 - s; g.globalAlpha = ap(.3); rr(g, 56, y0 - 22, 92, 30, 15); g.fillStyle = P.ink; g.fill(); g.fillStyle = P.bg; g.font = SANS(700, 12); esp(g, 2); g.fillText('NUEVO', 74, y0 - 2); esp(g, 0); g.globalAlpha = 1;
      const tf = Math.round(cabe(g, n, px => SANS(800, px), 390, 64)), tl = letras(.45, n); g.fillStyle = P.ink; g.font = SANS(800, tf); esp(g, -2); const tw = Math.min(380, g.measureText(n).width);
      g.fillText(tl, 56, y0 + 70); esp(g, 0); marca('titulo', 50, y0 + 8, Math.max(80, tw + 14), 80, `H1 · ${tf} px`);
      g.globalAlpha = ap(1.25); g.fillStyle = P.mut; g.font = SANS(500, 18); g.fillText('Hecho con mimo, pensado para durar.', 56, y0 + 120); g.fillText('Elige el tuyo y te lo llevamos.', 56, y0 + 148); g.globalAlpha = 1; marca('sub', 50, y0 + 96, 330, 64, 'Texto');
      g.globalAlpha = ap(1.55); const bw = boton(g, 56, y0 + 184, 'Comprar', P.ink, P.bg, hov === 'cta', reg, 'cta'); g.globalAlpha = 1; marca('cta', 50, y0 + 178, bw + 12, 66, 'Botón · comprar');
      // right column: the colours of the pack (they work)
      g.globalAlpha = ap(2.2); g.fillStyle = P.mut; g.font = SANS(600, 12); esp(g, 2.5); g.textAlign = 'right'; g.fillText('TAMBIÉN EN', W - 56, y0 + 60); esp(g, 0); g.textAlign = 'left';
      [P.a, P.a2, P.a3].forEach((c, i) => { const x = W - 56 - 22 - i * 56, y = y0 + 98; g.fillStyle = c; g.beginPath(); g.arc(x, y, 18, 0, Math.PI * 2); g.fill(); }); g.globalAlpha = 1;
      // three products
      const y2 = H - s; if (y2 < H && y2 + 520 > 0) { const r = cl((s - 120) / 260); g.globalAlpha = r;
        g.fillStyle = P.ink; g.font = SANS(800, 60); esp(g, -2); g.fillText('La colección.', 56, y2 + 130); esp(g, 0);
        [P.a, P.a2, P.a3].forEach((c, i) => { const x = 56 + i * 440, yy = y2 + 170 + (1 - r) * 24, on = hov === 'add:' + i; rr(g, x, yy, 410, 230, 16); g.fillStyle = mix(P.bg, '#ffffff', .5); g.fill();
          rr(g, x + 150, yy + 28 - (on ? 6 : 0), 110, 170, 22); g.fillStyle = c; g.fill(); g.fillStyle = '#fbfaf7'; g.fillRect(x + 150, yy + 92 - (on ? 6 : 0), 110, 40);
          g.fillStyle = P.ink; g.font = SANS(700, 17); g.fillText(`Edición 0${i + 1}`, x, yy + 266); g.textAlign = 'right'; g.fillStyle = on ? P.a2 : P.ink; g.fillText('Añadir +', x + 410, yy + 266); g.textAlign = 'left';
          reg('add:' + i, x, yy, 410, 280); });
        g.globalAlpha = 1; }
      banda(g, P, H + 520 - s, `Lo nuevo de ${n}.`, 'Ver la tienda', hov, reg); pie(g, P, H + 820 - s);
      nav(g, P, ['Novedades', 'Tienda', 'Nosotros'], `Cesta · ${cesta}`);
      if (aviso > 0) { g.globalAlpha = cl(aviso * 2); rr(g, W / 2 - 150, 92, 300, 46, 23); g.fillStyle = P.ink; g.fill(); g.fillStyle = P.bg; g.font = SANS(600, 15); g.textAlign = 'center'; g.fillText('Añadido a la cesta', W / 2, 121); g.textAlign = 'left'; g.globalAlpha = 1; }
    },

    estudio(g, P, s, hov, reg) {
      g.fillStyle = P.bg; g.fillRect(0, 0, W, H);
      // a row of tilted frames drifting sideways: the portfolio
      const v = ap(1.9, .9); if (v > 0) { const off = (t * 26) % 300; g.save(); g.globalAlpha = v;
        for (let i = -1; i < 6; i++) { const x = i * 300 - off + 40, y = 150 - s * .55 + (i % 2) * 34 + (1 - v) * 80, on = false;
          g.save(); g.translate(x + 130, y + 120); g.rotate((i % 2 ? 1 : -1) * .05); const gr = g.createLinearGradient(-130, -120, 130, 120);
          const c1 = [P.a, P.a2, P.a3][(i + 3) % 3], c2 = [P.a2, P.a3, P.a][(i + 3) % 3]; gr.addColorStop(0, c1); gr.addColorStop(1, c2);
          g.shadowColor = 'rgba(0,0,0,.18)'; g.shadowBlur = 30; g.shadowOffsetY = 14; g.fillStyle = gr; g.fillRect(-130, -120, 260, 240); g.shadowColor = 'transparent';
          g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(30 * ((i % 3) - 1), 10, 60 + (i % 3) * 14, 0, Math.PI * 2); g.fill(); g.restore(); }
        g.restore(); marca('visual', 20, 120 - s * .55, W - 40, 320, 'Portfolio'); }
      // the name, very big, lowercase, along the bottom
      const n = nom().toLowerCase(), f = cabe(g, n, px => SANS(800, px), W - 112, 230), yb = H - 70 - s;
      g.fillStyle = P.ink; g.font = SANS(800, f); esp(g, -f * .05); g.fillText(letras(.45, n), 50, yb); esp(g, 0); g.font = SANS(800, f); esp(g, -f * .05);
      marca('titulo', 44, yb - f * .78, Math.max(80, g.measureText(n).width + 12), f * .86, `H1 · ${Math.round(f)} px`); esp(g, 0);
      const ys = yb - f * .78 - 40; g.globalAlpha = ap(1.25); g.fillStyle = P.mut; g.font = SANS(500, 18); g.fillText('Marca, foto y vídeo para negocios con algo que contar.', 56, ys); g.globalAlpha = 1; marca('sub', 50, ys - 24, 470, 36, 'Texto');
      g.globalAlpha = ap(.3); g.font = SANS(600, 13); esp(g, 3.5); g.fillStyle = P.ink; g.fillText('ESTUDIO CREATIVO', 56, ys - 34); esp(g, 0);
      g.globalAlpha = ap(1.55); g.font = SANS(700, 17); const bw0 = g.measureText('Ver trabajos').width + 64;
      const bw = boton(g, W - 56 - bw0, ys - 40, 'Ver trabajos', P.ink, P.bg, hov === 'cta', reg, 'cta'); g.globalAlpha = 1; marca('cta', W - 62 - bw0, ys - 46, bw + 12, 66, 'Botón · trabajos');
      const y2 = H - s; if (y2 < H && y2 + 520 > 0) { const r = cl((s - 120) / 260); g.globalAlpha = r;
        g.fillStyle = P.ink; g.font = SANS(800, 60); esp(g, -2.5); g.fillText('trabajos.', 56, y2 + 130); esp(g, 0);
        ['Marca', 'Foto', 'Vídeo'].forEach((nm, i) => { const x = 56 + i * 440, yy = y2 + 168 + (1 - r) * 24, on = hov === 'tr:' + i, e = on ? 8 : 0; g.save(); rr(g, x, yy, 410, 250, 4); g.clip();
          const gr = g.createLinearGradient(x, yy, x + 410, yy + 250); gr.addColorStop(0, [P.a, P.a2, P.a3][i]); gr.addColorStop(1, [P.a2, P.a3, P.a][i]); g.fillStyle = gr; g.fillRect(x - e, yy - e, 410 + e * 2, 250 + e * 2); g.restore();
          g.fillStyle = P.ink; g.font = SANS(700, 18); g.fillText(nm, x, yy + 286); g.textAlign = 'right'; g.fillStyle = P.mut; g.font = SANS(500, 15); g.fillText(on ? 'Ver →' : `0${i + 1}`, x + 410, yy + 286); g.textAlign = 'left'; reg('tr:' + i, x, yy, 410, 300); });
        g.globalAlpha = 1; }
      banda(g, P, H + 520 - s, `Hablemos, ${nom()}.`, 'Escribir', hov, reg); pie(g, P, H + 820 - s);
      nav(g, P, ['Trabajos', 'Estudio', 'Contacto'], 'Hablemos');
    },
  };

  /* ---------- the designer: a cursor and a selection box that go to each piece as it's placed ---------- */
  function disenador(g, dt) {
    let paso = null;
    if (tecleo < 1.4) paso = foco;
    else for (const [id, a, b] of PASOS) if (edad >= a && edad < b) paso = id;
    const m = paso && marcas[paso], vivo = !!m && (edad < 2.9 || tecleo < 1.4);
    cursor.a += ((vivo ? 1 : 0) - cursor.a) * (1 - Math.exp(-dt * 8));
    if (m) { const k = 1 - Math.exp(-dt * 12); cursor.bx += (m.x - cursor.bx) * k; cursor.by += (m.y - cursor.by) * k; cursor.bw += (m.w - cursor.bw) * k; cursor.bh += (m.h - cursor.bh) * k; cursor.et = m.et;
      const k2 = 1 - Math.exp(-dt * 6); cursor.x += (m.x + m.w - 6 - cursor.x) * k2; cursor.y += (m.y + m.h - 4 - cursor.y) * k2; }
    if (cursor.a < .02) return;
    g.save(); g.globalAlpha = cursor.a; const { bx, by, bw, bh } = cursor;
    g.strokeStyle = SEL; g.lineWidth = 1.5; g.strokeRect(bx, by, bw, bh); g.fillStyle = '#ffffff';
    for (const [x, y] of [[bx, by], [bx + bw, by], [bx, by + bh], [bx + bw, by + bh]]) { g.fillRect(x - 4, y - 4, 8, 8); g.strokeRect(x - 4, y - 4, 8, 8); }
    g.font = SANS(600, 11); const ew = g.measureText(cursor.et).width + 14, ey = by > 26 ? by - 24 : by + bh + 6; rr(g, bx, ey, ew, 19, 3); g.fillStyle = SEL; g.fill(); g.fillStyle = '#ffffff'; g.fillText(cursor.et, bx + 7, ey + 13.5);
    // the arrow cursor
    g.translate(cursor.x, cursor.y); g.fillStyle = '#111'; g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 24); g.lineTo(6.5, 18); g.lineTo(11, 27); g.lineTo(15, 25); g.lineTo(10.5, 16.5); g.lineTo(18, 16); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }

  let ultimo = 0;
  return {
    id: 'tuweb', alto, SECTORES, COLORES,
    get irA() { const v = irA; irA = -1; return v; },
    get estado() { return { nombre, sector, color, propio }; },
    // the visitor changes something: a new sector or colour builds it again; typing only retypes the title
    poner(o) { propio = true;
      if (o.sector != null && o.sector !== sector) { sector = o.sector; edad = 0; cesta = 0; hora = 1; return; }
      if (o.color != null && o.color !== color) { color = o.color; foco = 'visual'; tecleo = 0; edad = Math.max(edad, 3); }
      if (o.nombre != null && o.nombre !== nombre) { nombre = o.nombre.slice(0, 32); foco = 'titulo'; tecleo = 0; edad = Math.max(edad, 3); } },
    desde0() { edad = 0; },
    step(dt) { t += dt; edad += dt; tecleo += dt; tick = Math.max(0, tick - dt * 3); aviso = Math.max(0, aviso - dt);
      // nobody here: the shop window (the sectors go by on their own)
      if (!propio) { demoT += dt; if (demoT > 6.5) { demoT = 0; sector = (sector + 1) % SECTORES.length; color = (color + 1) % COLORES.length; edad = 0; } } },
    pintar(g, s, hov, reg) {
      const sec = SECTORES[sector].id, c = COLORES[color].hex, base = paleta(sec, c);
      const P = Object.assign(base, {
        logo: sec === 'restaurante' ? SERIF(500, 26) : sec === 'barberia' ? SANS(900, 22) : sec === 'estudio' ? SANS(800, 24) : SANS(900, 22),
        mayus: sec === 'barberia', logoEsp: sec === 'barberia' ? 1 : -.5,
        titulo: sec === 'restaurante' ? (px => SERIF(400, px)) : (px => SANS(sec === 'barberia' ? 900 : 800, px)),
      });
      for (const k in marcas) delete marcas[k];
      g.save(); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; sAct = s; DIBUJA[sec](g, P, s, hov, reg); g.restore();
      // the designer only in the hero, before scrolling
      const now = performance.now() / 1000, dt = Math.min(.1, ultimo ? now - ultimo : .016); ultimo = now;
      if (s < 40) disenador(g, dt); else cursor.a = 0;
    },
    click(id) {
      if (id === 'cta' || id === 'cta2' || id === 'cita' || id.startsWith('sv:') || id.startsWith('tr:')) { if (id !== 'cta2') { irA = H + 520 - 160; } tick = 1; return true; }
      if (id === 'carta') { irA = H - 40; return true; }
      if (id.startsWith('hora:')) { hora = +id.split(':')[1]; return true; }
      if (id.startsWith('add:')) { cesta++; aviso = 1.6; return true; }
      return false;
    },
  };
}
