/* ==========================================================================
   lab/cuarto360.js — dentro de una habitación de la torre (lo usa js/lab/edificio3d.js): una foto 360° de la habitación,
   de día y de noche (assets/lab/torre/<cuarto>-dia|noche.webp, 4096 × 1024; en pantallas pequeñas, las -m de 2048 × 512),
   que se funden con el sol. Las fotos cubren ±45° en vertical: más arriba y más abajo, el color del borde, desenfocado.
   Solo están en la GPU las dos fotos de la habitación abierta (cada una son ~22 MB de textura).
   ========================================================================== */
const VS = `varying vec3 vD; varying vec2 vUv; void main() { vD = position; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const FS = `
uniform sampler2D uDia, uNoche; uniform float uMix, uAlfa; varying vec3 vD; varying vec2 vUv;
vec3 muestra(sampler2D t, float u, float v) {
  float fuera = max(v - 1., -v);                                       // how far past the photo's top or bottom
  vec2 q = vec2(u, clamp(v, .002, .998));
  vec3 nitido = texture2D(t, q).rgb, borroso = texture2D(t, q, 9.).rgb;
  return mix(nitido, borroso, smoothstep(0., .18, fuera));
}
void main() {
  float u = 1. - vUv.x, v = .5 + asin(clamp(normalize(vD).y, -1., 1.)) / 1.5707963;
  vec3 c = mix(muestra(uDia, u, v), muestra(uNoche, u, v), uMix);
  gl_FragColor = vec4(c, uAlfa);
  #include <colorspace_fragment>
}`;

export const CUARTO_FOTOS = 'assets/lab/torre/';

export function createCuarto360(THREE, renderer) {
  const pequeno = Math.min(screen.width, screen.height) < 700;
  const uni = { uDia: { value: null }, uNoche: { value: null }, uMix: { value: 0 }, uAlfa: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: uni, side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false });
  const esfera = new THREE.Mesh(new THREE.SphereGeometry(10, 96, 48), mat);
  esfera.rotation.y = Math.PI / 2;   // the photo's centre (u = .5) looks down −z
  esfera.frustumCulled = false;
  const scene = new THREE.Scene(); scene.add(esfera);
  const cam = new THREE.PerspectiveCamera(66, 1, .1, 50); cam.rotation.order = 'YXZ';
  const fotos = new Map();   // cuarto → { dia, noche } (Promise of a texture each)
  const conBitmap = typeof createImageBitmap === 'function' && !/^((?!chrome|android).)*safari/i.test(navigator.userAgent);
  const textura = url => new Promise((ok, mal) => {
    const fin = t => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; ok(t); };
    if (conBitmap) new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY' }).load(url, bmp => { const t = new THREE.Texture(bmp); t.flipY = false; fin(t); }, undefined, mal);
    else new THREE.TextureLoader().load(url, fin, undefined, mal);
  });
  function cargar(k) {
    if (!fotos.has(k)) { const r = CUARTO_FOTOS + k, s = pequeno ? '-m.webp' : '.webp';
      const f = { dia: textura(r + '-dia' + s), noche: textura(r + '-noche' + s) };
      Promise.all([f.dia, f.noche]).catch(() => { if (fotos.get(k) === f) fotos.delete(k); });   // a failed photo can be asked for again
      fotos.set(k, f); }
    return fotos.get(k);
  }
  let actual = null, listo = false;
  function abrir(k) {   // → resolves when both photos of that room are ready
    if (actual === k) return Promise.resolve(listo);
    for (const [kk, f] of fotos) if (kk !== k) {   // the other rooms: off the GPU and out of memory (the browser cache makes a return cheap)
      fotos.delete(kk);
      Promise.all([f.dia, f.noche]).then(ts => ts.forEach(t => { t.dispose(); if (t.image && t.image.close) t.image.close(); })).catch(() => {});
    }
    actual = k; listo = false; const f = cargar(k);
    return Promise.all([f.dia, f.noche]).then(([d, n]) => { if (actual !== k) return false; uni.uDia.value = d; uni.uNoche.value = n; listo = true; return true; })
      .catch(e => { console.warn('[cuarto360]', e); return false; });
  }
  function render(yaw, pitch, fov, alfa, noche) {
    if (!listo || alfa <= .001) return;
    uni.uAlfa.value = alfa; uni.uMix.value = noche;
    cam.aspect = innerWidth / innerHeight; cam.fov = fov; cam.updateProjectionMatrix();
    cam.rotation.set(pitch, yaw, 0);
    const ac = renderer.autoClear; renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = ac;
  }
  return { cargar, abrir, render, get listo() { return listo; }, scene, cam };
}
