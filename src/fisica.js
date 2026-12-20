// Física del tanque basculante, en SI. Dos cuerpos acoplados: el tanque (θ) y el agua (ψ), más el volumen V.
//   θ = inclinación del tanque; ψ = inclinación del tanque respecto de la superficie del agua; β = ψ-θ = pendiente del agua en el mundo.
//   Caudal que sale: sexta variable, sigue al vertedero con la inercia del agua.
//   Punto (x, p=h-eje) del tanque -> mundo: X = x cosθ + p sinθ ; Y = -x sinθ + p cosθ
// Lagrangiano: T = ½(It+Il)ω² + A ω ψ' + ½ B ψ'² ;  U = pesos × alturas.  Se integra con Runge-Kutta 4.
import { jaula, hLastre, angSoga, SOGA_PROV } from './herrajes.js';
export const G = 9.81, RHO = 1000;
export const R = 0.286, LB = 0.85;           // interior de un tambor de 200 L (exterior ~58 x 88 cm)
export const R_EXT = 0.29, LB_EXT = 0.88;
export const ESTIRA = .015, POLEA = .08;      // la soga estira 15 mm hasta tomar todo el peso; roce de la roldana (fracción)
const MASA_TAMBOR = 15, N = 160, NH = 320, BOCA = 0.2, rad = Math.PI / 180;
const K_DURO = 1.5e6, B_MAX = 15 * rad, PROG = 2, K_APOYO = 7000, C_APOYO = 700, L_APOYO = 6 * rad;

export function crearForma(tipo) {
  const col = tipo === 'columna', dx = 2 * R / N, t = BOCA, tiras = [], filas = [];
  const H = col ? 2 * LB : 3 * R + Math.sqrt(R * R - t * t), boca = col ? R : t; let vmax = 0;
  for (let i = 0; i < N; i++) {              // tiras paralelas al largo: sirven con la superficie tendida
    const x = -R + (i + .5) * dx, s = Math.sqrt(R * R - x * x), abierta = col || Math.abs(x) < t;
    const w = col ? 2 * s : LB, iv = col ? [[0, H]] : abierta ? [[R - s, H]] : [[R - s, R + s], [3 * R - s, 3 * R + s]];
    for (const [a, b] of iv) vmax += (b - a) * w * dx;
    tiras.push({ x, w: w * dx, iv, abierta });
  }
  for (let i = 0; i < NH; i++) {             // rodajas transversales: sirven con la superficie casi paralela al largo
    const h = (i + .5) * H / NH, q = y => Math.sqrt(Math.max(0, R * R - (h - y) ** 2));
    filas.push({ h, b: col ? R : Math.max(q(R), q(3 * R), h > R ? t : 0) });
  }
  const labio = [];                          // borde de la boca: x, largo dl y hacia dónde mira (cf = 1 adelante, -1 atrás, 0 costado)
  if (col) for (let i = 0; i < 240; i++) { const q = 2 * Math.PI * (i + .5) / 240; labio.push({ x: R * Math.cos(q), dl: 2 * Math.PI * R / 240, cf: Math.cos(q) }); }
  else { for (let i = 0; i < 40; i++) labio.push({ x: -t + (i + .5) * t / 20, dl: 2 * t / 20, cf: 0 }); for (const g of [1, -1]) labio.push({ x: g * t, dl: LB, cf: g }); }
  return { tipo, col, H, boca, tiras, filas, labio, vmax, dx, dh: H / NH };
}

