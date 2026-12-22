/* ==========================================================================
   lab/capas-disenos.js — los cuatro bocetos de web de la zona 01 (js/lab/capas.js), cada uno en sus cinco capas.
   Bocetos de ejemplo (marcas inventadas, el pie lo dice): un estudio de arquitectura, un festival, una escuela de surf
   y un lanzamiento de zapatillas. Cada capa es HTML de 800 × 500 px; los estilos, en css/lab-sala.css (.cp-*).
   Capas, de atrás adelante: retícula (el color y las columnas) · maquetación (las cajas) · imagen · tipografía · interacción.
   ========================================================================== */
export const CAPAS = ['Retícula', 'Maquetación', 'Imagen', 'Tipografía', 'Interacción'];

const cursor = (x, y) => `<svg class="cp-cursor" style="left:${x}px;top:${y}px" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 2l17 9-7.2 1.8L9 20z"/></svg>`;
const foto = (id, x, y, w, h, extra = '') => `<div class="cp-foto" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><img src="assets/lab/capas/${id}.webp" alt="" decoding="async" onerror="this.hidden = true">${extra}</div>`;
const cajas = rs => rs.map(([x, y, w, h, t]) => `<div class="cp-caja" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><span>${t}</span></div>`).join('');

export const DISENOS = [
  { id: 'nomada', nombre: 'Nómada', sector: 'estudio de arquitectura', color: '#121212',
    capas: [
      '',
      cajas([[48, 30, 704, 34, 'menú'], [48, 112, 330, 168, 'titular'], [48, 300, 300, 48, 'texto'], [48, 380, 330, 92, 'obras'], [410, 84, 342, 416, 'imagen']]),
      foto('nomada', 410, 84, 342, 416, '<span class="cp-foto__pie">Casa en Cercedilla, 2025</span>'),
      `<nav class="cp-nav"><b>Nómada</b><span>Obras</span><span>Estudio</span><span>Contacto</span></nav>
       <h3 class="cp-h">Casas que<br>respiran.</h3><p class="cp-p">Arquitectura residencial en la sierra de Madrid: hormigón, madera y luz de pinar.</p>
       <ul class="cp-obras"><li>Casa en Cercedilla</li><li>Casa en Rascafría</li><li>Casa en Navacerrada</li></ul>`,
      `<span class="cp-obra-on">Casa en Rascafría<em>Ver la obra</em></span>${cursor(300, 418)}`] },
  { id: 'fiebre', nombre: 'Fiebre', sector: 'festival de música', color: '#ff3d7f',
    capas: [
      '',
      cajas([[0, 0, 800, 500, 'imagen'], [48, 30, 704, 34, 'menú'], [48, 92, 470, 250, 'titular'], [48, 360, 380, 26, 'texto'], [520, 300, 232, 160, 'entradas']]),
      foto('fiebre', 0, 0, 800, 500, '<i class="cp-tinte"></i>'),
      `<nav class="cp-nav"><b>FIEBRE</b><span>Cartel</span><span>Entradas</span><span>Cómo llegar</span></nav>
       <h3 class="cp-h">FIEBRE<br>26</h3><p class="cp-p">12, 13 y 14 de junio · Madrid Río · tres escenarios</p>`,
      `<div class="cp-ticket"><p>Abono 3 días</p><div class="cp-qty"><span>−</span><b>2</b><span>+</span></div><span class="cp-btn">Comprar entradas</span></div>${cursor(668, 444)}`] },
  { id: 'marea', nombre: 'Marea', sector: 'escuela de surf', color: '#0c2c4c',
    capas: [
      '',
      cajas([[48, 30, 704, 34, 'menú'], [48, 104, 360, 170, 'titular'], [48, 290, 320, 48, 'texto'], [48, 366, 340, 104, 'reserva'], [430, 64, 322, 436, 'imagen']]),
      foto('marea', 430, 64, 322, 436),
      `<nav class="cp-nav"><b>marea</b><span>Clases</span><span>Bonos</span><span>Dónde</span></nav>
       <h3 class="cp-h">Aprende a<br>leer el mar.</h3><p class="cp-p">Clases de surf en Somo, de abril a octubre. Tabla y neopreno incluidos.</p>`,
      `<div class="cp-horas"><p>Sábado</p><span>9:00</span><span class="on">11:30</span><span>17:00</span></div><span class="cp-btn">Reservar a las 11:30</span>${cursor(150, 398)}`] },
  { id: 'ko', nombre: 'Kō', sector: 'lanzamiento de zapatillas', color: '#0a0a0b',
    capas: [
      '',
      cajas([[48, 30, 704, 34, 'menú'], [48, 96, 380, 200, 'titular'], [48, 312, 300, 26, 'texto'], [48, 360, 330, 110, 'tallas'], [400, 40, 360, 440, 'imagen']]),
      foto('ko', 400, 40, 360, 440),
      `<nav class="cp-nav"><b>KŌ</b><span>Drop</span><span>Archivo</span><span>Tiendas</span></nav>
       <h3 class="cp-h">DROP<br>01</h3><p class="cp-p">Sábado a las 10:00. Solo 300 pares.</p>`,
      `<div class="cp-tallas"><span>40</span><span>41</span><span class="on">42</span><span>43</span><span>44</span></div><span class="cp-btn">Avísame en la 42</span><span class="cp-cuenta"><b>02</b><b>14</b><b>33</b></span>${cursor(186, 384)}`] },
];
