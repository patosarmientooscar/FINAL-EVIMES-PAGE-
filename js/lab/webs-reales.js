/* ==========================================================================
   lab/webs-reales.js — las webs que viven DENTRO del monitor de la zona 01 (desde backup-lab-webs-reales;
   sustituye a las landings de marcas inventadas, CÍTRICA y PULSO).
   Son webs nuestras, publicadas: Disco Producción y LouArte. Cada una es una tira de capturas reales a
   1400 × 768 (assets/lab/webs/<id>-scroll.webp, cuatro pantallas seguidas tal y como se ven al bajar), que se
   recorre con scroll dentro del monitor (lo dice el panel). Encima, una píldora para abrir la web de verdad en otra pestaña.
   Misma API que tenían las landings: { id, nombre, dominio, url, alto, usa3D, pintar(fondoG, frenteG, s, hov, reg),
   click(id) → bool, step(dt), cargar() }. s: scroll en px de página; reg(id, x, y, w, h): zonas que se tocan.
   ========================================================================== */
export const W = 1400, H = 768;
const LETRA = (w, px) => `${w} ${px}px 'Schibsted Lateral', 'Schibsted Grotesk', system-ui, sans-serif`;
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

export const WEBS = [
  { id: 'disco', nombre: 'Disco Producción', dominio: 'discoproduccion.com', url: 'https://discoproduccion.com/', src: 'assets/lab/webs/disco-scroll.webp', fondo: '#0b0b0c' },
  { id: 'lou', nombre: 'LouArte', dominio: 'fotografía deportiva en New Haven', url: 'https://patosarmientooscar.github.io/LouArte/', src: 'assets/lab/webs/lou-scroll.webp', fondo: '#0d0d0f' }
];

export function crearWebReal(d) {
  const img = new Image(); img.decoding = 'async';
  let pedida = false, lista = false;
  img.onload = () => { lista = true; L.alto = Math.max(H, Math.round(img.naturalHeight * W / img.naturalWidth)); };
  const L = { id: d.id, nombre: d.nombre, dominio: d.dominio, url: d.url, alto: H, usa3D: false, irArriba: false, irA: -1,
    cargar() { if (!pedida) { pedida = true; img.src = d.src; } },
    step() {},
    pintar(f, g, s, hov, reg) {
      f.fillStyle = d.fondo; f.fillRect(0, 0, W, H);
      if (lista) { const k = img.naturalWidth / W; f.drawImage(img, 0, s * k, img.naturalWidth, H * k, 0, 0, W, H); }
      else { f.fillStyle = 'rgba(255,255,255,.5)'; f.font = LETRA(500, 18); f.textAlign = 'center'; f.fillText('Cargando ' + d.dominio + '…', W / 2, H / 2); f.textAlign = 'left'; }
      g.clearRect(0, 0, W, H);
      // the pill to open the real thing (bottom right, over the page)
      const on = hov === 'abrir', bw = 300, bh = 58, x = W - bw - 36, y = H - bh - 32 - (on ? 2 : 0);
      g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = on ? 36 : 26; g.shadowOffsetY = 10;
      g.fillStyle = on ? '#ff7a22' : '#f4f2ee'; rr(g, x, y, bw, bh, bh / 2); g.fill(); g.restore();
      g.fillStyle = '#121317'; g.font = LETRA(700, 19); g.fillText('Abrir la web real', x + 30, y + bh / 2 + 7);
      // arrow up-right, drawn with lines
      const ax = x + bw - 40, ay = y + bh / 2; g.strokeStyle = '#121317'; g.lineWidth = 2.4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(ax - 7, ay + 7); g.lineTo(ax + 7, ay - 7); g.moveTo(ax - 4, ay - 7); g.lineTo(ax + 7, ay - 7); g.lineTo(ax + 7, ay + 4); g.stroke();
      reg('abrir', x, y, bw, bh);
    },
    click(id) { if (id !== 'abrir') return false; window.open(d.url, '_blank', 'noopener'); return true; }
  };
  return L;
}
