// El agua que cae, como una sola masa: secciones de la boca que caen por gravedad, unidas en una malla continua.
// Cada sección lleva el caudal calculado: área × velocidad = Q. Al acelerar, la masa se afina sola.
import * as THREE from 'three';
import { R, LB, G, RHO } from './fisica.js';
const NJ = 26, MAX = 260, CADA = .007, NV = 2 * NJ;
export function crearChorro(sc, AGUA) {
  const pos = new Float32Array((MAX + 2) * NV * 3), ix = new Uint32Array((MAX + 2) * NV * 6), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), -AGUA + .004);
  const mat = new THREE.MeshPhysicalMaterial({ color: '#63b4ee', emissive: '#1f6fb0', emissiveIntensity: .42, roughness: .2, metalness: 0, clearcoat: .5, clearcoatRoughness: .2, transparent: true, opacity: .8, side: THREE.DoubleSide, clippingPlanes: [plano] });
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.frustumCulled = false; m.renderOrder = 4; sc.add(m);
  let an = [], falta = 0, serie = 0, corte = true; const st = { F: 0, x: 1, ancho: .3 };

  // Sección en la boca: borde de abajo (labio), espesor hacia arriba y velocidad
  function seccion(k, ya) {
    const Q = k.Qsale, be = Math.max(-.26, Math.min(.26, k.beta)), psi = k.th + be, s = Math.sin(psi), c = Math.cos(psi), S = Math.sin(k.th), C = Math.cos(k.th), p = k.f.H - k.a, n = be === k.beta ? k.liq.niv : k.n1;
    if (Q < 2e-5 || s < .02) return null;
    const b = k.f.boca, x0 = Math.max(-b, Math.min(b - 1e-4, (p * c - n) / s)), Ym = k.f.col ? (x0 > 0 ? Math.sqrt(R * R - x0 * x0) : R) : LB / 2, abajo = C < 0;
    const r = { P: new Float32Array(NJ * 3), E: new Float32Array(NJ * 2), B: new Float32Array(NJ * 2), V: new Float32Array(NJ * 2), t: 0, Q, id: serie++, corte, cayo: false, dt: 0 };
    let A = 0, hm = 0, ya0 = 0;
    for (let j = 0; j < NJ; j++) {
      const q = 2 * j / (NJ - 1) - 1, y = Ym * (k.f.col ? Math.sin(q * Math.PI / 2) : q), xl = k.f.col ? Math.sqrt(Math.max(0, R * R - y * y)) : b, xu = Math.min(xl, Math.max(x0, k.f.col ? -xl : -b));
      const X = xl * C + p * S, Y = -xl * S + p * C, d = xl - xu, e = abajo ? d : d * Math.max(S, .02);
      r.P.set([X, ya + Y, y], j * 3); r.B.set([-d * C, d * S], j * 2);                     // B: sobre el plano de la boca
      r.E.set(abajo ? [-d * C, d * S] : [0, e], j * 2);                                     // E: sección que cae
      r.V.set([k.w * Y, -k.w * X], j * 2); if (j) A += (e + ya0) / 2 * (y - r.P[j * 3 - 1]); ya0 = e; hm = Math.max(hm, e);
    }
    if (A < 1e-7) return null;
    const v = Math.max(.807 * Math.sqrt(2 * G * hm * (abajo ? S : 1)), Q / A); r.k = Math.min(1, Q / A / v); r.v = v; r.h = hm;
    r.nx = abajo ? S : 1; r.ny = abajo ? C : 0; return r;
  }
  const ruido = (id, j) => 1 + .09 * Math.sin(j * .62 + id * .06) * Math.sin(j * .35 - id * .043) + .035 * Math.sin(j * 1.15 + id * .13);
  function poner(r, o, boca) {
    const t = r.t, caida = -G * t * t / 2, fac = r.v / (r.v - r.ny * G * t), T = boca ? 1 : (r.k + (1 - r.k) * Math.exp(-t * r.v / (.4 * r.h + .01))) * fac, e = boca ? r.B : r.E, rz = Math.min(1, t * 6);
    for (let j = 0; j < NJ; j++) {
      const x = r.P[j * 3] + (r.nx * r.v + r.V[j * 2]) * t, y = r.P[j * 3 + 1] + (r.ny * r.v + r.V[j * 2 + 1]) * t + caida, z = r.P[j * 3 + 2], q = T * (1 + (ruido(r.id, j) - 1) * rz), a = (o + j) * 3, b = (o + NV - 1 - j) * 3;
      pos[a] = x; pos[a + 1] = y; pos[a + 2] = z; pos[b] = x + e[j * 2] * q; pos[b + 1] = y + e[j * 2 + 1] * q; pos[b + 2] = z;
    }
  }
  const alto = r => { const j = NJ >> 1; return r.P[j * 3 + 1] + (r.ny * r.v + r.V[j * 2 + 1]) * r.t - G * r.t * r.t / 2; };
  return {
    st, mat, malla: m,
    emitir(k, ya, dt) {
      if (k.Qsale < 2e-5) { corte = true; return; }
      falta += dt; if (falta < CADA) return;
      const r = seccion(k, ya); if (r) { r.dt = falta; an.unshift(r); if (an.length > MAX) an.length = MAX; corte = false; } falta = 0;
    },
    mover(k, ya, dt) {
      let J = 0;
      for (const r of an) {
        r.t += dt;
        if (!r.cayo && alto(r) < AGUA) { // lo que pega en la pileta: masa × velocidad de caída
          r.cayo = true; const j = NJ >> 1, vy = -(r.ny * r.v + r.V[j * 2 + 1] - G * r.t); J += RHO * r.Q * r.dt * Math.max(0, vy);
          st.x += (r.P[j * 3] + (r.nx * r.v + r.V[j * 2]) * r.t - st.x) * .3; st.ancho = Math.abs(r.P[2]);
        }
      }
      if (dt > 0) { const q = Math.exp(-dt / .05); st.F = st.F * q + J / .05 * (1 - q) * .05 / dt; if (st.F < .5) st.F = 0; }
      while (an.length > 1 && an.at(-2).cayo && alto(an.at(-2)) + an.at(-2).h < AGUA) an.pop();
      if (an.length === 1 && an[0].cayo) an.pop();
      const viva = an.length && !corte ? seccion(k, ya) : null, L = []; let o = 0, n = 0;
      if (viva) { serie--; viva.id = an[0].id; viva.corte = false; L.push([viva, true], [viva, false]); } for (const r of an) L.push([r, false]);
      L.forEach(([r, b], i) => {
        poner(r, o, b);
        if (i && !L[i - 1][0].corte) for (let j = 0; j < NV; j++) { const a = o + j, c = o + (j + 1) % NV; ix.set([a - NV, a, c - NV, c - NV, a, c], n); n += 6; }
        o += NV;
      });
      g.setDrawRange(0, n); m.visible = n > 0; g.attributes.position.needsUpdate = g.index.needsUpdate = true;
      if (n) { g.attributes.position.count; normales(o, n); }
    },
    limpiar() { an = []; falta = 0; corte = true; st.F = 0; g.setDrawRange(0, 0); },
  };
  function normales(nv, ni) {
    let N = g.attributes.normal; if (!N) { N = new THREE.BufferAttribute(new Float32Array(pos.length), 3); g.setAttribute('normal', N); } const q = N.array; q.fill(0, 0, nv * 3);
    for (let i = 0; i < ni; i += 3) {
      const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const p of [a, b, c]) { q[p] += x; q[p + 1] += y; q[p + 2] += z; }
    }
    for (let i = 0; i < nv * 3; i += 3) { const l = Math.hypot(q[i], q[i + 1], q[i + 2]) || 1; q[i] /= l; q[i + 1] /= l; q[i + 2] /= l; } N.needsUpdate = true;
  }
}
