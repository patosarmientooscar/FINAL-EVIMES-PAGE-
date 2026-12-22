/* ==========================================================================
   lab/capas-disenos.js — los cuatro bocetos de web de la zona 01 (js/lab/capas.js), cada uno en sus cinco capas.
   Bocetos de ejemplo (marcas inventadas, el pie lo dice): un estudio de arquitectura, un festival, una escuela de surf
   y un lanzamiento de zapatillas. Cada capa es HTML de 800 × 500 px; los estilos, en css/lab-sala.css (.cp-*).
   Capas, de atrás adelante: retícula (el color y las columnas) · maquetación (las cajas) · imagen · tipografía · interacción.
   ========================================================================== */
export const CAPAS = ['Retícula', 'Maquetación', 'Imagen', 'Tipografía', 'Interacción'];

const cursor = (x, y) => `<svg class="cp-cursor" style="left:${x}px;top:${y}px" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 2l17 9-7.2 1.8L9 20z"/></svg>`;
const cajas = rs => rs.map(([x, y, w, h, t]) => `<div class="cp-caja" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><span>${t}</span></div>`).join('');

export const DISENOS = [
  { id: 'nomada', nombre: 'Nómada', sector: 'estudio de arquitectura', color: '#121212',
    capas: [
      '',
      cajas([[48, 30, 704, 34, 'menú'], [48, 120, 360, 200, 'titular'], [48, 345, 300, 40, 'texto'], [48, 405, 140, 46, 'botón'], [430, 90, 330, 410, 'imagen']]),
      `<div class="cp-arco"></div><div class="cp-sol"></div><div class="cp-raya"></div>`,
      `<nav class="cp-nav"><b>NÓMADA</b><span>Obras</span><span>Estudio</span><span>Contacto</span></nav>
       <h3 class="cp-h">Casas que<br>respiran.</h3><p class="cp-p">Arquitectura residencial en la sierra de Madrid.</p>`,
      `<span class="cp-btn">Ver obras</span>${cursor(160, 436)}`] },
  { id: 'fiebre', nombre: 'Fiebre', sector: 'festival de música', color: '#ff3d7f',
    capas: [
      '',
      cajas([[48, 30, 704, 34, 'menú'], [48, 96, 430, 270, 'titular'], [48, 378, 320, 30, 'texto'], [48, 420, 160, 50, 'botón'], [470, 60, 300, 300, 'imagen']]),
      `<div class="cp-disco"></div><div class="cp-aro a1"></div><div class="cp-aro a2"></div>`,
      `<nav class="cp-nav"><b>FIEBRE</b><span>Cartel</span><span>Entradas</span><span>Info</span></nav>
       <h3 class="cp-h">FIEBRE<br>26</h3><p class="cp-p">12, 13 y 14 de junio. Madrid Río.</p>`,
      `<span class="cp-btn">Entradas</span>${cursor(186, 452)}`] },
  { id: 'marea', nombre: 'Marea', sector: 'escuela de surf', color: '#0c2c4c',
    capas: [
      '',
      cajas([[48, 30, 704, 34, 'menú'], [48, 110, 400, 190, 'titular'], [48, 322, 340, 40, 'texto'], [48, 392, 190, 50, 'botón'], [470, 70, 290, 300, 'imagen']]),
      `<div class="cp-sol2"></div><svg class="cp-olas" viewBox="0 0 800 220" preserveAspectRatio="none" aria-hidden="true">
         <path d="M0 60 Q100 10 200 60 T400 60 T600 60 T800 60"/><path d="M0 110 Q100 60 200 110 T400 110 T600 110 T800 110"/>
         <path d="M0 160 Q100 110 200 160 T400 160 T600 160 T800 160"/></svg>`,
      `<nav class="cp-nav"><b>marea</b><span>Clases</span><span>Bonos</span><span>Dónde</span></nav>
       <h3 class="cp-h">Aprende a<br>leer el mar.</h3><p class="cp-p">Clases de surf en Somo, de abril a octubre.</p>`,
      `<span class="cp-btn">Reservar clase</span>${cursor(214, 424)}`] },
  { id: 'ko', nombre: 'Kō', sector: 'lanzamiento de zapatillas', color: '#0a0a0b',
    capas: [
      '',
      cajas([[48, 30, 704, 34, 'menú'], [48, 100, 420, 220, 'titular'], [48, 336, 300, 30, 'texto'], [48, 400, 150, 50, 'botón'], [440, 80, 330, 330, 'imagen']]),
      `<div class="cp-suela"></div><div class="cp-franja f1"></div><div class="cp-franja f2"></div>`,
      `<nav class="cp-nav"><b>KŌ</b><span>Drop</span><span>Archivo</span><span>Tiendas</span></nav>
       <h3 class="cp-h">DROP<br>01</h3><p class="cp-p">Sábado a las 10:00. Solo 300 pares.</p>`,
      `<span class="cp-btn">Avísame</span><span class="cp-cuenta"><b>02</b><b>14</b><b>33</b></span>${cursor(170, 430)}`] },
];
