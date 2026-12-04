/* ==========================================================================
   lab/lata3d.js — la lata de CÍTRICA (marca inventada, para enseñar una landing de producto).
   La lata, la fruta y las burbujas en 3D, hechas con código (sin modelos ni fotos): la lata gira sola en el centro,
   se inclina hacia el puntero y la fruta flota alrededor. Tres sabores: cambian la etiqueta y los colores.
   La usan laboratorio/citrica.html (la landing a pantalla completa, con el texto en HTML) y la zona 01 del
   Laboratorio (dentro del monitor: js/lab/webs-puestos.js la pinta en una textura).
     const lata = createLata({ THREE, renderer, RoomEnvironment });
     lata.tam(w, h); lata.puntero(nx, ny);  // nx, ny en -1..1
     lata.sabor(i); lata.step(dt); renderer.render(lata.scene, lata.camera);
   ========================================================================== */
export const SABORES = [
  { id: 'mandarina', nombre: 'Mandarina y yuzu', lata: '#ff5a14', tinta: '#fff3e2', fondo: ['#ff7a1a', '#ff3d6e', '#ffd23a'], pulpa: ['#ff9a2e', '#ffb54d'], corteza: '#f26a0a' },
  { id: 'pomelo', nombre: 'Pomelo rosa', lata: '#ff3d6e', tinta: '#fff0f2', fondo: ['#ff4f86', '#8a5cff', '#ffb03a'], pulpa: ['#ff5f7e', '#ff8f9e'], corteza: '#f5a23b' },
  { id: 'lima', nombre: 'Lima y menta', lata: '#2fc46b', tinta: '#f2ffe9', fondo: ['#2fd07a', '#00b3c7', '#e9ff4a'], pulpa: ['#a8e04a', '#d4f27a'], corteza: '#3f9e2e' },
];

