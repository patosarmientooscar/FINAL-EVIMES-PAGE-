/* ==========================================================================
   version.js — pone ?v=<huella> a cada css y js propio en todos los HTML (y a
   los import() de js/home.js). La huella sale del contenido: si un archivo
   cambia, cambia su dirección y ningún navegador mezcla el HTML nuevo con un
   CSS o un JS viejo que tenía guardado.
   PÁSALO SIEMPRE antes de publicar:  node tools/version.js
   ========================================================================== */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const raiz = path.join(__dirname, '..');
const leer = f => fs.readFileSync(f, 'utf8');
const huella = f => crypto.createHash('sha1').update(leer(f).replace(/\r\n/g, '\n')).digest('hex').slice(0, 8);
const guardar = (f, a, b) => { if (a !== b) { fs.writeFileSync(f, b); return 1; } return 0; };
let n = 0;

// 1) lo que importa home.js (antes que su propia huella)
const home = path.join(raiz, 'js/home.js'), h = leer(home);
n += guardar(home, h, h.replace(/import\('\.\/([\w-]+\.js)(?:\?v=\w+)?'\)/g, (_, f) => `import('./${f}?v=${huella(path.join(raiz, 'js', f))}')`));

// 2) los HTML (los de laboratorio/ llevan <base href="../">: mismas rutas)
for (const d of ['.', 'laboratorio']) for (const f of fs.readdirSync(path.join(raiz, d)).filter(f => f.endsWith('.html'))) {
  const p = path.join(raiz, d, f), t = leer(p);
  n += guardar(p, t, t.replace(/((?:href|src)=")((?:css|js)\/[\w./-]+\.(?:css|js))(?:\?v=\w+)?(")/g, (todo, a, r, z) => {
    const real = path.join(raiz, r);
    return fs.existsSync(real) ? `${a}${r}?v=${huella(real)}${z}` : todo;
  }));
}
console.log(n ? `${n} archivos con direcciones nuevas` : 'Todo al día');
