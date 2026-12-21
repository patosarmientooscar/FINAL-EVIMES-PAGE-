/* ==========================================================================
   lab/mapa.js — el plano de la oficina (desde backup-antes-holomesa).
   · Mini plano abajo a la derecha: la planta de la sala en línea fina, la ruta entre
     las zonas, las cinco paradas y tú (punto naranja con el cono de lo que miras),
     moviéndose en vivo durante los vuelos y el paseo con la rueda.
   · Tocarlo (o la tecla M) abre el plano completo: la misma planta grande, con cotas,
     el nombre de cada espacio y la lista de zonas; tocar una te lleva. Esc / × lo cierran.
   · createMapa({ sala, zonas: [{ n, h, k, d, x, y }], ruta: [[x, y]…], onIr(i) })
       → { update(x, y, rumbo, zona) }   (x, y en metros de la planta; rumbo en radianes, 0 = hacia el fondo)
   Las medidas son las de js/lab/sala.js (XL −3.2 → XR 8, fondo 18): si la sala cambia, cambian aquí.
   ========================================================================== */
const XL = -3.2, XR = 8, D = 18;
const W = XR - XL, PAD = .7;
const sx = x => +(x - XL + PAD).toFixed(3), sy = y => +(D - y + PAD).toFixed(3);
const NS = 'http://www.w3.org/2000/svg';

// the floor plan, in plan metres (y = depth from the entrance). One string of SVG, drawn once.
function planta() {
  const r = (x0, y0, x1, y1, c = '') => `<rect class="${c}" x="${sx(Math.min(x0, x1))}" y="${sy(Math.max(y0, y1))}" width="${Math.abs(x1 - x0)}" height="${Math.abs(y1 - y0)}"/>`;
  const c = (x, y, rad, cl = '') => `<circle class="${cl}" cx="${sx(x)}" cy="${sy(y)}" r="${rad}"/>`;
  const l = (x0, y0, x1, y1, cl = '') => `<line class="${cl}" x1="${sx(x0)}" y1="${sy(y0)}" x2="${sx(x1)}" y2="${sy(y1)}"/>`;
  let s = '';
  // walls, with the entrance door (x −.18 → .98) left open and its swing
  s += `<path class="m-muro" d="M${sx(-.18)} ${sy(0)} H${sx(XL)} V${sy(D)} H${sx(XR)} V${sy(0)} H${sx(.98)}"/>`;
  s += `<path class="m-fino" d="M${sx(.98)} ${sy(0)} L${sx(.98)} ${sy(1.16)} A1.16 1.16 0 0 1 ${sx(-.18)} ${sy(0)}"/>`;
  // the window wall: a second line for the glass and a mullion every 1.5 m
  s += l(XL + .12, 0, XL + .12, D, 'm-fino');
  for (let y = 1.5; y < D; y += 1.5) s += l(XL, y, XL + .12, y, 'm-fino');
  // columns
  for (const [x, y] of [[-2.45, 6.4], [-2.95, 14.5], [2.66, 12.9]]) s += c(x, y, .31, 'm-col');
  // coffee bar
  s += r(-2.98, 4.92, -2.12, 6.48, 'm-mueble');
  // 01 web desk, its four screens and two chairs
  s += r(.7, 4.1, 3.6, 5.2, 'm-mueble');
  for (const x of [1.5, 2.6]) { s += l(x - .3, 4.5, x + .3, 4.5, 'm-fino'); s += l(x - .3, 4.95, x + .3, 4.95, 'm-fino'); s += c(x + .15, 3.85, .25, 'm-silla'); }
  // 02 round table and stools
  s += c(-1.95, 8.6, .62, 'm-mueble');
  for (const a of [.3, 2.4, 4.4]) s += c(-1.95 + Math.cos(a), 8.6 + Math.sin(a), .17, 'm-silla');
  // 03 the glass office (glass = dashed), its door, the light table and its chairs
  s += `<path class="m-vidrio" d="M${sx(4.5)} ${sy(9.0)} V${sy(6.6)} H${sx(XR)} M${sx(4.5)} ${sy(9.8)} V${sy(12.2)} H${sx(XR)}"/>`;
  s += `<path class="m-fino" d="M${sx(4.5)} ${sy(9.8)} L${sx(5.3)} ${sy(9.8)} A.8 .8 0 0 0 ${sx(4.5)} ${sy(9.0)}"/>`;
  s += r(7.0, 7.3, 7.8, 11.5, 'm-mesa-luz');
  for (const y of [8.0, 9.4, 10.9]) s += c(6.8, y, .25, 'm-silla');
  // 04 the agent's platform
  s += c(0, 16.2, 1.4, 'm-mueble'); s += c(0, 16.2, 1.1, 'm-fino');
  // plants
  for (const [x, y] of [[-2.05, 7.0], [-2.75, 13.6], [-2.75, 15.3], [7.3, 16.8]]) s += c(x, y, .25, 'm-planta');
  return s;
}

