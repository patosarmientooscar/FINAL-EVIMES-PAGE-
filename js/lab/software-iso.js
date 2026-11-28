/* ==========================================================================
   lab/software-iso.js — zona 03, pantalla 1: la plataforma isométrica (desde
   antes-software). Misma interfaz que las piezas de la mesa de la zona 02
   (ondas3d.js): { scene, render, pick, focus, drag, setAway, hover, focused }.
   · En el monitor: la torre en miniatura girando despacio (la misma torre,
     dibujada con una cámara isométrica en una textura de 640 × 356, a 30 fps).
   · En foco: sale de la pantalla y flota en grande. Cuatro capas separadas
     (INTERFAZ, CÓDIGO, DATOS, SEGURIDAD) en blanco, gris y naranja, con su nombre
     (punto + línea + etiqueta, como las piezas del coche). Arrastrar la gira.
   · La card: "Seguridad" y "Creación de apps". Cada demo aparta la torre:
       Seguridad: rejilla alrededor, una línea de escaneo naranja de arriba abajo,
         partículas grises que rebotan con un destello; y en la card, una palabra
         cifrada en vivo con Web Crypto (AES-GCM, clave creada en el momento, en
         base64, letra a letra). No se envía ni se guarda nada.
       Creación de apps: el código de una app de reservas se escribe solo a la
         izquierda y, a la derecha, el móvil monta la app pieza a pieza (botón,
         horas, color de la marca); al terminar vuelve a empezar despacio.
   · Movimiento reducido: sin giro ni partículas; las demos funcionan igual.
   ========================================================================== */
import { pantalla, muelle, centro, cabe, nombres, NARANJA, reduce, vertical, FUENTE, MONO, listas, tokens } from './software-pantalla.js';
import { RESERVAS, PASOS } from './software-ejemplos.js';

