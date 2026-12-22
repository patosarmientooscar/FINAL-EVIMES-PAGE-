/* ==========================================================================
   lab/capas.js — zona 01 «Páginas web»: la web vista de lado (desde backup-antes-plataforma; sustituye a
   webs-puestos.js, webs-reales.js y tuweb-pantalla.js: las mismas webs en el monitor, borradas). Lo usa js/lab/sala.js.

   · Los dos monitores de la mesa siguen (tapan los de la foto 360°), apagados: la web ha salido de la pantalla.
   · Sobre la mesa flota una web despiezada en sus cinco capas (retícula, maquetación, imagen, tipografía, interacción):
     se ve de frente, montada, y se abre de lado como un libro de hojas de cristal, con el nombre de cada capa; vuelve a
     juntarse y pasa al siguiente de cuatro bocetos muy distintos (js/lab/capas-disenos.js). El ratón la inclina.
     Tocarla, o los puntos de arriba, pasa al siguiente boceto.
   · DOM en 3D (CSS3DRenderer de three, con la cámara de la sala): letra de verdad, nítida, y nada que subir a la GPU.
   Movimiento reducido: abierta y quieta; cambia solo al tocarla.

   createCapas({ THREE, renderer, P, RoomEnvironment, stop, sala }) → { scene, render(cam, dt, activo), … }
   Misma forma que el módulo de antes para sala.js (abierto = −1 siempre: aquí no hay «de cerca»).
   ========================================================================== */
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';
import { DISENOS, CAPAS } from './capas-disenos.js';

const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LW = 800, LH = 500, HUECO = 200;   // a layer in px · the gap between layers, open
// the cycle, in seconds: together · opening · open · closing · together, then the next sketch
const T_JUNTA = 1.4, T_ABRE = 1.4, T_ABIERTA = 4.4, T_CIERRA = 1.1, T_FIN = .5, T_CAMBIO = .32;
const PANTALLA = { nomada: '#dcdcd7', fiebre: '#ff3d7f', marea: '#1d5c8f', ko: '#3d5bff' };

