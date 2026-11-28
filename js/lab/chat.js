/* El chat con Farol: una card blanca junto al agente.
   - Con endpoint (la función serverless con la clave, js/config.js → agente.url) habla con la IA de verdad.
   - Sin endpoint responde con lo que hay en agente-conocimiento.js (respuestas fijas, nada inventado).
   - Nunca pide datos personales: para contactar abre la tarjeta de contacto (va directa, no pasa por la IA).
   Todo el texto se pinta con textContent (nada de HTML que venga de fuera).                                  */
export function createChat({ farol, saber, endpoint = '', contacto = 'contacto.html' }) {
  const el = document.createElement('section');
  el.className = 'chat'; el.setAttribute('aria-label', 'Chat con Farol, el agente de Evimes'); el.hidden = true;
  el.innerHTML = `
    <header class="chat__cab">
      <span class="chat__punto" aria-hidden="true"></span>
      <div><b>Farol</b><span>Agente de Evimes</span></div>
      <button class="chat__min" type="button" aria-label="Minimizar el chat">–</button>
    </header>
    <ol class="chat__lista" aria-live="polite"></ol>
    <div class="chat__chips"></div>
    <form class="chat__form">
      <label class="sr-only" for="chat-in">Escribe a Farol</label>
      <input id="chat-in" name="q" autocomplete="off" maxlength="400" placeholder="Pregúntame lo que quieras…">
      <button type="submit" aria-label="Enviar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h14M13 6l6 6-6 6"/></svg></button>
    </form>`;
  document.body.appendChild(el);
  const lista = el.querySelector('.chat__lista'), chips = el.querySelector('.chat__chips'), form = el.querySelector('form'), input = form.q;
  const historial = [];   // { role: 'user' | 'assistant', content }
  let ocupado = false;

  const fila = (quien, texto = '') => {
    const li = document.createElement('li'); li.className = 'chat__msg chat__msg--' + quien;
    const p = document.createElement('p'); p.textContent = texto; li.appendChild(p); lista.appendChild(li);
    lista.scrollTop = lista.scrollHeight; return p;
  };
  // Farol "habla": el texto aparece palabra a palabra mientras la cara late
  function dice(texto) {
    return new Promise(res => {
      const p = fila('farol'); const pal = texto.split(/(\s+)/); let i = 0; farol.setState('talk');
      const paso = () => { p.textContent += pal.slice(i, i + 2).join(''); i += 2; lista.scrollTop = lista.scrollHeight;
        if (i < pal.length) setTimeout(paso, 45); else { farol.setState('idle'); res(); } };
      paso();
    });
  }
  function tarjetaContacto(plan) {
    const li = document.createElement('li'); li.className = 'chat__msg chat__msg--farol chat__msg--card';
    const a = document.createElement('a'); a.className = 'chat__cta'; a.href = contacto + (plan ? '?plan=' + plan : '');
    a.textContent = 'Abrir el formulario de contacto';
    const p = document.createElement('p'); p.textContent = 'Tus datos van directos al equipo, no pasan por mí.';
    li.append(a, p); lista.appendChild(li); lista.scrollTop = lista.scrollHeight;
  }
  function ponChips(list) {
    chips.replaceChildren(...list.map(t => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => enviar(t); return b; }));
    lista.scrollTop = lista.scrollHeight;
  }

  // ---------- sin IA: respuestas fijas con lo que Oscar ha decidido ----------
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function local(q) {
    const t = norm(q), P = saber.planes, plan = id => P.find(x => x.id === id);
    const uno = x => `${x.nombre} (${x.precio}): ${x.que}`;
    if (/fundamento/.test(t)) return { r: uno(plan('fundamento')) + ' ' + saber.todos };
    if (/inmersion/.test(t)) return { r: uno(plan('inmersion')) + ' ' + saber.todos };
    if (/impacto/.test(t)) return { r: uno(plan('impacto')) + ' ' + saber.todos };
    if (/manten|mensual|al mes|dominio|hosting|alojamiento/.test(t)) return { r: saber.mantenimiento };
    if (/cambio|revision|retoque/.test(t)) return { r: saber.cambios };
    if (/plazo|tarda|cuando|tiempo|semana/.test(t)) return { r: saber.plazos };
    if (/contact|empezar|presupuesto|hablar con|llamar|whatsapp|email|correo/.test(t)) return { r: 'Perfecto. Déjanos tus datos en el formulario y te escribimos nosotros.', contacto: true };
    if (/precio|plan|cuesta|cuanto|tarifa|vale/.test(t)) return { r: 'Tenemos tres planes. ' + P.map(uno).join(' ') + ' Mantenimiento desde 20 € al mes.' };
    if (/^(hola|buenas|hey|ey)\b/.test(t)) return { r: '¡Hola! Soy Farol. Te cuento cómo trabajamos, qué plan te encaja o te ayudo a contactar con el equipo.' };
    return { r: 'Eso todavía no lo sé responder bien. Puedo contarte los planes, el mantenimiento o ponerte en contacto con el equipo.', contacto: false };
  }

  async function enviar(texto) {
    texto = (texto || '').trim(); if (!texto || ocupado) return;
    ocupado = true; input.value = ''; chips.replaceChildren();
    fila('tu', texto); historial.push({ role: 'user', content: texto });
    farol.setState('think');
    let res;
    if (endpoint) {
      try {
        const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: historial.slice(-12) }) });
        const d = await r.json().catch(() => ({}));
        res = r.ok && d.reply ? { r: d.reply, contacto: !!d.contacto, plan: d.plan } : { r: d.error || 'Ahora mismo no puedo responder. Prueba en un rato o escríbenos desde el formulario.', contacto: true };
      } catch (e) { res = { r: 'No me llega la conexión. Si quieres, escríbenos desde el formulario.', contacto: true }; }
    } else { await new Promise(r => setTimeout(r, 700)); res = local(texto); }
    historial.push({ role: 'assistant', content: res.r });
    await dice(res.r);
    if (res.contacto) tarjetaContacto(res.plan);
    ponChips(['¿Qué plan me encaja?', 'Mantenimiento', 'Quiero empezar']);
    ocupado = false; input.focus({ preventScroll: true });
  }
  form.addEventListener('submit', e => { e.preventDefault(); enviar(input.value); });
  el.querySelector('.chat__min').onclick = () => cerrar();
  // the room listens to the wheel and the arrows: inside the chat they belong to the chat
  for (const ev of ['wheel', 'keydown', 'pointerdown']) el.addEventListener(ev, e => e.stopPropagation());

  let saludado = false;
  function abrir() {
    el.hidden = false; requestAnimationFrame(() => el.classList.add('is-on'));
    if (!saludado) { saludado = true; ocupado = true; dice('Hola, soy Farol, el agente de Evimes. ¿En qué te ayudo?').then(() => { ocupado = false; ponChips(['¿Qué planes tenéis?', '¿Cuánto cuesta el mantenimiento?', 'Quiero empezar']); }); }
  }
  function cerrar() { el.classList.remove('is-on'); setTimeout(() => { if (!el.classList.contains('is-on')) el.hidden = true; }, 450); }
  return { el, abrir, cerrar, get abierto() { return el.classList.contains('is-on'); } };
}
