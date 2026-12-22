/* ==========================================================================
   lab/edificio3d.js — el edificio de la mesa de la zona 02 (desde backup-antes-plataforma; sustituye al bloque de 7 plantas).
   Piezas: js/lab/torre-glb.js (la torre y la casa, modelos 3D de verdad), js/lab/cuarto360.js (las habitaciones en foto 360°)
   y js/lab/edificio-torre.js (el mundo de alrededor, las habitaciones y la torre de boceto que se ve mientras carga la de verdad).

   · En la mesa: la torre de bronce y cristal a escala sobre su peana, con sus ventanas encendidas. Los modelos (~13 MB)
     se descargan al acercarse a la mesa; hasta entonces se ve el boceto.
   · Foco: al centro, se gira arrastrando. «Verla en su sitio» (o tocarla) = fundido y la torre a tamaño real en su parcela
     (greens, un lago, calles con coches, casas, torres lejanas), vista de lejos; arrastrar la rodea y la rueda acerca.
   · Elegir planta (tocarla, ± o flechas) y «Abrir esta planta»: lo de encima se levanta y se ve la casa desde arriba, sin techo,
     con el nombre de cada habitación. Tocar una habitación = bajar a ella y verla en 360° (arrastrar mira alrededor).
   · El sol: del atardecer a la noche; de noche se encienden las ventanas, la casa, las casas y los coches, y la foto de la
     habitación pasa a la de noche.
   Esc vuelve un paso (habitación → planta → torre → mesa). Movimiento reducido: sin giro solo ni vuelos largos (cortes suaves).
   Misma interfaz que ondas3d.js: { scene, root, render, pick, click, focus, drag, setAway, focused, dentro }.
   ========================================================================== */
import { createPeana } from './peana.js';
import { crearTorre, crearMundo, TORRE, CUARTOS } from './edificio-torre.js';
import { cargarTorre, cargarPiso, TG } from './torre-glb.js';
import { createCuarto360 } from './cuarto360.js';

const LEVANTA = 22;                       // m: how far the part above the open floor rises
const ESCALA_MESA = .42, ESCALA_FOCO = .95;   // m: the model's height on the table and in focus
const CERCA = 5;                          // m: the models start downloading when the camera is this close to the table

