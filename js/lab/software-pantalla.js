/* ==========================================================================
   lab/software-pantalla.js — lo común de las dos secciones de la zona 03
   (js/lab/software-iso.js y software-codigo.js), desde antes-software.
   · pantalla(): la superficie animada encima de uno de los monitores del despacho.
     Va en su propia escena, dibujada después de la sala y de la foto 360°: su
     sitio está medido sobre la foto (el monitor de la foto y el 3D difieren 1–2 cm).
     Al pasar el ratón, un borde naranja de 1 px.
   · muelle(): el foco con un pelo de rebote, el mismo de las piezas de la zona 02.
   · centro(): dónde flota la sección en foco, delante de la cámara (también si
     se ha girado la vista): a la izquierda de la card en escritorio y encima de
     ella en móvil.
   · nombres(): el punto naranja + línea + nombre de cada capa, con las clases de
     los nombres del coche (.piezas-svg, .pieza-tag; sala.js los mete en la sala).
   ========================================================================== */
export const NARANJA = 0xff7a22;
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const vertical = () => innerWidth < innerHeight;

// la pantalla de un monitor del despacho: un plano emisivo con la vista previa (textura) y su borde
export function pantalla(THREE, { at, ancho, alto, rotY, mapa }) {
  const g = new THREE.Group(); g.position.copy(at); g.rotation.y = rotY;
  const mat = new THREE.MeshBasicMaterial({ map: mapa, toneMapped: false, transparent: true });
  const plano = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), mat); g.add(plano);
  const w = ancho / 2 + .004, h = alto / 2 + .004;
  const bordeM = new THREE.LineBasicMaterial({ color: NARANJA, transparent: true, opacity: 0, toneMapped: false });
  const borde = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-w, -h, .001), new THREE.Vector3(w, -h, .001), new THREE.Vector3(w, h, .001), new THREE.Vector3(-w, h, .001)]), bordeM);
  g.add(borde);
  let calor = 0, calorT = 0;
  return {
    g, plano,
    hover(on) { calorT = on ? 1 : 0; },
    // k: cuánto ha salido la sección (0 en la pantalla, 1 en foco) · fuera: otra sección en foco
    update(dt, k, fuera) {
      calor += (calorT - calor) * (1 - Math.exp(-dt * 12));
      const vis = Math.max(0, 1 - Math.max(0, k) * 1.6) * (1 - fuera);
      mat.opacity = vis; bordeM.opacity = calor * vis;
      g.visible = vis > .002;
    }
  };
}

// el muelle del foco (como ondas3d.js): devuelve el estado para leer s.f
export function muelle() {
  const s = { f: 0, v: 0, paso(on, dt) { s.v += ((on ? 1 : 0) - s.f) * 60 * dt; s.v *= Math.exp(-11 * dt); s.f += s.v * dt; return Math.min(1.1, Math.max(-.1, s.f)); } };
  return s;
}

// el punto delante de la cámara donde flota la sección en foco
export function centro(THREE) {
  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
  return (cam, out, D = 1.6) => {
    cam.getWorldDirection(fwd); right.crossVectors(fwd, cam.up).normalize(); up.crossVectors(right, fwd).normalize();
    const alto = 2 * D * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2), ancho = alto * cam.aspect;
    out.copy(cam.position).addScaledVector(fwd, D);
    if (vertical()) out.addScaledVector(up, alto * .07);          // móvil: entre lo de arriba y la card de abajo
    else out.addScaledVector(right, -Math.min(ancho * .09, 160 / innerWidth * ancho));   // escritorio: a la izquierda de la card
    return out;
  };
}

// la escala para que una sección de w × h (sus unidades) llene la vista a la distancia D sin tocar la card
export function cabe(THREE, cam, D, w, h) {
  const alto = 2 * D * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2), ancho = alto * cam.aspect;
  return Math.min((ancho * (vertical() ? .92 : .6)) / w, (alto * (vertical() ? .5 : .74)) / h);
}

// los nombres de las capas: punto + línea + etiqueta, proyectados cada fotograma
export function nombres(THREE, lista) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'piezas-svg'); svg.setAttribute('aria-hidden', 'true'); svg.style.opacity = 0; document.body.appendChild(svg);
  const v = new THREE.Vector3();
  const items = lista.map(n => { const el = document.createElement('span'); el.className = 'pieza-tag'; el.textContent = n.label; el.style.opacity = 0; document.body.appendChild(el);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line'), dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); dot.setAttribute('r', '3'); svg.append(line, dot);
    return { ...n, el, line, dot }; });
  let a = 0;
  return {
    // on: se ven · lado: 1 = a la derecha de cada punto, -1 = a la izquierda
    update(cam, dt, on) {
      a += ((on ? 1 : 0) - a) * (1 - Math.exp(-dt * 8));
      svg.style.opacity = a.toFixed(3);
      if (a < .01) { items.forEach(q => { q.el.style.opacity = 0; }); return; }
      const largo = vertical() ? 28 : 64;
      for (const q of items) {
        q.obj.getWorldPosition(v); v.project(cam);
        const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight, lx = x + q.lado * largo;
        q.line.setAttribute('x1', x); q.line.setAttribute('y1', y); q.line.setAttribute('x2', lx); q.line.setAttribute('y2', y);
        q.dot.setAttribute('cx', x); q.dot.setAttribute('cy', y);
        q.el.style.opacity = a.toFixed(3);
        q.el.style.transform = `translate(${lx}px, ${y}px) translate(${q.lado < 0 ? 'calc(-100% - 8px)' : '8px'}, -50%)`;
      }
    }
  };
}

// fuentes de los lienzos: la de la web (Schibsted) y una monoespaciada del sistema para el código
export const FUENTE = '"Schibsted Grotesk", "Schibsted Lateral", sans-serif';
export const MONO = 'ui-monospace, "SF Mono", "Cascadia Mono", Menlo, Consolas, monospace';
export const listas = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();

// resaltado de sintaxis mínimo: blanco, grises y naranja
const PAL = /\b(const|let|function|return|export|import|from|async|await|if|else|new)\b/;
export function tokens(linea) {
  const out = []; const re = /(\/\/.*$)|('[^']*'|"[^"]*"|`[^`]*`)|(\b\d[\d:.]*\b)|(\b[A-Za-z_]\w*\b)|(\s+)|([^\sA-Za-z_\d'"`]+)/g; let m;
  while ((m = re.exec(linea))) {
    const t = m[0];
    if (m[1]) out.push([t, '#5d6169']);
    else if (m[2]) out.push([t, '#ff9a4d']);
    else if (m[3]) out.push([t, '#ff7a22']);
    else if (m[4]) out.push([t, PAL.test(t) ? '#ff7a22' : /^[A-Z]/.test(t) ? '#f1efea' : linea.slice(m.index + t.length).trimStart().startsWith('(') ? '#f1efea' : '#b9bcc3']);
    else out.push([t, '#7c818a']);
  }
  return out;
}
