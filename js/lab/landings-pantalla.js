/* ==========================================================================
   lab/landings-pantalla.js — las landings que viven DENTRO del monitor de la zona 01 (marcas inventadas).
   Cada una es una página larga (alto > la pantalla) que se recorre con scroll dentro del monitor y se puede usar.
   Se dibujan en dos lienzos del tamaño de la pantalla (W × H): «fondo» (detrás del 3D) y «frente» (encima).
     · CÍTRICA (soda): hero con la lata en 3D (js/lab/lata3d.js, la pinta webs-puestos.js entre las dos capas),
       los tres sabores y la compra.
     · PULSO (zapatilla de competición): hero de campaña con la zapatilla flotando sobre el degradado de estudio
       (foto de Higgsfield, sin marcas), el titular y la compra; debajo, lo que la hace rápida y la talla.
   API de cada una: { id, nombre, alto, usa3D, pintar(fondoG, frenteG, s, hov, reg), click(id) → bool, step(dt) }
     s: scroll en px de página; reg(id, x, y, w, h) registra zonas que se tocan, ya en px de pantalla.
   ========================================================================== */
export const W = 1400, H = 768;
const k = W / 1440, INK = '#1b0c04', CREMA = '#fff3e2';
const LETRA = (w, px) => `${w} ${px * k}px 'Schibsted Lateral', 'Schibsted Grotesk', system-ui, sans-serif`;
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const esp = (g, v) => { if ('letterSpacing' in g) g.letterSpacing = v * k + 'px'; };
// an arrow drawn with lines (no glyph: always the same in every font)
function flecha(g, x, y, c, s = 1) { g.strokeStyle = c; g.lineWidth = 2.2 * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 7 * k * s, y); g.lineTo(x + 7 * k * s, y); g.moveTo(x + 2 * k * s, y - 5 * k * s); g.lineTo(x + 7 * k * s, y); g.lineTo(x + 2 * k * s, y + 5 * k * s); g.stroke(); }
function boton(g, x, y, w, h, txt, fondo, tinta, on, reg, id, circ) {
  g.save(); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = on ? 34 * k : 24 * k; g.shadowOffsetY = 10 * k; g.fillStyle = fondo; rr(g, x, y - (on ? 2 * k : 0), w, h, h / 2); g.fill(); g.restore();
  g.fillStyle = tinta; g.font = LETRA(700, 17); g.fillText(txt, x + 28 * k, y + h / 2 + 6 * k - (on ? 2 * k : 0));
  if (circ) { g.fillStyle = circ; g.beginPath(); g.arc(x + w - h / 2, y + h / 2 - (on ? 2 * k : 0), h / 2 - 10 * k, 0, Math.PI * 2); g.fill(); flecha(g, x + w - h / 2 + (on ? 3 * k : 0), y + h / 2 - (on ? 2 * k : 0), INK); }
  reg(id, x, y, w, h);
}
// "scroll to see more": a small capsule with a moving dot, at the bottom of each hero
function desliza(g, s, t, c) { const a = Math.max(0, 1 - s / 160); if (a <= 0) return; g.save(); g.globalAlpha = a; const x = W / 2, y = H - 30 * k;
  g.strokeStyle = c; g.lineWidth = 1.6 * k; rr(g, x - 10 * k, y - 34 * k, 20 * k, 32 * k, 10 * k); g.stroke();
  g.fillStyle = c; g.beginPath(); g.arc(x, y - 26 * k + ((t * 1.2) % 1) * 14 * k, 2.6 * k, 0, Math.PI * 2); g.fill(); g.restore(); }
function rodaja(g, x, y, r, s) {
  g.save(); g.translate(x, y);
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = s.corteza; g.fill();
  g.beginPath(); g.arc(0, 0, r * .9, 0, Math.PI * 2); g.fillStyle = '#fff6e6'; g.fill();
  for (let i = 0; i < 10; i++) { const a0 = i / 10 * Math.PI * 2 + .05, a1 = (i + 1) / 10 * Math.PI * 2 - .05;
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * .82, a0, a1); g.closePath(); g.fillStyle = s.pulpa[i % 2]; g.fill(); }
  g.beginPath(); g.arc(0, 0, r * .1, 0, Math.PI * 2); g.fillStyle = '#fff6e6'; g.fill(); g.restore();
}

