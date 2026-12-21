/* ==========================================================================
   lab/webs-puestos.js — zona 01 · Páginas web: las landings viven DENTRO del monitor de la izquierda.
   · Dos webs nuestras, publicadas (js/lab/webs-reales.js, desde backup-lab-webs-reales; antes, dos landings de marcas
     inventadas): Disco Producción y LouArte, con capturas reales que se recorren con scroll. Se pintan en una textura
     (render target) cada fotograma, solo cuando el monitor está a la vista (también desde la puerta).
   · El monitor entero va en esta capa (marco, carcasa, cuello y pie, con las medidas del de la sala), así la
     pantalla queda dentro de su marco y tapa el de la foto 360°: nunca «sobresale».
   · Encima del monitor, siempre a la vista en la zona 01: el título grande «WEBS REALES» (entra letra a letra)
     y un punto por web; a los lados del monitor, dos flechas para pasar de una a otra (también de cerca).
   · Al tocarlo, la cámara se pone de frente (como en la zona 03) y a la derecha sale el panel gris de la home
     (en vertical, abajo). Dentro de la pantalla se hace scroll (rueda o arrastrar) y «Abrir la web real» la abre en
     otra pestaña. El puntero se lleva a la página por la UV de la propia pantalla: lo que tocas es lo que ves.
   · El monitor de la DERECHA es «Tu web, aquí mismo» (js/lab/tuweb-pantalla.js): de cerca, en el panel gris se escribe
     el nombre del negocio y se elige sector y color, y en la pantalla se monta su web en vivo. Encima, «TU WEB».
   API: { scene, render, pick, click, rueda, arrastrar, donde, puesto, total, onPick, onCerrar, abierto }
     puesto 0 = landings (izquierda) · puesto 1 = tu web (derecha)
   ========================================================================== */
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { crearWebReal, WEBS, W, H } from './webs-reales.js';
import { crearTuWeb, SECTORES, COLORES } from './tuweb-pantalla.js';

