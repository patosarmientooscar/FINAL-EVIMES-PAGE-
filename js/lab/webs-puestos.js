/* ==========================================================================
   lab/webs-puestos.js — zona 01 · Páginas web: las landings viven DENTRO del monitor de la izquierda.
   · Dos landings de marcas inventadas (js/lab/landings-pantalla.js): CÍTRICA (soda, con la lata en 3D de
     js/lab/lata3d.js) y PULSO (zapatilla de competición, con la foto de campaña de la zapatilla). Se pintan en una textura
     (render target) cada fotograma, solo cuando el monitor está a la vista (también desde la puerta).
   · El monitor entero va en esta capa (marco, carcasa, cuello y pie, con las medidas del de la sala), así la
     pantalla queda dentro de su marco y tapa el de la foto 360°: nunca «sobresale».
   · Encima del monitor, siempre a la vista en la zona 01: el título grande «LANDING PAGES» (entra letra a letra)
     y un punto por landing; a los lados del monitor, dos flechas para pasar de una a otra (también de cerca).
   · Al tocarlo, la cámara se pone de frente (como en la zona 03) y a la derecha sale el panel gris de la home
     (en vertical, abajo). Dentro de la pantalla se hace scroll (rueda o arrastrar) y se toca todo: sabores, tallas,
     comprar. El puntero se lleva a la landing por la UV de la propia pantalla: lo que tocas es lo que ves.
   API: { scene, render, pick, click, rueda, arrastrar, donde, puesto, total, onPick, onCerrar, abierto }
   ========================================================================== */
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createLata, SABORES } from './lata3d.js';
import { crearCitrica, crearPulso, W, H } from './landings-pantalla.js';

// la foto de PULSO: la zapatilla flotando sobre el degradado de estudio (Higgsfield, 1400 px, inventada y sin marcas)
const FOTO_PULSO = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3DRpbWuEuplaly3lxfOiPDXfuS9/6bc03c97-5e03-4650-a9b9-a267236455d7.jpg';

