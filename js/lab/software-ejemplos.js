/* ==========================================================================
   lab/software-ejemplos.js — el código de ejemplo de la zona 03. INVENTADO
   (aspecto real, ningún dato de nadie: sin claves, emails ni URLs reales).
   · RESERVAS: la app de reservas que se escribe sola en "Creación de apps";
     cada paso dice en qué línea se monta su pieza en el móvil.
   · RIO: lo que baja por el código infinito (las reservas + fragmentos genéricos:
     funciones, rutas de una API y estilos).
   ========================================================================== */
export const RESERVAS = [
  '// reservas.jsx',
  'export function App() {',
  '  return (',
  '    <Pantalla titulo="Reserva">',
  '      <Boton alPulsar={crearReserva}>Reservar</Boton>',
  '      <ListaHoras horas={horas} />',
  '    </Pantalla>',
  '  );',
  '}',
  '',
  "const horas = ['10:00', '11:30', '13:00', '17:30'];",
  '',
  'async function crearReserva(hora) {',
  "  return api.post('/reservas', { hora });",
  '}',
  '',
  "const tema = { marca: '#ff7a22', fondo: '#f7f5f1' };",
];
// la pieza del móvil que aparece al terminar de escribirse cada línea
export const PASOS = [{ linea: 4, pieza: 'boton' }, { linea: 10, pieza: 'horas' }, { linea: 16, pieza: 'marca' }];

export const RIO = [
  ...RESERVAS.filter(l => l.trim()),
  "router.get('/reservas', listarReservas);",
  "router.post('/reservas', validar, crearReserva);",
  "router.delete('/reservas/:id', cancelarReserva);",
  'export async function listarReservas(req, res) {',
  '  const dia = req.query.dia ?? hoy();',
  '  const lista = await db.reservas.where({ dia });',
  '  res.json(lista.map(aPublica));',
  '}',
  'function aPublica({ id, hora, estado }) {',
  '  return { id, hora, estado };',
  '}',
  'const libres = horas.filter(h => !ocupadas.has(h));',
  'if (!libres.length) return avisar("Sin huecos");',
  '.boton { background: var(--marca); }',
  '.boton:hover { transform: translateY(-1px); }',
  '.lista { display: grid; gap: 8px; }',
  ':root { --marca: #ff7a22; --tinta: #16130f; }',
  'export const validar = esquema({ hora: texto });',
  'const total = reservas.reduce((n, r) => n + r.plazas, 0);',
  'useEffect(() => { cargar(dia); }, [dia]);',
  'const [dia, setDia] = useState(hoy());',
  'function hoy() { return new Date().toISOString().slice(0, 10); }',
  "await cola.enviar('recordatorio', { id, hora });",
  'export default { listar, crear, cancelar };',
  "test('no reserva una hora ocupada', async () => {",
  '  expect(await crear(ocupada)).toBe(false);',
  '});',
  'const cache = new Map();',
  'if (cache.has(dia)) return cache.get(dia);',
  "app.use('/api', router);",
  'app.listen(puerto);',
];
