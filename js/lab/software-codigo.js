/* ==========================================================================
   lab/software-codigo.js — zona 03, pantalla 2: el código infinito (desde
   antes-software). Misma interfaz que las piezas de la mesa (ondas3d.js).
   · En el monitor: código que baja sin fin (barras de colores en una textura
     alta que se desplaza: nada se redibuja por fotograma).
   · En foco: un río de código en varias columnas con profundidad, como una
     cascada en 3D. Todas las líneas están en UN lienzo (un atlas de 64 filas
     con resaltado en blanco, grises y naranja) y cada línea es una instancia
     de un solo InstancedMesh que, al salir por abajo, vuelve arriba con otra
     fila del atlas (el anillo que se recicla). Las lejanas, más pequeñas y
     desenfocadas (el mipmap del atlas con sesgo).
   · El ratón inclina el conjunto; la línea bajo el ratón se enciende en naranja;
     arrastrar en vertical acelera o frena el río y vuelve solo a su velocidad.
   · La card: "Código infinito" y "Pausar / Seguir".
   · Movimiento reducido: el río quieto (sigue la luz de la línea bajo el ratón).
   ========================================================================== */
import { pantalla, muelle, centro, cabe, NARANJA, reduce, vertical, MONO, listas, tokens } from './software-pantalla.js';
import { RIO } from './software-ejemplos.js';

