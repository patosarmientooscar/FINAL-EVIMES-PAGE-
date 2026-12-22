/* ==========================================================================
   lab/edificio3d.js — el edificio de la mesa de la zona 02 (desde backup-antes-edificio; sustituye a la torre de torre.glb).
   Piezas: js/lab/residencial.js (el edificio, en código), js/lab/barrio.js (calles, vecinos, palmeras, cielo),
   js/lab/piso-glb.js (la casa de una planta, piso.glb, y sus habitaciones) y js/lab/cuarto360.js (las habitaciones en 360°).

   · En la mesa: el edificio a escala sobre su peana, con las ventanas encendidas.
   · Tocarlo = se entra directo (sin botón): un fundido corto y el barrio se dibuja desde el solar hacia fuera mientras el
     edificio se levanta planta a planta (la planta baja, cada planta con sus terrazas y macetas, el remate) y la cámara baja
     del plano a la calle. El mundo se prepara solo, en segundo plano, cuando la cámara se acerca a la mesa: entrar es rápido.
   · Dentro: arrastrar lo rodea, la rueda acerca; elegir planta (tocarla, ± o flechas) y «Abrir esta planta»: lo de encima
     sube y se ve la casa sin techo, con el nombre de cada habitación; tocar una = verla en 360°. El sol, del atardecer a la noche.
   Esc vuelve un paso (habitación → planta → edificio → mesa). Movimiento reducido: sin construcción ni vuelos (cortes suaves).
   Misma interfaz que ondas3d.js: { scene, root, render, pick, click, focus, drag, setAway, focused, dentro }.
   ========================================================================== */
import { createPeana } from './peana.js';
import { crearResidencial, RES } from './residencial.js';
import { crearBarrio, BARRIO_R } from './barrio.js';
import { cargarPiso, CUARTOS } from './piso-glb.js';
import { createCuarto360 } from './cuarto360.js';

const LEVANTA = 16;                         // m: how far the part above the open floor rises
const ESCALA_MESA = .36, ESCALA_FOCO = .8;  // m: the model's height on the table and in focus
const CERCA = 6;                            // m: the world is prepared when the camera is this close to the table
const OBRA = 3.4, OBRA_BARRIO = 4.2;        // s: the building goes up · the streets reach the edge
const ALTO_MIN = 22;                        // m: the orbiting camera never goes lower (the neighbours near it are ≤ 17 m)
const HECHO = Infinity;                     // tObra once the building is up (nothing left to animate)

