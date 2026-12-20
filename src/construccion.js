// Pestaña Construcción: ajustes con su medida real, soldaduras, materiales, armado y cargas.
import { Tanque } from './fisica.js';
import { M, AJUSTES, PIEZAS, BULONES, SOLD, PASOS, CARRERA, RADIOS, rigidezDe, radioDe, kgBastidor, alturaEje } from './herrajes.js';
const $ = i => document.getElementById(i), num = (v, d = 0) => v.toLocaleString('es-AR', { maximumFractionDigits: d, minimumFractionDigits: d }), rad = Math.PI / 180, G = 9.81;
export const pasoDe = id => PIEZAS.find(p => p.id === id)?.paso ?? 1;

export function crearConstruccion({ k, modelo, cambiar, alVer }) {
  const st = { t: 0, paso: 99, sel: null, cotas: true, sold: false, ang: null }, ui = {};
  // ---- ajustes: deslizador digital y medida del taller, los dos editables
  for (const A of AJUSTES) {
    const d = document.createElement('article'); d.className = 'aj'; const [lo, hi] = A.rango;
    d.innerHTML = `<h3>${A.t}</h3><div class="dos"><label><span>En la simulación</span><b class="dg"></b></label><label><span>En el taller</span>${A.lee ? '<b class="ms"></b>' : `<span class="mm"><input type="number" step="${A.paso}" aria-label="${A.t}, medida en ${A.u}"> ${A.u}</span>`}</label></div>
      <input type="range" min="${lo}" max="${hi}" step="${['inicio', 'duro', 'previa', 'bajoMitad'].includes(A.id) ? .5 : A.id === 'caudal' ? 10 : 1}" aria-label="${A.t}">
      <p class="fu"></p><p><b>Qué se mueve:</b> ${A.que}</p><p><b>Cómo se mide:</b> ${A.mide}</p>${A.fino ? `<p><b>Paso:</b> ${A.fino}</p>` : ''}${A.tol ? `<p><b>Precisión:</b> ${A.tol}</p>` : ''}`;
    $('aj').append(d); const R = d.querySelector('input[type=range]'), N = d.querySelector('input[type=number]'); ui[A.id] = { d, R, N, A };
    R.oninput = () => cambiar(A.id, +R.value);
    if (N) N.onchange = () => { // de la medida al ajuste digital: se busca por mitades
      const q = v => A.f({ ...k.p, [A.id]: v }), v = +N.value; let a = lo, b = hi; if (N.value === '') return pintar();
      if (A.saltos) { const r = RADIOS.reduce((m, r) => Math.abs(r * 1000 - v) < Math.abs(m * 1000 - v) ? r : m); return cambiar(A.id, Math.round(rigidezDe(r) * 10) / 10); }
      const sube = q(b) > q(a); for (let i = 0; i < 40; i++) { const m = (a + b) / 2; (q(m) < v) === sube ? a = m : b = m; } cambiar(A.id, Math.round((a + b) / 2 * 100) / 100);
    };
  }
  // ---- listas
  $('soldL').innerHTML = SOLD.map(s => `<tr><td><b class="sd">${s[0]}</b></td><td>${s[1]}${s[3] ? ' <em>crítica</em>' : ''}<small>${s[2]}</small></td></tr>`).join('');
  $('pasosL').innerHTML = PASOS.map((p, i) => `<li><button data-p="${i + 1}"><b>${p[0]}</b><small>${p[1]}</small></button></li>`).join('');
  $('bulL').innerHTML = BULONES.map(b => `<tr><td>${b[1]}</td><td>${b[0]}<small>${b[2]}</small></td></tr>`).join('');
  function listas() {
    const L = PIEZAS.map(p => p.id === 'lastre' ? { ...p, cant: Math.round(k.p.lastre) } : p);
    $('matL').innerHTML = L.map(p => `<tr data-id="${p.id}" tabindex="0"><td>${p.cant}</td><td>${p.nom}<small>${p.mat}${p.nota ? '. ' + p.nota : ''}</small></td><td>${p.corte ? num(p.corte) : '–'}</td><td>${num(p.kg * p.cant, 1)}</td></tr>`).join('');
    const m = {}; for (const p of L) if (p.corte && p.cant && /^(Caño|Planchuela|Ángulo|Redondo)/.test(p.mat)) m[p.mat] = (m[p.mat] ?? 0) + (p.corte + 4) * p.cant / 1000;
    $('comL').innerHTML = Object.entries(m).sort((a, b) => b[1] - a[1]).map(([q, l]) => { const b = /^Caño|^Ángulo|Planchuela 1|Planchuela 2"/.test(q) ? Math.ceil(l * 1.04 / 6) : 0; return `<tr><td>${q}</td><td>${num(l, 2)} m</td><td>${b ? b + (b > 1 ? ' barras' : ' barra') + ' de 6 m' : 'por corte'}</td></tr>`; }).join('');
    $('kgT').textContent = `Hierro y herrajes: unos ${num(L.filter(p => !/^bar[AB]|^mang$|reten/.test(p.id)).reduce((s, p) => s + p.kg * p.cant, 0))} kg.`;
  }
  // ---- cargas, con un vuelco simulado con estos ajustes
  let reloj = 0;
  function cuentas() {
    const E = Tanque.ensayo(k.p), K = { ...k.p };
    const um = (id, d) => { const t = new Tanque({ ...K, [id]: K[id] + d }).umbral(), u = new Tanque({ ...K, [id]: K[id] - d }).umbral(); return t && u ? (t - u) / 2 : null; };
    for (const [id, d, t] of [['bajoMitad', .5, 'Cada 5 mm cambia'], ['lastre', 1, 'Cada kilo cambia'], ['previa', .3, 'Una vuelta de tornillo cambia']]) { const v = um(id, d); ui[id].d.querySelector('.fu').textContent = v === null ? '' : `${t} unos ${num(Math.abs(v), 1)} L el punto de vuelco.`; }
    $('res').innerHTML = E.u === null ? '<b>Con estos ajustes no vuelca:</b> desborda parado. Bajá el eje o sacá lastre.' : `<b>Con estos ajustes</b> vuelca con ${num(E.u)} L, ${E.ang < 90 ? `pero queda a medias, en ${num(E.ang)}°, y tira solo una parte.` : `llega a ${num(E.ang)}° y cae a ${num(E.q)} L/s. ${E.duro > 50 ? `Toca el tope duro con ${num(E.duro / 2 / G)} kg por lado.` : 'No toca el tope duro.'}`} ${E.volvio ? 'Vuelve solo.' : '<b>No vuelve solo: falta lastre.</b>'}`;
    const V = E.u ?? E.cap, w = E.M ?? new Tanque(k.p).tq.M, P = (V + w) * G, buf = E.buf || 0, Fd = Math.hypot(P, buf), brazo = M.zR - M.zQ1 - M.b;
    const sM = Fd * brazo / (Math.PI * .04 ** 3 / 32) / 1e6, sL = P / 1.7 * .97 ** 2 / 2 / 14.76e-6 / 1e6, T = E.T || 0, fv = ((V * .55 + w) * G * M.xb1 + kgBastidor * G * (M.xb1 + .12)) / Math.max(T, 1);
    $('car').innerHTML = [
      ['Peso que gira, lleno', `${num(V + w)} kg`, `${num(V)} L de agua + ${num(w)} kg de barriles, jaula y lastre. Quieto, cada rodamiento lleva ${num((V + w) / 2)} kg.`],
      ['Cada rodamiento, en movimiento', `${num(Fd / G)} kg`, 'Peso más empuje del buffer, multiplicado por dos como margen de golpe. El rodamiento sobra en carga; lo que hay que cuidar es la soldadura del muñón.'],
      ['Muñón Ø40', `${num(sM)} MPa`, `Flexión entre el brazo y el rodamiento. El SAE 1045 cede cerca de 310: margen ${num(310 / sM, 1)}. Por cada centímetro que se aleje el rodamiento, la flexión sube ${num(1 / brazo)} %.`],
      ['Larguero 80 × 40', `${num(sL)} MPa`, `Barril horizontal y lleno, por dos. El caño cede cerca de 235: margen ${num(235 / sL, 1)}. Sin contar lo que ayudan los barriles.`],
      ['Amortiguador, cada uno', buf ? `${num(buf / 2 / G)} kg` : 'no trabaja', E.u ? `Se comprime hasta ${num(Math.max(0, Math.min(E.ang, k.p.duro) - k.p.inicio) * rad * radioDe(k.p.rigidez) * 1000)} mm de los ${CARRERA * 1000} disponibles. El último tramo lo frena el taco de goma interno.` : ''],
      ['Vuelco del bastidor entero', T > 50 ? `margen ${num(fv, 1)}` : '–', 'Con el agua en la punta, todo quiere caer hacia adelante. Con menos de 2 no alcanza el peso propio: anclar siempre las cuatro patas al hormigón.']]
      .map(r => `<tr><td>${r[0]}<small>${r[2]}</small></td><td>${r[1]}</td></tr>`).join('');
  }
  function pintar() {
    for (const id in ui) {
      const { d, R, N, A } = ui[id], v = k.p[id], [lo, hi] = A.rango, m = A.f(k.p), bien = v >= lo - .01 && v <= hi + .01; R.value = v; d.querySelector('.dg').textContent = A.dig(v);
      if (N) N.value = bien ? (A.paso < 1 ? m.toFixed(1) : Math.round(m)) : ''; else d.querySelector('.ms').textContent = `${num(m, 1)} ${A.u} en la balanza`;
      let av = bien ? '' : `Este valor no entra en el herraje: llega de ${num(lo)} a ${num(hi)}.`;
      if (id === 'rigidez' && bien) { const q = rigidezDe(radioDe(v)); if (Math.abs(q - v) > .6) av = `El agujero más cercano da ${num(q, 1)}. Para ${num(v, 1)} justo, resorte de ${num(19.4 * v / q, 1)} kg por cm en ese agujero.`; }
      if (id === 'duro') { const c = (v - k.p.inicio) * rad * radioDe(k.p.rigidez); if (c > CARRERA + .0005) av = `Entre los dos ángulos el amortiguador tendría que recorrer ${num(c * 1000)} mm y tiene ${CARRERA * 1000}. Acercá los ángulos o usá un agujero más cerca del eje.`; }
      let w = d.querySelector('.av'); if (av && !w) { w = document.createElement('p'); w.className = 'av'; d.querySelector('.dos').after(w); } if (w) av ? w.textContent = av : w.remove();
    }
    $('alt').textContent = `${num(alturaEje(k.a, k.p.lastre) * 1000)} mm`; listas(); clearTimeout(reloj); reloj = setTimeout(cuentas, 180);
  }
  // ---- vista
  function ver() {
    modelo.ver(st); alVer(st); const p = st.sel && PIEZAS.find(q => q.id === st.sel), n = st.paso < 99 ? PASOS[st.paso - 1] : null;
    $('fase').textContent = p ? p.nom : n ? `${st.paso}. ${n[0]}` : 'Tocá una pieza para ver qué es'; $('sub').textContent = p ? `${p.mat}${p.corte ? `, corte de ${num(p.corte)} mm` : ''}. ${p.cant ? `Cantidad: ${p.cant}.` : ''} ${p.nota}` : n ? n[1] : '';
    $('cPaso').textContent = st.paso < 99 ? `Paso ${st.paso} de ${PASOS.length}` : 'Todo armado'; document.querySelectorAll('#pasosL button').forEach(b => b.classList.toggle('on', +b.dataset.p === st.paso)); document.querySelectorAll('#matL tr').forEach(b => b.classList.toggle('on', b.dataset.id === st.sel));
    $('cCot').setAttribute('aria-pressed', st.cotas); $('cSol').setAttribute('aria-pressed', st.sold);
  }
  const ir = n => { st.paso = n < 1 || n > PASOS.length ? 99 : n; st.sel = null; ver(); };
  $('cMas').onclick = () => ir(st.paso === 99 ? 1 : st.paso + 1); $('cMen').onclick = () => ir(st.paso === 99 ? PASOS.length : st.paso - 1);
  $('cCot').onclick = () => { st.cotas = !st.cotas; ver(); }; $('cSol').onclick = () => { st.sold = !st.sold; ver(); };
  $('cExp').oninput = e => { st.t = +e.target.value / 100; ver(); }; $('cInc').oninput = e => { st.ang = +e.target.value; ver(); };
  $('pasosL').onclick = e => { const b = e.target.closest('button'); if (b) ir(+b.dataset.p === st.paso ? 99 : +b.dataset.p); };
  const elegir = id => { st.sel = id && id !== st.sel ? id : null; if (st.sel && pasoDe(id) > st.paso) st.paso = 99; ver(); };
  $('matL').onclick = e => elegir(e.target.closest('tr')?.dataset.id); $('matL').onkeydown = e => { if (e.key === 'Enter') elegir(e.target.closest('tr')?.dataset.id); };
  return { st, pintar, ver, elegir, ir };
}
