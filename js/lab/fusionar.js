/* ==========================================================================
   lab/fusionar.js — la sala, en pocas llamadas de dibujo.
   La sala son ~490 piezas quietas (mesas, sillas, lámparas, plantas…) con ~25 materiales: dibujarlas una a una
   costaba 8–11 ms de procesador por fotograma vistas desde la entrada. Aquí se juntan en UNA malla por material
   (y por cómo dan y reciben sombra), ya colocadas en el mundo. Se ve igual; solo cambia cuántas veces se le pide
   a la tarjeta gráfica que dibuje.
   Lo llama js/lab/sala.js DESPUÉS de crear el barrido (lee las aristas de cada pieza) y ANTES de añadir las esferas 360°.
   No se tocan: lo transparente (vidrio, velos), lo que no es una Mesh normal y lo que pasa `deja(o)`.
   fusionar({ THREE, scene, merge, deja }) → nº de mallas que quedan
   ========================================================================== */
export function fusionar({ THREE, scene, merge, deja = () => false }) {
  scene.updateMatrixWorld(true);
  const grupos = new Map();
  scene.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.material.transparent || !o.visible || deja(o)) return;
    const g = o.geometry; if (g.morphAttributes && Object.keys(g.morphAttributes).length) return;
    const k = o.material.uuid + '|' + o.castShadow + '|' + o.receiveShadow + '|' + o.renderOrder;
    if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(o);
  });
  let quedan = 0;
  for (const piezas of grupos.values()) {
    if (piezas.length < 2) { quedan++; continue; }
    const geos = piezas.map(o => limpia(THREE, o.geometry, o.matrixWorld));
    const juntas = merge(geos, false); geos.forEach(g => g.dispose());
    if (!juntas) { quedan += piezas.length; continue; }   // incompatible: they stay as they were
    const m = new THREE.Mesh(juntas, piezas[0].material);
    m.castShadow = piezas[0].castShadow; m.receiveShadow = piezas[0].receiveShadow; m.renderOrder = piezas[0].renderOrder;
    m.matrixAutoUpdate = false; scene.add(m); quedan++;
    for (const o of piezas) { o.parent.remove(o); o.geometry.dispose(); }
  }
  // groups left empty after the move
  const vacios = []; scene.traverse(o => { if (o !== scene && o.isGroup && !o.children.length) vacios.push(o); });
  vacios.forEach(o => o.parent && o.parent.remove(o));
  return quedan;
}

// the same attributes for every piece (position, normal, uv), indexed, already in world space
function limpia(THREE, geo, mundo) {
  const g = new THREE.BufferGeometry(), n = geo.attributes.position.count;
  g.setAttribute('position', geo.attributes.position.clone());
  g.setAttribute('normal', geo.attributes.normal ? geo.attributes.normal.clone() : new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('uv', geo.attributes.uv ? geo.attributes.uv.clone() : new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.setIndex(geo.index ? geo.index.clone() : [...Array(n).keys()]);
  if (!geo.attributes.normal) g.computeVertexNormals();
  g.applyMatrix4(mundo);
  if (mundo.determinant() < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }   // a mirrored piece: keep its faces facing out
  return g;
}