export function createSoftIso({ THREE, renderer, RoomEnvironment, RoundedBoxGeometry, at, ancho, alto, rotY, cerca }) {
  const scene = new THREE.Scene(), sceneP = new THREE.Scene();
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); }
  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a2b2f, .9));
  const key = new THREE.DirectionalLight(0xfff4ea, 2.2); key.position.set(2, 4, 3); scene.add(key);
  const rimL = new THREE.DirectionalLight(0xffe2cc, .8); rimL.position.set(-3, 1.5, -2); scene.add(rimL);

  const holder = new THREE.Group(); scene.add(holder);          // de cara a la cámara
  const rig = new THREE.Group(); holder.add(rig);                // la torre inclinada (vista isométrica)
  const torre = new THREE.Group(); rig.add(torre);               // gira
  const demo = new THREE.Group(); holder.add(demo);              // las demos, sin inclinar

  /* ---------- materiales ---------- */
  const M = {
    blanco: new THREE.MeshStandardMaterial({ color: 0xf4f2ee, roughness: .55, metalness: 0 }),
    gris: new THREE.MeshStandardMaterial({ color: 0xc8c8cb, roughness: .5, metalness: .05 }),
    grafito: new THREE.MeshStandardMaterial({ color: 0x34373d, roughness: .6, metalness: .1 }),
    oscuro: new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: .4, metalness: .1 }),
    naranja: new THREE.MeshStandardMaterial({ color: NARANJA, roughness: .45, emissive: NARANJA, emissiveIntensity: .25 }),
    borde: new THREE.LineBasicMaterial({ color: 0x1c1e22, transparent: true, opacity: .28 }),
    bordeClaro: new THREE.LineBasicMaterial({ color: 0xe8e6e1, transparent: true, opacity: .35 }),
  };
  const sombraTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.filter = 'blur(14px)'; g.fillStyle = 'rgba(0,0,0,.85)'; g.fillRect(26, 26, 76, 76); return new THREE.CanvasTexture(c); })();

  const LADO = 1, H = .045, Y = [1.08, .72, .36, 0];   // INTERFAZ, CÓDIGO, DATOS, SEGURIDAD (de arriba abajo)
  function losa(y, mat, lineas = M.borde) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(LADO, H, LADO, 2, .012), mat); m.position.y = y; torre.add(m);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(LADO, H, LADO)), lineas); e.position.y = y; torre.add(e);
    return m;
  }
  function sombra(y) {   // la sombra suave de la capa de encima, sobre esta
    const s = new THREE.Mesh(new THREE.PlaneGeometry(LADO * 1.15, LADO * 1.15), new THREE.MeshBasicMaterial({ map: sombraTex, transparent: true, opacity: .32, depthWrite: false }));
    s.rotation.x = -Math.PI / 2; s.position.y = y + H / 2 + .002; torre.add(s);
  }
  const caja = (w, h, d, mat, x, y, z, padre = torre) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * .3), mat); m.position.set(x, y, z); padre.add(m); return m; };
  const top = y => y + H / 2;

  // 1 · INTERFAZ: una pantalla de app tumbada, con tarjetas y botones
  losa(Y[0], M.blanco);
  caja(.7, .02, .5, M.oscuro, 0, top(Y[0]) + .01, 0);
  caja(.6, .008, .07, M.blanco, 0, top(Y[0]) + .024, -.18);
  const tarjetas = [[-.15, -.03], [.15, -.03], [-.15, .14], [.15, .14]].map(([x, z], i) => caja(.26, .012, .13, i === 3 ? M.gris : M.blanco, x, top(Y[0]) + .026, z));
  const botonUI = caja(.2, .016, .055, M.naranja, .17, top(Y[0]) + .028, -.18);

  // 2 · CÓDIGO: líneas que se escriben solas (barras que crecen, en blanco, gris y naranja)
  losa(Y[1], M.gris); sombra(Y[1]);
  caja(.7, .016, .5, M.oscuro, 0, top(Y[1]) + .008, 0);
  const NB = 22, barras = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .008, .022), new THREE.MeshBasicMaterial({ toneMapped: false }), NB);
  const barraDef = []; { let fila = 0, x = 0; const azar = mulberry(7);
    for (let i = 0; i < NB; i++) { const w = .06 + azar() * .16; if (x + w > .6 || (i && azar() < .25)) { fila++; x = fila % 3 ? .06 : 0; } if (fila > 8) fila = 8;
      barraDef.push({ x: -.3 + x, z: -.2 + fila * .05, w, c: azar() < .22 ? NARANJA : azar() < .5 ? 0xf1efea : 0x8a8f98 }); x += w + .025; } }
  barraDef.forEach((b, i) => barras.setColorAt(i, new THREE.Color(b.c)));
  barras.position.y = top(Y[1]) + .02; torre.add(barras);

  // 3 · DATOS: tres cilindros de base de datos y una tabla con filas que se encienden
  losa(Y[2], M.blanco); sombra(Y[2]);
  [[-.28, -.18], [-.28, .1], [-.05, -.18]].forEach(([x, z]) => { for (let k = 0; k < 3; k++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .045, 32), k === 1 ? M.gris : M.blanco); d.position.set(x, top(Y[2]) + .028 + k * .052, z); torre.add(d);
    const r = new THREE.Mesh(new THREE.TorusGeometry(.075, .003, 6, 40), M.naranja); r.rotation.x = Math.PI / 2; r.position.set(x, top(Y[2]) + .052 + k * .052, z); torre.add(r); } });
  const filas = []; for (let k = 0; k < 6; k++) { const m = new THREE.MeshStandardMaterial({ color: 0xdedcd7, roughness: .5, emissive: NARANJA, emissiveIntensity: 0 });
    filas.push(caja(.34, .012, .045, m, .2, top(Y[2]) + .008, -.2 + k * .07)); }

  // 4 · SEGURIDAD: una rejilla que protege todo lo de encima
  losa(Y[3], M.grafito, M.bordeClaro); sombra(Y[3]);
  { const pts = [], n = 8, s = LADO * .46; for (let i = 0; i <= n; i++) { const t = -s + 2 * s * i / n; pts.push(-s, 0, t, s, 0, t, t, 0, -s, t, 0, s); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const rej = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: NARANJA, transparent: true, opacity: .55, toneMapped: false })); rej.position.y = top(Y[3]) + .003; torre.add(rej); }
  for (const [x, z, w, d] of [[0, .49, 1, .018], [0, -.49, 1, .018], [.49, 0, .018, 1], [-.49, 0, .018, 1]]) caja(w, .05, d, M.grafito, x, top(Y[3]) + .025, z);
  torre.position.y = -.56;   // el centro de la torre en el origen

  /* ---------- los nombres de las capas (anclas fijas a la derecha, no giran) ---------- */
  const anclas = ['INTERFAZ', 'CÓDIGO', 'DATOS', 'SEGURIDAD'].map((label, i) => { const o = new THREE.Object3D(); o.position.set(.62, Y[i] - .56, 0); rig.add(o); return { label, obj: o, lado: 1 }; });
  const etiquetas = nombres(THREE, anclas);

  /* ---------- Seguridad: la rejilla alrededor, el escaneo y las partículas ---------- */
  const seg = new THREE.Group(); torre.add(seg); seg.visible = false;
  const CAJA = { x: .68, z: .68, y0: -.12, y1: 1.32 };
  { const pts = [], add = (a, b) => pts.push(...a, ...b);
    for (const y of [CAJA.y0, CAJA.y1]) { add([-CAJA.x, y, -CAJA.z], [CAJA.x, y, -CAJA.z]); add([CAJA.x, y, -CAJA.z], [CAJA.x, y, CAJA.z]); add([CAJA.x, y, CAJA.z], [-CAJA.x, y, CAJA.z]); add([-CAJA.x, y, CAJA.z], [-CAJA.x, y, -CAJA.z]); }
    for (let i = 0; i <= 6; i++) { const t = -CAJA.x + 2 * CAJA.x * i / 6;
      for (const [a, b] of [[[t, 0, -CAJA.z], [t, 0, CAJA.z]]]) { add([a[0], CAJA.y0, -CAJA.z], [a[0], CAJA.y1, -CAJA.z]); add([a[0], CAJA.y0, CAJA.z], [a[0], CAJA.y1, CAJA.z]); add([-CAJA.x, CAJA.y0, t], [-CAJA.x, CAJA.y1, t]); add([CAJA.x, CAJA.y0, t], [CAJA.x, CAJA.y1, t]); void b; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    seg.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xd9d6cf, transparent: true, opacity: .32 }))); }
  const escaneo = new THREE.Group(); seg.add(escaneo);
  { const s = .7; escaneo.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-s, 0, -s), new THREE.Vector3(s, 0, -s), new THREE.Vector3(s, 0, s), new THREE.Vector3(-s, 0, s)]), new THREE.LineBasicMaterial({ color: NARANJA, toneMapped: false })));
    const p = new THREE.Mesh(new THREE.PlaneGeometry(s * 2, s * 2), new THREE.MeshBasicMaterial({ color: NARANJA, transparent: true, opacity: .1, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); p.rotation.x = -Math.PI / 2; escaneo.add(p); }
  const NP = 34, parts = new THREE.InstancedMesh(new THREE.SphereGeometry(.018, 10, 8), new THREE.MeshStandardMaterial({ color: 0x9a9da4, roughness: .4 }), NP); seg.add(parts);
  const azarP = mulberry(11), P = [];
  function nace(p) { const a = azarP() * Math.PI * 2, b = (azarP() - .3) * 1.1, r = 2 + azarP() * .6;
    p.pos.set(Math.cos(a) * Math.cos(b) * r, .55 + Math.sin(b) * r * .6, Math.sin(a) * Math.cos(b) * r);
    p.vel.set(-p.pos.x, .55 - p.pos.y, -p.pos.z).normalize().multiplyScalar(.45 + azarP() * .4); p.dentro = false; }
  for (let i = 0; i < NP; i++) { const p = { pos: new THREE.Vector3(), vel: new THREE.Vector3() }; nace(p); p.pos.multiplyScalar(.5 + azarP()); P.push(p); }
  const brilloTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,190,140,1)'); r.addColorStop(.35, 'rgba(255,122,34,.7)'); r.addColorStop(1, 'rgba(255,122,34,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const destellos = Array.from({ length: 10 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilloTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.visible = false; seg.add(s); return { s, t: 1 }; });
  let dIdx = 0;
  const destello = p => { const d = destellos[dIdx++ % destellos.length]; d.s.position.copy(p); d.t = 0; d.s.visible = true; };

  /* ---------- Creación de apps: el código que se escribe y el móvil que se monta ---------- */
  const apps = new THREE.Group(); demo.add(apps); apps.visible = false;
  const codC = document.createElement('canvas'); codC.width = 1024; codC.height = 760; const codG = codC.getContext('2d');
  const codT = new THREE.CanvasTexture(codC); codT.colorSpace = THREE.SRGBColorSpace; codT.anisotropy = 8;
  // el código entero se pinta UNA vez; lo que aún no se ha escrito lo tapa el shader (fondo del editor), así no se
  // vuelve a subir la textura con cada letra (subirla 10 veces por segundo dejaba la demo a 17 fps)
  const COD = { x0: 48, y0: 74, lh: 39, cw: 15 }, revela = { uFila: { value: -1 }, uCol: { value: 0 } };
  const codM = new THREE.MeshBasicMaterial({ map: codT, toneMapped: false, transparent: true });
  codM.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, revela);
    sh.fragmentShader = 'uniform float uFila, uCol;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float px = vMapUv.x * 1024.0, py = (1.0 - vMapUv.y) * 760.0, li = floor((py - ${(COD.y0 - 30).toFixed(1)}) / ${COD.lh.toFixed(1)});
        if (px > ${(COD.x0 - 4).toFixed(1)} && py > ${(COD.y0 - 30).toFixed(1)} && py < 744.0 && (li > uFila || (li == uFila && px > uCol))) diffuseColor.rgb = vec3(.0060, .0065, .0080); }`);
  };
  const panelCod = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.08 * 760 / 1024), codM);
  panelCod.position.set(-.42, 0, 0); apps.add(panelCod);
  const cursor = new THREE.Mesh(new THREE.PlaneGeometry(1.08 * 3 / 1024, 1.08 * 28 / 1024), new THREE.MeshBasicMaterial({ color: NARANJA, toneMapped: false, transparent: true }));
  cursor.position.z = .001; panelCod.add(cursor);
  const movil = new THREE.Group(); movil.position.set(.62, 0, 0); movil.rotation.y = -.32; apps.add(movil);
  caja(.44, .88, .045, M.oscuro, 0, 0, 0, movil);
  const lienzo = (w, h, dibuja) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); dibuja(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const pieza = (w, h, tex, x, y, z = .026) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })); m.position.set(x, y, z); movil.add(m); return m; };
  const redondo = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  let movilListo = false; const P_MOVIL = {};
  function montarMovil() {   // tras las fuentes: los textos del móvil con la letra de la web
    if (movilListo) return; movilListo = true;
    P_MOVIL.fondo = pieza(.4, .84, lienzo(400, 840, (g, w, h) => { g.fillStyle = '#f7f5f1'; redondo(g, 0, 0, w, h, 34); g.fill();
      g.fillStyle = '#16130f'; g.font = `800 40px ${FUENTE}`; g.fillText('Reserva', 34, 132); g.fillStyle = '#8a847b'; g.font = `500 22px ${FUENTE}`; g.fillText('Elige una hora', 34, 172); }), 0, 0, .024);
    const boton = c => lienzo(320, 72, (g, w, h) => { g.fillStyle = c; redondo(g, 0, 0, w, h, 36); g.fill(); g.fillStyle = '#fff'; g.font = `700 28px ${FUENTE}`; g.textAlign = 'center'; g.fillText('Reservar', w / 2, 47); });
    P_MOVIL.texGris = boton('#16130f'); P_MOVIL.texNaranja = boton('#ff7a22');
    P_MOVIL.boton = pieza(.32, .072, P_MOVIL.texGris, 0, -.31);
    P_MOVIL.horas = ['10:00', '11:30', '13:00', '17:30'].map((hh, i) => pieza(.32, .068, lienzo(320, 68, (g, w, h) => { g.fillStyle = '#fff'; redondo(g, 0, 0, w, h, 16); g.fill();
      g.strokeStyle = 'rgba(22,19,15,.1)'; g.lineWidth = 2; redondo(g, 1, 1, w - 2, h - 2, 16); g.stroke(); g.fillStyle = '#16130f'; g.font = `600 26px ${FUENTE}`; g.fillText(hh, 24, 44);
      g.fillStyle = 'rgba(22,19,15,.18)'; g.beginPath(); g.arc(w - 34, h / 2, 9, 0, Math.PI * 2); g.fill(); }), 0, .17 - i * .082));
    P_MOVIL.marca = pieza(.4, .1, lienzo(400, 100, (g, w, h) => { g.fillStyle = '#ff7a22'; g.fillRect(0, 0, w, h); }), 0, .37, .025);
    [P_MOVIL.boton, ...P_MOVIL.horas, P_MOVIL.marca].forEach(m => { m.material.opacity = 0; m.visible = false; });
  }
  listas.then(montarMovil);

  // el código, pintado una vez (tras las fuentes); la letra es monoespaciada: cada carácter mide cw
  function pintarCodigo() {
    const g = codG, W = codC.width, Hh = codC.height;
    g.clearRect(0, 0, W, Hh); g.fillStyle = '#121317'; redondo(g, 0, 0, W, Hh, 28); g.fill();
    g.strokeStyle = 'rgba(241,239,234,.08)'; g.lineWidth = 2; redondo(g, 1, 1, W - 2, Hh - 2, 28); g.stroke();
    g.font = `500 25px ${MONO}`; g.textBaseline = 'alphabetic'; COD.cw = g.measureText('M').width;
    RESERVAS.forEach((linea, i) => { const y = COD.y0 + i * COD.lh; let x = COD.x0;
      g.fillStyle = '#4a4e56'; g.fillText(String(i + 1).padStart(2, ' '), 14, y);
      for (const [t, c] of tokens(linea)) { g.fillStyle = c; g.fillText(t, x, y); x += t.length * COD.cw; } });
    codT.needsUpdate = true;
  }
  pintarCodigo(); listas.then(pintarCodigo);
  // n letras escritas → la línea y la columna que se ven, y el cursor detrás
  let escritos = -1;
  function dibujarCodigo(n) {
    if (n === escritos) return; escritos = n;
    let i = 0; while (i < RESERVAS.length - 1 && n >= FIN_LINEA[i]) i++;
    const col = Math.min(RESERVAS[i].length, n - (i ? FIN_LINEA[i - 1] : 0)), x = COD.x0 + col * COD.cw;
    revela.uFila.value = n >= TOTAL ? 99 : i; revela.uCol.value = x;
    const k = 1.08 / 1024;
    cursor.visible = n < TOTAL; cursor.position.set((x + 4 - 512) * k, (380 - (COD.y0 + i * COD.lh - 8)) * k, .001);
  }
  const TOTAL = RESERVAS.reduce((n, l) => n + l.length + 1, 0);
  const FIN_LINEA = []; { let n = 0; RESERVAS.forEach(l => { n += l.length + 1; FIN_LINEA.push(n); }); }
  let tApps = 0, montadas = { boton: 0, horas: 0, marca: 0 };
  function resetApps() { tApps = 0; escritos = -1; for (const k in montadas) montadas[k] = 0; }

  /* ---------- la vista previa del monitor: la torre en miniatura, en isométrica ---------- */
  const rt = new THREE.WebGLRenderTarget(640, 356, { samples: 4 });
  const camP = new THREE.OrthographicCamera(-.74 * 1.8, .74 * 1.8, .74, -.74, .1, 20);
  camP.position.set(2.4, 2.1, 2.4); camP.lookAt(0, .02, 0);
  const fondoP = new THREE.Color(0x0e0f12);
  const pant = pantalla(THREE, { at, ancho, alto, rotY, mapa: rt.texture }); sceneP.add(pant.g);

  /* ---------- la card ---------- */
  const panel = document.createElement('section');
  panel.className = 'movs movs--soft'; panel.setAttribute('aria-label', 'Plataforma a medida'); panel.hidden = true;
  panel.innerHTML = `<header><div><b>Plataforma a medida</b><span>Las cuatro capas de una app: interfaz, código, datos y seguridad. Arrástrala para girarla.</span></div>
    <button class="movs__x" type="button" aria-label="Volver a dejarla en la pantalla">×</button></header>
    <ol><li><button type="button" data-d="seguridad" aria-pressed="false"><span>01</span>Seguridad</button></li>
    <li><button type="button" data-d="apps" aria-pressed="false"><span>02</span>Creación de apps</button></li></ol>
    <div class="soft-cifra" hidden>
      <label for="soft-palabra">Escribe una palabra</label>
      <input id="soft-palabra" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="32" enterkeyhint="done">
      <output class="soft-cifra__out" for="soft-palabra" aria-hidden="true"></output>
      <span class="sr-only" role="status" aria-live="polite"></span>
      <small>Se cifra en tu navegador. No se envía nada.</small>
    </div>
    <p class="soft-apps" hidden>El código de una app de reservas se escribe solo y el móvil la monta pieza a pieza.</p>
    <button class="movs__auto movs__go soft-volver" type="button" hidden><i aria-hidden="true"></i>Volver a la torre</button>`;
  document.body.appendChild(panel);
  const bDemo = [...panel.querySelectorAll('[data-d]')], cifra = panel.querySelector('.soft-cifra'), appsTxt = panel.querySelector('.soft-apps'), volver = panel.querySelector('.soft-volver');
  const input = panel.querySelector('input'), salida = panel.querySelector('output'), estado = panel.querySelector('[role="status"]');
  let modo = 'torre';
  function poner(m) {
    modo = m;
    bDemo.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.d === m)));
    cifra.hidden = m !== 'seguridad'; appsTxt.hidden = m !== 'apps'; volver.hidden = m === 'torre';
    if (m === 'apps') resetApps();
  }
  bDemo.forEach(b => b.onclick = () => poner(b.dataset.d === modo ? 'torre' : b.dataset.d));
  volver.onclick = () => { poner('torre'); bDemo[0].focus(); };
  panel.querySelector('.movs__x').onclick = () => focus(false);
  for (const ev of ['wheel', 'keydown', 'pointerdown']) panel.addEventListener(ev, e => e.stopPropagation());

  /* ---------- el cifrado: AES-GCM con una clave que solo existe en esta pestaña ---------- */
  const sutil = window.crypto && crypto.subtle;
  let clave = null, objetivo = '', mostrado = '', turno = 0;
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  async function cifrar() {
    const yo = ++turno, palabra = input.value;
    if (!palabra) { objetivo = ''; estado.textContent = ''; return; }
    if (!sutil) { objetivo = ''; salida.textContent = 'Este navegador no permite cifrar aquí.'; return; }
    clave = clave || await sutil.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const c = new Uint8Array(await sutil.encrypt({ name: 'AES-GCM', iv }, clave, new TextEncoder().encode(palabra)));
    if (yo !== turno) return;
    const todo = new Uint8Array(iv.length + c.length); todo.set(iv); todo.set(c, iv.length);
    objetivo = btoa(String.fromCharCode(...todo)); estado.textContent = 'Cifrado: ' + objetivo;
  }
  input.addEventListener('input', cifrar);
  let tLetra = 0;
  function animarCifra(dt) {   // letra a letra: las que faltan van pasando por letras al azar hasta fijarse
    if (cifra.hidden) return;
    if (!objetivo) { if (mostrado) { mostrado = ''; salida.textContent = ''; } return; }
    tLetra += dt; if (tLetra < (reduce ? 0 : .028)) return; tLetra = 0;
    let fijas = 0; while (fijas < mostrado.length && fijas < objetivo.length && mostrado[fijas] === objetivo[fijas]) fijas++;
    if (fijas === objetivo.length && mostrado.length === objetivo.length) return;
    const n = reduce ? objetivo.length : Math.min(objetivo.length, fijas + 1);
    let s = objetivo.slice(0, n); for (let i = n; i < Math.min(objetivo.length, n + 6); i++) s += B64[(Math.random() * 64) | 0];
    mostrado = s; salida.textContent = s;
  }

  /* ---------- foco, selección y arrastre ---------- */
  let focused = false, away = 0, awayT = 0, T = 0, yaw = .785, yawV = .12, user = 0, ver = 0;
  const sp = muelle(), dondeC = centro(THREE), C = new THREE.Vector3(), A = new THREE.Vector3(), Q = new THREE.Quaternion();
  addEventListener('keydown', e => { if (focused && e.key === 'Escape') { e.stopImmediatePropagation(); focus(false); } }, true);
  function focus(on) {
    if (on === focused) return; focused = on;
    if (on) { panel.hidden = false; requestAnimationFrame(() => panel.classList.add('is-on')); }
    else { panel.classList.remove('is-on'); setTimeout(() => { if (!focused) panel.hidden = true; }, 450); poner('torre'); input.value = ''; objetivo = ''; mostrado = ''; salida.textContent = ''; estado.textContent = ''; }
  }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const golpe = new THREE.Mesh(new THREE.SphereGeometry(1.25, 12, 8), new THREE.MeshBasicMaterial({ visible: false })); holder.add(golpe);
  function pick(e, cam) {
    ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam);
    if (focused) return ray.intersectObject(golpe, false).length > 0;
    return pant.g.visible && ray.intersectObject(pant.plano, false).length > 0;
  }

  /* ---------- cada fotograma ---------- */
  const mtx = new THREE.Matrix4(), v3 = new THREE.Vector3(), q0 = new THREE.Quaternion(), s3 = new THREE.Vector3();
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let cuadro = 0, sep = 0, sepApps = 0;
  function animar(dt) {
    T += dt;
    if (!reduce) { yaw += yawV * dt; yawV += ((focused ? .07 : .22) - yawV) * (1 - Math.exp(-dt * .8)); }
    torre.rotation.y = yaw + user;
    // interfaz: las tarjetas suben y bajan un pelo, una tras otra; el botón respira
    tarjetas.forEach((t, i) => { t.position.y = top(Y[0]) + .026 + (reduce ? 0 : Math.max(0, Math.sin(T * 1.6 - i * .8)) * .012); });
    botonUI.material.emissiveIntensity = .25 + (reduce ? 0 : .25 * (.5 + .5 * Math.sin(T * 2.4)));
    // código: cada barra crece a su turno, y vuelta a empezar
    const ciclo = reduce ? 1e9 : (T % 5.5) / 4.2;
    barraDef.forEach((b, i) => { const k = reduce ? 1 : sm(i / NB, (i + 1.6) / NB, ciclo); s3.set(Math.max(.0001, b.w * k), 1, 1); v3.set(b.x + b.w * k / 2, 0, b.z); mtx.compose(v3, q0, s3); barras.setMatrixAt(i, mtx); });
    barras.instanceMatrix.needsUpdate = true;
    // datos: se enciende una fila cada vez
    const fila = reduce ? 2 : Math.floor(T * 1.8) % filas.length;
    filas.forEach((f, i) => { const o = i === fila ? .9 : 0; f.material.emissiveIntensity += (o - f.material.emissiveIntensity) * (1 - Math.exp(-dt * 9)); });
  }
  function animarSeg(dt) {
    // la línea de escaneo: de arriba abajo cada 3,5 s
    const c = reduce ? .5 : (T % 3.5) / 1.8;
    escaneo.visible = c <= 1; escaneo.position.y = THREE.MathUtils.lerp(CAJA.y1 - .02, CAJA.y0 + .02, Math.min(1, c));
    parts.visible = !reduce;
    if (!reduce) for (let i = 0; i < NP; i++) {
      const p = P[i]; v3.copy(p.pos).addScaledVector(p.vel, dt);
      const dentro = Math.abs(v3.x) < CAJA.x && Math.abs(v3.z) < CAJA.z && v3.y > CAJA.y0 && v3.y < CAJA.y1;
      if (dentro) {   // choca con la rejilla: rebota por la cara más cercana y destella
        const dx = CAJA.x - Math.abs(p.pos.x), dz = CAJA.z - Math.abs(p.pos.z), dy0 = p.pos.y - CAJA.y0, dy1 = CAJA.y1 - p.pos.y;
        const m = Math.min(Math.abs(dx), Math.abs(dz), Math.abs(dy0), Math.abs(dy1));
        if (m === Math.abs(dx)) p.vel.x *= -1; else if (m === Math.abs(dz)) p.vel.z *= -1; else p.vel.y *= -1;
        destello(p.pos);
      } else p.pos.copy(v3);
      if (p.pos.length() > 2.8) nace(p);
      mtx.makeTranslation(p.pos.x, p.pos.y, p.pos.z); parts.setMatrixAt(i, mtx);
    }
    parts.instanceMatrix.needsUpdate = true;
    for (const d of destellos) { if (!d.s.visible) continue; d.t += dt / .45; d.s.material.opacity = Math.max(0, 1 - d.t) * .9; d.s.scale.setScalar(.06 + d.t * .16); if (d.t >= 1) d.s.visible = false; }
  }
  function animarApps(dt) {
    if (!movilListo) return;
    tApps += dt;
    const cps = 30, n = Math.min(TOTAL, Math.floor(Math.max(0, tApps - .4) * cps));
    dibujarCodigo(n);
    for (const { linea, pieza: k } of PASOS) if (n >= FIN_LINEA[linea]) montadas[k] = Math.min(1, montadas[k] + dt / .6);
    const fin = TOTAL / cps + .4 + 3.2;
    const sale = tApps > fin ? Math.min(1, (tApps - fin) / .8) : 0;           // al terminar, se deshace despacio y vuelve a empezar
    if (tApps > fin + 1.6) resetApps();
    const ease = t => 1 - Math.pow(1 - t, 3);
    const pon = (m, k) => { const e = ease(k) * (1 - sale); m.visible = e > .002; m.material.opacity = e; m.position.z = .026 + (reduce ? 0 : (1 - e) * .12); };
    pon(P_MOVIL.boton, montadas.boton); P_MOVIL.horas.forEach((m, i) => pon(m, Math.min(1, Math.max(0, montadas.horas * 1.6 - i * .2)))); pon(P_MOVIL.marca, montadas.marca);
    P_MOVIL.boton.material.map = montadas.marca > .5 ? P_MOVIL.texNaranja : P_MOVIL.texGris;
    panelCod.material.opacity = 1 - sale * .6; cursor.material.opacity = panelCod.material.opacity;
    movil.rotation.y = -.32 + (reduce ? 0 : Math.sin(T * .5) * .05);
  }

  const ac = renderer.autoClear;
  function render(cam, dt) {
    const k = sp.paso(focused, dt);
    away += (awayT - away) * (1 - Math.exp(-dt * 6));
    const activo = k > .002 || cam.position.distanceTo(cerca) < 2.6;
    if (!activo) { etiquetas.update(cam, dt, false); return; }
    animar(dt);
    pant.update(dt, k, away);
    renderer.autoClear = false;
    // la miniatura del monitor, a 30 fps, solo mientras se ve
    if (pant.g.visible && (cuadro++ & 1) === 0) {
      seg.visible = false; apps.visible = false; holder.position.set(0, 0, 0); holder.quaternion.identity(); holder.scale.setScalar(1);
      rig.rotation.set(0, 0, 0); rig.position.set(0, 0, 0); rig.scale.setScalar(1);
      const fondo = scene.background; scene.background = fondoP; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camP); renderer.setRenderTarget(null); scene.background = fondo;
    }
    renderer.render(sceneP, cam);
    // la sección: sale de la pantalla y flota en grande delante de la cámara
    const ver = k > .01 && away < .99;
    if (ver) {
      dondeC(cam, C); pant.g.getWorldPosition(A);
      const D = cam.position.distanceTo(C), vert = vertical(),
        escala = cabe(THREE, cam, D, THREE.MathUtils.lerp(vert ? 2.85 : 2.4, vert ? 1.55 : 2.9, sepApps), THREE.MathUtils.lerp(vert ? 2.3 : 2.25, vert ? 1.45 : 1.5, sepApps)) * (vert ? 1 - .14 * sep : 1);
      holder.position.lerpVectors(A, C, Math.min(1, Math.max(0, k))); holder.position.y += reduce ? 0 : Math.sin(T * .9) * .006 * k;
      holder.quaternion.copy(cam.quaternion);
      holder.scale.setScalar(THREE.MathUtils.lerp(.1, escala, k) * (1 - away));
      // las demos apartan la torre
      sep += ((modo === 'seguridad' ? 1 : 0) - sep) * (1 - Math.exp(-dt * 4));
      sepApps += ((modo === 'apps' ? 1 : 0) - sepApps) * (1 - Math.exp(-dt * 4));
      const izq = vertical() ? 0 : -.35;
      rig.position.set(izq * sep - (vert ? .05 : 1.28) * sepApps, (vert ? .78 : 0) * sepApps, -.4 * sepApps);
      rig.scale.setScalar(1 - .1 * sep - (vert ? .74 : .64) * sepApps);
      rig.rotation.set(.52, 0, 0);
      seg.visible = sep > .02; seg.scale.setScalar(Math.max(.001, sep));
      apps.visible = sepApps > .02; apps.scale.setScalar(Math.max(.001, sepApps)); apps.position.set(vert ? 0 : .18, 0, 0);
      if (vert) { panelCod.position.set(-.33, -.08, 0); panelCod.scale.setScalar(.8); movil.position.set(.5, -.08, 0); movil.scale.setScalar(.72); }
      else { panelCod.position.set(-.42, 0, 0); panelCod.scale.setScalar(1); movil.position.set(.62, 0, 0); movil.scale.setScalar(1); }
      if (seg.visible) animarSeg(dt);
      if (apps.visible || modo === 'apps') animarApps(dt);
      key.intensity = 2.2; renderer.render(scene, cam);
    }
    renderer.autoClear = ac;
    etiquetas.update(cam, dt, focused && k > .9 && modo === 'torre' && away < .1);
    animarCifra(dt);
  }
  const drag = dx => { user += dx * .008; yawV = 0; };
  const setAway = on => { awayT = on ? 1 : 0; };
  const hover = on => pant.hover(on && !focused);
  return { scene, root: holder, render, pick, focus, drag, setAway, hover, get focused() { return focused; } };
}

// azar con semilla (las barras y las partículas salen siempre igual)
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
