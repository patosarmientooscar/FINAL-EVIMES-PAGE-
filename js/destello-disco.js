/* ==========================================================================
   destello-disco.js — la muestra de "Animación 3D" (#hacemos, desde
   antes-destello): el destello de plata de discoproduccion.com, EL MISMO
   modelo (assets/3d/disco-star.glb), los mismos materiales y el mismo estudio
   de luces (js/star-core.js del repositorio disco).
   Está vivo: flota siempre y, cada pocos segundos, hace algo por su cuenta
   (gira, salta, da una voltereta, se asoma, se estremece). Mira hacia el ratón
   y, si lo tocas, salta.
   · Three.js 0.160.0 (el import map de index.html). Se carga cuando #hacemos
     está a menos de una pantalla; solo pinta con su muestra a la vista.
   · Movimiento reducido, conexión lenta o sin WebGL: la captura fija.
   ========================================================================== */
const EV = window.EV || {};
const CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/';
const caja = document.querySelector('[data-destello]');
const G = EV.gpu || { turno: fn => Promise.resolve().then(fn), cede: () => new Promise(r => setTimeout(r, 0)) };

if (caja && EV.mode === 'cine' && !EV.lenta && window.gsap) {
  new IntersectionObserver((es, o) => {
    if (!es[0].isIntersecting) return;
    o.disconnect();
    cargar().catch(e => console.warn('[destello] sin 3D, captura fija', e));
  }, { rootMargin: '100% 0px' }).observe(document.getElementById('hacemos'));
}

async function cargar() {
  const [THREE, { GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('three'), import(CDN + 'loaders/GLTFLoader.js'), import(CDN + 'libs/meshopt_decoder.module.js')]);
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('assets/3d/disco-star.glb');
  return G.turno(() => montar(THREE, gltf), 0);
}

async function montar(THREE, gltf) {
  const cv = caja.querySelector('canvas'), suelo = caja.querySelector('.ds-suelo'), fila = caja.closest('.ha-fila');
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = false;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, .1, 100);
  scene.environment = estudio(THREE, renderer);
  await G.cede();

  /* ---------- el modelo, con los materiales de Disco ---------- */
  const aniso = renderer.capabilities.getMaxAnisotropy();
  let cara = null, lado = null;
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    const v = o.material, grabado = v.name === 'disco-star-engrave';
    [v.normalMap, v.roughnessMap].forEach(t => { if (t) t.anisotropy = aniso; });
    o.material = new THREE.MeshPhysicalMaterial({
      name: v.name, color: v.color.clone(), roughness: v.roughness, roughnessMap: v.roughnessMap, normalMap: v.normalMap, normalScale: v.normalScale.clone(),
      metalness: 1, envMapIntensity: 1.15, clearcoat: grabado ? 0 : 1, clearcoatRoughness: .03
    });
    if (v.name === 'disco-star-face') cara = o;
    if (v.name === 'disco-star-side') lado = o;
  });
  texturarLado(THREE, cara, lado);
  const cuerpo = new THREE.Group();                 // posición, giros y estirones
  cuerpo.add(gltf.scene);
  scene.add(cuerpo);

  /* ---------- tamaño ---------- */
  const medir = () => {
    const w = Math.max(1, caja.clientWidth), h = Math.max(1, caja.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0, 0, Math.max(9.4, 6.9 / camera.aspect));     // sitio para saltar y girar sin salirse
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(medir).observe(caja);
  medir();
  await renderer.compileAsync(scene, camera);

  /* ---------- lo que hace por su cuenta ----------
     v: lo que suma cada gesto a la flotación. Los giros acaban en vueltas enteras y se ponen a cero. */
  const v = { y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 0 }, TAU = Math.PI * 2;
  let gesto = null, ultimo = '', espera = null;
  const GESTOS = {
    gira: t => t.to(v, { ry: -.35, duration: .35, ease: 'power2.out' }).to(v, { ry: TAU, duration: 1.5, ease: 'power3.inOut' }).to(v, { y: .18, duration: .7, ease: 'sine.out' }, '<').to(v, { y: 0, duration: .8, ease: 'sine.inOut' }),
    salta: t => t.to(v, { y: -.3, s: -.1, duration: .28, ease: 'power2.out' })
      .to(v, { y: .95, s: .09, duration: .42, ease: 'power3.out' }).to(v, { ry: TAU, duration: .95, ease: 'power2.inOut' }, '<')
      .to(v, { s: 0, duration: .3 }, '<.25').to(v, { y: -.16, duration: .42, ease: 'power2.in' }, '<.2')
      .to(v, { s: -.07, duration: .1 }).to(v, { y: 0, s: 0, duration: 1.1, ease: 'elastic.out(1, .45)' }),
    voltereta: t => t.to(v, { y: -.2, rx: -.3, duration: .3, ease: 'power2.out' }).to(v, { y: .7, duration: .5, ease: 'power2.out' }).to(v, { rx: TAU, duration: 1.05, ease: 'power2.inOut' }, '<').to(v, { y: 0, duration: .9, ease: 'back.out(2.2)' }, '<.5'),
    asoma: t => t.to(v, { z: 1.7, rz: .22, ry: -.3, duration: .9, ease: 'power3.out' }).to(v, { rz: -.2, ry: .35, duration: .7, ease: 'sine.inOut' }, '+=.25').to(v, { z: 0, rz: 0, ry: 0, duration: 1, ease: 'power3.inOut' }, '+=.2'),
    tiembla: t => t.to(v, { rz: .13, duration: .07, yoyo: true, repeat: 7, ease: 'sine.inOut' }).to(v, { rz: 0, duration: .12 }).to(v, { s: .06, duration: .16, ease: 'power2.out' }, '<').to(v, { s: 0, duration: .8, ease: 'elastic.out(1, .4)' })
  };
  const visible = () => dentro && fila.classList.contains('is-corre');
  function hacer(n) {
    if (gesto) return;
    if (espera) { espera.kill(); espera = null; }
    ultimo = n;
    gesto = gsap.timeline({ onComplete: () => { gesto = null; v.rx = v.ry = v.rz = v.s = v.y = v.z = 0; programar(1.6 + Math.random() * 2.4); } });
    GESTOS[n](gesto);
  }
  function programar(s) {
    espera = gsap.delayedCall(s, () => {
      espera = null;
      const n = Object.keys(GESTOS).filter(k => k !== ultimo);
      hacer(n[Math.floor(Math.random() * n.length)]);
    });
  }

  /* ---------- mira al ratón y, si lo tocas, salta ---------- */
  const m = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', e => {
    if (!dentro || e.pointerType === 'touch') return;
    const r = caja.getBoundingClientRect();
    m.tx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (r.width * 1.2)));
    m.ty = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / (r.height * .8)));
  }, { passive: true });
  caja.addEventListener('click', () => hacer('salta'));

  /* ---------- el bucle ---------- */
  let dentro = false, t = 0, activo = false;
  new IntersectionObserver(es => { dentro = es[0].isIntersecting; }).observe(caja);
  const onda = (T, f) => Math.sin(t * TAU / T + f);
  function pintar(dt) {
    t += dt;
    const k = 1 - Math.exp(-dt * 4);
    m.x += (m.tx - m.x) * k; m.y += (m.ty - m.y) * k;
    // la deriva de Disco (senos de 7, 11 y 17 s) y, encima, una respiración más corta
    const y = onda(3.4, 0) * .1 + onda(7, 2.4) * .06 + v.y;
    cuerpo.position.set(onda(7, 0) * .07 + onda(11, 1.3) * .05 + m.x * .12, y, v.z);
    cuerpo.rotation.set(onda(11, .5) * .07 + m.y * .28 + v.rx, onda(7, 1.1) * .3 + m.x * .5 + v.ry, onda(17, .5) * .07 + onda(5, 2) * .03 + v.rz);
    cuerpo.scale.set(1 - v.s * .6, 1 + v.s, 1 - v.s * .6);
    const alto = Math.max(0, y + .35);                                  // cuanto más alto, más pequeña y débil su luz en el suelo
    suelo.style.transform = 'translateX(-50%) scale(' + (1.08 - alto * .36).toFixed(3) + ')';
    suelo.style.opacity = (1 - alto * .5).toFixed(3);
    renderer.render(scene, camera);
  }
  gsap.ticker.add((_, dms) => {
    const ve = visible() && !document.hidden;
    if (ve !== activo) {
      activo = ve;
      if (ve) { if (gesto) gesto.play(); else { if (espera) espera.kill(); programar(.7); } }
      else { if (gesto) gesto.pause(); if (espera) { espera.kill(); espera = null; } }
    }
    if (ve) pintar(Math.min(.05, (dms || 16.7) / 1000));
  });
  pintar(0);
  caja.classList.add('is-viva');
  EV.destello = { hacer, v };                        // para probarlo: EV.destello.hacer('voltereta')
}

