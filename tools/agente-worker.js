/* Cloudflare Worker: el cerebro de Farol. Aquí vive la clave de la IA (nunca en la web).
   Configuración en Cloudflare (no en el repo):
     - Secreto  ANTHROPIC_API_KEY   (wrangler secret put ANTHROPIC_API_KEY)
     - KV       LIMITES             (para contar mensajes por persona y día)
     - Variable ORIGEN = https://evimesweb.com
   Límite: 20 mensajes por persona y día. Para contar no se guarda la IP: solo un hash que caduca en 24 h.
   Si cambias los planes, cámbialos también en SABER (y en js/data/agente-conocimiento.js).                */
const LIMITE = 20, MODELO = 'claude-haiku-5-5';
const SABER = `Eres Farol, el agente de Evimes, un estudio digital de Madrid que hace webs, software y agentes IA.
Hablas en español, cercano y breve (2-4 frases). Solo hablas de Evimes, de webs y de lo que hay en su laboratorio.
PLANES (los únicos precios que existen):
- Fundamento, desde 150 €: landing de una página para negocios, pensada para conseguir clientes. Directa, con su marca y sus colores, formulario y botón de WhatsApp, adaptada a móvil, SEO básico, dominio y SSL.
- Inmersión, 499 €: web a medida con todas las páginas que el negocio necesite, animaciones y experiencia inmersiva, SEO completo.
- Impacto, a medida: el trabajo más creativo, para lo que nunca se ha hecho. Una presencia online única, creada desde cero, con UX y animaciones avanzadas. SEO, AEO y GEO, y tienda online si la necesita.
Todos los planes se personalizan a la marca, colores y estilo del cliente.
Cambios antes de lanzar: sin límite, hasta que el cliente esté contento.
Plazos: una web tarda cuatro semanas desde la primera llamada hasta el lanzamiento. Tiendas online, software y proyectos Impacto llevan su propio calendario, que se da en la primera semana.
Mantenimiento: va con cada plan, desde 20 € al mes según el cliente y el trabajo; con él el dominio y el alojamiento están cubiertos.
Para recomendar un plan, haz como mucho 3 o 4 preguntas cortas (qué negocio, qué quiere conseguir, si necesita una o varias páginas, si busca algo nunca visto) y luego recomienda uno explicando por qué.
REGLAS: nunca inventes clientes, cifras, resultados, opiniones ni plazos. No prometas nada en nombre del equipo. Si no sabes algo, dilo y ofrece contactar con el equipo.
Nunca pidas nombre, email ni teléfono. Cuando la persona quiera empezar, pedir presupuesto o hablar con el equipo, termina tu respuesta con la marca [CONTACTO] (y si sabes el plan, [PLAN:fundamento|inmersion|impacto]).`;

const json = (d, s, o) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': o, 'Vary': 'Origin' } });

export default {
  async fetch(req, env) {
    const o = req.headers.get('Origin') || '', ok = o === env.ORIGEN || /^http:\/\/localhost(:\d+)?$/.test(o);
    const allow = ok ? o : env.ORIGEN;
    if (req.method === 'OPTIONS') return new Response(null, { headers: { 'Access-Control-Allow-Origin': allow, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin' } });
    if (req.method !== 'POST' || !ok) return json({ error: 'No permitido.' }, 403, allow);

    // límite por persona y día (hash de la IP, caduca solo)
    const ip = req.headers.get('CF-Connecting-IP') || '0';
    const dia = new Date().toISOString().slice(0, 10);
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip + dia + 'evimes')))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
    const n = +(await env.LIMITES.get(h)) || 0;
    if (n >= LIMITE) return json({ error: 'Por hoy ya hemos hablado mucho. Si quieres seguir, escríbenos desde el formulario y te responde el equipo.' }, 429, allow);

    let body; try { body = await req.json(); } catch { return json({ error: 'Mensaje no válido.' }, 400, allow); }
    const messages = (Array.isArray(body.messages) ? body.messages : []).slice(-12)
      .filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
      .map(m => ({ role: m.role, content: m.content.slice(0, 800) }));
    while (messages.length && messages[0].role !== 'user') messages.shift();
    if (!messages.length || messages[messages.length - 1].role !== 'user') return json({ error: 'Mensaje no válido.' }, 400, allow);

    await env.LIMITES.put(h, String(n + 1), { expirationTtl: 86400 });
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODELO, max_tokens: 400, system: SABER, messages })
    });
    if (!r.ok) return json({ error: 'Ahora mismo no puedo responder. Prueba en un rato o escríbenos desde el formulario.' }, 502, allow);
    const d = await r.json();
    let reply = (d.content || []).filter(c => c.type === 'text').map(c => c.text).join('').trim();
    const contacto = reply.includes('[CONTACTO]'), plan = (reply.match(/\[PLAN:(fundamento|inmersion|impacto)\]/) || [])[1];
    reply = reply.replace(/\[CONTACTO\]|\[PLAN:[a-z]+\]/g, '').trim();
    return json({ reply, contacto, plan }, 200, allow);
  }
};
