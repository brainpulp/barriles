// Prueba de la pestaña Construcción: NAVEGADOR=<exe> node test/construccion.mjs <carpeta>
import { createRequire } from 'module'; import path from 'path'; import { pathToFileURL } from 'url';
const { chromium } = createRequire(path.resolve('../housemaker/node_modules/x.js'))('playwright'), out = process.argv[2], err = [];
const b = await chromium.launch({ executablePath: process.env.NAVEGADOR, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const abrir = async vp => {
  const p = await b.newPage({ viewport: vp }); p.setDefaultTimeout(60000); p.on('pageerror', e => err.push(e.message)); p.on('console', m => m.type() === 'error' && err.push(m.text()));
  await p.addInitScript(() => { window.__manual = true; }); await p.goto(pathToFileURL('index.html').href); await p.click('#tCon'); await p.waitForTimeout(800); return p;
};
const foto = async (p, n) => { await p.evaluate(() => window.__app.pintarTodo()); await p.screenshot({ path: `${out}/${n}.png` }); };
const pon = (p, id, v) => p.evaluate(([id, v]) => { const i = document.getElementById(id); i.value = v; i.oninput({ target: i }); }, [id, v]);
const p = await abrir({ width: 1400, height: 860 }); await foto(p, 'c-armado'); console.log(await p.textContent('#res')); console.log((await p.innerText('#car')).replace(/\s*\n\s*/g, ' | '));
const num = i => p.locator('#aj article').nth(i).locator('input[type=number]');
for (const [i, id] of ['bajoMitad', 'previa', 'lastre', 'peso', 'recorrido', 'holgura'].entries()) { // medida -> digital -> medida
  const val = () => p.evaluate(i => window.__app.k.p[i], id), v = await val(), m = await num(i).inputValue(), q = [];
  for (const x of [String(+m + 5), m]) { await num(i).fill(x); await num(i).press('Tab'); q.push(x + ' = ' + await val()); } console.log(id, v, '->', m, '| escribiendo:', q.join(' ; '));
}
await pon(p, 'cInc', 104); await foto(p, 'c-inclinado'); await pon(p, 'cInc', 5); await pon(p, 'cExp', 100); await foto(p, 'c-separado'); await pon(p, 'cExp', 0);
await p.click('#cSol'); await p.click('#cCot'); await foto(p, 'c-soldaduras'); await p.click('#cSol'); await p.click('#cCot');
for (const n of [1, 4, 6, 8]) { await p.locator('#pasosL button').nth(n - 1).click(); await foto(p, 'c-paso' + n); }
await p.locator('#matL tr').nth(20).click(); await foto(p, 'c-pieza'); await p.click('#tSim'); await foto(p, 'c-vuelta');
const c = await abrir({ width: 390, height: 844 }); await foto(c, 'c-cel'); console.log('desborde horizontal:', await c.evaluate(() => document.documentElement.scrollWidth - innerWidth));
console.log('errores:', err.length ? err : 'ninguno'); await b.close();