/* El estudio oscuro de Disco: paneles de luz que se reflejan en la plata. El frontal, más grande: de frente se ve plata, no negro */
function estudio(THREE, renderer) {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: 0x0b0b0d, side: THREE.BackSide })));
  [[10, 3, [0, 9, 2], 0xffffff, 6], [2, 12, [-9, 0, 3], 0xffffff, 4], [2, 12, [9, 1, -2], 0xf2f4ff, 3.5], [8, 2, [0, -8, 4], 0xffffff, 1.2],
   [6, 6, [0, 2, -10], 0xff3a1a, 1.6], [3, 3, [6, -3, 8], 0xffffff, 2.5], [24, 13, [-4, 3, 13], 0xffffff, 1.2]].forEach(([w, h, p, c, i]) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
    o.position.set(...p); o.lookAt(0, 0, 0); env.add(o);
  });
  const pm = new THREE.PMREMGenerator(renderer), tex = pm.fromScene(env, .02).texture;
  pm.dispose();
  env.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return tex;
}

/* El lateral no trae coordenadas de textura: se proyectan con la densidad de la cara (igual que en Disco) */
function texturarLado(THREE, cara, lado) {
  if (!cara || !lado || !cara.geometry.attributes.uv) return;
  const fp = cara.geometry.attributes.position, fu = cara.geometry.attributes.uv;
  let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
  for (let i = 0; i < fp.count; i++) { a = Math.min(a, fp.getX(i)); b = Math.max(b, fp.getX(i)); c = Math.min(c, fu.getX(i)); d = Math.max(d, fu.getX(i)); }
  const den = (d - c) / (b - a || 1), p = lado.geometry.attributes.position, n = lado.geometry.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), enX = Math.abs(n.getX(i)) > Math.abs(n.getY(i));
    uv[i * 2] = .5 + (enX ? z + y * .37 : x) * den;
    uv[i * 2 + 1] = .5 + (enX ? y : z + x * .37) * den;
  }
  lado.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const m = cara.material.clone();
  m.name = 'disco-star-side'; m.color.copy(lado.material.color);
  lado.material.dispose(); lado.material = m;
}
