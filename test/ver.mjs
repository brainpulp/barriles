// Cuadros sueltos: node test/ver.mjs <carpeta> <tipo> <nombre=condición>...
import { createRequire } from 'module'; import path from 'path'; import { pathToFileURL } from 'url';
const { chromium } = createRequire(path.resolve('../housemaker/node_modules/x.js'))('playwright'), [, , out, tipo, ...M] = process.argv;
const b = await chromium.launch({ executablePath: process.env.NAVEGADOR, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1400, height: 860 } });
p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => m.type() === 'error' && console.log('ERROR', m.text()));
await p.addInitScript(() => { window.__manual = true; }); await p.goto(pathToFileURL('index.html').href); if (tipo !== 'columna') await p.selectOption('#tipo', tipo);
await p.evaluate(() => document.getElementById('bl').click());
for (const m of M) { const [n, ...c] = m.split('='), r = await p.evaluate(c => { const a = window.__app, f = new Function('k', 'return ' + c); let i = 0; while (!f(a.k) && i++ < 9000) a.avanzar(1 / 120); a.pintarTodo(); return [a.k.V * 1000, a.k.th * 57.3, a.k.Qsale * 1000, a.k.t]; }, c.join('=')); console.log(n, r.map(x => +x.toFixed(1)).join(' | ')); await p.screenshot({ path: `${out}/${n}.png` }); }
await b.close();
