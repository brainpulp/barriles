// Capturas y prueba en navegador: NAVEGADOR=<chrome-headless-shell.exe> node test/pantalla.mjs <carpeta>
import { createRequire } from 'module'; import path from 'path'; import { pathToFileURL } from 'url';
const { chromium } = createRequire(path.resolve('../housemaker/node_modules/x.js'))('playwright'), out = process.argv[2];
const b = await chromium.launch({ executablePath: process.env.NAVEGADOR, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), err = [];
async function corrida(nom, vp, tipo, marcas) {
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: vp.width < 600 ? 2 : 1 });
  p.on('pageerror', e => err.push(e.message)); p.on('console', m => m.type() === 'error' && err.push(m.text())); p.on('request', r => /^http/.test(r.url()) && err.push('pide red: ' + r.url()));
  await p.addInitScript(() => { window.__manual = true; }); await p.goto(pathToFileURL('index.html').href); if (tipo) await p.selectOption('#tipo', tipo);
  for (const [n, cond] of marcas) {
    const r = await p.evaluate(c => { const a = window.__app, f = new Function('k', 'return ' + c); let i = 0; while (!f(a.k) && i++ < 9000) a.avanzar(1 / 120); a.pintarTodo(); return [a.k.V * 1000, a.k.th * 57.3, a.k.tor, a.k.t, i, a.fase()]; }, cond);
    console.log(nom, n, r.map(x => x.toFixed ? +x.toFixed(1) : x).join(' | ')); await p.screenshot({ path: `${out}/${nom}-${n}.png` });
  }
  return p;
}
const M = [['llenando', 'k.V>.22'], ['vuelco', 'k.th>1.05'], ['caudal', 'k.Qsale>.2'], ['buffer', 'k.volcadas==1&&k.tp.buf<-300'], ['maximo', 'k.tp.buf<-300&&k.w<=0'], ['vuelve', 'k.volcando&&k.w<-.1&&k.th<1.1'], ['ciclo2', 'k.volcadas==1&&k.quieto&&k.V>.1']];
const p = await corrida('col', { width: 1400, height: 860 }, '', M); await corrida('aco', { width: 1400, height: 860 }, 'acostados', M); await corrida('cel', { width: 390, height: 844 }, '', [M[1]]);
// botones y deslizadores de verdad, con la animación corriendo
const pon = (id, q) => p.locator('#c-' + id).fill(String(q));
await p.evaluate(() => { window.__manual = false; }); await p.click('#br'); await p.click('#bl');
await p.waitForFunction(() => window.__app.k.volcadas > 0 && window.__app.k.quieto, null, { timeout: 180000 }); console.log('Casi lleno: volcó y volvió:', await p.textContent('#hist'));
const w0 = await p.evaluate(() => window.__app.k.w); await p.click('#be'); console.log('empujón cambia el giro:', w0, '->', await p.evaluate(() => window.__app.k.w));
await pon('peso', 40); await pon('holgura', 600); console.log('soga:', await p.evaluate(() => [window.__app.k.p.peso, window.__app.k.p.holgura, window.__app.k.ang])); await pon('peso', 50); await pon('holgura', 690);
await pon('bajoMitad', 3); console.log(await p.textContent('#aviso')); await pon('bajoMitad', 20); await pon('lastre', 0); console.log(await p.textContent('#aviso'));
await p.click('#bp'); const t = await p.evaluate(() => window.__app.k.t); await p.waitForTimeout(600); console.log('pausa frena:', t === await p.evaluate(() => window.__app.k.t));
console.log('errores:', err.length ? err : 'ninguno'); await b.close();