/* ======================= CÍTRICA ======================= */
export function crearCitrica({ SABORES, lata }) {
  const TIT = ['La soda de|mandarina|que no lleva azúcar.', 'La soda de|pomelo rosa|que no lleva azúcar.', 'La soda de|lima|que no lleva azúcar.'];
  const SUB = ['Mandarina, yuzu y burbujas finas. Solo fruta y agua con gas.', 'Pomelo rosa y un punto amargo. Solo fruta y agua con gas.', 'Lima, menta fresca y burbujas finas. Solo fruta y agua con gas.'];
  const DESC = ['Dulce y luminosa, con el punto ácido del yuzu.', 'Amarga lo justo. La que se pide con hielo.', 'Fresca, verde y con menta de verdad.'];
  let sabor = 0, de = 0, mezcla = 1, cesta = 0, tick = 0, t = 0, irArriba = false;
  const col = (a, b, x) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * x)).join(',')})`; };
  const pal = () => SABORES[sabor].fondo.map((c, i) => col(SABORES[de].fondo[i], c, mezcla));
  const L = { id: 'citrica', nombre: 'CÍTRICA · soda', alto: H + 760 + 470, usa3D: true,
    get irArriba() { const v = irArriba; irArriba = false; return v; },
    step(dt) { t += dt; mezcla = Math.min(1, mezcla + dt * 1.3); tick = Math.max(0, tick - dt * 4); },
    click(id) { if (id === 'cta' || id === 'cta2') { cesta++; tick = 1; return true; }
      if (id.startsWith('sabor:') || id.startsWith('elige:')) { const i = +id.split(':')[1]; if (i !== sabor) { de = sabor; sabor = i; mezcla = 0; lata.sabor(i); } if (id.startsWith('elige:')) irArriba = true; return true; }
      return false; },
    pintar(f, g, s, hov, reg) {
      const [c0, c1, c2] = pal(), G = 46 * k;
      /* --- back layer: the hero's colours, the sun, the giant word (they scroll up with the page) --- */
      f.clearRect(0, 0, W, H); f.save(); f.translate(0, -s);
      f.fillStyle = c0; f.fillRect(0, 0, W, H);
      const blob = (x, y, rx, c, a) => { const gr = f.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, c.replace('rgb', 'rgba').replace(')', `,${a})`)); gr.addColorStop(1, c.replace('rgb', 'rgba').replace(')', ',0)')); f.fillStyle = gr; f.fillRect(0, 0, W, H); };
      blob(W * .1, H * .05, W * .6, c1, .95); blob(W * .94, H * .98, W * .55, c2, .95);
      const R0 = H * .33; f.fillStyle = c2.replace('rgb', 'rgba').replace(')', ',.45)'); f.beginPath(); f.arc(W / 2, H / 2, R0 * 1.12, 0, Math.PI * 2); f.fill();
      f.fillStyle = c2; f.beginPath(); f.arc(W / 2, H / 2, R0, 0, Math.PI * 2); f.fill();
      f.fillStyle = 'rgba(255,255,255,.32)'; f.textAlign = 'center'; f.textBaseline = 'middle'; f.font = LETRA(900, 420); esp(f, -24);
      f.fillText('CÍTRICA', W / 2, H * .53); esp(f, 0); f.textBaseline = 'alphabetic'; f.textAlign = 'left'; f.restore();
      /* --- front layer --- */
      g.clearRect(0, 0, W, H); g.save(); g.translate(0, -s);
      const R = (id, x, y, w, h) => reg(id, x, y - s, w, h);
      // nav
      g.fillStyle = INK; g.font = LETRA(900, 24); esp(g, -1); g.fillText('CÍTRICA', G, 48 * k); esp(g, 0);
      g.font = LETRA(500, 15); g.globalAlpha = .8; [['Sabores', 553], ['Cómo se hace', 642], ['Dónde comprar', 772]].forEach(([x, xx]) => g.fillText(x, xx * k, 46 * k)); g.globalAlpha = 1;
      const cx = W - G - 104 * k; rr(g, cx, 20 * k, 104 * k, 40 * k, 20 * k); g.lineWidth = 1.5 * k; g.strokeStyle = INK; g.stroke(); g.font = LETRA(600, 14); g.fillText('Cesta', cx + 16 * k, 45 * k);
      g.beginPath(); g.arc(cx + 78 * k, 40 * k, (10 + tick * 4) * k, 0, Math.PI * 2); g.fill(); g.fillStyle = CREMA; g.font = LETRA(700, 11); g.textAlign = 'center'; g.fillText(String(cesta), cx + 78 * k, 44 * k); g.textAlign = 'left';
      // headline: big, three lines, the flavour in the middle line
      const lin = TIT[sabor].split('|'); let y = H - 120 * k - lin.length * 60 * k;
      lin.forEach((l, i) => { g.fillStyle = INK; g.font = LETRA(800, i === 1 ? 74 : 60); esp(g, -2.5); g.fillText(l, G, y); y += (i === 0 ? 70 : 62) * k; }); esp(g, 0);
      g.font = LETRA(500, 17); g.globalAlpha = .82; g.fillText(SUB[sabor], G, H - 54 * k); g.globalAlpha = 1;
      // flavours, centred
      const fw = [124, 112, 92].map(v => v * k), tot = fw.reduce((a, b) => a + b) + 32 * k; let fx = W / 2 - tot / 2; const fy = H - 104 * k;
      g.fillStyle = 'rgba(27,12,4,.12)'; rr(g, fx, fy, tot, 52 * k, 26 * k); g.fill(); fx += 6 * k;
      SABORES.forEach((sb, i) => { const w = fw[i], on = hov === 'sabor:' + i;
        if (i === sabor || on) { g.fillStyle = i === sabor ? CREMA : 'rgba(255,243,226,.5)'; rr(g, fx, fy + 6 * k, w, 40 * k, 20 * k); g.fill(); }
        g.fillStyle = sb.lata; g.beginPath(); g.arc(fx + 20 * k, fy + 26 * k, 12 * k, 0, Math.PI * 2); g.fill(); g.strokeStyle = CREMA; g.lineWidth = 2 * k; g.stroke();
        g.fillStyle = INK; g.font = LETRA(600, 13); g.fillText(sb.nombre.split(' ')[0], fx + 40 * k, fy + 31 * k); R('sabor:' + i, fx, fy + 6 * k, w, 40 * k); fx += w + 6 * k; });
      // the buy
      const bw = 250 * k, bh = 62 * k, bx = W - G - bw, by = H - 46 * k - bh;
      g.textAlign = 'right'; g.fillStyle = INK; g.font = LETRA(800, 24); g.fillText('18 €', W - G, by - 16 * k); const pw = g.measureText('18 €').width;
      g.font = LETRA(600, 14); g.globalAlpha = .8; g.fillText('Pack de 12 latas', W - G - pw - 8 * k, by - 18 * k); g.globalAlpha = 1; g.textAlign = 'left';
      boton(g, bx, by, bw, bh, 'Comprar el pack', INK, CREMA, hov === 'cta', R, 'cta', c0);
      g.restore();
      desliza(g, s, t, INK);
      /* --- below the hero: the three flavours --- */
      let y0 = H - s;
      if (y0 < H) {
        g.fillStyle = CREMA; g.fillRect(0, y0, W, 760); g.fillStyle = INK;
        g.font = LETRA(600, 13); esp(g, 3); g.globalAlpha = .6; g.fillText('LOS SABORES', G, y0 + 96 * k); g.globalAlpha = 1; esp(g, -3);
        g.font = LETRA(800, 66); g.fillText('Tres sabores.', G, y0 + 170 * k); g.fillText('Cero azúcar añadido.', G, y0 + 238 * k); esp(g, 0);
        const cw = (W - G * 2 - 40 * k) / 3;
        SABORES.forEach((sb, i) => { const x = G + i * (cw + 20 * k), yy = y0 + 290 * k, hc = 400 * k, on = hov === 'elige:' + i;
          g.fillStyle = sb.lata; rr(g, x, yy, cw, hc, 18 * k); g.fill();
          rodaja(g, x + cw - 90 * k, yy + 96 * k, 64 * k, sb);
          g.fillStyle = sb.tinta; g.font = LETRA(800, 34); esp(g, -1); g.fillText(sb.nombre.split(' y ')[0], x + 26 * k, yy + 230 * k); esp(g, 0);
          g.font = LETRA(500, 16); g.globalAlpha = .9; g.fillText(DESC[i], x + 26 * k, yy + 262 * k); g.globalAlpha = 1;
          g.fillStyle = on || i === sabor ? INK : 'rgba(27,12,4,.2)'; rr(g, x + 26 * k, yy + hc - 74 * k, 150 * k, 48 * k, 24 * k); g.fill();
          g.fillStyle = on || i === sabor ? CREMA : INK; g.font = LETRA(700, 15); g.fillText(i === sabor ? 'Elegido' : 'Elegir', x + 52 * k, yy + hc - 44 * k);
          R('elige:' + i, x, yy + s, cw, hc); });
      }
      y0 = H + 760 - s;
      if (y0 < H) {
        g.fillStyle = INK; g.fillRect(0, y0, W, 470); g.fillStyle = CREMA;
        g.font = LETRA(800, 92); esp(g, -4); g.fillText('¿La pruebas?', G, y0 + 170 * k); esp(g, 0);
        g.font = LETRA(500, 18); g.globalAlpha = .75; g.fillText('Envío gratis desde 2 packs · Devolución en 30 días', G, y0 + 216 * k); g.globalAlpha = 1;
        boton(g, G, y0 + 262 * k, 340 * k, 66 * k, 'Comprar el pack · 18 €', c0, INK, hov === 'cta2', (id, x, yy, w, h) => reg(id, x, yy, w, h), 'cta2', CREMA);
        g.globalAlpha = .45; g.font = LETRA(500, 13); g.fillText('CÍTRICA es una marca inventada · Landing de ejemplo hecha por Evimes', G, y0 + 420 * k); g.globalAlpha = 1;
      }
    } };
  return L;
}

/* ======================= PULSO ======================= */
export function crearPulso({ foto }) {
  const LIMA = '#c8ff1f', AMAR = '#ffd60a', NEGRO = '#0d0e0b';
  let talla = -1, cesta = 0, tick = 0, t = 0, aviso = null, irA = -1;
  const TALLAS = [38, 39, 40, 41, 42, 43, 44, 45, 46];
  const L = { id: 'pulso', nombre: 'PULSO · running', alto: H + 600 + 560 + 120, usa3D: false,
    get irA() { const v = irA; irA = -1; return v; },
    step(dt) { t += dt; tick = Math.max(0, tick - dt * 4); if (aviso) { aviso.t += dt; if (aviso.t > 2.4) aviso = null; } },
    click(id) {
      if (id === 'cta') { irA = H + 600; return true; }                 // "Comprar": down to the size
      if (id === 'tallas') { irA = H + 600; return true; }
      if (id.startsWith('talla:')) { talla = +id.split(':')[1]; return true; }
      if (id === 'anadir') { if (talla < 0) { aviso = { txt: 'Elige tu talla primero', t: 0 }; return true; } cesta++; tick = 1; aviso = { txt: `Talla ${TALLAS[talla]} en la cesta`, t: 0 }; return true; }
      return false; },
    pintar(f, g, s, hov, reg) {
      const G = 46 * k; f.clearRect(0, 0, W, H); g.clearRect(0, 0, W, H);
      const R = (id, x, y, w, h) => reg(id, x, y - s, w, h);
      g.save(); g.translate(0, -s);
      /* --- hero: the product, full bleed, like a campaign key visual (the photo already carries the gradient) --- */
      if (foto.complete && foto.naturalWidth) { const r = Math.max(W / foto.naturalWidth, H / foto.naturalHeight), w = foto.naturalWidth * r, h = foto.naturalHeight * r; g.drawImage(foto, (W - w) / 2, (H - h) / 2, w, h); }
      else { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#f4f7c9'); gr.addColorStop(1, LIMA); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
      // nav
      g.fillStyle = NEGRO; g.font = LETRA(900, 27); esp(g, -1.5); g.fillText('PULSO', G, 50 * k); esp(g, 0);
      g.font = LETRA(600, 15); [['Running', 520], ['Competición', 610], ['Tallas', 728]].forEach(([x, xx]) => g.fillText(x, xx * k, 47 * k));
      const cx = W - G - 104 * k; g.fillStyle = NEGRO; rr(g, cx, 20 * k, 104 * k, 40 * k, 20 * k); g.fill(); g.fillStyle = '#fff'; g.font = LETRA(600, 14); g.fillText('Cesta', cx + 16 * k, 45 * k);
      g.fillStyle = LIMA; g.beginPath(); g.arc(cx + 78 * k, 40 * k, (10 + tick * 4) * k, 0, Math.PI * 2); g.fill(); g.fillStyle = NEGRO; g.font = LETRA(800, 11); g.textAlign = 'center'; g.fillText(String(cesta), cx + 78 * k, 44 * k); g.textAlign = 'left';
      // the drop: a black tag, then the headline, short and huge
      g.fillStyle = NEGRO; rr(g, G, 150 * k, 74 * k, 28 * k, 14 * k); g.fill(); g.fillStyle = LIMA; g.font = LETRA(800, 12); esp(g, 2); g.fillText('NUEVA', G + 12 * k, 169 * k);
      g.fillStyle = NEGRO; g.fillText('PULSO VUELA 1', G + 88 * k, 169 * k); esp(g, -7);
      g.font = LETRA(900, 118); ['CORRE', 'MÁS', 'LIGERO.'].forEach((l, i) => g.fillText(l, G - 5 * k, (282 + i * 106) * k)); esp(g, 0);
      g.font = LETRA(500, 19); g.globalAlpha = .85; g.fillText('Espuma reactiva y placa de carbono.', G, 560 * k); g.fillText('189 gramos para tu mejor marca.', G, 586 * k); g.globalAlpha = 1;
      boton(g, G, 624 * k, 256 * k, 64 * k, 'Comprar · 189 €', NEGRO, '#fff', hov === 'cta', R, 'cta', LIMA);
      g.fillStyle = NEGRO; g.font = LETRA(700, 16); g.fillText('Ver tallas', G + 284 * k, 662 * k); g.fillRect(G + 284 * k, 668 * k, g.measureText('Ver tallas').width, hov === 'tallas' ? 2 * k : 1 * k); R('tallas', G + 276 * k, 638 * k, 110 * k, 40 * k);
      // what it is, under the shoe: three small chips
      let px = W * .52; [['189 g', 'peso'], ['Carbono', 'placa'], ['8 mm', 'drop']].forEach(([n, d]) => { g.font = LETRA(800, 16); const a = g.measureText(n).width; g.font = LETRA(500, 14); const b = g.measureText(d).width, w = a + b + 44 * k;
        g.fillStyle = 'rgba(255,255,255,.72)'; rr(g, px, 676 * k, w, 40 * k, 20 * k); g.fill(); g.fillStyle = NEGRO; g.font = LETRA(800, 16); g.fillText(n, px + 16 * k, 702 * k); g.font = LETRA(500, 14); g.globalAlpha = .6; g.fillText(d, px + 24 * k + a, 702 * k); g.globalAlpha = 1; px += w + 10 * k; });
      g.restore();
      desliza(g, s, t, NEGRO);
      /* --- what makes it fast --- */
      let y0 = H - s;
      if (y0 < H) {
        g.fillStyle = NEGRO; g.fillRect(0, y0, W, 600);
        g.fillStyle = LIMA; g.font = LETRA(700, 13); esp(g, 3); g.fillText('LO QUE LA HACE RÁPIDA', G, y0 + 90 * k); esp(g, -3);
        g.fillStyle = '#fff'; g.font = LETRA(900, 70); g.fillText('MÁS LIGERA.', G, y0 + 170 * k); g.fillStyle = LIMA; g.fillText('MÁS RÁPIDA.', G, y0 + 240 * k); esp(g, 0);
        [['189 g', 'Peso en la talla 42'], ['Carbono', 'Placa en toda la suela'], ['8 mm', 'De talón a puntera']].forEach(([n, d], i) => { const x = G + i * 430 * k, yy = y0 + 360 * k;
          g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x, yy - 56 * k, 380 * k, 1.5 * k);
          g.fillStyle = '#fff'; g.font = LETRA(900, 64); esp(g, -2); g.fillText(n, x, yy + 20 * k); esp(g, 0);
          g.fillStyle = 'rgba(255,255,255,.6)'; g.font = LETRA(500, 16); g.fillText(d, x, yy + 54 * k); });
      }
      /* --- the size, the buy --- */
      y0 = H + 600 - s;
      if (y0 < H) {
        g.fillStyle = LIMA; g.fillRect(0, y0, W, 560); g.fillStyle = NEGRO;
        g.font = LETRA(900, 70); esp(g, -3); g.fillText('ELIGE TU TALLA', G, y0 + 140 * k); esp(g, 0);
        TALLAS.forEach((n, i) => { const x = G + i * 92 * k, yy = y0 + 190 * k, on = hov === 'talla:' + i, sel = talla === i;
          g.fillStyle = sel ? NEGRO : on ? 'rgba(13,14,11,.14)' : 'rgba(13,14,11,.06)'; rr(g, x, yy, 80 * k, 64 * k, 12 * k); g.fill();
          if (!sel) { g.strokeStyle = 'rgba(13,14,11,.3)'; g.lineWidth = 1.5 * k; g.stroke(); }
          g.fillStyle = sel ? LIMA : NEGRO; g.font = LETRA(800, 20); g.textAlign = 'center'; g.fillText(String(n), x + 40 * k, yy + 40 * k); g.textAlign = 'left';
          reg('talla:' + i, x, yy, 80 * k, 64 * k); });
        boton(g, G, y0 + 300 * k, 360 * k, 68 * k, talla < 0 ? 'Añadir a la cesta · 189 €' : `Añadir talla ${TALLAS[talla]} · 189 €`, NEGRO, '#fff', hov === 'anadir', (id, x, yy, w, h) => reg(id, x, yy, w, h), 'anadir', LIMA);
        g.font = LETRA(500, 16); g.fillText('Envío en 24/48 h · Cambio de talla gratis', G, y0 + 410 * k);
      }
      y0 = H + 600 + 560 - s;
      if (y0 < H) { g.fillStyle = NEGRO; g.fillRect(0, y0, W, 120); g.fillStyle = 'rgba(255,255,255,.5)'; g.font = LETRA(500, 13); g.fillText('PULSO es una marca inventada · Landing de ejemplo hecha por Evimes', G, y0 + 60 * k); }
      // the notice
      if (aviso) { const a = Math.min(1, aviso.t * 6, (2.4 - aviso.t) * 3); if (a > 0) { g.save(); g.globalAlpha = a; g.font = LETRA(700, 15); const w = g.measureText(aviso.txt).width + 40 * k, x = W / 2 - w / 2, y = 84 * k;
        g.fillStyle = NEGRO; rr(g, x, y, w, 44 * k, 22 * k); g.fill(); g.fillStyle = LIMA; g.fillText(aviso.txt, x + 20 * k, y + 28 * k); g.restore(); } }
    } };
  return L;
}