export function createLata({ THREE, renderer, RoomEnvironment }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, .1, 50); camera.position.set(0, 0, 4.2);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(renderer), .03).texture; pm.dispose();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x442211, .55));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(2.5, 3, 4); scene.add(key);
  const rimA = new THREE.PointLight(0xff3d6e, 14, 6, 2); rimA.position.set(-1.6, .4, -1); scene.add(rimA);
  const rimB = new THREE.PointLight(0xffd23a, 12, 6, 2); rimB.position.set(1.7, -.6, -.8); scene.add(rimB);
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
  const LETRA = (w, px) => `${w} ${px}px 'Schibsted Grotesk', 'Schibsted Lateral', system-ui, sans-serif`;

  /* ---------- the label: printed on the aluminium (2048 × 1024 = once round the can) ---------- */
  const etiquetaC = lienzo(2048, 1024), etiquetaT = tex(etiquetaC);
  function pintarEtiqueta(s) {
    const g = etiquetaC.getContext('2d'), W = 2048, H = 1024;
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, s.lata); gr.addColorStop(.55, s.lata); gr.addColorStop(1, shade(s.lata, -.18));
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // fine engraved lines, like a printed can
    g.globalAlpha = .07; g.fillStyle = '#000'; for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 1); g.globalAlpha = 1;
    // the wordmark, big, wrapping half the can (front = the middle of the canvas)
    g.fillStyle = s.tinta; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    let px = 330; g.font = LETRA(800, px); while (g.measureText('CÍTRICA').width > 1180) { px -= 6; g.font = LETRA(800, px); }
    if ('letterSpacing' in g) g.letterSpacing = '-8px';
    g.fillText('CÍTRICA', W / 2, 560); if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.font = LETRA(700, 44); if ('letterSpacing' in g) g.letterSpacing = '14px';
    g.fillText('SODA · ' + s.nombre.toUpperCase(), W / 2, 250);
    g.font = LETRA(600, 36); g.fillText('SIN AZÚCAR AÑADIDO', W / 2, 700); if ('letterSpacing' in g) g.letterSpacing = '0px';
    // a band and a small slice of fruit on the back
    g.fillStyle = s.tinta; g.globalAlpha = .95; g.fillRect(0, 820, W, 10); g.fillRect(0, 150, W, 4); g.globalAlpha = 1;
    rodaja(g, 160, 512, 120, s); rodaja(g, W - 160, 512, 120, s);
    g.font = LETRA(700, 34); g.fillStyle = s.tinta; g.fillText('330 ml', W / 2, 900);
    etiquetaT.needsUpdate = true;
  }
  // a citrus slice: rind, pith, segments with juice, membranes
  function rodaja(g, x, y, r, s) {
    g.save(); g.translate(x, y);
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = s.corteza; g.fill();
    g.beginPath(); g.arc(0, 0, r * .9, 0, Math.PI * 2); g.fillStyle = '#fff6e6'; g.fill();
    const n = 10; for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2 + .04, a1 = (i + 1) / n * Math.PI * 2 - .04;
      const gr = g.createRadialGradient(0, 0, r * .1, 0, 0, r * .82); gr.addColorStop(0, s.pulpa[1]); gr.addColorStop(1, s.pulpa[0]);
      g.beginPath(); g.moveTo(Math.cos((a0 + a1) / 2) * r * .1, Math.sin((a0 + a1) / 2) * r * .1); g.arc(0, 0, r * .82, a0, a1); g.closePath(); g.fillStyle = gr; g.fill();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = r * .012; for (let k = 0; k < 4; k++) { const a = a0 + (a1 - a0) * (k + .5) / 4; g.beginPath(); g.moveTo(Math.cos(a) * r * .3, Math.sin(a) * r * .3); g.lineTo(Math.cos(a) * r * .74, Math.sin(a) * r * .74); g.stroke(); } }
    g.beginPath(); g.arc(0, 0, r * .08, 0, Math.PI * 2); g.fillStyle = '#fff6e6'; g.fill(); g.restore();
  }
  function shade(hex, k) { const c = new THREE.Color(hex); const hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l + k))); return '#' + c.getHexString(); }

  /* ---------- the can: printed body, aluminium neck and base, the ring pull ---------- */
  const lata = new THREE.Group(); scene.add(lata);
  const R = .27;
  const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(R, R, .76, 128, 1, true),
    new THREE.MeshPhysicalMaterial({ map: etiquetaT, metalness: .55, roughness: .26, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.1 }));
  cuerpo.position.y = -.02; cuerpo.rotation.y = Math.PI; lata.add(cuerpo);
  const alu = new THREE.MeshPhysicalMaterial({ color: 0xd9dde2, metalness: 1, roughness: .22, clearcoat: .6, envMapIntensity: 1.3 });
  const lathe = pts => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 128);
  lata.add(new THREE.Mesh(lathe([[R, .36], [R - .004, .385], [R - .03, .43], [R - .044, .455], [R - .042, .468], [R - .05, .472], [R - .058, .466], [R - .06, .452], [0, .452]]), alu));
  lata.add(new THREE.Mesh(lathe([[0, -.44], [R - .09, -.455], [R - .07, -.478], [R - .045, -.486], [R - .02, -.47], [R - .004, -.43], [R, -.40]]), alu));
  const anilla = new THREE.Mesh(new THREE.TorusGeometry(.045, .009, 10, 40), alu); anilla.rotation.x = -Math.PI / 2; anilla.scale.set(1, 1.5, 1); anilla.position.set(0, .458, .05); lata.add(anilla);
  const remache = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .01, 20), alu); remache.position.set(0, .456, 0); lata.add(remache);
  // a soft contact shadow below, on nothing: it sells the float
  const sombraC = lienzo(256, 256), sg = sombraC.getContext('2d'), sgr = sg.createRadialGradient(128, 128, 0, 128, 128, 128);
  sgr.addColorStop(0, 'rgba(40,10,0,.42)'); sgr.addColorStop(1, 'rgba(40,10,0,0)'); sg.fillStyle = sgr; sg.fillRect(0, 0, 256, 256);
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .34), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sombraC), transparent: true, depthWrite: false }));
  sombra.position.set(0, -.72, -.25); scene.add(sombra);

  /* ---------- around it: slices, leaves and bubbles ---------- */
  const rodajaC = lienzo(512, 512), rodajaT = tex(rodajaC);
  const pintarRodaja = s => { const g = rodajaC.getContext('2d'); g.clearRect(0, 0, 512, 512); rodaja(g, 256, 256, 250, s); rodajaT.needsUpdate = true; };
  const cortezaM = new THREE.MeshStandardMaterial({ color: 0xf26a0a, roughness: .55 });
  const caraM = new THREE.MeshStandardMaterial({ map: rodajaT, roughness: .35, emissive: 0x331100, emissiveIntensity: .25 });
  const hojaM = new THREE.MeshStandardMaterial({ color: 0x2f8f3a, roughness: .45, side: THREE.DoubleSide });
  const burbujaM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: .02, transparent: true, opacity: .28, clearcoat: 1, envMapIntensity: 2.6 });
  const hojaGeo = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(.09, .05, .1, .2, 0, .3); s.bezierCurveTo(-.1, .2, -.09, .05, 0, 0);
    const g = new THREE.ShapeGeometry(s, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -Math.pow(p.getX(i) * 4, 2) * .05); g.computeVertexNormals(); return g; })();
  const flota = [];
  // [kind, x, y, z, size] — some in front of the can, some behind; nothing covers its face
  // kept round the can and above: the headline (bottom left) and the buy button (bottom right) stay clear
  const SITIO = [['r', -.82, .42, -.1, .95], ['r', .78, -.12, .38, .78], ['r', .72, .62, -.55, .7], ['r', -1.25, .05, -.9, .6], ['r', -.6, -.35, -.6, .55],
    ['h', -.5, .66, .3, .95], ['h', .5, -.5, .3, .85], ['h', 1.15, .3, -.4, .75], ['h', -1.05, -.25, -.2, .7],
    ...Array.from({ length: 14 }, (_, i) => ['b', Math.sin(i * 2.4) * (.38 + (i % 5) * .16), -.55 + (i * .37) % 1.3, Math.cos(i * 1.7) * .5 - .2, .35 + (i * .61) % .7])];
  SITIO.forEach(([k, x, y, z, s], i) => {
    let o;
    if (k === 'r') { o = new THREE.Mesh(new THREE.CylinderGeometry(.2 * s, .2 * s, .045 * s, 48), [cortezaM, caraM, caraM]); }
    else if (k === 'h') { o = new THREE.Mesh(hojaGeo, hojaM); o.scale.setScalar(s); }
    else { o = new THREE.Mesh(new THREE.SphereGeometry(.028 * s, 16, 12), burbujaM); }
    o.position.set(x, y, z); o.rotation.set(i * 1.3, i * .7, i * .9); scene.add(o);
    flota.push({ o, k, base: o.position.clone(), fase: i * 1.7, giro: new THREE.Vector3((i % 3 - 1) * .4, .3 + (i % 4) * .1, (i % 2 ? .25 : -.2)) });
  });

  /* ---------- flavours ---------- */
  let actual = 0;
  function sabor(i) { actual = (i + SABORES.length) % SABORES.length; const s = SABORES[actual];
    pintarEtiqueta(s); pintarRodaja(s); cortezaM.color.set(s.corteza);
    rimA.color.set(s.fondo[1]); rimB.color.set(s.fondo[2]); cambio = 1; }
  let cambio = 0;
  // the label needs the font: paint again once it has loaded
  sabor(0); if (document.fonts) document.fonts.load(LETRA(800, 100)).then(() => sabor(actual)).catch(() => {});

  /* ---------- motion ---------- */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let t = 0, px = 0, py = 0, tx = 0, ty = 0, giro = 0;
  function puntero(nx, ny) { tx = nx; ty = ny; }
  function tam(w, h) { camera.aspect = w / h; const alto = camera.aspect < 1; camera.position.set(0, alto ? -.42 : 0, alto ? 4.9 : 3.35); camera.updateProjectionMatrix(); }   // portrait: the can goes up, the text and the buy below
  function step(dt) {
    t += dt; const v = reduce ? .15 : 1;
    px += (tx - px) * Math.min(1, dt * 3); py += (ty - py) * Math.min(1, dt * 3);
    cambio = Math.max(0, cambio - dt * 1.6);
    giro += dt * (.55 + cambio * 5) * v;                                   // turns on its own; a flavour change spins it once
    lata.rotation.set(-.08 + py * .18, giro, .1 - px * .12);
    lata.position.y = Math.sin(t * 1.1) * .035 * v;
    sombra.scale.setScalar(1 - lata.position.y * .6); sombra.material.opacity = .9 - lata.position.y * 2;
    flota.forEach((f, i) => { f.o.position.set(f.base.x + px * f.base.z * .12, f.base.y + Math.sin(t * .8 + f.fase) * .06 * v + (f.k === 'b' ? ((t * .12 + i * .1) % 1) * .3 * v : 0) - py * f.base.z * .08, f.base.z);
      f.o.rotation.x += f.giro.x * dt * v; f.o.rotation.y += f.giro.y * dt * v; f.o.rotation.z += f.giro.z * dt * v; });
  }
  return { scene, camera, step, tam, puntero, sabor, get actual() { return actual; } };
}