// dimension lines (plano completo): the overall width and depth, in metres, Spanish decimals
function cotas() {
  const yC = -.38, xC = XR + .38, t = .12;
  return `<g class="m-cota">
    <line x1="${sx(XL)}" y1="${sy(yC)}" x2="${sx(XR)}" y2="${sy(yC)}"/>
    <line x1="${sx(XL)}" y1="${sy(yC - t)}" x2="${sx(XL)}" y2="${sy(yC + t)}"/><line x1="${sx(XR)}" y1="${sy(yC - t)}" x2="${sx(XR)}" y2="${sy(yC + t)}"/>
    <text x="${sx((XL + XR) / 2)}" y="${sy(yC) + .42}" text-anchor="middle">${W.toFixed(2).replace('.', ',')} m</text>
    <line x1="${sx(xC)}" y1="${sy(0)}" x2="${sx(xC)}" y2="${sy(D)}"/>
    <line x1="${sx(xC - t)}" y1="${sy(0)}" x2="${sx(xC + t)}" y2="${sy(0)}"/><line x1="${sx(xC - t)}" y1="${sy(D)}" x2="${sx(xC + t)}" y2="${sy(D)}"/>
    <text transform="translate(${sx(xC) + .16} ${sy(D / 2)}) rotate(90)" text-anchor="middle" dy="-.12">${D.toFixed(2).replace('.', ',')} m</text>
  </g>`;
}

// the names of the spaces, written on the plan (plano completo)
const ESPACIOS = [[-2.55, 3.6, 'Café'], [2.15, 6.0, 'Mesa de webs'], [-1.95, 10.1, 'Mesa del 3D'], [6.25, 12.75, 'Despacho de cristal'], [0, 13.9, 'Plataforma de Farol'], [1.75, .52, 'Entrada']];

function svg(grande, zonas, ruta) {
  const el = document.createElementNS(NS, 'svg');
  el.setAttribute('viewBox', `0 0 ${(W + PAD * 2).toFixed(2)} ${(D + PAD * 2).toFixed(2)}`);
  el.setAttribute('aria-hidden', 'true'); el.setAttribute('focusable', 'false');
  const rutaD = 'M' + ruta.map(([x, y]) => `${sx(x)} ${sy(y)}`).join(' L');
  el.innerHTML = `${planta()}${grande ? cotas() + ESPACIOS.map(([x, y, t]) => `<text class="m-espacio" x="${sx(x)}" y="${sy(y)}" text-anchor="middle">${t}</text>`).join('') : ''}
    <path class="m-ruta" d="${rutaD}"/>
    ${zonas.map((z, i) => `<g class="m-zona" data-i="${i}" transform="translate(${sx(z.x)} ${sy(z.y)})"><circle r="${grande ? .34 : .42}"/>${grande ? `<text dy=".12" text-anchor="middle">${z.n}</text>` : ''}</g>`).join('')}
    <g class="m-yo"><path class="m-cono" d="M0 0 L-1.25 -2.3 A2.6 2.6 0 0 1 1.25 -2.3 Z"/><circle r="${grande ? .2 : .28}"/></g>`;
  return el;
}