export function createSoftCodigo({ THREE, renderer, at, ancho, alto, rotY, cerca }) {
  const scene = new THREE.Scene(), sceneP = new THREE.Scene();

  /* ---------- la miniatura del monitor: barras de código en una textura alta que baja ---------- */
  const mini = document.createElement('canvas'); mini.width = 512; mini.height = 1024;
  { const g = mini.getContext('2d'), azar = mulberry(3); g.fillStyle = '#0e0f12'; g.fillRect(0, 0, 512, 1024);
    for (let y = 14; y < 1024; y += 17) { let x = 26 + (azar() < .4 ? 26 : 0) + (azar() < .2 ? 26 : 0); const n = 2 + Math.floor(azar() * 5);
      for (let i = 0; i < n && x < 470; i++) { const w = 12 + azar() * 52; g.fillStyle = azar() < .2 ? '#ff7a22' : azar() < .55 ? '#e9e6df' : '#6d727b'; g.globalAlpha = .9; g.beginPath(); g.roundRect(x, y, w, 7, 3); g.fill(); x += w + 7; } } }
  const miniT = new THREE.CanvasTexture(mini); miniT.colorSpace = THREE.SRGBColorSpace; miniT.wrapT = THREE.RepeatWrapping; miniT.repeat.set(1, .56); miniT.anisotropy = 8;
  const pant = pantalla(THREE, { at, ancho, alto, rotY, mapa: miniT }); sceneP.add(pant.g);

  /* ---------- el atlas: 64 líneas de código en un lienzo ---------- */
  const FILAS = 64, AW = 2048, AH = 2048, FH = AH / FILAS;
  const atlas = document.createElement('canvas'); atlas.width = AW; atlas.height = AH;
  const atlasT = new THREE.CanvasTexture(atlas); atlasT.colorSpace = THREE.SRGBColorSpace; atlasT.anisotropy = 8; atlasT.generateMipmaps = true; atlasT.minFilter = THREE.LinearMipmapLinearFilter;
  const anchos = new Float32Array(FILAS);
  function pintarAtlas() {
    const g = atlas.getContext('2d'); g.clearRect(0, 0, AW, AH); g.font = `500 22px ${MONO}`; g.textBaseline = 'middle';
    for (let r = 0; r < FILAS; r++) { const linea = RIO[r % RIO.length]; let x = 6; const y = r * FH + FH / 2;
      for (const [t, c] of tokens(linea)) { g.fillStyle = c; g.fillText(t, x, y); x += g.measureText(t).width; }
      anchos[r] = Math.min(1, (x + 8) / AW); }
    atlasT.needsUpdate = true;
  }
  pintarAtlas(); listas.then(pintarAtlas);

  /* ---------- el río: columnas a distintas profundidades ---------- */
  const COLS = [ // x, z (profundidad), escala, velocidad
    [-1.75, -1.2, .7, .8], [-1.08, -.5, .86, 1.05], [-.36, 0, 1, 1], [.4, -.32, .92, 1.12], [1.08, -.85, .8, .9], [1.62, -1.45, .66, .75]];
  const POR = 16, N = COLS.length * POR, ALTO_RIO = 1.8, LINEA_W = 3.2, LINEA_H = LINEA_W * FH / AW;
  const geo = new THREE.PlaneGeometry(1, 1); geo.translate(.5, 0, 0);   // el origen a la izquierda: la línea crece hacia la derecha
  const aFila = new THREE.InstancedBufferAttribute(new Float32Array(N), 1), aLuz = new THREE.InstancedBufferAttribute(new Float32Array(N), 1), aProf = new THREE.InstancedBufferAttribute(new Float32Array(N), 1), aAncho = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
  geo.setAttribute('aFila', aFila); geo.setAttribute('aLuz', aLuz); geo.setAttribute('aProf', aProf); geo.setAttribute('aAncho', aAncho);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { uMap: { value: atlasT }, uFilas: { value: FILAS }, uNar: { value: new THREE.Color(NARANJA) }, uOp: { value: 1 } },
    // la anchura de cada línea va en su matriz (así el ratón la toca justo); aquí solo se recorta su fila del atlas
    vertexShader: `uniform float uFilas; attribute float aFila, aLuz, aProf, aAncho; varying vec2 vUv; varying float vLuz, vProf, vY;
      void main(){ vUv = vec2(uv.x * aAncho, 1.0 - (aFila + 1.0 - uv.y) / uFilas); vLuz = aLuz; vProf = aProf;
        vec4 w = instanceMatrix * vec4(position, 1.0); vY = w.y; gl_Position = projectionMatrix * modelViewMatrix * w; }`,
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uNar; uniform float uOp; varying vec2 vUv; varying float vLuz, vProf, vY;
      void main(){ vec4 c = texture2D(uMap, vUv, vProf * 2.6);
        vec3 col = mix(c.rgb, uNar * (0.55 + 0.45 * c.a), vLuz * 0.85);
        float bordes = smoothstep(${(ALTO_RIO / 2).toFixed(3)}, ${(ALTO_RIO / 2 - .28).toFixed(3)}, abs(vY));
        float a = c.a * bordes * (1.0 - vProf * 0.55) * uOp + vLuz * 0.06 * bordes * uOp;
        gl_FragColor = vec4(col, a);
        #include <colorspace_fragment>
      }`
  });
  const rio = new THREE.InstancedMesh(geo, mat, N); rio.frustumCulled = false;
  const holder = new THREE.Group(); scene.add(holder); const rig = new THREE.Group(); holder.add(rig); rig.add(rio);
  // estado de cada línea: columna, fase (0 arriba → 1 abajo), fila del atlas
  const L = []; for (let c = 0; c < COLS.length; c++) for (let i = 0; i < POR; i++) { const f = i / POR, fila = (c * 9 + i * 5) % FILAS; L.push({ c, f, fila, luz: 0 }); }
  L.forEach((l, i) => { aFila.array[i] = l.fila; aAncho.array[i] = anchos[l.fila]; aProf.array[i] = Math.min(1, -COLS[l.c][1] / 1.4); });
  const mtx = new THREE.Matrix4(), pos = new THREE.Vector3(), sca = new THREE.Vector3(), q0 = new THREE.Quaternion();
  let avance = 0, vel = 1, velT = 1, pausa = false, sobre = -1;

  /* ---------- la card ---------- */
  const panel = document.createElement('section');
  panel.className = 'movs movs--soft'; panel.setAttribute('aria-label', 'Código infinito'); panel.hidden = true;
  panel.innerHTML = `<header><div><b>Código infinito</b><span>Escribimos el software a medida, línea a línea.</span></div>
    <button class="movs__x" type="button" aria-label="Volver a dejarlo en la pantalla">×</button></header>
    <button class="movs__auto movs__go" type="button" aria-pressed="false"><i aria-hidden="true"></i><span>Pausar</span></button>`;
  document.body.appendChild(panel);
  const bPausa = panel.querySelector('.movs__go');
  bPausa.onclick = () => { pausa = !pausa; bPausa.setAttribute('aria-pressed', String(pausa)); bPausa.querySelector('span').textContent = pausa ? 'Seguir' : 'Pausar'; };
  panel.querySelector('.movs__x').onclick = () => focus(false);
  for (const ev of ['wheel', 'keydown', 'pointerdown']) panel.addEventListener(ev, e => e.stopPropagation());

  /* ---------- foco ---------- */
  let focused = false, away = 0, awayT = 0, T = 0;
  const sp = muelle(), dondeC = centro(THREE), C = new THREE.Vector3(), A = new THREE.Vector3();
  const raton = new THREE.Vector2(-9, -9), mira = new THREE.Vector2(), CERO = new THREE.Vector2();
  addEventListener('pointermove', e => raton.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), { passive: true });
  addEventListener('keydown', e => { if (focused && e.key === 'Escape') { e.stopImmediatePropagation(); focus(false); } }, true);
  function focus(on) {
    if (on === focused) return; focused = on;
    if (on) { panel.hidden = false; requestAnimationFrame(() => panel.classList.add('is-on')); }
    else { panel.classList.remove('is-on'); setTimeout(() => { if (!focused) panel.hidden = true; }, 450); if (pausa) bPausa.click(); }
  }
  const ray = new THREE.Raycaster(), golpe = new THREE.Mesh(new THREE.PlaneGeometry(4.2, ALTO_RIO + .2), new THREE.MeshBasicMaterial({ visible: false })); golpe.position.z = -.3; rig.add(golpe);
  function pick(e, cam) {
    ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), cam);
    if (focused) return ray.intersectObject(golpe, false).length > 0;
    return pant.g.visible && ray.intersectObject(pant.plano, false).length > 0;
  }

  /* ---------- cada fotograma ---------- */
  const ac = renderer.autoClear;
  function colocar(dt, cam) {
    if (!pausa && !reduce) avance += dt * .055 * vel;
    vel += (velT - vel) * (1 - Math.exp(-dt * 3)); velT += (1 - velT) * (1 - Math.exp(-dt * 1.2));    // vuelve sola a su velocidad
    // la línea bajo el ratón
    sobre = -1;
    if (focused) { ray.setFromCamera(raton, cam); const h = ray.intersectObject(rio, false)[0]; if (h && h.instanceId !== undefined) sobre = h.instanceId; }
    for (let i = 0; i < N; i++) {
      const l = L[i], [x, z, s, v] = COLS[l.c];
      const f = l.f + avance * v, vuelta = Math.floor(f), fr = f - vuelta;
      const fila = (l.fila + vuelta * 23) % FILAS;                // cada vuelta trae otra línea del atlas
      if (aFila.array[i] !== fila) { aFila.array[i] = fila; aAncho.array[i] = anchos[fila]; aFila.needsUpdate = aAncho.needsUpdate = true; }
      const sang = (l.c * 7 + l.fila) % 4 * .06;                  // la sangría de cada línea
      pos.set(x + sang * s - .25, (ALTO_RIO / 2 - fr * ALTO_RIO) * s, z); sca.set(LINEA_W * s * Math.max(.02, anchos[fila]), LINEA_H * s, 1);
      mtx.compose(pos, q0, sca); rio.setMatrixAt(i, mtx);
      const objetivo = i === sobre ? 1 : 0; l.luz += (objetivo - l.luz) * (1 - Math.exp(-dt * (objetivo ? 18 : 4)));
      if (Math.abs(aLuz.array[i] - l.luz) > .002) { aLuz.array[i] = l.luz; aLuz.needsUpdate = true; }
    }
    rio.instanceMatrix.needsUpdate = true; rio.computeBoundingSphere();
  }
  function render(cam, dt) {
    T += dt;
    const k = sp.paso(focused, dt);
    away += (awayT - away) * (1 - Math.exp(-dt * 6));
    if (!(k > .002 || cam.position.distanceTo(cerca) < 2.6)) return;
    if (!reduce) miniT.offset.y = (miniT.offset.y + dt * .035) % 1;   // la miniatura baja sola
    pant.update(dt, k, away);
    renderer.autoClear = false;
    renderer.render(sceneP, cam);
    if (k > .01 && away < .99) {
      dondeC(cam, C); pant.g.getWorldPosition(A);
      const D = cam.position.distanceTo(C), escala = cabe(THREE, cam, D, vertical() ? 2.3 : 3.3, ALTO_RIO);
      holder.position.lerpVectors(A, C, Math.min(1, Math.max(0, k)));
      holder.quaternion.copy(cam.quaternion);
      holder.scale.setScalar(THREE.MathUtils.lerp(.08, escala, k) * (1 - away) * (vertical() ? .9 : 1));
      mira.lerp(focused ? raton : CERO, 1 - Math.exp(-dt * 3));
      rig.rotation.set(-.08 - mira.y * .1, mira.x * .16 + (vertical() ? 0 : .1), 0);
      mat.uniforms.uOp.value = Math.min(1, Math.max(0, k));
      colocar(dt, cam);
      renderer.render(scene, cam);
    }
    renderer.autoClear = ac;
  }
  const drag = (dx, dy) => { velT = THREE.MathUtils.clamp(velT + dy * .04, -4, 7); };
  const setAway = on => { awayT = on ? 1 : 0; };
  const hover = on => pant.hover(on && !focused);
  return { scene, root: holder, render, pick, focus, drag, setAway, hover, get focused() { return focused; } };
}

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