// Agua por debajo del nivel n, con la superficie a ψ: volumen, centro, inercia y área de superficie
function corte(f, a, psi, n, o) {
  const c = Math.cos(psi), s = Math.sin(psi); let V = 0, Mx = 0, Mp = 0, I = 0, S = 0;
  if (Math.abs(c) >= Math.abs(s)) {
    for (const q of f.tiras) {
      const lim = (n + q.x * s) / c;
      for (const iv of q.iv) {
        let lo = iv[0] - a, hi = iv[1] - a;
        if (lim > lo && lim < hi) S += q.w;
        if (c > 0) { if (lim < hi) hi = lim; } else if (lim > lo) lo = lim;
        if (hi <= lo) continue;
        const d = (hi - lo) * q.w; V += d; Mx += d * q.x; Mp += d * (hi + lo) / 2; I += d * (q.x * q.x + (hi * hi + hi * lo + lo * lo) / 3);
      }
    }
    S /= Math.abs(c);
  } else {
    const sg = s > 0 ? 1 : -1;
    for (const q of f.filas) {
      const p = q.h - a, b = q.b; let t = sg * (p * c - n) / s;
      if (t >= b) continue;
      let s0, s1, s2;
      if (t > -b) S += (f.col ? 2 * Math.sqrt(R * R - t * t) : LB) * f.dh; else t = -b;
      if (f.col) { const r = Math.sqrt(Math.max(0, R * R - t * t)), fi = Math.acos(t / R); s0 = R * R * fi - t * r; s1 = 2 / 3 * r * r * r; s2 = R ** 4 / 4 * fi + t * r * (R * R - 2 * t * t) / 4; }
      else { s0 = LB * (b - t); s1 = LB * (b * b - t * t) / 2; s2 = LB * (b ** 3 - t ** 3) / 3; }
      V += s0 * f.dh; Mx += sg * s1 * f.dh; Mp += s0 * p * f.dh; I += (s2 + s0 * p * p) * f.dh;
    }
    S /= Math.abs(s);
  }
  o.V = V; o.S = S; o.x = V > 1e-9 ? Mx / V : 0; o.p = V > 1e-9 ? Mp / V : 0; o.I = I * RHO; return o;
}

function nivelDe(f, a, psi, V, n, o) {       // Newton con red de seguridad
  const r = Math.hypot(Math.max(a, f.H - a), R) + .01; let lo = -r, hi = r;
  if (!(n > lo && n < hi)) n = 0;
  for (let i = 0; i < 50; i++) {
    corte(f, a, psi, n, o); const e = o.V - V;
    if (Math.abs(e) < 1e-8) break;
    if (e > 0) hi = n; else lo = n;
    let m = o.S > 1e-4 ? n - e / o.S : NaN; if (!(m > lo && m < hi)) m = (lo + hi) / 2;
    if (Math.abs(m - n) < 1e-12) break; n = m;
  }
  return n;
}

// Superficie libre: tramos exactos [u0,u1] sobre la recta de nivel y sus momentos
export function tramos(f, a, psi, n) {
  const c = Math.cos(psi), s = Math.sin(psi), T = [];
  const franja = (k, d, lo, hi, v) => {      // lo <= k·u + d <= hi
    if (Math.abs(k) < 1e-9) { if (d < lo || d > hi) v[1] = v[0] - 1; return v; }
    const q = (lo - d) / k, r = (hi - d) / k; v[0] = Math.max(v[0], Math.min(q, r)); v[1] = Math.min(v[1], Math.max(q, r)); return v;
  };
  const pone = v => { if (v[1] - v[0] > 1e-7) T.push(v); };
  if (f.col) pone(franja(s, n * c, -a, f.H - a, franja(c, -n * s, -R, R, [-9, 9])));
  else {
    for (const y of [R - a, 3 * R - a]) { const q = R * R - (n - y * c) ** 2; if (q > 0) pone(franja(s, n * c, -a, f.H - a, [y * s - Math.sqrt(q), y * s + Math.sqrt(q)])); }
    pone(franja(s, n * c, R - a, f.H - a, franja(c, -n * s, -BOCA, BOCA, [-9, 9])));
    T.sort((q, r) => q[0] - r[0]);
    for (let i = 1; i < T.length;) if (T[i][0] <= T[i - 1][1] + 1e-6) { T[i - 1][1] = Math.max(T[i - 1][1], T[i][1]); T.splice(i, 1); } else i++;
  }
  return T;
}
const NQ = 32, CQ = [], SQ = []; for (let i = 0; i < NQ; i++) { const q = Math.PI * (i + .5) / NQ; CQ.push(Math.cos(q)); SQ.push(Math.sin(q) * Math.PI / NQ); }
function superficie(f, a, psi, n) {
  const T = tramos(f, a, psi, n), c = Math.cos(psi), s = Math.sin(psi); let m0 = 0, m1 = 0, m2 = 0, m3 = 0;
  for (const [u0, u1] of T) {
    const m = (u0 + u1) / 2, h = (u1 - u0) / 2;
    for (let i = 0; i < NQ; i++) { const u = m - h * CQ[i], x = u * c - n * s, d = (f.col ? 2 * Math.sqrt(Math.max(0, R * R - x * x)) : LB) * h * SQ[i]; m0 += d; m1 += d * u; m2 += d * u * u; m3 += d * u * u * u; }
  }
  if (m0 < 1e-9) return { S: 0, J: 0, uc: 0, dI: 0, u2: 0, l: 0 };
  const uc = m1 / m0; return { S: m0, J: m2 - uc * m1, uc, dI: RHO * (m3 - uc * m2), u2: m2 / m0, l: (T[T.length - 1][1] - T[0][0]) / 2 };
}
// Coeficientes del chapoteo. J/V es cuánto se corre el centro del agua por radián (exacto para superficie plana).
// B se ajusta para que la frecuencia chica sea la teórica: w² = (κg/l)·tanh(κd/l), κ = 1,84 en un círculo y π/2 en un rectángulo.
function chapoteo(q, V, rn) {
  if (q.J < 1e-10) return { A: 0, B: 1e-4, w2: G / .01 };
  const k = .914 * Math.sqrt(q.S * q.l * q.l / q.J), w2 = k * G / q.l * Math.tanh(k * V / q.S / q.l), min = 1.02 * RHO * q.J * q.J / V;
  const B = Math.max(RHO * G * q.J / w2, min) + 1e-4; return { A: RHO * q.J * rn, B, w2: RHO * G * q.J / B };
}