export function createMapa({ sala, zonas, ruta, onIr }) {
  // the mini plan: a button (opens the full plan)
  const mini = document.createElement('button');
  mini.type = 'button'; mini.className = 'mapa-mini';
  mini.setAttribute('aria-label', 'Abrir el plano de la oficina (M)'); mini.setAttribute('aria-haspopup', 'dialog');
  const svgMini = svg(false, zonas, ruta); mini.appendChild(svgMini);
  const atajo = document.createElement('span'); atajo.className = 'mapa-mini__k'; atajo.textContent = 'Plano'; atajo.setAttribute('aria-hidden', 'true'); mini.appendChild(atajo);

  // the full plan: a dialog over the room
  const dlg = document.createElement('div');
  dlg.className = 'mapa'; dlg.hidden = true;
  dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', 'mapa-t');
  dlg.innerHTML = `<div class="mapa__caja" tabindex="-1">
      <header class="mapa__cab"><h2 id="mapa-t">Plano de la oficina</h2><p>Planta a escala, 11,20 × 18,00 m. Toca una zona para ir.</p>
        <button class="mapa__x" type="button" aria-label="Cerrar el plano"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 5L19 19M19 5L5 19"/></svg></button></header>
      <div class="mapa__dibujo"></div>
      <ol class="mapa__lista">${zonas.map((z, i) => `<li><button type="button" data-i="${i}"><b>${z.n}</b><span>${z.h}</span><small>${z.d}</small></button></li>`).join('')}</ol>
    </div>`;
  const svgGrande = svg(true, zonas, ruta); dlg.querySelector('.mapa__dibujo').appendChild(svgGrande);
  sala.appendChild(mini); sala.appendChild(dlg);

  const lista = [...dlg.querySelectorAll('.mapa__lista button')];
  let abierto = false, antes = null;
  // with the keyboard (M, or Enter on the mini plan) the focus lands on your zone in the list; with the pointer, on the dialog itself
  function abrir(teclado = false) { if (abierto) return; abierto = true; antes = document.activeElement; dlg.hidden = false;
    requestAnimationFrame(() => { if (!abierto) return; dlg.classList.add('is-on');
      (teclado ? (lista.find(b => b.getAttribute('aria-current')) || lista[0]) : dlg.querySelector('.mapa__caja')).focus({ preventScroll: true }); });
    mini.setAttribute('aria-expanded', 'true'); }
  function cerrar() { if (!abierto) return; abierto = false; dlg.classList.remove('is-on'); mini.setAttribute('aria-expanded', 'false');
    setTimeout(() => { if (!abierto) dlg.hidden = true; }, 320);
    if (antes && antes.focus) antes.focus({ preventScroll: true }); }
  const ir = i => { cerrar(); onIr && onIr(i); };

  mini.addEventListener('click', e => { e.stopPropagation(); abrir(e.detail === 0); });   // detail 0: Enter / Space, not a click
  lista.forEach(b => b.addEventListener('click', () => ir(+b.dataset.i)));
  svgGrande.querySelectorAll('.m-zona').forEach(g => g.addEventListener('click', () => ir(+g.dataset.i)));
  dlg.querySelector('.mapa__x').addEventListener('click', cerrar);
  dlg.addEventListener('click', e => { if (e.target === dlg) cerrar(); });
  // nothing inside the plan reaches the room (the wheel, the pointer, the keys)
  for (const ev of ['wheel', 'pointerdown', 'pointermove', 'pointerup']) { dlg.addEventListener(ev, e => e.stopPropagation()); mini.addEventListener(ev, e => e.stopPropagation()); }
  // nor does it scroll the page behind (the room would slide away under the plan): only the plan itself scrolls, when it can (mobile)
  dlg.addEventListener('wheel', e => { if (dlg.scrollHeight <= dlg.clientHeight + 1) e.preventDefault(); }, { passive: false });
  // M opens and closes it; Esc closes it before the room's Esc (that one goes back a zone)
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (abierto && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cerrar(); return; }
    if (abierto && e.key === 'Tab') {   // keep the focus inside the dialog
      const f = [dlg.querySelector('.mapa__x'), ...lista], i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      return; }
    if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey && !e.altKey && scrollY <= 4) { e.preventDefault(); e.stopImmediatePropagation(); abierto ? cerrar() : abrir(true); return; }
    // open, no other key reaches the room (arrows, Backspace…): Enter and Space still press the focused button
    if (abierto && e.key !== 'Enter' && e.key !== ' ') e.stopImmediatePropagation();
  }, true);

  // live: where you are and where you look, the zone you're in (or none while moving)
  const yos = [svgMini, svgGrande].map(s => s.querySelector('.m-yo'));
  const marcas = [svgMini, svgGrande].map(s => [...s.querySelectorAll('.m-zona')]);
  let zonaAntes = -2;
  function update(x, y, rumbo, zona) {
    const t = `translate(${sx(x)} ${sy(y)}) rotate(${(rumbo * 180 / Math.PI).toFixed(1)})`;
    yos.forEach(g => g.setAttribute('transform', t));
    if (zona === zonaAntes) return; zonaAntes = zona;
    marcas.forEach(ms => ms.forEach((g, i) => g.classList.toggle('on', i === zona)));
    lista.forEach((b, i) => { if (i === zona) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current'); });
  }
  return { update, abrir, cerrar, get abierto() { return abierto; } };
}
