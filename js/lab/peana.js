/* La peana de las piezas de la mesa 3D: un disco de grafito con un aro fino de luz naranja, un resplandor
   encima y una columna de luz muy suave que las "sostiene" en el aire.
   update(k, t): k = 0 en reposo, 1 en foco (la peana se apaga y se va: en foco flotan sin nada debajo). */
export function createPeana(THREE, parent) {
  const g = new THREE.Group(); parent.add(g);
  const mats = [];
  const fade = m => { m.transparent = true; mats.push([m, m.opacity]); return m; };
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(.17, .19, .045, 96),
    fade(new THREE.MeshPhysicalMaterial({ color: 0x1d1e21, metalness: .6, roughness: .28, clearcoat: .8, clearcoatRoughness: .2 })));
  plinth.position.y = .0225; g.add(plinth);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(.172, .0035, 12, 160), fade(new THREE.MeshBasicMaterial({ color: 0xff8a3a, toneMapped: false })));
  lip.rotation.x = Math.PI / 2; lip.position.y = .046; g.add(lip);
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,170,110,.9)'); gr.addColorStop(.45, 'rgba(255,130,60,.22)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(.36, .36), fade(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
  glow.rotation.x = -Math.PI / 2; glow.position.y = .0465; g.add(glow);
  const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
    uniforms: { uK: { value: .1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uK; varying vec2 vUv; void main(){ float a = pow(1.0 - vUv.y, 3.0) * uK; gl_FragColor = vec4(vec3(1.0, .55, .22) * a, 1.0); }' });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.06, .16, .5, 64, 1, true), beamM); beam.position.y = .296; g.add(beam);
  const light = new THREE.PointLight(0xff8a3a, .5, 1.2, 2); light.position.y = .12; g.add(light);
  function update(k, t) {
    const on = 1 - THREE.MathUtils.clamp(k, 0, 1);
    mats.forEach(([m, o]) => { m.opacity = o * on; }); g.visible = on > .01;
    beamM.uniforms.uK.value = (.09 + .03 * (.5 + .5 * Math.sin(t * 2))) * on;
    light.intensity = .5 * on;
  }
  return { group: g, update };
}