export function liquido(f, a, psi, V, n0 = 0) {
  const o = {}; V = Math.max(0, Math.min(V, f.vmax * .99999)); o.niv = nivelDe(f, a, psi, V, n0, o); return o;
}

// Salida por la boca abierta, sin tapa: vertedero de caída libre. Cada tramo de borde bajo el nivel da q = Cv·h^1,5 por metro de ancho
// (caudal crítico: Cv = √g·(2/3)^1,5 = 1,705). Boca apuntando hacia abajo: sale por toda la sección a √(2gz) y el coeficiente sube
// de 0,577 (el mismo vertedero, en horizontal) a 0,95 (tubo abierto boca abajo). Las dos cuentas coinciden a 90°.
// Mr y Mj = impulso que se lleva el agua y reacción del chorro.
export const CV = Math.sqrt(G) * (2 / 3) ** 1.5, CD0 = CV / (2 / 3 * Math.sqrt(2 * G));
export function descarga(f, a, psi, n) {
  const c = Math.cos(psi), s = Math.sin(psi), p = f.H - a; let Q = 0, Mr = 0, Mj = 0, A = 0, h = 0;
  if (c >= 0) {
    for (const q of f.labio) {
      const z = n + q.x * s - p * c; if (z <= 0) continue;
      const d = CV * z * Math.sqrt(z) * q.dl * (c * c + s * Math.abs(s) * q.cf), x = q.x - .4 * z * s;
      Q += d; h = Math.max(h, z); if (q.cf > 0) A += z * q.dl * (c * c + s * Math.abs(s) * q.cf); Mr += d * (p * p + x * x); Mj += d * .75 * Math.sqrt(2 * G * z) * x;
    }
  } else {
    const cd = CD0 + (.95 - CD0) * -c;
    for (const q of f.tiras) if (q.abierta) {
      const z = n + q.x * s - p * c; if (z <= 0) continue;
      const v = Math.sqrt(2 * G * z), d = cd * q.w * v; Q += d; h = Math.max(h, z); A += q.w; Mr += d * (p * p + q.x * q.x); Mj += d * v * q.x;
    }
  }
  return { Q: Math.max(0, Q), cd: CD0 + (.95 - CD0) * Math.max(0, -c), A, h, Mr: RHO * Mr, Mj: RHO * Mj * Math.max(0, s) };
}

