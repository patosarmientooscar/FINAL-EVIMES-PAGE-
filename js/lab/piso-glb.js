/* ==========================================================================
   lab/piso-glb.js — la casa de una planta del edificio de la zona 02 (la usa js/lab/edificio3d.js) y sus habitaciones.
   piso.glb: un modelo 3D generado con Higgsfield (Rodin), con la luz horneada en la textura emisiva; se pide al entrar en
   al abrir la primera planta y solo se ve con una planta abierta. CUARTOS: dónde está cada habitación y dónde se para la cámara.
   ========================================================================== */
/* ---------- la casa de una planta: un modelo 3D con la luz horneada (assets/lab/torre/piso.glb) ----------
   En el modelo va de −.948 a .948 en x y z; con PK ocupa la planta del edificio (12,9 m). Su luz es la de la foto (emisiva):
   de noche baja y se vuelve más cálida. Las habitaciones (CUARTOS, abajo) se midieron en su vista cenital. */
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

// the rooms of the 3D house (piso.glb), measured on its top view: c = centre, p = where the camera stops
// (eye height), l = where it looks; inside, js/lab/cuarto360.js shows the room's 360° photo (assets/lab/torre/<key>-dia|noche.webp)
export const CUARTOS = {
  salon: { n: 'Salón', c: [-3.4, 3.5], p: [-2.2, 1.6, 2.3], l: [-6, 1.3, 6] },
  cocina: { n: 'Cocina', c: [-3.5, -1.9], p: [-1.6, 1.6, -.6], l: [-5, 1.2, -3] },
  estudio: { n: 'Estudio', c: [3.8, -4.1], p: [2.6, 1.6, -2.9], l: [5.5, 1.1, -5.5] },
  bano: { n: 'Baño', c: [3.9, .3], p: [3, 1.6, .3], l: [6, 1.2, .3] },
  dormitorio: { n: 'Dormitorio', c: [3.9, 3.5], p: [2.8, 1.6, 2.5], l: [5, 1, 4.6] },
};