export function createEdificio({ THREE, renderer, at, faceTo, center, RoomEnvironment, GLTFLoader }) {
  const scene = new THREE.Scene();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(renderer), .04).texture; pm.dispose();
  scene.environment = env;
  scene.add(new THREE.HemisphereLight(0xf2f4ff, 0x2a2420, .55));
  { const s = new THREE.DirectionalLight(0xffe2c0, 1.8); s.position.set(2, 4, 3); scene.add(s); }

  /* ---------- the tower: the sketch until the real one (and its house) arrive ---------- */
  const boceto = crearTorre(THREE);
  let real = null, piso = null, pedido = false, realListo = false, fallo = false, quiereIr = false;
  const hitM = new THREE.MeshBasicMaterial({ visible: false }), hits = [];
  function ponHits(grupo, pisos, W, D) {
    hits.forEach(h => { h.removeFromParent(); h.geometry.dispose(); }); hits.length = 0;
    pisos.forEach(([a, b], i) => { const h = new THREE.Mesh(new THREE.BoxGeometry(W + 1.4, b - a + .3, D + 1.4), hitM); h.position.y = (a + b) / 2; h.userData.i = i; grupo.add(h); hits.push(h); });
  }
  ponHits(boceto.grupo, boceto.plantas.map(p => [p.y0, p.y0 + TORRE.FH]), TORRE.W, TORRE.D);
  const maqueta = new THREE.Group();
  const plazaB = new THREE.Mesh(new THREE.BoxGeometry(46, 1.4, 38), new THREE.MeshStandardMaterial({ color: 0xcdc6ba, roughness: .85 })); plazaB.position.y = -.7;
  maqueta.add(plazaB, boceto.grupo);
  const root = new THREE.Group(); root.position.copy(at); scene.add(root);
  root.rotation.y = Math.atan2(faceTo.x - at.x, faceTo.z - at.z);
  const peana = createPeana(THREE, root);
  const holder = new THREE.Group(); holder.rotation.y = root.rotation.y; scene.add(holder);
  const rig = new THREE.Group(); holder.add(rig); rig.add(maqueta);
  const N = () => real ? TG.N : TORRE.N;
  const plantaY = i => real ? TG.pisos[i][0] : i * TORRE.FH;
  const plantaMedio = i => real ? (TG.pisos[i][0] + TG.pisos[i][1]) / 2 : i * TORRE.FH + TORRE.FH * .6;

  function cargarReal() {
    if (pedido) return; pedido = true;
    Promise.all([cargarTorre(THREE, GLTFLoader), cargarPiso(THREE, GLTFLoader)]).then(([t, p]) => {
      renderer.localClippingEnabled = true;   // only materials with clipping planes (the tower's) are affected
      real = t; piso = p; piso.grupo.visible = false;
      t.luces(1, -9);
    }).catch(e => { console.warn('[edificio] los modelos', e); fallo = true; if (focused) ponFase(); });
  }
  let cambiando = false;
  function cambiaAReal(cam) {   // once loaded: compile its programs, then swap it in on the table
    if (!real || realListo || cambiando) return; cambiando = true;
    const tmp = new THREE.Scene(); tmp.environment = env; tmp.add(real.grupo,   // the same lights as the table (they are part of the program)
      new THREE.HemisphereLight(), new THREE.DirectionalLight(), new THREE.PointLight());
    (renderer.compileAsync ? renderer.compileAsync(tmp, cam) : Promise.resolve()).catch(() => {}).then(() => {
      maqueta.remove(boceto.grupo, plazaB); maqueta.add(real.grupo);
      ponHits(real.grupo, TG.pisos, TG.W, TG.D); realListo = true; elegir(Math.min(sel, N() - 1));
      if (focused) ponFase();
      if (quiereIr) { quiereIr = false; irMundo(); }
    });
  }

  /* ---------- the world: built the first time you go in ---------- */
  let mundoS = null, mundo = null, icam = null, mundoListo = false, c360 = null;
  const mats = new Map();   // world material → its envMapIntensity: the reflections go down with the light
  function montar() {
    mundoS = new THREE.Scene(); mundoS.environment = env;
    mundo = crearMundo(THREE, mundoS); c360 = createCuarto360(THREE, renderer);
    icam = new THREE.PerspectiveCamera(40, 1, .5, 4000);
    mundo.luz(nocheT); { const g = new THREE.PMREMGenerator(renderer); mundoS.environment = g.fromScene(mundo.cieloEnv(), .02).texture; g.dispose(); }   // reflections of its own sky
    const t = real.grupo.parent; mundoS.add(real.grupo, piso.grupo); piso.grupo.visible = true;   // borrowed to compile; back on the table until it goes in
    mundoS.traverse(o => { if (o.material && 'envMapIntensity' in o.material && !mats.has(o.material)) mats.set(o.material, o.material.envMapIntensity); });
    const listo = () => { piso.grupo.visible = false; mundoListo = true; };
    const compilado = renderer.compileAsync ? renderer.compileAsync(mundoS, icam) : Promise.resolve();   // its programs are picked now (synchronously)…
    t.add(real.grupo);                                                                                   // …so the tower can go back to the table
    compilado.catch(e => console.warn('[edificio] compilar', e)).then(listo);
  }

  /* ---------- panel, labels and the fade ---------- */
  const panel = document.createElement('section');
  panel.className = 'movs movs--uno'; panel.setAttribute('aria-label', 'Torre'); panel.hidden = true;
  panel.innerHTML = `<header><div><b>Torre de 12 plantas</b><span class="ed-sub"></span></div>
      <button class="movs__x" type="button" aria-label="Volver a dejarla en la mesa">×</button></header>
    <div class="ed-fuera"><button class="movs__auto movs__go ed-ir" type="button"><i aria-hidden="true"></i>Verla en su sitio</button></div>
    <div class="ed-mundo" hidden><div class="ed-planta"><button class="ed-menos" type="button" aria-label="Planta de abajo">−</button>
      <p aria-live="polite">Planta <b></b></p><button class="ed-mas" type="button" aria-label="Planta de arriba">+</button></div>
      <button class="movs__auto movs__go ed-abrir" type="button"><i aria-hidden="true"></i>Abrir esta planta</button></div>
    <div class="ed-piso" hidden><ol></ol><button class="movs__auto ed-cerrar" type="button">Cerrar la planta</button></div>
    <label class="movs__sol" hidden><span>Atardecer</span><input type="range" min="0" max="100" value="12" aria-label="La luz: del atardecer a la noche"><span>Noche</span></label>
    <p class="movs__nota">Una torre de ejemplo, en 3D, y fotos 360° generadas. No es un edificio real.</p>`;
  document.body.appendChild(panel);
  const $ = s => panel.querySelector(s), sub = $('.ed-sub'), numero = $('.ed-planta b'), sol = $('.movs__sol'), solIn = sol.querySelector('input');
  const cuartoBtns = Object.entries(CUARTOS).map(([k, c]) => { const li = document.createElement('li'), bt = document.createElement('button'); bt.type = 'button'; bt.textContent = c.n;
    bt.onclick = () => entrarCuarto(k); li.appendChild(bt); $('.ed-piso ol').appendChild(li); return [k, bt]; });
  $('.ed-ir').onclick = () => irMundo(); $('.movs__x').onclick = () => focus(false);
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
  // fase: fuera (the model) · entrando / saliendo (fade) · mundo (the tower) · planta (open, from above) · cuarto (inside a room)
  let focused = false, fase = 'fuera', ft = 0, f = 0, fv = 0, T = 0, away = 0, awayT = 0, yaw = 0, yawV = .12;
  let sel = 6, hover = -1, abierta = -1, quiero = -1, lift = 0, cuarto = null, noche = -1, nocheT = .12, enc = 0, sombra = true, ultimoGesto = -9;
  let oYaw = .6, oPitch = 0, zoom = 1, vy = 0, vp = 0, pano = 0, yaw0 = 0, pitch0 = 0;
  const camP = new THREE.Vector3(), camL = new THREE.Vector3(), desP = new THREE.Vector3(), desL = new THREE.Vector3(), v = new THREE.Vector3();
  const dentroDeMundo = () => fase === 'mundo' || fase === 'planta' || fase === 'cuarto' || (fase === 'saliendo' && ft < .4);

  function ponFase() {
    const m = fase === 'mundo', p = fase === 'planta' || fase === 'cuarto';
    $('.ed-fuera').hidden = fase !== 'fuera'; $('.ed-mundo').hidden = !m; $('.ed-piso').hidden = !p; sol.hidden = !(m || p);
    sub.textContent = fase === 'fuera' ? (fallo ? 'No se ha podido cargar la torre. Prueba a recargar la página.' : quiereIr ? 'Cargando la torre…' : 'A escala. Arrástrala para girarla, o mírala en su sitio.')
      : m ? 'Arrastra para rodearla. Toca una planta para abrirla.'
      : fase === 'planta' ? `Planta ${sel + 1}, sin techo. Toca una habitación para entrar.` : 'Arrastra para mirar alrededor.';
    $('.ed-ir').disabled = fallo;
    numero.textContent = sel + 1;
    cuartoBtns.forEach(([k, bt]) => bt.setAttribute('aria-pressed', String(k === cuarto)));
  }
  function focus(on) {
    if (on === focused) return; focused = on;
    if (on) { cargarReal(); ponFase(); panel.hidden = false; requestAnimationFrame(() => panel.classList.add('is-on')); return; }
    quiereIr = false;
    if (fase !== 'fuera') salirYa();
    panel.classList.remove('is-on'); setTimeout(() => { if (!focused) panel.hidden = true; }, 450);
  }
  function irMundo() {
    if (fase !== 'fuera' || !focused || fallo) return;
    if (!realListo) { quiereIr = true; cargarReal(); ponFase(); return; }   // goes in by itself once the models are here
    if (!mundoS) montar(); fase = 'entrando'; ft = 0; fundido.classList.add('on');
  }
  function salirMundo() { fase = 'saliendo'; ft = 0; fundido.classList.add('on'); }
  function salirYa() {   // back to the model on the table, at once
    abierta = quiero = -1; lift = 0; pano = 0;
    if (real) { real.abrir(-1, 0); real.luces(1, -9); piso.grupo.visible = false; maqueta.add(real.grupo); }
    mats.forEach((b, m) => { m.envMapIntensity = b; });
    fase = 'fuera'; cuarto = null; fundido.classList.remove('on'); ponFase(); tags(false);
  }
  function elegir(i) { sel = THREE.MathUtils.clamp(i, 0, N() - 1); numero.textContent = sel + 1; tagPlanta.textContent = `Planta ${sel + 1}`; }
  function abrir(i) { if (fase !== 'mundo' && fase !== 'planta') return; elegir(i); quiero = sel; fase = 'planta'; cuarto = null; ponFase();
  }
  function cerrarPlanta() { quiero = -1; fase = 'mundo'; cuarto = null; ponFase(); }
  function entrarCuarto(k) { if (abierta < 0) return; cuarto = k; fase = 'cuarto'; vy = vp = 0; c360.abrir(k); ponFase(); tags(false); }
  function tags(on) { if (!on) { tagPlanta.hidden = true; tagsCuarto.forEach(t => { t[1].hidden = true; }); } }
  function atras() {
    if (fase === 'cuarto') { fase = 'planta'; cuarto = null; ponFase(); }
    else if (fase === 'planta') cerrarPlanta();
    else if (fase === 'mundo') salirMundo();
    else if (fase === 'fuera') focus(false);
  }
  addEventListener('keydown', e => {
    if (!focused) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); atras(); return; }
    if (fase === 'mundo' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.stopImmediatePropagation(); e.preventDefault(); elegir(sel + (e.key === 'ArrowUp' ? 1 : -1)); }
  }, true);
  addEventListener('wheel', e => { if (fase === 'mundo' || fase === 'planta') zoom = THREE.MathUtils.clamp(zoom * Math.exp(e.deltaY * .0012), .45, 2.1); }, { passive: true });

  /* ---------- picking ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), suelo = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const rayo = (e, c) => { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, c); };
  const plantaBajo = (e, c) => { rayo(e, c); const h = ray.intersectObjects(hits, false)[0]; return h ? h.object.userData.i : -1; };
  function pick(e, cam) { if (focused && fase !== 'fuera') return true; return plantaBajo(e, cam) >= 0; }
  function click(e, cam) {
    if (fase === 'fuera') { if (focused) irMundo(); return; }
    if (fase === 'mundo') { const i = plantaBajo(e, icam); if (i >= 0) abrir(i); return; }
    if (fase === 'planta' && abierta >= 0) {   // a tap on the open floor: the nearest room
      rayo(e, icam); suelo.constant = -(plantaY(abierta) + .2); if (!ray.ray.intersectPlane(suelo, v)) return;
      let mejor = null, d = 1e9; for (const [k, c] of Object.entries(CUARTOS)) { const dd = Math.hypot(v.x - c.c[0], v.z - c.c[1]); if (dd < d) { d = dd; mejor = k; } }
      if (mejor && d < 4.5) entrarCuarto(mejor);
    }
  }
  addEventListener('pointermove', e => { if (fase !== 'mundo' || !icam || e.target !== renderer.domElement) return; hover = plantaBajo(e, icam); }, { passive: true });

  /* ---------- every frame ---------- */
  const REST = { y: .05 }, FOC = { y: .02 }, P0 = new THREE.Vector3(), P1 = new THREE.Vector3();
  const oscuro = new THREE.Color(0x15191e), calido = new THREE.Color(0xffb46a), anilloD = new THREE.Color(0x2a1c10);
  boceto.plantas.forEach(p => p.dentro.color.copy(oscuro).lerp(calido, p.luz)); boceto.anillo.color.copy(anilloD).lerp(calido, 1);
  const ac = renderer.autoClear;
  function render(cam, dt) {
    T += dt;
    if (!pedido && cam.position.distanceTo(root.position) < CERCA) cargarReal();
    if (real && !realListo) cambiaAReal(cam);
    fv += ((focused ? 1 : 0) - f) * 60 * dt; fv *= Math.exp(-11 * dt); f += fv * dt;
    away += (awayT - away) * (1 - Math.exp(-dt * 6));
    if (fase === 'entrando') { ft += dt; if (ft > .45 && mundoListo) entraMundo(); }
    if (fase === 'saliendo') { ft += dt; if (ft >= .4 && ft - dt < .4) salirYa(); if (ft > .5) fundido.classList.remove('on'); }
    if (dentroDeMundo()) return renderMundo(dt);

    // on the table (and in focus): the model
    const k = THREE.MathUtils.clamp(f, -.1, 1.1);
    if (!reduce) { yaw += yawV * dt; yawV += ((focused ? .05 : .12) - yawV) * (1 - Math.exp(-dt * .8)); }
    P0.copy(at).y += REST.y; P1.copy(center).y += FOC.y;
    holder.position.lerpVectors(P0, P1, k); holder.position.y += reduce ? 0 : Math.sin(T * .9) * .01 * k;
    const alto = THREE.MathUtils.lerp(ESCALA_MESA, innerWidth < innerHeight ? ESCALA_FOCO * .72 : ESCALA_FOCO, k) * (1 - away);
    rig.scale.setScalar(alto / (realListo ? real.altura : boceto.altura)); rig.rotation.y = yaw;
    peana.update(Math.max(k, away), T); holder.visible = away < .99;
    renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = ac;
  }
  function entraMundo() {
    fase = 'mundo'; mundoS.add(real.grupo); real.grupo.position.set(0, 0, 0);
    oYaw = .6 + yaw % (Math.PI * 2); oPitch = 0; zoom = 1; ponFase(); elegir(sel);
    objetivo(); camP.copy(desP); camL.copy(desL); sombra = true; noche = -1;
    setTimeout(() => fundido.classList.remove('on'), 60);
  }
  function objetivo() {
    if (fase === 'cuarto' && cuarto && abierta >= 0) { const c = CUARTOS[cuarto], y = plantaY(abierta);
      desP.set(c.p[0], y + c.p[1], c.p[2]); desL.set(c.l[0], y + c.l[1], c.l[2]); return; }
    const enPlanta = abierta >= 0 && fase !== 'mundo';
    const ty = enPlanta ? plantaY(abierta) + 1 : TG.alto * .45, d = (enPlanta ? 26 : 125) * zoom * (innerWidth < innerHeight ? 1.3 : 1), p = THREE.MathUtils.clamp((enPlanta ? .95 : .2) + oPitch, .05, 1.35);
    desL.set(0, ty, 0); desP.set(Math.sin(oYaw) * Math.cos(p) * d, ty + Math.sin(p) * d, Math.cos(oYaw) * Math.cos(p) * d);
    if (innerWidth < innerHeight) { v.set(0, -d * (enPlanta ? .2 : .14), 0); desL.add(v); desP.add(v); }   // upright: the card is below, so the tower and the floor sit higher
    else if (innerWidth > innerHeight * 1.1) { const s = d * .13; v.set(Math.cos(oYaw), 0, -Math.sin(oYaw)).multiplyScalar(s); desL.add(v); desP.add(v); }   // the card is on the right: the tower sits in the space left of it
  }
  function renderMundo(dt) {
    // the open floor: the part above rises; to switch floors, close first
    if (quiero !== abierta && (lift < .02 || abierta < 0)) { abierta = quiero; lift = 0; sombra = true; }
    const liftT = quiero === abierta && abierta >= 0 ? 1 : 0, l0 = lift;
    lift += (liftT - lift) * (1 - Math.exp(-dt * (reduce ? 12 : 3.2))); if (Math.abs(liftT - lift) < .001) lift = liftT;
    if (lift !== l0 || sombra) { const e = lift * lift * (3 - 2 * lift);
      real.abrir(abierta, e * LEVANTA); piso.grupo.visible = abierta >= 0; if (abierta >= 0) piso.grupo.position.y = plantaY(abierta); sombra = true; }

    // the light: golden hour → night
    if (Math.abs(nocheT - noche) > .0005) { noche = noche < 0 ? nocheT : noche + (nocheT - noche) * (1 - Math.exp(-dt * 4)); enc = mundo.luz(noche); sombra = true;
      const r = THREE.MathUtils.lerp(1, .2, THREE.MathUtils.smoothstep(noche, 0, .85)); mats.forEach((b, m) => { m.envMapIntensity = b * r; }); piso.noche(enc); }
    real.luces(enc, fase === 'mundo' ? (hover >= 0 ? hover : sel) : -9);
    if (!reduce) mundo.mover(T);

    // the camera: orbit (a slow turn on its own when you leave it), or into a room
    if (fase === 'mundo' && !reduce && T - ultimoGesto > 3) oYaw += .035 * dt;
    objetivo();
    const kk = 1 - Math.exp(-dt * (reduce ? 10 : 2.6)); camP.lerp(desP, kk); camL.lerp(desL, kk);
    const cerca = camP.distanceTo(camL) < 25;
    icam.near = cerca ? .05 : .5; icam.far = cerca ? 1500 : 4000;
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
    if (fase === 'mundo') { const i = hover >= 0 ? hover : sel; tagPlanta.textContent = `Planta ${i + 1}`;
      v.set(Math.sin(oYaw), 0, Math.cos(oYaw)); const ex = v.x * TG.W / 2, ez = v.z * TG.D / 2; en(ex, plantaMedio(i), ez, tagPlanta); }
    else tagPlanta.hidden = true;
    const ver = fase === 'planta' && lift > .9 && camP.distanceTo(desP) < 4;
    tagsCuarto.forEach(([k, t]) => { if (!ver) { t.hidden = true; return; } const c = CUARTOS[k]; en(c.c[0], plantaY(abierta) + 2.4, c.c[1], t); });
  }
  const drag = (dx, dy) => {
    ultimoGesto = T;
    if (fase === 'cuarto') { vy -= dx * .004; vp = THREE.MathUtils.clamp(vp - dy * .003, -.5, .5); }   // a full turn: the photo is 360°
    else if (fase === 'mundo' || fase === 'planta') { oYaw -= dx * .006; oPitch = THREE.MathUtils.clamp(oPitch + dy * .003, -.6, .5); }
    else if (fase === 'fuera') { yaw += dx * .008; yawV = 0; }
  };
  const setAway = on => { awayT = on ? 1 : 0; };
  return { scene, root, render, pick, click, focus, drag, setAway, atras, get focused() { return focused; }, get dentro() { return dentroDeMundo(); } };
}