export function masaTanque(f, a, lastre) {
  const m = 2 * MASA_TAMBOR, M = m + lastre; let h, I;                                       // mx = peso corrido hacia adelante (los brazos)
  if (f.col) {                               // 25,5 kg de pared + 4,5 kg de fondo y refuerzos
    const mp = m * .85, mf = m * .15;
    const j = jaula(a), hl = hLastre(lastre) - a, T = M + j.m;
    h = mp * f.H / 2; I = mp * (R * R / 2 + f.H * f.H / 12 + (f.H / 2 - a) ** 2) + mf * (R * R / 4 + a * a);
    return { M: T, p: (h - m * a + lastre * hl + j.mp) / T, mx: j.mx, I: I + j.I + lastre * hl * hl };
  } else { h = MASA_TAMBOR * 4 * R; I = MASA_TAMBOR * (1.8 * R * R + (R - a) ** 2 + (3 * R - a) ** 2); }
  return { M, p: h / M - a, mx: 0, I: I + lastre * a * a };
}

export const DEF = { tipo: 'columna', caudal: 150, bajoMitad: 12, previa: 5, lastre: 10, friccion: 4, ...SOGA_PROV, ola: 5 };

export class Tanque {
  constructor(p = {}) { this.p = { ...DEF, ...p }; this.reiniciar(); }
  reiniciar() {
    this.f = crearForma(this.p.tipo); this.t = 0; this.volcadas = 0; this.volcando = false; this.entro = this.salio = 0;
    this.n0 = this.n1 = 0; this.poner(0, this.p.previa * rad); this.limpiarTope();
  }
  limpiarTope() { this.eBuf = this.eDuro = this.fMax = this.dMax = this.qMax = 0; }
  poner(V, th, w = 0) { this.y = [th, th, w, w, V, 0]; this.evaluar(); }
  get th() { return this.y[0]; } get psi() { return this.y[1]; } get w() { return this.y[2]; } get vpsi() { return this.y[3]; } get V() { return this.y[4]; }
  get beta() { return this.y[1] - this.y[0]; }
  get a() { return this.f.H / 2 - this.p.bajoMitad / 100; }
  get brazo() { return this.p.amarre / 1000; }
  get brazoD() { return this.p.amarre / 1000; }
  get ang() { return angSoga(this.p); }                                              // grados donde se tensa la soga y donde llega al tope duro
  get rDuro() { return this.ang.duro * rad; }
  sogaTomada(th) { return this.p.amarre / 1000 * (th - this.p.previa * rad) - this.p.holgura / 1000; }   // m de soga recogida más allá de la holgura
  get subePeso() { return Math.max(0, Math.min(this.p.recorrido / 1000, this.sogaTomada(this.th))); }

  // Torques de los topes. Todos empujan, nunca tiran. buf = soga con contrapeso (dos, uno por lado).
  topes(th, w) {
    const p = this.p, r = p.amarre / 1000, e = this.sogaTomada(th), c = p.recorrido / 1000, L = this.rDuro - p.previa * rad; let res = 0, am = 0, duro = 0, apoyo = 0, ip = 0, dip = 0;
    if (e > 0) { const f = Math.min(1, e / ESTIRA); res = 2 * f * p.peso * G * r; am = POLEA * res * Math.tanh(w / .005); if (e < c) { ip = 2 * f * p.peso * r * r; if (e < ESTIRA) dip = 2 * p.peso * r * r * r / ESTIRA; } }   // el peso sube con el tanque: suma inercia
    const ex = (e - c) / r; if (ex > 0) duro = Math.max(0, K_DURO * ex * (1 + .8 * w));
    const g = p.previa * rad - th;
    if (g > 0) { apoyo = Math.max(0, K_APOYO * g * (1 + 2 * (g / L_APOYO) ** 2) - C_APOYO * Math.min(1, g / (.1 * L_APOYO)) * w); if (g > L_APOYO) apoyo += K_DURO * (g - L_APOYO); }
    return { buf: -(res + am), am, duro: -duro, apoyo, ip, dip };
  }