export function createWebs({ THREE, renderer, P, RoomEnvironment }) {
  const scene = new THREE.Scene(), ac = renderer.autoClear;
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(renderer), .04).texture; pm.dispose();
  scene.add(new THREE.HemisphereLight(0xfff3e6, 0x1a1512, .4));

  /* ---------- the real webs, into one texture: back layer (the page) · front layer (the pill) ---------- */
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
  const capa = (k = 1) => { const c = document.createElement('canvas'); c.width = W * k; c.height = H * k; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { c, g: c.getContext('2d'), t }; };
  const fondo = capa(), frente = capa();
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = t => { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }))); return s; };
  const fondoS = quad(fondo.t), frenteS = quad(frente.t);
  const LANDINGS = WEBS.map(crearWebReal); LANDINGS[0].cargar();
  let cual = 0, s = 0, sT = 0, hov = '', R = [];
  const reg = (id, x, y, w, h) => { if (y + h > 0 && y < H) R.push({ id, x, y, w, h }); };
  const max = () => LANDINGS[cual].alto - H;
  function cambiar(i) { cual = (i + LANDINGS.length) % LANDINGS.length; s = sT = 0; hov = ''; LANDINGS[cual].cargar(); contar(); }
  function pintar() { R = []; LANDINGS[cual].pintar(fondo.g, frente.g, s, hov, reg); fondo.t.needsUpdate = frente.t.needsUpdate = true; }
  const enZona = (x, y) => R.slice().reverse().find(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  function hit(x, y) { const r = enZona(x, y); return !!(r && LANDINGS[cual].click(r.id)); }

  /* ---------- the two whole monitors (same measures as sala's monitor(x, 4.5, 0, .745), w .62): landings left, «tu web» right ---------- */
  const w0 = .62, hh = w0 * .58;
  const g0 = new THREE.Group(); scene.add(g0);
  const plast = new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: .42, metalness: .25, envMapIntensity: .8 });
  const acero = new THREE.MeshStandardMaterial({ color: 0x9a9ea5, roughness: .3, metalness: .9 });
  function monitor(x, mapa) { const gm = new THREE.Group(); gm.position.copy(P(x, 4.5, .745)); g0.add(gm);
    const parte = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); gm.add(o); return o; };
    parte(new RoundedBoxGeometry(w0 + .008, hh + .008, .02, 3, .006), plast, 0, .17 + hh / 2, 0);              // a hair bigger: it covers the one in the photo
    parte(new RoundedBoxGeometry(w0 * .5, hh * .55, .035, 3, .012), plast, 0, .17 + hh / 2, -.022);
    parte(new RoundedBoxGeometry(.045, .26, .022, 2, .008), acero, 0, .13, -.047);
    parte(new RoundedBoxGeometry(.22, .012, .17, 2, .005), acero, 0, .006, -.03);
    const m = { w: w0 - .03 }; m.mesh = parte(new THREE.PlaneGeometry(m.w, hh - .04), new THREE.MeshBasicMaterial({ map: mapa, toneMapped: false }), 0, .17 + hh / 2 + .003, .0112);
    m.top = new THREE.Object3D(); m.top.position.set(0, .17 + hh + .03, 0); gm.add(m.top); return m; }
  // «tu web»: a plain 2D canvas (no 3D inside), into its own texture
  const tuweb = crearTuWeb(), tw = capa();
  // it goes to the GPU several times a second: premultiplied and unflipped it uploads in about half the time (the page is opaque);
  // the flip is done by the texture's own transform, so the plane's UV (what the pointer reads) stays the same
  // and while it isn't open it's a small thing on the desk: painted at half size (a quarter of the pixels to upload)
  const twS = capa(.5); twS.g.setTransform(.5, 0, 0, .5, 0, 0);
  for (const c of [tw, twS]) { c.t.premultiplyAlpha = true; c.t.flipY = false; c.t.repeat.y = -1; c.t.offset.y = 1; }
  const mons = [monitor(1.5, rt.texture), monitor(2.6, tw.t)], mon = mons[0];
  scene.updateMatrixWorld(true);
  const caja = new THREE.Box3().setFromObject(g0);

  /* ---------- DOM: the big title over each monitor (always, in zone 01) and, up close, its grey panel ---------- */
  const letrasDe = txt => [...txt].map((c, i) => `<span style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
  const titulo = document.createElement('div'); titulo.className = 'mon-titulo';
  // the letters come up one by one when you arrive (CSS: .mon-titulo.is-on); under them, one dot per landing
  titulo.innerHTML = `<button class="mon-titulo__k" type="button" aria-label="Webs reales: ver de cerca">${letrasDe('Webs reales')}</button>
    <span class="mon-titulo__puntos" aria-hidden="true">${LANDINGS.map(() => '<i></i>').join('')}</span>`;
  const titulo2 = document.createElement('div'); titulo2.className = 'mon-titulo mon-titulo--tuweb';
  titulo2.innerHTML = `<button class="mon-titulo__k" type="button" aria-label="Tu web: escribe tu negocio y mira cómo nace">${letrasDe('Tu web')}</button>
    <span class="mon-titulo__sub">Escribe tu negocio</span>`;
  // the two arrows, one each side of the left monitor: the landing before / after
  const flechas = [-1, 1].map(d => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mon-flecha mon-flecha--' + (d < 0 ? 'izq' : 'der');
    b.setAttribute('aria-label', d < 0 ? 'Web anterior' : 'Web siguiente');
    b.innerHTML = `<svg viewBox="0 0 12 24" aria-hidden="true" focusable="false"><path d="${d < 0 ? 'M10 2L2 12l8 10' : 'M2 2l8 10-8 10'}"/></svg>`;
    b.onclick = e => { e.stopPropagation(); cambiar(cual + d); }; return b; });
  const panel = document.createElement('aside'); panel.className = 'web-panel'; panel.hidden = true; panel.setAttribute('aria-label', 'Webs reales: dos webs nuestras, publicadas');
  panel.innerHTML = `<div class="web-panel__top"><span>Webs reales</span><span class="web-panel__n">01 / 02</span></div>
    <h3>Esto ya está en internet.</h3>
    <p class="web-panel__ej"></p>
    <dl>
      <div><dt>Para quién</dt><dd>Marcas y negocios que no quieren parecerse a nadie: de una landing a una web entera.</dd></div>
      <div><dt>Qué lleva</dt><dd><ul><li>Diseño desde cero, con tu marca</li><li>Animación y 3D donde suma</li><li>Rápida en el móvil y con SEO</li><li>Lista para crecer contigo</li></ul></dd></div>
      <div><dt>Precio</dt><dd class="web-panel__precio">desde 150 €</dd></div>
    </dl>
    <div class="web-panel__acc"><a class="web-panel__cta" href="contacto.html">Quiero una web así <span aria-hidden="true">→</span></a><a class="web-panel__ver" href="#" target="_blank" rel="noopener">Abrir la web real</a></div>
    <p class="web-panel__pista">Haz scroll dentro de la pantalla: es la web tal cual. Con las flechas, la otra.</p>
    <button class="web-panel__x" type="button" aria-label="Volver a la mesa">×</button>`;
  // «tu web»: the visitor's controls (what they write here is built on the screen; it goes nowhere until they press the button)
  const panel2 = document.createElement('aside'); panel2.className = 'web-panel web-panel--tuweb'; panel2.hidden = true; panel2.setAttribute('aria-label', 'Tu web: escribe tu negocio');
  panel2.innerHTML = `<div class="web-panel__top"><span>Tu web</span><span>Boceto en vivo</span></div>
    <h3>Escribe tu negocio. Mira cómo nace.</h3>
    <div class="tw-campo"><label for="tw-nombre">Nombre de tu negocio</label>
      <input id="tw-nombre" type="text" maxlength="32" autocomplete="organization" spellcheck="false" placeholder="Escribe aquí"></div>
    <fieldset class="tw-grupo"><legend>Sector</legend><div class="tw-chips">${SECTORES.map((x, i) => `<button type="button" data-sector="${i}" aria-pressed="false">${x.nombre}</button>`).join('')}</div></fieldset>
    <fieldset class="tw-grupo"><legend>Color</legend><div class="tw-colores">${COLORES.map((x, i) => `<button type="button" data-color="${i}" aria-pressed="false" aria-label="${x.nombre}" title="${x.nombre}" style="--c:${x.hex}"></button>`).join('')}</div></fieldset>
    <p class="web-panel__ej tw-nota">Es un boceto automático, hecho en segundos. La tuya la diseñamos a mano, contigo.</p>
    <div class="web-panel__acc"><a class="web-panel__cta tw-cta" href="contacto.html">Quiero la mía <span aria-hidden="true">→</span></a></div>
    <p class="web-panel__pista">Haz scroll dentro de la pantalla y toca lo que quieras.</p>
    <button class="web-panel__x" type="button" aria-label="Volver a la mesa">×</button>`;
  let onPick = null, onCerrar = null, abierto = -1, mx = -1, my = -1;
  function contar() { titulo.querySelectorAll('.mon-titulo__puntos i').forEach((p, i) => p.classList.toggle('on', i === cual));
    panel.querySelector('.web-panel__n').textContent = `0${cual + 1} / 0${LANDINGS.length}`;
    panel.querySelector('.web-panel__ej').textContent = `${LANDINGS[cual].nombre} · ${LANDINGS[cual].dominio}`;
    const ver = panel.querySelector('.web-panel__ver'); ver.href = LANDINGS[cual].url; ver.setAttribute('aria-label', `Abrir ${LANDINGS[cual].nombre} (se abre en otra pestaña)`); }
  const campo = panel2.querySelector('#tw-nombre'), cta2 = panel2.querySelector('.tw-cta');
  function marcarTw() { const e = tuweb.estado;
    panel2.querySelectorAll('[data-sector]').forEach(b => b.setAttribute('aria-pressed', String(e.propio && +b.dataset.sector === e.sector)));
    panel2.querySelectorAll('[data-color]').forEach(b => b.setAttribute('aria-pressed', String(e.propio && +b.dataset.color === e.color)));
    // the button takes what they wrote to the contact form (company name and sector), nothing else
    const q = new URLSearchParams(); if (e.nombre.trim()) q.set('empresa', e.nombre.trim()); if (e.propio) q.set('sector', SECTORES[e.sector].nombre);
    cta2.href = 'contacto.html' + (q.toString() ? '?' + q : ''); }
  campo.addEventListener('input', () => { tuweb.poner({ nombre: campo.value }); tS = tST = 0; marcarTw(); });
  panel2.addEventListener('click', e => { const b = e.target.closest('[data-sector],[data-color]'); if (!b) return; e.stopPropagation();
    if (b.dataset.sector != null) tuweb.poner({ sector: +b.dataset.sector }); else tuweb.poner({ color: +b.dataset.color }); tS = tST = 0; marcarTw(); });
  for (const el of [titulo, titulo2, panel, panel2, ...flechas]) { for (const ev of ['wheel', 'pointerdown']) el.addEventListener(ev, e => e.stopPropagation()); document.body.appendChild(el); }
  titulo.querySelector('.mon-titulo__k').onclick = e => { e.stopPropagation(); onPick && onPick(0); };
  titulo2.querySelector('.mon-titulo__k').onclick = e => { e.stopPropagation(); onPick && onPick(1); };
  for (const pn of [panel, panel2]) pn.querySelector('.web-panel__x').onclick = e => { e.stopPropagation(); onCerrar && onCerrar(); };
  // only over the room itself: over the arrows, the titles or the panels the monitors don't react (it used to flicker under them)
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; if (e.target && e.target.tagName === 'CANVAS') { mx = e.clientX; my = e.clientY; } else mx = my = -1; }, { passive: true });
  contar(); marcarTw();

  /* ---------- «tu web»: its own scroll, hover and touch zones ---------- */
  let tS = 0, tST = 0, tHov = '', TR = [];
  const tReg = (id, x, y, w, h) => { if (y + h > 0 && y < H) TR.push({ id, x, y, w, h }); };
  const tMax = () => tuweb.alto - H;
  const tZona = (x, y) => TR.slice().reverse().find(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const golpe = (e, cam, i = abierto < 0 ? 0 : abierto) => { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam); return ray.intersectObject(mons[i].mesh, false)[0]; };
  const enLanding = h => h && h.uv ? { x: h.uv.x * W, y: (1 - h.uv.y) * H } : null;
  // which monitor is under the pointer (the nearer one if both)
  function pick(e, cam) { const a = golpe(e, cam, 0), b = golpe(e, cam, 1); if (a && (!b || a.distance <= b.distance)) return 0; return b ? 1 : -1; }
  function click(e, cam) { if (abierto < 0) return false; const p = enLanding(golpe(e, cam)); if (!p) return false;
    if (abierto === 1) { const r = tZona(p.x, p.y); return !!(r && tuweb.click(r.id)); } return hit(p.x, p.y); }
  // up close: the wheel over the screen scrolls its page (true = used); touch: dragging on it
  function rueda(e, cam) { if (abierto < 0 || !golpe(e, cam)) return false; const d = e.deltaY * (e.deltaMode === 1 ? 32 : 1) * 1.1;
    if (abierto === 1) tST = Math.max(0, Math.min(tMax(), tST + d)); else sT = Math.max(0, Math.min(max(), sT + d)); return true; }
  let pxPorPunto = 2;
  function arrastrar(dy) { if (abierto < 0) return;
    if (abierto === 1) { tST = Math.max(0, Math.min(tMax(), tST - dy * pxPorPunto)); tS = tST; } else { sT = Math.max(0, Math.min(max(), sT - dy * pxPorPunto)); s = sT; } }
  // where a pixel of a screen is on the page (client px): for checking that page and screen line up
  function donde(ax, ay, cam, i = 0) { const mm = mons[i], pw = mm.mesh.geometry.parameters, w = mm.mesh.localToWorld(new THREE.Vector3((ax / W - .5) * pw.width, (.5 - ay / H) * pw.height, 0)).project(cam);
    return { x: (w.x + 1) / 2 * innerWidth, y: (1 - w.y) / 2 * innerHeight }; }
  // up close: square in front of the screen; landscape: monitor left, panel right · portrait: monitor high, panel below
  const c0 = new THREE.Vector3(), nrm = new THREE.Vector3(), q = new THREE.Quaternion();
  function puesto(i, aspecto = innerWidth / innerHeight) { const mm = mons[i] || mon;
    mm.mesh.getWorldPosition(c0); nrm.set(0, 0, 1).applyQuaternion(mm.mesh.getWorldQuaternion(q));
    const medioH = aspecto >= 1 ? Math.atan(Math.tan(THREE.MathUtils.degToRad(29)) * aspecto) : THREE.MathUtils.degToRad(26);
    const ancho = aspecto >= 1 ? .58 : .92, d = mm.w / ancho / (2 * Math.tan(medioH)), vis = 2 * d * Math.tan(medioH);
    const visV = 2 * d * (aspecto >= 1 ? Math.tan(THREE.MathUtils.degToRad(29)) : Math.tan(medioH) / aspecto);
    const lado = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    // portrait: «tu web» needs more room below for its controls (and the keyboard), so its screen goes higher
    const mueve = aspecto >= 1 ? lado.multiplyScalar(vis * .18) : new THREE.Vector3(0, -(.5 - (i === 1 ? .27 : .22)) * visV, 0);
    return { pos: c0.clone().addScaledVector(nrm, d).add(mueve), look: c0.clone().add(mueve) };
  }

  // a title over a monitor: its size follows the monitor's, so it reads as part of the room
  function ponTitulo(el, mm, k, cam) { mm.top.getWorldPosition(v); v.project(cam); v2.set(mm.w / 2, 0, 0).applyMatrix4(mm.mesh.matrixWorld).project(cam);
    mm.mesh.getWorldPosition(c0); c0.project(cam); const anchoPx = Math.abs(v2.x - c0.x) * innerWidth;
    el.style.fontSize = Math.max(22, Math.min(80, anchoPx * k)) + 'px';
    el.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px, ${(1 - v.y) / 2 * innerHeight}px) translate(-50%, -100%)`; }

  let activeK = 0, t = 0, flPos = null, clave = '', twT = 9; const v = new THREE.Vector3(), v2 = new THREE.Vector3(), frustum = new THREE.Frustum(), mat = new THREE.Matrix4();
  function render(cam, dt, activo) {
    const abiertoYa = abierto >= 0, quieta = activo; activo = activo || abiertoYa; t += dt;
    activeK += ((activo ? 1 : 0) - activeK) * (1 - Math.exp(-dt * 4));
    // drawn whenever it's in view and not too far: from the door too
    mat.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(mat);
    const aLaVista = cam.position.distanceTo(P(2.1, 4.5, 1)) < 5.6 && frustum.intersectsBox(caja);
    g0.visible = aLaVista;
    if (!aLaVista) { titulo.classList.remove('is-on'); titulo2.classList.remove('is-on'); flechas.forEach(f => f.classList.remove('is-on')); panel.hidden = panel2.hidden = true; return; }
    // the pointer on the screens: from the desk, hovering a monitor; up close, what's under it on its page
    let usa = false, sobreMon = false;
    if (mx >= 0) { const ev = { clientX: mx, clientY: my };
      if (!abiertoYa) { sobreMon = activo && pick(ev, cam) >= 0; hov = tHov = ''; }
      else { const p = enLanding(golpe(ev, cam));
        if (abierto === 0) { const r = p && enZona(p.x, p.y), id = r ? r.id : ''; usa = !!r; hov = id; }
        else { const r = p && tZona(p.x, p.y); usa = !!r; tHov = r ? r.id : ''; } } }
    if (activo) document.body.classList.toggle('soft-hot', sobreMon || usa);
    // scroll: towards the target; a page can ask to go up or down (tu web, to its band)
    const L = LANDINGS[cual]; if (L.irArriba) sT = 0; const ir = L.irA; if (ir >= 0) sT = Math.min(max(), ir);
    s += (sT - s) * (1 - Math.exp(-dt * 9)); if (Math.abs(sT - s) < .5) s = sT;
    const ir2 = tuweb.irA; if (ir2 >= 0) tST = Math.min(tMax(), ir2);
    tS += (tST - tS) * (1 - Math.exp(-dt * 9)); if (Math.abs(tST - tS) < .5) tS = tST;
    L.step(dt);   // clave: what the landing showed last time · twT: time since «tu web» was painted
    // the landing, into its texture: only when what it shows changes (two 1400×768 canvases to the GPU were most of the frame)
    const ahora = cual + '|' + Math.round(s) + '|' + hov + '|' + L.alto;
    if (ahora !== clave) { clave = ahora; pintar();
      const prev = renderer.getRenderTarget(), tm = renderer.toneMapping, ex = renderer.toneMappingExposure;
      renderer.setRenderTarget(rt); renderer.autoClear = true; renderer.clear(); renderer.autoClear = false;
      renderer.render(fondoS, ortho);
      renderer.render(frenteS, ortho);
      renderer.toneMapping = tm; renderer.toneMappingExposure = ex; renderer.setRenderTarget(prev); }
    renderer.autoClear = false;
    // «tu web», into its canvas: it moves on its own, so it's painted at a pace that depends on how close you are
    tuweb.step(dt); twT += dt;
    const cada = abierto === 1 ? 1 / 30 : (quieta && activeK > .5) ? 1 / 15 : 1 / 6;
    if (twT >= cada) { twT = 0; TR = []; const c = abierto === 1 ? tw : twS; tuweb.pintar(c.g, tS, tHov, tReg); c.t.needsUpdate = true;
      if (mons[1].mesh.material.map !== c.t) { mons[1].mesh.material.map = c.t; } }
    renderer.render(scene, cam); renderer.autoClear = ac;
    // the titles over the monitors (from the desk; up close the panel says it)
    const verTit = activeK > .5 && !abiertoYa;
    titulo.classList.toggle('is-on', verTit); titulo2.classList.toggle('is-on', verTit);
    if (verTit) { ponTitulo(titulo, mons[0], .19, cam); ponTitulo(titulo2, mons[1], .19, cam); }
    // the arrows of the landings: still. Placed once the camera has landed (not while it flies, not with its breathing);
    // they only move again if the monitor ends up somewhere really different (new stop, open/close, resize). Not next to «tu web».
    const verFl = quieta && activeK > .5 && abierto !== 1;
    if (!verFl) flPos = null;
    else { const pos = [-1, 1].map(d => { v.set(d * (mon.w / 2 + .035), 0, 0).applyMatrix4(mon.mesh.matrixWorld).project(cam);
        return [Math.round(Math.max(30, Math.min(innerWidth - 30, (v.x + 1) / 2 * innerWidth))), Math.round((1 - v.y) / 2 * innerHeight)]; });
      if (!flPos || pos.some((p, i) => Math.hypot(p[0] - flPos[i][0], p[1] - flPos[i][1]) > 40)) { flPos = pos;
        flechas.forEach((f, i) => { f.style.left = pos[i][0] + 'px'; f.style.top = pos[i][1] + 'px'; }); } }
    flechas.forEach(f => { f.classList.toggle('is-on', verFl); f.tabIndex = verFl ? 0 : -1; });
    // up close: its panel; px of page per px of finger (for dragging)
    panel.hidden = abierto !== 0; panel.classList.toggle('is-on', abierto === 0);
    panel2.hidden = abierto !== 1; panel2.classList.toggle('is-on', abierto === 1);
    if (abiertoYa) { const mm = mons[abierto]; v2.set(0, (hh - .04) / 2, 0).applyMatrix4(mm.mesh.matrixWorld).project(cam); mm.mesh.getWorldPosition(c0); c0.project(cam);
      const altoPx = Math.abs(v2.y - c0.y) * innerHeight; if (altoPx > 10) pxPorPunto = (H / 2) / altoPx; }
  }
  return { scene, render, pick, click, rueda, arrastrar, donde, puesto, total: 2, get landing() { return cual; }, cambiar, get zonas() { return abierto === 1 ? TR : R; }, tuweb,
    set onPick(f) { onPick = f; }, set onCerrar(f) { onCerrar = f; },
    set abierto(i) { abierto = i; if (i === 1 && matchMedia('(hover: hover)').matches) setTimeout(() => { if (abierto === 1) campo.focus({ preventScroll: true }); }, 900); }, get abierto() { return abierto; } };
}