export function createCapas({ THREE, renderer, P, RoomEnvironment, stop, sala }) {
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(renderer), .04).texture; pm.dispose();
  scene.add(new THREE.HemisphereLight(0xfff3e6, 0x1a1512, .4));

  /* ---------- the two monitors (as sala's monitor(x, 4.5, 0, .745), w .62), switched off ---------- */
  const w0 = .62, hh = w0 * .58, plast = new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: .42, metalness: .25, envMapIntensity: .8 });
  const acero = new THREE.MeshStandardMaterial({ color: 0x9a9ea5, roughness: .3, metalness: .9 });
  const pantalla = new THREE.MeshBasicMaterial({ color: 0x0b0d12, toneMapped: false });
  for (const x of [1.5, 2.6]) { const gm = new THREE.Group(); gm.position.copy(P(x, 4.5, .745)); scene.add(gm);
    const parte = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); gm.add(o); return o; };
    parte(new RoundedBoxGeometry(w0 + .008, hh + .008, .02, 3, .006), plast, 0, .17 + hh / 2, 0);              // a hair bigger: it covers the one in the photo
    parte(new RoundedBoxGeometry(w0 * .5, hh * .55, .035, 3, .012), plast, 0, .17 + hh / 2, -.022);
    parte(new RoundedBoxGeometry(.045, .26, .022, 2, .008), acero, 0, .13, -.047);
    parte(new RoundedBoxGeometry(.22, .012, .17, 2, .005), acero, 0, .006, -.03);
    parte(new THREE.PlaneGeometry(w0 - .03, hh - .04), pantalla, 0, .17 + hh / 2 + .003, .0112); }
  const apagado = new THREE.Color(0x0b0d12), brillo = new THREE.Color();

  /* ---------- the page in layers: DOM in 3D ---------- */
  const css = new CSS3DRenderer(); css.domElement.className = 'cp-capa';
  renderer.domElement.after(css.domElement);
  const cssScene = new THREE.Scene(), grupo = new THREE.Group(); cssScene.add(grupo);
  const reticula = `<div class="cp-fondo"></div><div class="cp-ret">${'<i></i>'.repeat(12)}</div>`;
  const capas = CAPAS.map((nombre, i) => {
    const el = document.createElement('div'); el.className = `cp-l cp-l${i}`; el.setAttribute('aria-hidden', 'true');
    const obj = new CSS3DObject(el); grupo.add(obj);
    const et = document.createElement('div'); et.className = 'cp-et'; et.setAttribute('aria-hidden', 'true'); et.innerHTML = `<b>${nombre}</b>`;
    const eobj = new CSS3DObject(et); grupo.add(eobj);
    el.addEventListener('click', e => { e.stopPropagation(); siguiente(); });
    return { el, obj, et, eobj };
  });
  const pie = document.createElement('div'); pie.className = 'cp-pie';
  pie.innerHTML = `<p class="cp-pie__n" aria-live="polite"></p><div class="cp-pie__puntos">${DISENOS.map((d, i) =>
    `<button type="button" aria-label="Boceto ${i + 1} de ${DISENOS.length}: ${d.nombre}, ${d.sector}"></button>`).join('')}</div><p class="cp-pie__d">Bocetos de ejemplo. Tócala para ver otra.</p>`;
  sala.insertBefore(pie, sala.querySelector('#load'));
  const pieN = pie.querySelector('.cp-pie__n'), puntos = [...pie.querySelectorAll('.cp-pie__puntos button')];
  puntos.forEach((b, i) => b.addEventListener('click', e => { e.stopPropagation(); ir(i); }));

  let cual = -1, pendiente = -1, ct = 0, fade = 1, k = 0, e = QUIETO ? 1 : 0, eAntes = -1;
  function montar(i) {
    cual = i; const d = DISENOS[i];
    capas.forEach((c, j) => { c.el.className = `cp-l cp-l${j} cp-d-${d.id}`; c.el.innerHTML = j === 0 ? reticula : d.capas[j]; });
    pieN.textContent = `${d.nombre}, ${d.sector}`;
    puntos.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
    brillo.set(PANTALLA[d.id] || '#ffffff');
  }
  function ir(i) { if (i === cual && pendiente < 0) return; pendiente = i; }
  function siguiente() { ir(((pendiente >= 0 ? pendiente : cual) + 1) % DISENOS.length); }
  montar(0);

  /* ---------- where it floats: above the desk, between you and the monitors ---------- */
  const F = new THREE.Vector3().subVectors(stop.look, stop.pos).normalize();
  const R = new THREE.Vector3().crossVectors(F, new THREE.Vector3(0, 1, 0)).normalize(), U = new THREE.Vector3().crossVectors(R, F);
  const D = 1.25, qCara = new THREE.Quaternion(), qGiro = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ');
  const base = new THREE.Vector3().copy(stop.pos).addScaledVector(F, D).addScaledVector(U, .1); grupo.position.copy(base);
  { const m = new THREE.Matrix4().lookAt(stop.pos, grupo.position, U); qCara.setFromRotationMatrix(m); }   // +Z towards the camera
  let mx = 0, my = 0, gx = 0, gy = 0;
  addEventListener('pointermove', ev => { mx = ev.clientX / innerWidth - .5; my = ev.clientY / innerHeight - .5; }, { passive: true });

  /* ---------- every frame ---------- */
  const vaiven = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  let ancho = 0, alto = 0, kAntes = 0;
  function render(cam, dt, activo) {
    // the monitors: always (they cover the photo's), lit a little with the sketch's colour while it's out
    pantalla.color.copy(apagado).lerp(brillo, .045 * k);
    const a0 = renderer.autoClear; renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = a0;

    const sube = activo && kAntes <= k; kAntes = k;
    k = activo ? Math.min(1, k + dt / .6) : Math.max(0, k - dt * 3);   // leaving: gone in a third of a second (it floats over the sweep)
    const on = k > .6; css.domElement.classList.toggle('is-on', on); pie.classList.toggle('is-on', on); document.body.classList.toggle('cp-on', on);
    if (k < .002) { css.domElement.style.display = 'none'; if (!activo) { ct = 0; e = QUIETO ? 1 : 0; } return; }
    css.domElement.style.display = ''; void sube;

    // the cycle: together → opens to the side → together → the next sketch (a tap jumps to the next one)
    if (pendiente >= 0) { fade = Math.max(0, fade - dt / T_CAMBIO); if (fade === 0) { montar(pendiente); pendiente = -1; ct = QUIETO ? 0 : T_JUNTA * .5; } }
    else fade = Math.min(1, fade + dt / T_CAMBIO);
    if (!QUIETO && pendiente < 0) {
      ct += dt; const fin = T_JUNTA + T_ABRE + T_ABIERTA + T_CIERRA + T_FIN;
      if (ct >= fin) { pendiente = (cual + 1) % DISENOS.length; ct = fin; }
      e = ct < T_JUNTA ? 0 : ct < T_JUNTA + T_ABRE ? vaiven((ct - T_JUNTA) / T_ABRE) : ct < T_JUNTA + T_ABRE + T_ABIERTA ? 1
        : ct < fin - T_FIN ? 1 - vaiven((ct - T_JUNTA - T_ABRE - T_ABIERTA) / T_CIERRA) : 0;
    }

    // the size: from the screen (on a phone, as wide as it fits)
    const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    if (w !== ancho || h !== alto) { ancho = w; alto = h; css.setSize(w, h); }
    const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), aspect = w / h, a = aspect < 1 ? Math.min(.3, .4 * aspect) : Math.min(.3, .42 * aspect / (LW / LH));   // upright: as wide as 80 % of the screen
    grupo.scale.setScalar(2 * a * D * tan / LH);
    grupo.position.copy(base).addScaledVector(R, aspect < 1 ? .14 * D * tan * aspect * e : 0);   // upright: the open book moves right, so its far labels stay on screen

    // the turn: open, seen from the side and a little from above; the pointer tilts it
    const r = 1 - Math.exp(-dt * 4); gx += ((QUIETO ? 0 : mx) - gx) * r; gy += ((QUIETO ? 0 : my) - gy) * r;
    eul.set(.16 * e + gy * .2, (aspect < 1 ? -.42 : -.6) * e + gx * .45, 0);   // upright: turned less, so the open book stays on screen
    qGiro.setFromEuler(eul); grupo.quaternion.copy(qCara).multiply(qGiro);
    const ee = Math.round(e * 100) / 100;
    capas.forEach((c, j) => {
      const z = (j - 2) * HUECO * e + j * .8;
      c.obj.position.set(0, 0, z);
      c.eobj.position.set(-LW / 2 + 130, j % 2 ? -LH / 2 - 46 : LH / 2 + 46, z);   // above and below in turn: they never overlap
      c.el.style.opacity = (k * fade * (j === 1 ? e : 1)).toFixed(3);
      c.et.style.opacity = (k * fade * Math.max(0, (e - .6) / .4)).toFixed(3);
      if (ee !== eAntes) c.el.style.setProperty('--e', ee);
    });
    eAntes = ee;
    css.render(cssScene, cam);
  }
  const nada = () => {};
  return { scene, render, abierto: -1, total: 0, pick: () => -1, click: nada, rueda: () => false, arrastrar: nada, siguiente, ir, get cual() { return cual; } };
}
