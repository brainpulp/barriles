import { Tanque, DEF, crearForma, liquido, descarga, CV, R, LB, RHO, G } from '../src/fisica.js';
import { M, XF, RADIOS, PIEZAS, jaula, salidaInicio, salidaDuro } from '../src/herrajes.js';
let mal = 0; const rad = Math.PI / 180;
const ok = (n, v, e, tol) => { const b = Math.abs(v - e) <= tol; if (!b) mal++; console.log(b ? 'OK ' : 'MAL', n, (+v).toFixed(4), 'esperado', (+e).toFixed(4), '±' + tol); };
const A = Math.PI * R * R, f = crearForma('columna');
ok('volumen columna (L)', f.vmax * 1000, A * 2 * LB * 1000, .5);
{ const th = .35, h = .9, l = liquido(f, .8, th, A * h), T = Math.tan(th);
  ok('x del centro de masa', l.x, R * R * T / (4 * h), 1e-4); ok('altura del centro de masa', l.p + .8, h / 2 + R * R * T * T / (8 * h), 1e-4); }
ok('barril acostado: medio tambor (m)', liquido(crearForma('acostados'), 0, 0, A / 2 * LB).niv, R, .002);
for (const tipo of ['columna', 'acostados']) {
  const F = crearForma(tipo);                                     // las dos formas de cortar coinciden a 45°
  for (const g of [45, 135]) { const p = liquido(F, .6, g * rad - 1e-6, .15), q = liquido(F, .6, g * rad + 1e-6, .15); ok(`${tipo} empalme a ${g}° (mm)`, Math.hypot(p.x - q.x, p.p - q.p) * 1000, 0, .3); }
  for (const g of [20, 60, 89, 100]) {                            // torque del agua = -dU/dθ con la superficie horizontal
    const k = new Tanque({ tipo }), th = g * rad, e = 1e-2; k.poner(.15, th);
    const U = t => { const l = liquido(k.f, k.a, t, .15); return RHO * .15 * G * (-l.x * Math.sin(t) + l.p * Math.cos(t)); };
    ok(`${tipo} torque a ${g}°`, k.torAgua, -(U(th + e) - U(th - e)) / (2 * e), 3); }
  // tanque + agua chapoteando, sin roces ni caudal ni topes: la energía total se conserva
  const k = new Tanque({ tipo, friccion: 0, caudal: 0, previa: -80, peso: 0, recorrido: 3000, lastre: 20, ola: 0 }); k.poner(.12, .6); k.y[1] += .25; k.evaluar();
  const E0 = k.E; let peor = 0, ec = 0; for (let i = 0; i < 10000; i++) { k.paso(1 / 1000); peor = Math.max(peor, Math.abs(k.E - E0)); ec = Math.max(ec, .5 * k.I * k.w ** 2); }
  ok(`${tipo} deriva de energía en 10 s (fracción)`, peor / ec, 0, .02);
}
// frecuencia del chapoteo contra la teoría lineal de un cilindro: w² = 1,841 g/R tanh(1,841 h/R)
for (const h of [.1, .6]) { const k = new Tanque({ bajoMitad: 12, previa: 0, caudal: 0, ola: 0 }); k.poner(A * h, 0); ok(`frecuencia de chapoteo con ${h} m (Hz)`, k.fSlosh, Math.sqrt(1.841 * G / R * Math.tanh(1.841 * h / R)) / 2 / Math.PI, .03); }
// derrame: vertedero Q = 1,705·ancho·h^1,5
{ const fa = crearForma('acostados'), a = .5, p = fa.H - a, q = h => descarga(fa, a, Math.PI / 2 - 1e-9, -.2 + h).Q;     // borde recto de 85 cm, boca vertical
  ok('vertedero recto, h = 20 cm (L/s)', q(.2) * 1000, CV * LB * .2 ** 1.5 * 1000, .01); ok('exponente de h', Math.log(q(.3) / q(.1)) / Math.log(3), 1.5, 1e-3);
  ok('parado al ras + 1 cm: todo el borde (L/s)', descarga(f, .73, 0, f.H - .73 + .01).Q * 1000, CV * 2 * Math.PI * R * .001 * 1000, .01);
  for (const [F, n] of [[f, 'redonda'], [fa, 'ranura']]) for (const h of [-.1, .1, .5]) { const g = e => descarga(F, .6, Math.PI / 2 + e, h).Q * 1000; ok(`boca ${n} empalme a 90° (L/s)`, g(-1e-6), g(1e-6), 1); } }
{ const k = new Tanque({ caudal: 0 }); k.poner(.416, 6 * rad); k.paso(.001); let s = 0; const V0 = k.V; for (let i = 0; i < 6000; i++) { const q = k.Qsale; k.paso(.001); s += (q + k.Qsale) / 2 * .001; } ok('lo que sale por la boca es lo que pierde el barril (L)', s * 1000, (V0 - k.V) * 1000, .05); }
// topes: la energía cinética de un tanque vacío lanzado contra la soga con contrapeso termina toda repartida entre lo que se puede medir
{ const k = new Tanque({ caudal: 0, friccion: 0, recorrido: 600, bajoMitad: 0, lastre: 0 }); k.poner(0, 83 * rad, 2); const E0 = k.E; let n = 0; while (k.w > 0 && n++ < 5000) k.paso(1 / 1000);
  ok("energía en la soga y el contrapeso (J)", k.eBuf + k.eResorte + k.E, E0, .9); ok('  sin llegar al duro (N)', k.dMax, 0, 0); }
{ const k = new Tanque({ caudal: 0, peso: 1, recorrido: 80 }); k.poner(0, 83 * rad, 3); for (let i = 0; i < 400; i++) k.paso(1 / 1000); ok('buffer flojo: toca el duro', k.dMax > 1000, 1, 0); }
// herrajes: cada medida del taller lleva al mismo ángulo que el ajuste digital
for (const g of [78, 85, 92]) for (const r of RADIOS) { const t = g * rad, e = salidaInicio(g, r) + M.b / 2; ok(`ataque a ${g}° (r ${r}): la punta llega al taco (mm)`, (r * Math.cos(t) - e * Math.sin(t)) * 1000, (XF + .025) * 1000, 1e-6); }
for (const g of [102, 110]) { const t = g * rad, x = M.xRiel + salidaDuro(g); ok(`tope duro a ${g}°: distancia al eje del brazo (mm)`, (-x * Math.sin(t) + M.rDuro * Math.cos(t)) * 1000, M.b / 2 * 1000, 1e-6); }
{ const T = Tanque.ensayo(DEF); ok('conjunto real: vuelca y vuelve', T.volvio, 1, 0); console.log('   ', JSON.stringify(T)); const j = jaula(.73), s = PIEZAS.filter(p => [4, 6].includes(p.paso) || p.id === 'manga').reduce((s, p) => s + p.kg * p.cant, 0); ok('peso de la jaula: física contra lista (kg)', j.m, s, 5); }
// convergencia: medio paso da el mismo vuelco
const ang = []; for (const dt of [1e-3, 5e-4]) { const k = new Tanque(); k.poner(.416, 6 * rad); let m = 0; for (let t = 0; t < 4; t += dt) { k.paso(dt); m = Math.max(m, k.th); } ang.push(m / rad); } ok('paso 1 ms vs 0,5 ms (ángulo máximo)', ang[0], ang[1], .05);
for (const tipo of ['columna', 'acostados']) {
  const c = new Tanque(tipo === 'columna' ? {} : { tipo, bajoMitad: 5, lastre: 20 }); let max = 0, min = 1, antes = 0, w = 0, b = 0, tv = 0, dur = 0; const t0 = Date.now();
  while (c.t < 900 && !(c.volcadas === 3 && c.quieto)) { const v = c.volcadas; c.paso(c.quieto ? .004 : .001); if (c.volcadas > v) { antes = c.V; min = 1; tv = c.t; } if (c.volcando) dur = c.t - tv; min = Math.min(min, c.V); max = Math.max(max, c.th); w = Math.max(w, c.w); b = Math.max(b, Math.abs(c.beta)); }
  ok(`${tipo} volcadas`, c.volcadas, 3, 0); ok('balance de agua (L)', (c.entro - c.salio - c.V) * 1000, 0, 1e-6);
  console.log(`    vuelca con ${(antes * 1000).toFixed(0)} L; empieza ${c.umbral()?.toFixed(0)} L; quedan ${(min * 1000).toFixed(1)} L; ángulo máx ${(max / rad).toFixed(1)}°; ω máx ${w.toFixed(2)} rad/s; agua hasta ${(b / rad).toFixed(0)}°; vuelco ${dur.toFixed(1)} s; pico ${(c.qMax * 1000).toFixed(0)} L/s; buffer ${c.fMax.toFixed(0)} N ${c.eBuf.toFixed(0)} J; duro ${c.dMax.toFixed(0)} N; ${c.t.toFixed(0)} s simulados en ${Date.now() - t0} ms`);
}
process.exit(mal ? 1 : 0);
