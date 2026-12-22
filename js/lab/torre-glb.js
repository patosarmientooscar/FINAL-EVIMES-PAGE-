/* ==========================================================================
   lab/torre-glb.js — la torre de la zona 02 (la monta js/lab/edificio3d.js): un modelo 3D de verdad (assets/lab/torre/torre.glb,
   bronce y cristal, una planta baja y 11 de viviendas), en metros.

   · Abrir una planta sin partir el modelo: dos copias de la misma malla, recortadas con planos (clipping):
     la de abajo se queda hasta el suelo de esa planta y la de arriba, desde su techo, se levanta. En medio se ve la casa.
   · De noche se encienden las ventanas (lo oscuro de la textura = el cristal), planta a planta y tramo a tramo,
     y la planta elegida se tiñe de naranja. Todo en el shader del material (onBeforeCompile): ni una malla más.
   Medidas sacadas del propio modelo (las losas son las caras horizontales; ver LOSAS); si cambia el modelo, se vuelven a medir.
   ========================================================================== */
export const TORRE_URL = 'assets/lab/torre/torre.glb';

const UF = .1421;                       // a typical floor in model units (slab top to slab top)
const S = 3.4 / UF;                     // model units → metres: a floor is 3.4 m
const Y0 = -.938;                       // the plaza's top in model units: y = 0 in metres
const CX = .0035, CZ = -.027;           // the tower body's centre (the plaza is wider)
// each floor: its floor (the slab's top) and its ceiling (the next slab's underside), in model units
const LOSAS = [[-.813, -.655], [-.642, -.525], [-.510, -.390], [-.375, -.247], [-.233, -.110], [-.095, .020],
  [.035, .155], [.170, .282], [.295, .422], [.438, .593], [.608, .775]];
const m = y => (y - Y0) * S;
export const TG = {
  N: LOSAS.length,
  pisos: LOSAS.map(([a, b]) => [m(a), m(b)]),          // metres: [floor, ceiling]
  W: .541 * S, D: .546 * S,                            // the body, without the plaza
  alto: m(.950),
};

const VS_DECL = 'uniform float uExt; uniform vec3 uCen; varying vec3 vM;\n';
const FS_DECL = `uniform float uEnc, uSel; varying vec3 vM;
float th(float a, float b) { return fract(sin(a * 12.9898 + b * 78.233) * 43758.5453); }\n`;
const FS_LUZ = `
  {
    float lum = dot(sampledDiffuseColor.rgb, vec3(.299, .587, .114));
    float vidrio = 1. - smoothstep(.05, .2, lum);                       // the dark of the texture is the glass
    float fl = -1. ${LOSAS.map(([a]) => `+ step(${a.toFixed(3)}, vM.y)`).join(' ')};   // the floors are not all the same height
    float tramo = floor((vM.x + vM.z) * 9.);
    float h = th(fl, tramo), luz = step(.32, h) * (.5 + .5 * fract(h * 7.));
    luz = vM.y < ${LOSAS[0][0].toFixed(3)} ? 1. : (vM.y > ${LOSAS.at(-1)[1].toFixed(3)} ? 0. : luz);   // the lobby always lit, the crown never
    totalEmissiveRadiance += vec3(1., .6, .3) * vidrio * luz * uEnc * 1.6;
    float sel = (1. - step(.5, abs(fl - uSel))) * step(${LOSAS[0][0].toFixed(3)}, vM.y);
    totalEmissiveRadiance += vec3(1., .38, .09) * sel * (.18 + .9 * vidrio);
  }`;

export function cargarTorre(THREE, GLTFLoader) {
  return new Promise((ok, mal) => new GLTFLoader().load(TORRE_URL, gltf => {
    let malla = null; gltf.scene.traverse(o => { if (o.isMesh && !malla) malla = o; });
    if (!malla) { mal(new Error('torre.glb sin malla')); return; }
    const uni = { uEnc: { value: 0 }, uSel: { value: -9 }, uExt: { value: malla.scale.y }, uCen: { value: malla.position.clone() } };
    const base = malla.material;
    const hacer = plano => {
      const mat = base.clone();
      mat.color.set(0x7a6655); mat.metalness = .55; mat.roughness = .35; mat.metalnessMap = mat.roughnessMap = null;
      mat.side = THREE.DoubleSide;
      mat.clippingPlanes = [plano];   // one plane per copy, shared by all its meshes
      mat.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, uni);
        sh.vertexShader = VS_DECL + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vM = transformed * uExt + uCen;');
        sh.fragmentShader = FS_DECL + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + FS_LUZ);
      };
      mat.customProgramCacheKey = () => 'torre-glb';
      return mat;
    };
    const corteA = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6), corteB = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e6);   // A keeps y < constant · B keeps y > −constant
    const pieza = plano => { const g = gltf.scene.clone(true); g.traverse(o => { if (o.isMesh) { o.material = hacer(plano); o.castShadow = o.receiveShadow = true; } });
      g.scale.setScalar(S); g.position.set(-CX * S, -Y0 * S, -CZ * S); return g; };
    const abajo = pieza(corteA), arriba = pieza(corteB), grupo = new THREE.Group(), alzado = new THREE.Group();
    // the lifted part's underside: a slab, so you never look into the hollow model from below
    const tapa = new THREE.Mesh(new THREE.BoxGeometry(TG.W - .2, .35, TG.D - .2), new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: .7 }));
    tapa.castShadow = true; alzado.add(arriba, tapa); alzado.visible = false;
    grupo.add(abajo, alzado);

    let abierta = -1;
    function abrir(i, lift) {   // i = the open floor (−1 = none), lift = metres the top part rises
      abierta = i;
      if (i < 0) { corteA.constant = 1e6; alzado.visible = false; alzado.position.y = 0; return; }
      const [suelo, techo] = TG.pisos[i];
      corteA.constant = suelo + .02;                          // the lower part ends at this floor
      alzado.visible = true; alzado.position.y = lift;
      corteB.constant = -(techo + lift - .02);                // the upper part starts at its ceiling (planes are in world space)
      tapa.position.y = techo + .17;
    }
    function luces(enc, sel) { uni.uEnc.value = enc; uni.uSel.value = sel; }
    ok({ grupo, abrir, luces, get abierta() { return abierta; }, altura: TG.alto });
  }, undefined, mal));
}

/* ---------- la casa de una planta: un modelo 3D con la luz horneada (assets/lab/torre/piso.glb) ----------
   En el modelo va de −.948 a .948 en x y z; con PK ocupa la planta de la torre (12,9 m). Su luz es la de la foto (emisiva):
   de noche baja y se vuelve más cálida. Las habitaciones (CUARTOS en edificio-torre.js) se midieron en su vista cenital. */
export const PISO_URL = 'assets/lab/torre/piso.glb';
const PK = 6.8, PY = .214;
export function cargarPiso(THREE, GLTFLoader) {
  return new Promise((ok, mal) => new GLTFLoader().load(PISO_URL, gltf => {
    const grupo = new THREE.Group(), mats = [];
    gltf.scene.scale.setScalar(PK); gltf.scene.position.y = PY * PK + .02;
    gltf.scene.traverse(o => { if (o.isMesh) { if (o.material.emissive) mats.push(o.material); o.castShadow = false; o.receiveShadow = false; } });
    grupo.add(gltf.scene);
    function noche(enc) { mats.forEach(m => { m.emissiveIntensity = 1 - .42 * enc; m.emissive.setRGB(1, 1 - .16 * enc, 1 - .36 * enc); }); }
    ok({ grupo, noche });
  }, undefined, mal));
}