export function createWebs({ THREE, renderer, P, RoomEnvironment }) {
  const scene = new THREE.Scene(), ac = renderer.autoClear;
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(renderer), .04).texture; pm.dispose();
  scene.add(new THREE.HemisphereLight(0xfff3e6, 0x1a1512, .4));

  /* ---------- the landings, into one texture: back layer (canvas) · the can (3D, CÍTRICA only) · front layer (canvas) ---------- */
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
  const lata = createLata({ THREE, renderer, RoomEnvironment }); lata.tam(W, H);
  const capa = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { c, g: c.getContext('2d'), t }; };
  const fondo = capa(), frente = capa();
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = t => { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }))); return s; };
  const fondoS = quad(fondo.t), frenteS = quad(frente.t);
  const foto = new Image(); foto.crossOrigin = 'anonymous'; foto.decoding = 'async';
  const LANDINGS = [crearCitrica({ SABORES, lata }), crearPulso({ foto })];
  let cual = 0, s = 0, sT = 0, hov = '', R = [];
  const reg = (id, x, y, w, h) => { if (y + h > 0 && y < H) R.push({ id, x, y, w, h }); };
  const max = () => LANDINGS[cual].alto - H;
  function cambiar(i) { cual = (i + LANDINGS.length) % LANDINGS.length; s = sT = 0; hov = ''; if (cual === 1 && !foto.src) foto.src = FOTO_PULSO; contar(); }
  function pintar() { R = []; LANDINGS[cual].pintar(fondo.g, frente.g, s, hov, reg); fondo.t.needsUpdate = frente.t.needsUpdate = true; }
  const enZona = (x, y) => R.slice().reverse().find(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  function hit(x, y) { const r = enZona(x, y); return !!(r && LANDINGS[cual].click(r.id)); }

  /* ---------- the whole monitor, on the left of the desk (same measures as sala's monitor(1.5, 4.5, 0, .745), w .62) ---------- */
  const mon = { x: 1.5, y: 4.5 }, w0 = .62, hh = w0 * .58;
  const g0 = new THREE.Group(); g0.position.copy(P(mon.x, mon.y, .745)); scene.add(g0);
  const plast = new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: .42, metalness: .25, envMapIntensity: .8 });
  const acero = new THREE.MeshStandardMaterial({ color: 0x9a9ea5, roughness: .3, metalness: .9 });
  const parte = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g0.add(o); return o; };
  parte(new RoundedBoxGeometry(w0 + .008, hh + .008, .02, 3, .006), plast, 0, .17 + hh / 2, 0);              // a hair bigger: it covers the one in the photo
  parte(new RoundedBoxGeometry(w0 * .5, hh * .55, .035, 3, .012), plast, 0, .17 + hh / 2, -.022);
  parte(new RoundedBoxGeometry(.045, .26, .022, 2, .008), acero, 0, .13, -.047);
  parte(new RoundedBoxGeometry(.22, .012, .17, 2, .005), acero, 0, .006, -.03);
  mon.w = w0 - .03; mon.mesh = parte(new THREE.PlaneGeometry(mon.w, hh - .04), new THREE.MeshBasicMaterial({ map: rt.texture, toneMapped: false }), 0, .17 + hh / 2 + .003, .0112);
  mon.top = new THREE.Object3D(); mon.top.position.set(0, .17 + hh + .03, 0); g0.add(mon.top);
  scene.updateMatrixWorld(true);
  const caja = new THREE.Box3().setFromObject(g0);

  /* ---------- DOM: the big title over the monitor (always, in zone 01) and, up close, the grey panel ---------- */
  const titulo = document.createElement('div'); titulo.className = 'mon-titulo';
  // the letters come up one by one when you arrive (CSS: .mon-titulo.is-on); under them, one dot per landing
  titulo.innerHTML = `<button class="mon-titulo__k" type="button" aria-label="Landing pages: ver de cerca">${[...'Landing pages'].map((c, i) => `<span style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</button>
    <span class="mon-titulo__puntos" aria-hidden="true">${LANDINGS.map(() => '<i></i>').join('')}</span>`;
  // the two arrows, one each side of the monitor: the landing before / after
  const flechas = [-1, 1].map(d => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mon-flecha mon-flecha--' + (d < 0 ? 'izq' : 'der');
    b.setAttribute('aria-label', d < 0 ? 'Landing anterior' : 'Landing siguiente');
    b.innerHTML = `<svg viewBox="0 0 12 24" aria-hidden="true" focusable="false"><path d="${d < 0 ? 'M10 2L2 12l8 10' : 'M2 2l8 10-8 10'}"/></svg>`;
    b.onclick = e => { e.stopPropagation(); cambiar(cual + d); }; return b; });
  const panel = document.createElement('aside'); panel.className = 'web-panel'; panel.hidden = true; panel.setAttribute('aria-label', 'Landing pages: qué son y qué llevan');
  panel.innerHTML = `<div class="web-panel__top"><span>Landing pages</span><span class="web-panel__n">01 / 02</span></div>
    <h3>Visitas que se convierten en clientes.</h3>
    <p class="web-panel__ej"></p>
    <dl>
      <div><dt>Para quién</dt><dd>Marcas y negocios con algo que vender: un producto, una reserva, una cita.</dd></div>
      <div><dt>Qué lleva</dt><dd><ul><li>Tu marca y tus colores, a medida</li><li>Una sola acción: comprar, reservar o escribir</li><li>El producto como protagonista</li><li>Rápida en el móvil y con SEO</li></ul></dd></div>
      <div><dt>Precio</dt><dd class="web-panel__precio">desde 150 €</dd></div>
    </dl>
    <div class="web-panel__acc"><a class="web-panel__cta" href="contacto.html?plan=fundamento">Quiero una landing así <span aria-hidden="true">→</span></a></div>
    <p class="web-panel__pista">Haz scroll dentro de la pantalla y toca lo que quieras. Con las flechas, la otra landing.</p>
    <button class="web-panel__x" type="button" aria-label="Volver a la mesa">×</button>`;
  let onPick = null, onCerrar = null, abierto = -1, mx = -1, my = -1;
  function contar() { titulo.querySelectorAll('.mon-titulo__puntos i').forEach((p, i) => p.classList.toggle('on', i === cual));
    panel.querySelector('.web-panel__n').textContent = `0${cual + 1} / 0${LANDINGS.length}`;
    panel.querySelector('.web-panel__ej').textContent = `Ejemplo ${cual + 1}: ${LANDINGS[cual].nombre} (marca inventada).`; }
  for (const el of [titulo, panel, ...flechas]) { for (const ev of ['wheel', 'pointerdown']) el.addEventListener(ev, e => e.stopPropagation()); document.body.appendChild(el); }
  titulo.querySelector('.mon-titulo__k').onclick = e => { e.stopPropagation(); onPick && onPick(0); };
  panel.querySelector('.web-panel__x').onclick = e => { e.stopPropagation(); onCerrar && onCerrar(); };
  // only over the room itself: over the arrows, the title or the panel the monitor doesn't react (it used to flicker under them)
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; if (e.target && e.target.tagName === 'CANVAS') { mx = e.clientX; my = e.clientY; } else mx = my = -1; }, { passive: true });
  contar();

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const golpe = (e, cam) => { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam); return ray.intersectObject(mon.mesh, false)[0]; };
  const enLanding = h => h && h.uv ? { x: h.uv.x * W, y: (1 - h.uv.y) * H } : null;
  function pick(e, cam) { return golpe(e, cam) ? 0 : -1; }
  function click(e, cam) { if (abierto < 0) return false; const p = enLanding(golpe(e, cam)); return !!(p && hit(p.x, p.y)); }
  // up close: the wheel over the screen scrolls the landing (true = used); touch: dragging on it
  function rueda(e, cam) { if (abierto < 0 || !golpe(e, cam)) return false; sT = Math.max(0, Math.min(max(), sT + e.deltaY * (e.deltaMode === 1 ? 32 : 1) * 1.1)); return true; }
  let pxPorPunto = 2;
  function arrastrar(dy) { if (abierto < 0) return; sT = Math.max(0, Math.min(max(), sT - dy * pxPorPunto)); s = sT; }
  // where a pixel of the landing is on the page (client px): for checking that the landing and the screen line up
  function donde(ax, ay, cam) { const pw = mon.mesh.geometry.parameters, w = mon.mesh.localToWorld(new THREE.Vector3((ax / W - .5) * pw.width, (.5 - ay / H) * pw.height, 0)).project(cam);
    return { x: (w.x + 1) / 2 * innerWidth, y: (1 - w.y) / 2 * innerHeight }; }
  // up close: square in front of the screen; landscape: monitor left, panel right · portrait: monitor high, panel below
  const c0 = new THREE.Vector3(), nrm = new THREE.Vector3(), q = new THREE.Quaternion();
  function puesto(i, aspecto = innerWidth / innerHeight) {
    mon.mesh.getWorldPosition(c0); nrm.set(0, 0, 1).applyQuaternion(mon.mesh.getWorldQuaternion(q));
    const medioH = aspecto >= 1 ? Math.atan(Math.tan(THREE.MathUtils.degToRad(29)) * aspecto) : THREE.MathUtils.degToRad(26);
    const ancho = aspecto >= 1 ? .58 : .92, d = mon.w / ancho / (2 * Math.tan(medioH)), vis = 2 * d * Math.tan(medioH);
    const visV = 2 * d * (aspecto >= 1 ? Math.tan(THREE.MathUtils.degToRad(29)) : Math.tan(medioH) / aspecto);
    const lado = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    const mueve = aspecto >= 1 ? lado.multiplyScalar(vis * .18) : new THREE.Vector3(0, -(.5 - .22) * visV, 0);
    return { pos: c0.clone().addScaledVector(nrm, d).add(mueve), look: c0.clone().add(mueve) };
  }

  let activeK = 0, t = 0, flPos = null; const v = new THREE.Vector3(), v2 = new THREE.Vector3(), frustum = new THREE.Frustum(), mat = new THREE.Matrix4();
  function render(cam, dt, activo) {
    const abiertoYa = abierto >= 0, quieta = activo; activo = activo || abiertoYa; t += dt;
    activeK += ((activo ? 1 : 0) - activeK) * (1 - Math.exp(-dt * 4));
    // drawn whenever it's in view and not too far: from the door too
    mat.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(mat);
    const aLaVista = cam.position.distanceTo(P(2.1, 4.5, 1)) < 5.6 && frustum.intersectsBox(caja);
    g0.visible = aLaVista;
    if (!aLaVista) { titulo.classList.remove('is-on'); flechas.forEach(f => f.classList.remove('is-on')); panel.hidden = true; return; }
    // the pointer on the landing (up close)
    let usa = false, sobreMon = false;
    if (mx >= 0) { const h = golpe({ clientX: mx, clientY: my }, cam); sobreMon = !!h && !abiertoYa && activo;
      if (abiertoYa) { const p = enLanding(h), r = p && enZona(p.x, p.y), id = r ? r.id : ''; usa = !!r; hov = id; if (p && LANDINGS[cual].usa3D) lata.puntero(p.x / W * 2 - 1, p.y / H * 2 - 1); } else hov = ''; }
    if (activo) document.body.classList.toggle('soft-hot', sobreMon || usa);
    // scroll: towards the target; a landing can ask to go up (CÍTRICA, after picking a flavour) or down (PULSO, to the size)
    const L = LANDINGS[cual]; if (L.irArriba) sT = 0; const ir = L.irA; if (ir >= 0) sT = Math.min(max(), ir);
    s += (sT - s) * (1 - Math.exp(-dt * 9)); if (Math.abs(sT - s) < .5) s = sT;
    L.step(dt); pintar();
    // the landing, into its texture
    const prev = renderer.getRenderTarget(), tm = renderer.toneMapping, ex = renderer.toneMappingExposure;
    renderer.setRenderTarget(rt); renderer.autoClear = true; renderer.clear(); renderer.autoClear = false;
    renderer.render(fondoS, ortho);
    if (L.usa3D && s < H) { lata.step(dt); if (s > 0) lata.camera.setViewOffset(W, H, 0, s, W, H); else lata.camera.clearViewOffset(); renderer.render(lata.scene, lata.camera); }
    renderer.render(frenteS, ortho);
    renderer.toneMapping = tm; renderer.toneMappingExposure = ex; renderer.setRenderTarget(prev);
    renderer.render(scene, cam); renderer.autoClear = ac;
    // the title over the monitor: its size follows the monitor's, so it reads as part of the room
    const verTit = activeK > .5 && !abiertoYa;
    titulo.classList.toggle('is-on', verTit);
    if (verTit) { mon.top.getWorldPosition(v); v.project(cam); v2.set(mon.w / 2, 0, 0).applyMatrix4(mon.mesh.matrixWorld).project(cam);
      mon.mesh.getWorldPosition(c0); c0.project(cam); const anchoPx = Math.abs(v2.x - c0.x) * innerWidth;
      titulo.style.fontSize = Math.max(22, Math.min(80, anchoPx * .19)) + 'px';
      titulo.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px, ${(1 - v.y) / 2 * innerHeight}px) translate(-50%, -100%)`; }
    // the arrows: still. Placed once the camera has landed (not while it flies, not with its breathing);
    // they only move again if the monitor ends up somewhere really different (new stop, open/close, resize)
    const verFl = quieta && activeK > .5;
    if (!verFl) flPos = null;
    else { const pos = [-1, 1].map(d => { v.set(d * (mon.w / 2 + .035), 0, 0).applyMatrix4(mon.mesh.matrixWorld).project(cam);
        return [Math.round(Math.max(30, Math.min(innerWidth - 30, (v.x + 1) / 2 * innerWidth))), Math.round((1 - v.y) / 2 * innerHeight)]; });
      if (!flPos || pos.some((p, i) => Math.hypot(p[0] - flPos[i][0], p[1] - flPos[i][1]) > 40)) { flPos = pos;
        flechas.forEach((f, i) => { f.style.left = pos[i][0] + 'px'; f.style.top = pos[i][1] + 'px'; }); } }
    flechas.forEach(f => { f.classList.toggle('is-on', verFl); f.tabIndex = verFl ? 0 : -1; });
    // up close: the panel; px of landing per px of finger (for dragging)
    panel.hidden = !abiertoYa; panel.classList.toggle('is-on', abiertoYa);
    if (abiertoYa) { v2.set(0, (hh - .04) / 2, 0).applyMatrix4(mon.mesh.matrixWorld).project(cam); mon.mesh.getWorldPosition(c0); c0.project(cam);
      const altoPx = Math.abs(v2.y - c0.y) * innerHeight; if (altoPx > 10) pxPorPunto = (H / 2) / altoPx; }
  }
  return { scene, render, pick, click, rueda, arrastrar, donde, puesto, total: 1, get landing() { return cual; }, cambiar, get zonas() { return R; },
    set onPick(f) { onPick = f; }, set onCerrar(f) { onCerrar = f; },
    set abierto(i) { abierto = i; }, get abierto() { return abierto; } };
}