export function createEdificio({ THREE, renderer, at, faceTo, center, RoomEnvironment, GLTFLoader, alSalir }) {
  const scene = new THREE.Scene();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(renderer), .04).texture; pm.dispose();
  scene.environment = env;
  scene.add(new THREE.HemisphereLight(0xf2f4ff, 0x2a2420, .55));
  { const s = new THREE.DirectionalLight(0xffe2c0, 1.8); s.position.set(2, 4, 3); scene.add(s); }

  /* ---------- the building: on the table, and the same one in its street ---------- */
  const res = crearResidencial(THREE);
  const hitM = new THREE.MeshBasicMaterial({ visible: false });
  const todo = new THREE.Mesh(new THREE.BoxGeometry(RES.W + 3, res.altura, RES.D + 4), hitM); todo.position.set(0, res.altura / 2, .8); res.grupo.add(todo);
  const maqueta = new THREE.Group();
  const zocalo = new THREE.Mesh(new THREE.BoxGeometry(27, 1.2, 27), new THREE.MeshStandardMaterial({ color: 0xcdc6ba, roughness: .85 })); zocalo.position.set(0, -.6, 1);
  maqueta.add(zocalo, res.grupo);
  const root = new THREE.Group(); root.position.copy(at); scene.add(root);
  root.rotation.y = Math.atan2(faceTo.x - at.x, faceTo.z - at.z);
  const peana = createPeana(THREE, root);
  const holder = new THREE.Group(); holder.rotation.y = root.rotation.y; scene.add(holder);
  const rig = new THREE.Group(); holder.add(rig); rig.add(maqueta);
  const N = RES.N, plantaY = i => RES.pisos[i][0], plantaMedio = i => (RES.pisos[i][0] + RES.pisos[i][1]) / 2;

  /* ---------- the world: prepared in the background, a step per task ---------- */
  let mundoS = null, barrio = null, icam = null, mundoListo = false, c360 = null, piso = null, pisoPedido = false, pisoFallo = false, prep = false, mundoFallo = false;
  const mats = new Map();   // world material → its envMapIntensity: the reflections go down with the light
  const tarea = f => new Promise(ok => setTimeout(() => ok(f()), 0));
  function preparar() {
    if (prep) return; prep = true;
    tarea(() => { mundoS = new THREE.Scene(); barrio = crearBarrio(THREE, mundoS); c360 = createCuarto360(THREE, renderer);
      icam = new THREE.PerspectiveCamera(40, 1, .5, 4000); barrio.luz(nocheT); barrio.crece(BARRIO_R); })
      .then(() => tarea(() => { const g = new THREE.PMREMGenerator(renderer); mundoS.environment = g.fromScene(barrio.cieloEnv(), .02).texture; g.dispose(); }))
      .then(() => tarea(() => {
        const t = res.grupo.parent; mundoS.add(res.grupo); icam.position.set(40, 30, 60); icam.lookAt(0, 10, 0); icam.updateMatrixWorld();
        try {
          mundoS.traverse(o => { if (o.material && 'envMapIntensity' in o.material && !mats.has(o.material)) mats.set(o.material, o.material.envMapIntensity); });
          return renderer.compileAsync ? renderer.compileAsync(mundoS, icam) : Promise.resolve();   // the programs are picked now (synchronously)…
        } finally { t.add(res.grupo); }                                                            // …so the building can go back to the table
      }))
      .then(() => tarea(() => sombrasEnParalelo()))
      .then(() => { mundoListo = !!(barrio && icam && c360); })
      .catch(e => { console.warn('[edificio] preparar', e); mundoFallo = true; prep = false; mundoS = barrio = null; })   // the next focus tries again
      .then(() => { if (focused && fase === 'entrando') { ponFase(); if (mundoFallo) fundido.classList.remove('on'); } });
  }
  // the shadow pass's programs, compiled in parallel too: a copy of each piece that casts a shadow, with the material the
  // shadow pass will use, the same lights, and a render target bound (as in that pass: no tone mapping, linear output)
  function sombrasEnParalelo() {
    if (!renderer.compileAsync) return;
    const s = new THREE.Scene(), d = new THREE.DirectionalLight(); d.castShadow = true;
    s.add(new THREE.HemisphereLight(), d, new THREE.DirectionalLight());
    // as the shadow pass does it: the material's own map and alpha test, and the other face (FrontSide → BackSide)
    const lado = m => m.shadowSide ?? (m.side === THREE.FrontSide ? THREE.BackSide : m.side === THREE.BackSide ? THREE.FrontSide : THREE.DoubleSide);
    const variantes = new Map();
    const t = res.grupo.parent; mundoS.add(res.grupo);
    mundoS.traverse(o => { if (!o.isMesh || !o.castShadow || !o.visible) return;
      const om = o.material; let m = o.customDepthMaterial;
      if (m) { m.map = om.map; m.alphaMap = om.alphaMap; m.alphaTest = om.alphaTest; m.side = lado(om); }   // the pass sets the same on it every frame
      else { const k = [!!om.map, !!om.alphaMap, om.alphaTest > 0, lado(om)].join();
        m = variantes.get(k); if (!m) { m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: om.map, alphaMap: om.alphaMap, alphaTest: om.alphaTest, side: lado(om) }); variantes.set(k, m); } }
      s.add(o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, m, o.count) : new THREE.Mesh(o.geometry, m)); });
    t.add(res.grupo);
    const rt = new THREE.WebGLRenderTarget(4, 4);
    try { renderer.setRenderTarget(rt); return renderer.compileAsync(s, icam).finally(() => rt.dispose()); }
    finally { renderer.setRenderTarget(null); }
  }
  function pedirPiso() {   // the house: only when you are in the street
    if (pisoPedido) return; pisoPedido = true;
    cargarPiso(THREE, GLTFLoader).then(p => {
      piso = p; mundoS.add(p.grupo);
      mundoS.traverse(o => { if (o.material && 'envMapIntensity' in o.material && !mats.has(o.material)) mats.set(o.material, o.material.envMapIntensity); });
      if (renderer.compileAsync) renderer.compileAsync(mundoS, icam).catch(() => {});
      p.grupo.visible = abierta >= 0; if (abierta >= 0) p.grupo.position.y = plantaY(abierta); p.noche(enc); ponFase();
    }).catch(e => { console.warn('[edificio] la casa', e); pisoFallo = true; ponFase(); });
  }

  /* ---------- panel, labels and the fade ---------- */
  const panel = document.createElement('section');
  panel.className = 'movs movs--uno'; panel.setAttribute('aria-label', 'Edificio residencial'); panel.hidden = true;
  panel.innerHTML = `<header><div><b>Edificio residencial</b><span class="ed-sub" aria-live="polite"></span></div>
      <button class="movs__x" type="button" aria-label="Volver a dejarlo en la mesa">×</button></header>
    <div class="ed-mundo" hidden><div class="ed-planta"><button class="ed-menos" type="button" aria-label="Planta de abajo">−</button>
      <p aria-live="polite">Planta <b></b></p><button class="ed-mas" type="button" aria-label="Planta de arriba">+</button></div>
      <button class="movs__auto movs__go ed-abrir" type="button"><i aria-hidden="true"></i>Abrir esta planta</button></div>
    <div class="ed-piso" hidden><ol></ol><button class="movs__auto ed-cerrar" type="button">Cerrar la planta</button></div>
    <label class="movs__sol" hidden><span>Atardecer</span><input type="range" min="0" max="100" value="12" aria-label="La luz: del atardecer a la noche"><span>Noche</span></label>
    <p class="movs__nota">Un edificio de ejemplo, en 3D, y fotos 360° generadas. No es un edificio real.</p>`;
  document.body.appendChild(panel);
  const $ = s => panel.querySelector(s), sub = $('.ed-sub'), numero = $('.ed-planta b'), sol = $('.movs__sol'), solIn = sol.querySelector('input');
  const cuartoBtns = Object.entries(CUARTOS).map(([k, c]) => { const li = document.createElement('li'), bt = document.createElement('button'); bt.type = 'button'; bt.textContent = c.n;
    bt.onclick = () => entrarCuarto(k); li.appendChild(bt); $('.ed-piso ol').appendChild(li); return [k, bt]; });
  $('.movs__x').onclick = () => salir();
  $('.ed-menos').onclick = () => elegir(sel - 1); $('.ed-mas').onclick = () => elegir(sel + 1);
  $('.ed-abrir').onclick = () => abrir(sel); $('.ed-cerrar').onclick = () => cerrarPlanta();
  solIn.addEventListener('input', () => { nocheT = solIn.value / 100; });
  const tagPlanta = document.createElement('button'); tagPlanta.type = 'button'; tagPlanta.className = 'piso-tag'; tagPlanta.hidden = true; document.body.appendChild(tagPlanta);
  tagPlanta.onclick = () => abrir(hover >= 0 ? hover : sel);
  const tagsCuarto = Object.entries(CUARTOS).map(([k, c]) => { const t = document.createElement('button'); t.type = 'button'; t.className = 'piso-tag'; t.textContent = c.n; t.hidden = true;
    t.onclick = () => entrarCuarto(k); document.body.appendChild(t); return [k, t]; });
  for (const el of [panel, tagPlanta, ...tagsCuarto.map(t => t[1])]) for (const ev of ['wheel', 'keydown', 'pointerdown']) el.addEventListener(ev, e => e.stopPropagation());
  const fundido = document.createElement('div'); fundido.className = 'fundido'; document.body.appendChild(fundido);

  /* ---------- state ---------- */
  // fase: fuera (on the table) · entrando / saliendo (fade) · mundo (in its street) · planta (open, from above) · cuarto (in a room)
  let focused = false, fase = 'fuera', ft = 0, f = 0, fv = 0, T = 0, away = 0, awayT = 0, yaw = 0, yawV = .12;
  let sel = 3, hover = -1, abierta = -1, quiero = -1, lift = 0, cuarto = null, noche = -1, nocheT = .12, enc = 0, sombra = true, ultimoGesto = -9;
  let oYaw = .55, oPitch = 0, zoom = 1, vy = 0, vp = 0, pano = 0, yaw0 = 0, pitch0 = 0, obra = 1, tObra = HECHO;
  const camP = new THREE.Vector3(), camL = new THREE.Vector3(), desP = new THREE.Vector3(), desL = new THREE.Vector3(), v = new THREE.Vector3();
  let abreT = 0;
  const dentroDeMundo = () => fase === 'mundo' || fase === 'planta' || fase === 'cuarto' || (fase === 'saliendo' && ft < .4);

  function ponFase() {
    const m = fase === 'mundo', p = fase === 'planta' || fase === 'cuarto', hecho = obra >= 1;
    $('.ed-mundo').hidden = !(m && hecho); $('.ed-piso').hidden = !p; sol.hidden = !((m && hecho) || p);
    sub.textContent = fase === 'entrando' || fase === 'fuera' ? (mundoFallo ? 'No se ha podido montar la calle. Prueba a recargar la página.' : 'Preparando la calle…')
      : m ? (hecho ? 'Arrastra para rodearlo. Toca una planta para abrirla.' : 'Se levanta planta a planta.')
      : fase === 'planta' ? (piso ? `Planta ${sel + 1}, sin techo. Toca una habitación para entrar.` : pisoFallo ? 'No se ha podido cargar la casa. Prueba a recargar la página.' : 'Cargando la casa…')
      : 'Arrastra para mirar alrededor.';
    numero.textContent = sel + 1;
    cuartoBtns.forEach(([k, bt]) => { bt.setAttribute('aria-pressed', String(k === cuarto)); bt.disabled = !piso; });
    // keyboard: if the button in use was just hidden, the focus goes to the first one of the block now shown
    const a = document.activeElement;
    if (a && panel.contains(a) && a.offsetParent === null) { const b = panel.querySelector('.ed-mundo:not([hidden]) button, .ed-piso:not([hidden]) button:not(:disabled), .ed-piso:not([hidden]) .ed-cerrar, .movs__x'); if (b) b.focus(); }
  }
  function focus(on) {
    if (on === focused) return; focused = on;
    if (on) { mundoFallo = false; preparar(); fase = 'entrando'; ft = 0; fundido.classList.add('on'); ponFase(); panel.hidden = false;
      requestAnimationFrame(() => { panel.classList.add('is-on'); if (focused) $('.movs__x').focus({ preventScroll: true }); }); return; }
    clearTimeout(abreT);
    if (fase !== 'fuera') salirYa();
    panel.classList.remove('is-on'); setTimeout(() => { if (!focused) panel.hidden = true; }, 450);
  }
  function salir() {   // from the street (or the fade on the way in) back to the table, and the table hands the focus back
    if (fase === 'saliendo') return;
    if (fase === 'entrando' || fase === 'fuera') { salirYa(); alSalir ? alSalir() : focus(false); return; }
    clearTimeout(abreT); fase = 'saliendo'; ft = 0; fundido.classList.add('on'); tags(false);
  }
  function salirYa() {   // the building back on the table, whole, at once
    abierta = quiero = -1; lift = 0; pano = 0; obra = 1; tObra = HECHO;
    res.abrir(-1, 0); res.construir(1); res.luces(1, -1); if (piso) piso.grupo.visible = false; maqueta.add(res.grupo);
    mats.forEach((b, m) => { m.envMapIntensity = b; });
    fase = 'fuera'; cuarto = null; fundido.classList.remove('on'); ponFase(); tags(false);
  }
  function elegir(i) { sel = THREE.MathUtils.clamp(i, 0, N - 1); numero.textContent = sel + 1; tagPlanta.textContent = `Planta ${sel + 1}`; }
  function abrir(i) { if ((fase !== 'mundo' && fase !== 'planta') || obra < 1) return; elegir(i); quiero = sel; fase = 'planta'; cuarto = null; pedirPiso(); ponFase(); }
  function cerrarPlanta() { quiero = -1; fase = 'mundo'; cuarto = null; ponFase(); }
  function entrarCuarto(k) { if (abierta < 0 || !piso) return; cuarto = k; fase = 'cuarto'; vy = vp = 0; c360.abrir(k); ponFase(); tags(false); }
  function tags(on) { if (!on) { tagPlanta.hidden = true; tagsCuarto.forEach(t => { t[1].hidden = true; }); } }
  function atras() {
    if (fase === 'cuarto') { fase = 'planta'; cuarto = null; ponFase(); }
    else if (fase === 'planta') cerrarPlanta();
    else salir();
  }
  addEventListener('keydown', e => {
    if (!focused) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); atras(); return; }
    if (fase === 'mundo' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.stopImmediatePropagation(); e.preventDefault(); elegir(sel + (e.key === 'ArrowUp' ? 1 : -1)); }
  }, true);
  addEventListener('wheel', e => { if (focused && (fase === 'mundo' || fase === 'planta')) { zoom = THREE.MathUtils.clamp(zoom * Math.exp(e.deltaY * .0012), .5, 2.1); ultimoGesto = T; } }, { passive: true });

  /* ---------- picking ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), suelo = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const rayo = (e, c) => { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, c); };
  const plantaBajo = (e, c) => { rayo(e, c); const h = ray.intersectObjects(res.hits, false)[0]; return h ? h.object.userData.i : -1; };
  function pick(e, cam) { if (focused && fase !== 'fuera') return true; if (fase !== 'fuera') return false; rayo(e, cam); return ray.intersectObject(todo, false).length > 0; }
  function click(e) {
    if (fase === 'mundo') { if (obra < 1) return; const i = plantaBajo(e, icam); if (i >= 0) abrir(i); return; }
    if (fase === 'planta' && abierta >= 0) {   // a tap on the open floor: the nearest room
      rayo(e, icam); suelo.constant = -(plantaY(abierta) + .2); if (!ray.ray.intersectPlane(suelo, v)) return;
      let mejor = null, d = 1e9; for (const [k, c] of Object.entries(CUARTOS)) { const dd = Math.hypot(v.x - c.c[0], v.z - c.c[1]); if (dd < d) { d = dd; mejor = k; } }
      if (mejor && d < 4.5) entrarCuarto(mejor);
    }
  }
  addEventListener('pointermove', e => { if (fase !== 'mundo' || obra < 1 || !icam || e.target !== renderer.domElement) return; hover = plantaBajo(e, icam); }, { passive: true });

  /* ---------- every frame ---------- */
  const P0 = new THREE.Vector3(), P1 = new THREE.Vector3();
  const ac = renderer.autoClear;
  function render(cam, dt) {
    T += dt;
    if (!prep && cam.position.distanceTo(root.position) < CERCA) preparar();
    fv += ((focused ? 1 : 0) - f) * 60 * dt; fv *= Math.exp(-11 * dt); f += fv * dt;
    away += (awayT - away) * (1 - Math.exp(-dt * 6));
    if (fase === 'entrando') { ft += dt; if (ft > .38 && mundoListo) entraMundo(); }
    if (fase === 'saliendo') { ft += dt; if (ft >= .4 && ft - dt < .4) { salirYa(); if (alSalir) alSalir(); else focus(false); } }
    if (dentroDeMundo()) return renderMundo(dt);

    // on the table (and, for the fade, in focus): the model
    const k = THREE.MathUtils.clamp(f, -.1, 1.1);
    if (!reduce) { yaw += yawV * dt; yawV += ((focused ? .05 : .12) - yawV) * (1 - Math.exp(-dt * .8)); }
    P0.copy(at).y += .05; P1.copy(center).y += .02;
    holder.position.lerpVectors(P0, P1, k); holder.position.y += reduce ? 0 : Math.sin(T * .9) * .01 * k;
    const alto = THREE.MathUtils.lerp(ESCALA_MESA, innerWidth < innerHeight ? ESCALA_FOCO * .72 : ESCALA_FOCO, k) * (1 - away);
    rig.scale.setScalar(alto / res.altura); rig.rotation.y = yaw;
    peana.update(Math.max(k, away), T); holder.visible = away < .99;
    renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = ac;
  }
  function entraMundo() {
    fase = 'mundo'; mundoS.add(res.grupo); res.grupo.position.set(0, 0, 0);
    oYaw = .22; oPitch = 0; zoom = 1; elegir(sel); sombra = true; noche = -1;
    obra = reduce ? 1 : 0; tObra = reduce ? HECHO : 0; res.construir(obra); barrio.crece(reduce ? BARRIO_R : 0);
    ponFase(); objetivo(); camP.copy(desP); camL.copy(desL);
    abreT = setTimeout(() => { if (fase !== 'saliendo') fundido.classList.remove('on'); }, 60);
  }
  const suave = t => t * t * (3 - 2 * t);
  function objetivo() {
    if (fase === 'cuarto' && cuarto && abierta >= 0) { const c = CUARTOS[cuarto], y = plantaY(abierta);
      desP.set(c.p[0], y + c.p[1], c.p[2]); desL.set(c.l[0], y + c.l[1], c.l[2]); return; }
    const enPlanta = abierta >= 0 && fase !== 'mundo', vertical = innerWidth < innerHeight;
    // while it goes up: from high over the plan, turning, down to the street
    const e = suave(THREE.MathUtils.clamp(tObra / (OBRA + .6), 0, 1)), sube = 1 - e;
    const ty = enPlanta ? plantaY(abierta) + 1 : res.altura * .42 * (.55 + .45 * e);
    const d = (enPlanta ? 30 : 64 * (1 + .55 * sube)) * zoom * (vertical ? 1.35 : 1);
    const p = THREE.MathUtils.clamp((enPlanta ? .95 : .2 + .62 * sube) + oPitch, .05, 1.35), yw = oYaw + (enPlanta ? 0 : 1.25 * sube);
    desL.set(0, ty, 0); desP.set(Math.sin(yw) * Math.cos(p) * d, ty + Math.sin(p) * d, Math.cos(yw) * Math.cos(p) * d);
    if (!enPlanta && desP.y < ALTO_MIN) desP.y = ALTO_MIN;
    if (vertical) { v.set(0, -d * (enPlanta ? .2 : .14), 0); desL.add(v); desP.add(v); }   // upright: the card is below, so the building sits higher
    else if (innerWidth > innerHeight * 1.1) { const s = d * .13; v.set(Math.cos(yw), 0, -Math.sin(yw)).multiplyScalar(s); desL.add(v); desP.add(v); }   // the card is on the right
  }
  function renderMundo(dt) {
    // going up: the streets spread out from the plot and the building rises with them
    if (tObra < OBRA_BARRIO + .7) {
      tObra += dt; const c = Math.min(1, tObra / OBRA);
      if (c !== obra) { const acaba = obra < 1 && c >= 1; obra = c; res.construir(obra); if (acaba) ponFase(); }
      barrio.crece(reduce ? BARRIO_R : BARRIO_R * Math.pow(Math.min(1, tObra / OBRA_BARRIO), 1.7) + 4); sombra = true;
    }
    // the open floor: the part above rises; to switch floors, close first
    if (quiero !== abierta && (lift < .02 || abierta < 0)) { abierta = quiero; lift = 0; sombra = true; }
    const liftT = quiero === abierta && abierta >= 0 ? 1 : 0, l0 = lift;
    lift += (liftT - lift) * (1 - Math.exp(-dt * (reduce ? 12 : 3.2))); if (Math.abs(liftT - lift) < .001) lift = liftT;
    if (lift !== l0 || sombra) { const e = suave(lift);
      res.abrir(abierta, e * LEVANTA); if (piso) { piso.grupo.visible = abierta >= 0; if (abierta >= 0) piso.grupo.position.y = plantaY(abierta); } sombra = true; }

    // the light: golden hour → night
    if (Math.abs(nocheT - noche) > .0005) { noche = noche < 0 ? nocheT : noche + (nocheT - noche) * (1 - Math.exp(-dt * 4)); enc = barrio.luz(noche); sombra = true;
      const r = THREE.MathUtils.lerp(1, .2, THREE.MathUtils.smoothstep(noche, 0, .85)); mats.forEach((b, m) => { m.envMapIntensity = b * r; }); if (piso) piso.noche(enc); }
    res.luces(enc, fase === 'mundo' && obra >= 1 ? (hover >= 0 ? hover : sel) : -1);

    // the camera: orbit (a slow turn on its own when you leave it), or into a room
    if (fase === 'mundo' && obra >= 1 && !reduce && T - ultimoGesto > 3) oYaw += .03 * dt;
    objetivo();
    if (tObra < OBRA + .6 && fase === 'mundo') { camP.copy(desP); camL.copy(desL); }   // the way down is already smooth
    else { const kk = 1 - Math.exp(-dt * (reduce ? 10 : 2.6)); camP.lerp(desP, kk); camL.lerp(desL, kk); }
    const cerca = camP.distanceTo(camL) < 25;
    icam.near = cerca ? .05 : .5; icam.far = cerca ? 1800 : 4000;
    icam.aspect = innerWidth / innerHeight; icam.fov = innerWidth < innerHeight ? (fase === 'cuarto' ? 78 : 58) : (fase === 'cuarto' ? 66 : 40); icam.updateProjectionMatrix();
    icam.position.copy(camP); icam.lookAt(camL); if (fase === 'cuarto') { icam.rotateY(vy); icam.rotateX(vp); }

    // inside a room: its 360° photo fades in once the camera is there (and out on the way back up)
    const enCuarto = fase === 'cuarto' && c360.listo && camP.distanceTo(desP) < .8;
    if (enCuarto && pano < .01) { yaw0 = 0; pitch0 = -.04; }   // each photo opens on its centre (where the room was framed)
    pano += ((enCuarto ? 1 : 0) - pano) * (1 - Math.exp(-dt * (reduce ? 20 : 4.5))); if (pano < .002) pano = 0;

    if (pano < .998) {
      if (sombra) { renderer.shadowMap.needsUpdate = true; sombra = false; }
      renderer.autoClear = false; renderer.clear(); renderer.render(mundoS, icam); renderer.autoClear = ac;
    } else { renderer.autoClear = false; renderer.clear(); renderer.autoClear = ac; }
    if (pano > 0) c360.render(yaw0 + vy, pitch0 + vp, icam.fov, pano, THREE.MathUtils.smoothstep(noche, .2, .8));
    etiquetas();
  }
  function etiquetas() {   // the floor's label (orbit) and the rooms' (open floor, from above)
    const w = innerWidth, h = innerHeight, en = (x, y, z, t) => { v.set(x, y, z).project(icam); const ok = v.z < 1 && Math.abs(v.x) < .8 && Math.abs(v.y) < .9;
      t.hidden = !ok; if (ok) t.style.transform = `translate(${(v.x + 1) / 2 * w}px, ${(1 - v.y) / 2 * h}px) translate(-50%, -150%)`; };
    if (fase === 'mundo' && obra >= 1) { const i = hover >= 0 ? hover : sel; tagPlanta.textContent = `Planta ${i + 1}`;
      v.set(Math.sin(oYaw), 0, Math.cos(oYaw)); en(v.x * (RES.W / 2 + 1.3), plantaMedio(i), v.z * (RES.D / 2 + 1.5), tagPlanta); }
    else tagPlanta.hidden = true;
    const ver = fase === 'planta' && piso && lift > .9 && camP.distanceTo(desP) < 4;
    tagsCuarto.forEach(([k, t]) => { if (!ver) { t.hidden = true; return; } const c = CUARTOS[k]; en(c.c[0], plantaY(abierta) + 2.4, c.c[1], t); });
  }
  const drag = (dx, dy) => {
    ultimoGesto = T;
    if (fase === 'cuarto') { vy -= dx * .004; vp = THREE.MathUtils.clamp(vp - dy * .003, -.5, .5); }   // a full turn: the photo is 360°
    else if ((fase === 'mundo' && obra >= 1) || fase === 'planta') { oYaw -= dx * .006; oPitch = THREE.MathUtils.clamp(oPitch + dy * .003, -.3, .6); }
    else if (fase === 'fuera') { yaw += dx * .008; yawV = 0; }
  };
  const setAway = on => { awayT = on ? 1 : 0; };
  return { scene, root, render, pick, click, focus, drag, setAway, atras, get focused() { return focused; }, get dentro() { return dentroDeMundo(); } };
}