  derivadas(y, guardar) {
    const [th, psi, w, u] = y, f = this.f, p = this.p, a = this.a, V = Math.max(0, Math.min(y[4], f.vmax * .99999));
    const o = {}, n = this.n0 = nivelDe(f, a, psi, V, this.n0, o), c = Math.cos(psi), s = Math.sin(psi), tq = this.tq = masaTanque(f, a, p.lastre);
    const m = RHO * V, X = o.x * Math.cos(th) + o.p * Math.sin(th), Y = -o.x * Math.sin(th) + o.p * Math.cos(th);
    const tAgua = m * G * X, tTanque = G * (tq.M * tq.p * Math.sin(th) + tq.mx * Math.cos(th)), roce = -(p.friccion * Math.tanh(w / .005) + .5 * p.friccion * w), tp = this.topes(th, w);
    // Altura de agua sobre la boca: se acota la pendiente a 15° para no contar dos veces el envión del chapoteo
    const be0 = Math.max(-B_MAX, Math.min(B_MAX, psi - th)), pd = th + be0, d = descarga(f, a, pd, pd === psi ? n : this.n1 = nivelDe(f, a, pd, V, this.n1, {})), qin = p.caudal / 60000; 
    let Q = Math.min(Math.max(0, y[5]), V / .05); const k = d.Q > 0 ? Math.min(3, Q / d.Q) : 0;
    // el agua tarda en tomar velocidad: L·dv/dt = g·z - (v/Cd)²/2, con L = largo de agua que hay que acelerar hacia la boca
    const ritmo = d.Q > 0 ? Math.min(50, (d.Q + Q) / (2 * d.cd * d.cd * Math.min(V, 1.5 * d.h * d.A) + 1e-9)) : 50, dq = (d.Q - y[5]) * ritmo;
    const sobra = y[4] - .995 * f.vmax; if (sobra > 0) Q += sobra / .05;
    const I = tq.I + o.I + tp.ip; let dw, du, A = 0, B = 0, w2 = 0;
    const ext = tAgua + tTanque + roce + tp.buf + tp.duro + tp.apoyo - .5 * tp.dip * w * w;
    const r2s = (f.H - a) ** 2 + f.boca ** 2 / 2, sal = k * (w * d.Mr - d.Mj) + RHO * (Q - k * d.Q) * w * r2s;   // impulso que se lleva el agua que sale
    if (V < 3e-4) { dw = (ext - sal) / I; du = -400 * (psi - th) - 40 * (u - w); }      // casi sin agua: acompaña
    else {
      const q = superficie(f, a, psi, n), rn = -o.x * s + o.p * c, ch = chapoteo(q, V, rn); ({ A, B, w2 } = ch);
      // derivadas de A y B al girar la superficie alrededor de su centro (volumen constante)
      const px = q.uc * c - n * s, pp = q.uc * s + n * c, e = 1e-3, D = [];
      for (const g of [e, -e]) {
        const z = psi + g, sz = Math.sin(z), cz = Math.cos(z), x1 = o.x + q.J / V * c * g, p1 = o.p + q.J / V * s * g;
        D.push(chapoteo(superficie(f, a, z, -px * sz + pp * cz), V, -x1 * sz + p1 * cz));
      }
      const tope = (v, m) => Math.max(-m, Math.min(m, v));                               // al partirse o unirse la superficie hay un salto: se acota
      const dA = tope((D[0].A - D[1].A) / (2 * e), 25 * Math.sqrt(B * o.I)), dB = tope((D[0].B - D[1].B) / (2 * e), 25 * B);
      const IV = RHO * (q.u2 + n * n) * (qin - Q) - RHO * qin * a * a;                 // agua que entra por el fondo
      const be = psi - th, rompe = p.ola ? p.ola / 100 + be * be : 0;             // las olas grandes rompen y pierden más
      const F1 = ext - sal - IV * w - u * (q.dI * w + dA * u);
      const F2 = .5 * w * w * q.dI - .5 * u * u * dB - RHO * G * q.J * Math.sin(psi - th) - 2 * rompe * Math.sqrt(w2) * B * u;
      const det = I * B - A * A; dw = (F1 * B - A * F2) / det; du = (I * F2 - A * F1) / det;
    }
    if (guardar) {
      Object.assign(this, { I, alfa: dw, torAgua: tAgua, torTanque: tTanque, roce, tp, tor: tAgua + tTanque, Qsale: Q, A, B, fSlosh: Math.sqrt(w2) / 2 / Math.PI });
      this.liq = { ...o, V, niv: n, X, Y }; this.acople = I * dw - ext;                  // lo que agrega el agua moviéndose
      this.E = .5 * I * w * w + A * w * u + .5 * B * u * u + m * G * Y + G * (tq.M * tq.p * Math.cos(th) - tq.mx * Math.sin(th));
    }
    return [w, u, dw, du, qin - Q, dq];
  }
  evaluar() { this.derivadas(this.y, true); return this.tor; }

