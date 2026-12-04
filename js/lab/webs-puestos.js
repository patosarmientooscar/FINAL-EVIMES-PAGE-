/* ==========================================================================
   lab/webs-puestos.js — zona 01 · Páginas web: la landing de producto viva DENTRO del monitor.
   · El monitor de la izquierda de la mesa enseña CÍTRICA (marca inventada): la lata en 3D girando
     (js/lab/lata3d.js), los colores alrededor, el titular, los sabores y el botón de compra. Se pinta en una
     textura (render target) cada fotograma, solo cerca de la mesa.
   · Al tocarlo, la cámara se pone de frente al monitor (como en la zona 03) y a su derecha salen las cards
     oscuras con lo que hacemos. La landing se puede usar: cambiar de sabor, comprar (cuenta en la cesta) y la lata
     se inclina hacia el puntero. El puntero se lleva a la landing por la UV de la propia pantalla: lo que tocas es
     exactamente lo que ves.
   · La versión entera, a pantalla completa y con el texto en HTML: laboratorio/citrica.html.
   API (la misma forma que software-puestos.js): { scene, render, pick, click, puesto, total, onPick, abierto }
   ========================================================================== */
import { createLata, SABORES } from './lata3d.js';

export function createWebs({ THREE, renderer, P, RoomEnvironment }) {
  const scene = new THREE.Scene(), ac = renderer.autoClear;
  const W = 1400, H = 768, k = W / 1440;            // the landing is drawn as on a 1440 × 790 laptop
  const TEXTO = [['La soda de mandarina', 'que no lleva azúcar.'], ['La soda de pomelo rosa', 'que no lleva azúcar.'], ['La soda de lima', 'que no lleva azúcar.']];
  const SUB = ['Mandarina, yuzu y burbujas finas. Solo fruta y agua con gas.', 'Pomelo rosa y un punto amargo. Solo fruta y agua con gas.', 'Lima, menta fresca y burbujas finas. Solo fruta y agua con gas.'];
  const LETRA = (w, px) => `${w} ${px * k}px 'Schibsted Lateral', 'Schibsted Grotesk', system-ui, sans-serif`;

  /* ---------- the landing, three layers into one texture: background (canvas) · the can (3D) · the page on top (canvas) ---------- */
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
  rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
  const lata = createLata({ THREE, renderer, RoomEnvironment }); lata.tam(W, H);
  const capa = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { c, g: c.getContext('2d'), t }; };
  const fondo = capa(), frente = capa();
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = t => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); const s = new THREE.Scene(); s.add(m); return s; };
  const fondoS = quad(fondo.t), frenteS = quad(frente.t);
  let sabor = 0, mezcla = 1, deSabor = 0, cesta = 0, hov = '', R = [], tick = 0;
  const col = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
  const pal = () => SABORES[sabor].fondo.map((c, i) => col(SABORES[deSabor].fondo[i], c, mezcla));
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const reg = (id, x, y, w, h) => R.push({ id, x, y, w, h });
  function pintarFondo() { const g = fondo.g, [c0, c1, c2] = pal();
    g.fillStyle = c0; g.fillRect(0, 0, W, H);
    const blob = (x, y, rx, c, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, c + Math.round(a * 255).toString(16).padStart(2, '0')); gr.addColorStop(1, c + '00'); g.fillStyle = gr; g.fillRect(0, 0, W, H); };
    blob(W * .12, H * .08, W * .55, c1, .85); blob(W * .92, H * .96, W * .5, c2, .9);
    // the sun behind the can
    const R0 = H * .32; g.fillStyle = c2 + '66'; g.beginPath(); g.arc(W / 2, H / 2, R0 * 1.1, 0, Math.PI * 2); g.fill(); g.fillStyle = c2; g.beginPath(); g.arc(W / 2, H / 2, R0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,.3)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = LETRA(900, 400); if ('letterSpacing' in g) g.letterSpacing = -22 * k + 'px';
    g.fillText('CÍTRICA', W / 2, H * .53); if ('letterSpacing' in g) g.letterSpacing = '0px'; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    fondo.t.needsUpdate = true; }
  function pintarFrente() { const g = frente.g, ink = '#1b0c04', crema = '#fff3e2', G = 46 * k; R = [];
    g.clearRect(0, 0, W, H);
    // nav
    g.fillStyle = ink; g.font = LETRA(900, 22); if ('letterSpacing' in g) g.letterSpacing = -1 * k + 'px'; g.fillText('CÍTRICA', G, 46 * k); if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.font = LETRA(500, 15); g.globalAlpha = .8; [['Sabores', 553], ['Cómo se hace', 642], ['Dónde comprar', 772]].forEach(([s, x]) => g.fillText(s, x * k, 44 * k)); g.globalAlpha = 1;
    const cx = W - G - 100 * k; rr(g, cx, 18 * k, 100 * k, 40 * k, 20 * k); g.lineWidth = 1.5 * k; g.strokeStyle = ink; g.stroke();
    g.font = LETRA(600, 14); g.fillText('Cesta', cx + 16 * k, 43 * k);
    const bx = cx + 74 * k, by = 38 * k, br = (10 + Math.max(0, tick) * 4) * k; g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill(); g.fillStyle = crema; g.font = LETRA(700, 11); g.textAlign = 'center'; g.fillText(String(cesta), bx, by + 4 * k); g.textAlign = 'left';
    // headline + sub (bottom left)
    g.fillStyle = ink; g.font = LETRA(800, 60); if ('letterSpacing' in g) g.letterSpacing = -2 * k + 'px';
    const L = [...TEXTO[sabor][0].split(/(?<=soda de) /), TEXTO[sabor][1]]; let y = H - 46 * k - 58 * k - L.length * 57 * k + 20 * k;
    L.forEach(l => { g.fillText(l, G, y); y += 57 * k; }); if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.font = LETRA(500, 17); g.globalAlpha = .82; g.fillText(SUB[sabor], G, H - 52 * k); g.globalAlpha = 1;
    // flavours (bottom centre)
    const fw = [124, 112, 92].map(v => v * k), tot = fw.reduce((a, b) => a + b) + 12 * k + 20 * k; let fx = W / 2 - tot / 2; const fy = H - 46 * k - 52 * k;
    g.fillStyle = 'rgba(27,12,4,.1)'; rr(g, fx, fy, tot, 52 * k, 26 * k); g.fill(); fx += 6 * k;
    SABORES.forEach((s, i) => { const w = fw[i], on = hov === 'sabor:' + i;
      if (i === sabor || on) { g.fillStyle = i === sabor ? crema : 'rgba(255,243,226,.45)'; rr(g, fx, fy + 6 * k, w, 40 * k, 20 * k); g.fill(); }
      g.fillStyle = s.lata; g.beginPath(); g.arc(fx + 20 * k, fy + 26 * k, 12 * k, 0, Math.PI * 2); g.fill(); g.strokeStyle = crema; g.lineWidth = 2 * k; g.stroke();
      g.fillStyle = ink; g.font = LETRA(600, 13); g.fillText(s.nombre.split(' ')[0], fx + 40 * k, fy + 31 * k); reg('sabor:' + i, fx, fy + 6 * k, w, 40 * k); fx += w + 6 * k; });
    // the buy (bottom right): price + the one button
    const bw = 232 * k, bh = 60 * k, bxx = W - G - bw, byy = H - 46 * k - bh + (hov === 'cta' ? -2 * k : 0);
    g.textAlign = 'right'; g.fillStyle = ink; g.font = LETRA(800, 22); g.fillText('18 €', W - G, byy - 16 * k); const pw = g.measureText('18 €').width;
    g.font = LETRA(600, 14); g.globalAlpha = .8; g.fillText('Pack de 12 latas', W - G - pw - 8 * k, byy - 17 * k); g.globalAlpha = 1; g.textAlign = 'left';
    g.shadowColor = 'rgba(27,12,4,.35)'; g.shadowBlur = 30 * k; g.shadowOffsetY = 12 * k; g.fillStyle = ink; rr(g, bxx, byy, bw, bh, bh / 2); g.fill(); g.shadowColor = 'transparent';
    g.fillStyle = crema; g.font = LETRA(700, 17); g.fillText('Comprar el pack', bxx + 28 * k, byy + 36 * k);
    g.fillStyle = pal()[0]; g.beginPath(); g.arc(bxx + bw - 32 * k, byy + bh / 2, 20 * k, 0, Math.PI * 2); g.fill();
    g.strokeStyle = ink; g.lineWidth = 2.2 * k; const ax = bxx + bw - 32 * k + (hov === 'cta' ? 3 * k : 0), ay = byy + bh / 2; g.beginPath(); g.moveTo(ax - 7 * k, ay); g.lineTo(ax + 7 * k, ay); g.moveTo(ax + 2 * k, ay - 5 * k); g.lineTo(ax + 7 * k, ay); g.lineTo(ax + 2 * k, ay + 5 * k); g.stroke();
    reg('cta', bxx, byy, bw, bh);
    frente.t.needsUpdate = true; }
  function elegir(i) { if (i === sabor) return; deSabor = sabor; sabor = i; mezcla = 0; lata.sabor(i); pintarFrente(); }
  function hit(x, y) { const r = R.find(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h); if (!r) return false;
    if (r.id === 'cta') { cesta++; tick = 1; } else elegir(+r.id.split(':')[1]); pintarFrente(); return true; }
  function sobre(x, y) { const r = x < 0 ? null : R.find(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h), id = r ? r.id : ''; if (id !== hov) { hov = id; pintarFrente(); } return !!r; }
  pintarFondo(); pintarFrente();
  if (document.fonts) document.fonts.ready.then(() => { pintarFondo(); pintarFrente(); });

  /* ---------- the screen on the left monitor of the desk (same transform as sala's monitor(1.5, 4.5, 0, .745), w .62) ---------- */
  const PUESTOS = [{ x: 1.5, y: 4.5, n: '01', k: 'Landing de producto' }];
  const mon = PUESTOS[0], hh = .62 * .58;
  const g0 = new THREE.Group(); g0.position.copy(P(mon.x, mon.y, .745)); scene.add(g0);
  mon.w = .60; mon.mesh = new THREE.Mesh(new THREE.PlaneGeometry(.60, hh - .03), new THREE.MeshBasicMaterial({ map: rt.texture, toneMapped: false, color: 0xdddddd }));
  mon.mesh.position.set(0, .17 + hh / 2 + .006, .0115); g0.add(mon.mesh);
  mon.top = new THREE.Object3D(); mon.top.position.set(0, .17 + hh + .012, .012); g0.add(mon.top);
  scene.updateMatrixWorld(true);

  /* ---------- DOM: the label over the monitor and, up close, the dark cards beside it ---------- */
  const tag = document.createElement('button'); tag.type = 'button'; tag.className = 'puesto-tag'; tag.innerHTML = `<span>${mon.n}</span>${mon.k}`; tag.setAttribute('aria-label', 'Landing de producto: ver de cerca');
  const cards = document.createElement('aside'); cards.className = 'web-cards'; cards.hidden = true; cards.setAttribute('aria-label', 'Qué hay en esta landing');
  cards.innerHTML = `<header><span>01 · Landing de producto</span><p>Un ejemplo hecho por Evimes, con una marca inventada. Pruébala en la pantalla: cambia de sabor o compra.</p></header>
    <ol>
      <li><b>Una sola acción</b><p>Todo lleva a «Comprar el pack»: un titular claro, un precio y un botón.</p></li>
      <li><b>El producto, en 3D</b><p>Gira, cambia de sabor y se inclina contigo. Se entiende sin leer.</p></li>
      <li><b>Ligera y para el móvil</b><p>Sin vídeos pesados: la lata se dibuja con código en el navegador.</p></li>
      <li><b>Tu marca, a medida</b><p>Colores, letra y tono de la marca. Nada de plantillas.</p></li>
    </ol>
    <footer><a href="laboratorio/citrica.html">Abrir la landing entera <span aria-hidden="true">→</span></a><a href="planes.html">Ver planes</a></footer>
    <button class="web-cards__x" type="button" aria-label="Volver a la mesa">×</button>`;
  for (const el of [tag, cards]) { for (const ev of ['wheel', 'pointerdown']) el.addEventListener(ev, e => e.stopPropagation()); document.body.appendChild(el); }
  let onPick = null, onCerrar = null, abierto = -1, hoverTag = false, mx = -1, my = -1;
  tag.addEventListener('click', e => { e.stopPropagation(); onPick && onPick(0); });
  tag.addEventListener('pointerenter', () => { hoverTag = true; }); tag.addEventListener('pointerleave', () => { hoverTag = false; });
  cards.querySelector('.web-cards__x').onclick = e => { e.stopPropagation(); onCerrar && onCerrar(); };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX; my = e.clientY; } }, { passive: true });

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const golpe = (e, cam) => { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam); return ray.intersectObject(mon.mesh, false)[0]; };
  const enLanding = h => h && h.uv ? { x: h.uv.x * W, y: (1 - h.uv.y) * H } : null;
  function pick(e, cam) { return golpe(e, cam) ? 0 : -1; }
  function click(e, cam) { if (abierto < 0) return false; const p = enLanding(golpe(e, cam)); return !!(p && hit(p.x, p.y)); }
  // up close: square in front of the screen, the monitor on the left and the cards on the right (camera and target move together)
  const c0 = new THREE.Vector3(), nrm = new THREE.Vector3(), q = new THREE.Quaternion();
  function puesto(i, aspecto = innerWidth / innerHeight) {
    mon.mesh.getWorldPosition(c0); nrm.set(0, 0, 1).applyQuaternion(mon.mesh.getWorldQuaternion(q));
    const medioH = aspecto >= 1 ? Math.atan(Math.tan(THREE.MathUtils.degToRad(29)) * aspecto) : THREE.MathUtils.degToRad(26);
    const ancho = aspecto >= 1 ? .6 : .92, d = mon.w / ancho / (2 * Math.tan(medioH)), vis = 2 * d * Math.tan(medioH);
    const lado = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    // landscape: the monitor on the left, the cards on the right · portrait: the monitor in the top fifth, the cards below
    const visV = 2 * d * (aspecto >= 1 ? Math.tan(THREE.MathUtils.degToRad(29)) : Math.tan(medioH) / aspecto);
    const mueve = aspecto >= 1 ? lado.multiplyScalar(vis * .17) : new THREE.Vector3(0, -(.5 - .22) * visV, 0);
    return { pos: c0.clone().addScaledVector(nrm, d).add(mueve), look: c0.clone().add(mueve) };
  }

  let activeK = 0, cerca = false; const v = new THREE.Vector3();
  const clock = { t: 0 };
  function render(cam, dt, activo) {
    activo = activo || abierto >= 0;
    activeK += ((activo ? 1 : 0) - activeK) * (1 - Math.exp(-dt * 4));
    cerca = cam.position.distanceTo(P(2.1, 4.5, 1)) < 3.6; g0.visible = cerca;
    if (!cerca) { tag.classList.remove('is-on'); cards.hidden = true; return; }
    // the pointer, on the landing (up close) or on the monitor (from the desk)
    let usa = false, sobreMon = false;
    if (mx >= 0) { const h = golpe({ clientX: mx, clientY: my }, cam); sobreMon = !!h && abierto < 0 && activo;
      if (abierto >= 0) { const p = enLanding(h); usa = sobre(p ? p.x : -1, p ? p.y : -1); if (p) lata.puntero(p.x / W * 2 - 1, p.y / H * 2 - 1); } }
    document.body.classList.toggle('soft-hot', activo && (sobreMon || hoverTag || usa));
    // the landing, into its texture
    clock.t += dt; mezcla = Math.min(1, mezcla + dt * 1.3); if (mezcla < 1 || clock.t < .1) pintarFondo();
    if (tick > 0) { tick = Math.max(0, tick - dt * 4); pintarFrente(); }
    lata.step(dt);
    const prev = renderer.getRenderTarget(), tm = renderer.toneMapping, ex = renderer.toneMappingExposure;
    renderer.setRenderTarget(rt); renderer.autoClear = true; renderer.clear();
    renderer.autoClear = false; renderer.render(fondoS, ortho); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.render(lata.scene, lata.camera); renderer.toneMapping = tm; renderer.toneMappingExposure = ex; renderer.render(frenteS, ortho);
    renderer.setRenderTarget(prev);
    mon.mesh.material.color.setScalar(abierto >= 0 || sobreMon ? 1 : .87);
    renderer.render(scene, cam); renderer.autoClear = ac;
    // the label over the monitor (hover; on touch screens always) and the cards up close
    const tactil = matchMedia('(hover: none)').matches, verTag = activeK > .5 && abierto < 0 && (tactil || sobreMon || hoverTag);
    tag.classList.toggle('is-on', verTag); tag.tabIndex = activeK > .5 && abierto < 0 ? 0 : -1;
    mon.top.getWorldPosition(v); v.project(cam); tag.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px, ${(1 - v.y) / 2 * innerHeight}px) translate(-50%, calc(-100% - 10px))`;
    cards.hidden = abierto < 0; cards.classList.toggle('is-on', abierto >= 0);
  }
  // where a pixel of the landing is on the page (client px): for checking that the landing and the screen line up
  function donde(ax, ay, cam) { const pw = mon.mesh.geometry.parameters, w = mon.mesh.localToWorld(new THREE.Vector3((ax / W - .5) * pw.width, (.5 - ay / H) * pw.height, 0)).project(cam);
    return { x: (w.x + 1) / 2 * innerWidth, y: (1 - w.y) / 2 * innerHeight }; }
  return { scene, render, pick, click, donde, puesto, total: 1,
    set onPick(f) { onPick = f; }, set onCerrar(f) { onCerrar = f; },
    set abierto(i) { abierto = i; }, get abierto() { return abierto; } };
}