  paso(dt) {                                                                           // un paso de Runge-Kutta 4
    const y = this.y, mas = (k, h) => y.map((v, i) => v + k[i] * h), p = this.p;
    const k1 = this.derivadas(y), k2 = this.derivadas(mas(k1, dt / 2)), k3 = this.derivadas(mas(k2, dt / 2)), k4 = this.derivadas(mas(k3, dt));
    const w0 = y[2], z = y.map((v, i) => v + dt / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])), qin = p.caudal / 60000 * dt;
    const t0 = this.tp; z[4] = Math.max(0, z[4]); z[5] = Math.max(0, z[5]); this.entro += qin; this.salio += qin - (z[4] - y[4]); this.y = z; this.evaluar();
    const t1 = this.tp, wm = (w0 + z[2]) / 2;
    this.eBuf += (t0.am + t1.am) / 2 * wm * dt; this.eDuro += -(t0.duro + t1.duro) / 2 * wm * dt;
    this.fMax = Math.max(this.fMax, -t1.buf / this.brazo); this.dMax = Math.max(this.dMax, -t1.duro / this.brazoD);
    if (this.volcando) this.qMax = Math.max(this.qMax, this.Qsale);
    const min = p.previa * rad;
    if (!this.volcando && this.th > min + 25 * rad) { this.volcando = true; this.volcadas++; this.limpiarTope(); }
    if (this.volcando && this.th <= min + .5 * rad && Math.abs(this.w) < .05) this.volcando = false;
    this.t += dt;
  }
  get quieto() { return !this.volcando && this.th <= this.p.previa * rad + .003 && Math.abs(this.w) < .01; }
  get eResorte() { const e = this.sogaTomada(this.th); return e <= 0 ? 0 : 2 * this.p.peso * G * (e < ESTIRA ? e * e / 2 / ESTIRA : e - ESTIRA / 2); }   // energía guardada en los contrapesos
  // Litros con los que el tanque, apoyado en la inclinación previa, empieza a volcar (null = desborda sin volcar)
  umbral() {
    const a = this.a, th = this.p.previa * rad, tq = masaTanque(this.f, a, this.p.lastre), c = Math.cos(th), s = Math.sin(th);
    const T = V => { const l = liquido(this.f, a, th, V); return RHO * l.V * G * (l.x * c + l.p * s) + G * (tq.M * tq.p * s + tq.mx * c) - this.p.friccion; };
    const cap = this.capacidad(), n = 60; if (T(cap) <= 0) return null;
    let hi = cap, lo = 0;
    for (let i = n; i >= 0; i--) { if (T(cap * i / n) <= 0) { lo = cap * i / n; hi = cap * Math.min(n, i + 1) / n; break; } if (i === 0) return 0; }
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; T(m) > 0 ? hi = m : lo = m; }
    return hi * 1000;
  }
  // Un vuelco completo con estos ajustes, sin dibujo: para comparar y para las cargas
  static ensayo(p) {
    const k = new Tanque({ ...p, caudal: Math.max(60, p.caudal) }), u = k.umbral(); if (!u) return { u: null, cap: k.capacidad() * 1000 };
    k.poner(Math.max(0, u - 1) / 1000, k.p.previa * rad); let max = 0, min = 1, T = 0; const V0 = k.V;
    while (k.t < 40 && !(k.volcadas && k.quieto)) { k.paso(k.quieto ? .004 : .001); max = Math.max(max, k.th); if (k.volcando) min = Math.min(min, k.V); T = Math.max(T, k.tor); }
    return { u, cap: k.capacidad() * 1000, ang: max / rad, queda: k.volcadas ? min * 1000 : null, q: k.qMax * 1000, buf: k.fMax, duro: k.dMax, T, volvio: k.quieto && k.volcadas > 0, M: k.tq.M, V: V0 };
  }
  capacidad() { const th = this.p.previa * rad, a = this.a; return corte(this.f, a, th, -this.f.boca * Math.sin(th) + (this.f.H - a) * Math.cos(th), {}).V; }
}
