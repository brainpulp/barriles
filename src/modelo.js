// El conjunto real en 3D. Las mismas medidas que la lista de materiales (herrajes.js).
// fijo: coordenadas del taller (y = 0 en el piso). gira: x adelante, y desde el eje, z a lo ancho.
import * as THREE from 'three';
import { M, RE, LT, XF, RT, radioDe, alturaEje, pilaLastre, salidaInicio, salidaDuro, salidaPrevia } from './herrajes.js';
const rad = Math.PI / 180, V3 = (x, y, z) => new THREE.Vector3(x, y, z), Y = V3(0, 1, 0), num = v => v.toLocaleString('es-AR', { maximumFractionDigits: 0 });
export function crearModelo(mats) {
  const { acero, oscuro, naranja, goma, resorte, rojo, chapa, pvc } = mats, fijo = new THREE.Group(), gira = new THREE.Group(), notas = new THREE.Group(), notasG = new THREE.Group();
  let piezas = [], amo = [], med = {};
  const mesh = (g, m, p) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  // una pieza = un grupo con su id y hacia dónde se separa en la vista explotada
  const pieza = (id, padre, ex = [0, 0, 0]) => { const g = new THREE.Group(); g.userData = { id, ex: V3(...ex) }; padre.add(g); piezas.push(g); return g; };
  const caja = (p, m, x0, x1, y0, y1, z0, z1) => { const o = mesh(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), m, p); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return o; };
  const barra = (p, m, a, b, w, w2 = w) => { const d = b.clone().sub(a), o = mesh(new THREE.BoxGeometry(w, d.length(), w2), m, p); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(Y, d.normalize()); return o; };
  const cil = (p, m, a, b, r, n = 24) => { const d = b.clone().sub(a), o = mesh(new THREE.CylinderGeometry(r, r, d.length(), n), m, p); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(Y, d.normalize()); return o; };
  const bulon = (p, a, dir, r = .006, l = .02) => { const b = a.clone().addScaledVector(dir, l); cil(p, acero, a, b, r, 12); cil(p, acero, b, b.clone().addScaledVector(dir, r * 1.2), r * 1.75, 6); };
  const agujero = (p, x, y, z, n, r = .0068) => cil(p, goma, V3(x, y, z).addScaledVector(n, -.001), V3(x, y, z).addScaledVector(n, .0012), r, 14);
  const helice = (l, rr, n) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n * 12 + 1 }, (_, i) => V3(rr * Math.cos(i * Math.PI / 6), l * i / (n * 12), rr * Math.sin(i * Math.PI / 6)))), n * 14, .0042, 8);

  function cartel(t, c, f, alto) {
    const q = document.createElement('canvas'), x = q.getContext('2d'), fu = '600 44px Segoe UI,system-ui,sans-serif'; x.font = fu; const w = Math.ceil(x.measureText(t).width) + 36; q.width = w; q.height = 64; x.font = fu;
    x.fillStyle = f; x.beginPath(); x.roundRect(0, 0, w, 64, 14); x.fill(); x.fillStyle = c; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText(t, w / 2, 34);
    const tx = new THREE.CanvasTexture(q); tx.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, toneMapped: false, transparent: true })); alto *= innerWidth < 820 ? 1.8 : 1; s.scale.set(alto * w / 64, alto, 1); s.renderOrder = 22; return s;
  }
  const lin = new THREE.LineBasicMaterial({ color: '#ffd166', depthTest: false, transparent: true, toneMapped: false });
  function cota(p, a, b, t, off, n = V3(0, 0, 1)) { // línea de medida corrida off, con topes
    const A = a.clone().add(off), B = b.clone().add(off), d = B.clone().sub(A).normalize().cross(n).normalize().multiplyScalar(.022), l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([a, A.clone().addScaledVector(off, .12), b, B.clone().addScaledVector(off, .12), A, B, A.clone().sub(d), A.clone().add(d), B.clone().sub(d), B.clone().add(d)]), lin);
    l.renderOrder = 21; l.userData.nota = 'cota'; p.add(l); const s = cartel(t, '#1b1503', '#ffd166', .052); s.position.copy(A).lerp(B, .5).addScaledVector(off, .9); s.userData.nota = 'cota'; p.add(s);
  }
  const sold = (p, id, ...q) => { q.forEach((v, i) => { const s = cartel(id, '#fff', '#c2352b', .04); s.position.copy(v); s.userData.nota = 'sold'; p.add(s); }); };
  const cordon = (p, a, b) => { const o = cil(p, mats.cordon, a, b, .005, 8); o.castShadow = false; o.userData.nota = 'cord'; };
  const marco = (p, x0, x1, z0, z1, y) => { cordon(p, V3(x0, y, z0), V3(x1, y, z0)); cordon(p, V3(x1, y, z0), V3(x1, y, z1)); cordon(p, V3(x1, y, z1), V3(x0, y, z1)); cordon(p, V3(x0, y, z1), V3(x0, y, z0)); };

  function armar(k, conBarriles) {
    for (const g of [fijo, gira]) { g.traverse(o => { o.geometry?.dispose(); if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } }); g.clear(); } piezas = []; amo = [];
    const p = k.p, a = k.a, ya = alturaEje(a, p.lastre), r = radioDe(p.rigidez), T2 = M.tubo / 2, I2 = M.tubi / 2, hp = LT - .0, y = h => h - a; med = { ya, r };
    const yTope = ya - .07, yRiel = ya - M.rDuro, yr = ya - r;
    // ---- bastidor
    for (const s of [-1, 1]) {
      const Z = v => s * v, zR = Z(M.zR), zT = Z(M.zT), N = V3(0, 0, s);
      let g = pieza('base', fijo, [0, 0, .35 * s]); caja(g, oscuro, M.xb0, M.xb1, 0, M.tubo, zR - T2, zR + T2);
      g = pieza('posteE', fijo, [0, .12, .35 * s]); caja(g, oscuro, -T2, T2, M.tubo, .73, zR - T2, zR + T2); marco(g, -T2, T2, zR - T2, zR + T2, M.tubo); if (s > 0) sold(g, 'S6', V3(.05, .1, zR + .05));
      for (const h of [.58, .68]) bulon(g, V3(0, h, zR + s * T2), N);
      g = pieza('riosD', fijo, [.1, .06, .35 * s]); barra(g, oscuro, V3(.255, M.tubo, zR), V3(.03, .62, zR), .04); if (s > 0) sold(g, 'S7', V3(.27, .12, zR + .03));
      g = pieza('riosT', fijo, [-.1, .06, .35 * s]); barra(g, oscuro, V3(-.43, M.tubo, zR), V3(-.03, .62, zR), .04);
      for (const x of [M.xb0 + .05, M.xb1 - .05]) { g = pieza('pata', fijo, [0, -.0, .5 * s]); caja(g, acero, x - .0635, x + .0635, -.001, .0063, zR - .075, zR + .075); for (const q of [-.06, .06]) bulon(g, V3(x, .004, zR + q), Y, .006, .012); if (s > 0 && x > 0) sold(g, 'S13', V3(x + .07, .03, zR + .08)); }
      // poste interior: agujeros cada 50 mm
      g = pieza('posteI', fijo, [0, .34, .35 * s]); const y1 = ya - .0617; caja(g, acero, -I2, I2, y1 - .65, y1, zR - I2, zR + I2); for (let h = y1 - .61; h < y1 - .03; h += .05) if (h > .74) agujero(g, 0, h, zR + s * I2, N); marco(g, -I2, I2, zR - I2, zR + I2, y1); if (s > 0) sold(g, 'S10', V3(.06, y1 - .03, zR + .05));
      g = pieza('cabezal', fijo, [0, .42, .35 * s]); caja(g, acero, -.115, .115, y1, y1 + .0127, zR - .038, zR + .038);
      g = pieza('ucp', fijo, [0, .55, .35 * s]); { const o = y1 + .0127; caja(g, mats.fundicion, -.092, .092, o, o + .018, zR - .027, zR + .027); const c = mesh(new THREE.TorusGeometry(.041, .013, 14, 40), mats.fundicion, g); c.position.set(0, ya, zR); c.scale.z = 1.8; const i = mesh(new THREE.TorusGeometry(.0245, .0048, 12, 36), acero, g); i.position.set(0, ya, zR); i.scale.z = 5; for (const x of [-.0685, .0685]) bulon(g, V3(x, o + .018, zR), Y, .007, .006); }
      // poste de topes
      g = pieza('topeE', fijo, [-.2, .06, 0]); caja(g, oscuro, M.xT - T2, M.xT + T2, M.tubo, .55, zT - T2, zT + T2); marco(g, M.xT - T2, M.xT + T2, zT - T2, zT + T2, M.tubo); if (s > 0) sold(g, 'S9', V3(M.xT - .05, .11, zT + .04)); for (const h of [.41, .51]) bulon(g, V3(M.xT - T2, h, zT), V3(-1, 0, 0));
      g = pieza('topeI', fijo, [-.2, .34, 0]); caja(g, acero, M.xT - I2, M.xT + I2, yTope - .8, yTope, zT - I2, zT + I2); for (let h = yTope - .755; h < yTope - .03; h += .05) if (h > .56) agujero(g, M.xT - I2, h, zT, V3(-1, 0, 0)); caja(g, acero, M.xT - I2, M.xT + I2, yTope - .006, yTope, zT - I2, zT + I2);
      for (const q of [.125, .15, .175, .2]) agujero(g, M.xT + I2, ya - q, zT, V3(1, 0, 0), .0055);
      cil(g, acero, V3(M.xT, yTope, zT), V3(M.xT, yTope + .016, zT), .017, 6); if (s > 0) sold(g, 'S12', V3(M.xT - .05, yTope + .012, zT));
      g = pieza('tirante', fijo, [-.05, .34, .15 * s]); caja(g, acero, M.xT - .04, .04, ya - .23, ya - .18, Z(.4365), Z(.4435)); for (const x of [M.xT, 0]) bulon(g, V3(x, ya - .205, Z(.4435)), N, .006, .004);
      // riel, tope duro
      g = pieza('riel', fijo, [-.05, .2, 0]); const zk = M.zB; caja(g, oscuro, M.xT + I2, M.xRiel - .006, yRiel - .025, yRiel + .025, zk - .025, zk + .025); if (s < 0) g.children.at(-1).position.z *= -1;
      const zc = Z(zk); caja(g, acero, M.xRiel - .006, M.xRiel, yRiel - .025, yRiel + .025, zc - .025, zc + .025); cil(g, acero, V3(M.xRiel - .026, yRiel, zc), V3(M.xRiel - .006, yRiel, zc), .02, 6);
      { const c = new THREE.Shape([[0, 0], [.06, 0], [0, -.06]].map(q => new THREE.Vector2(...q))), o = mesh(new THREE.ExtrudeGeometry(c, { depth: .006, bevelEnabled: false }), oscuro, g); o.position.set(M.xT + I2, yRiel - .025, zc - .003); }
      for (const q of [-.016, .016]) caja(g, oscuro, XF - .09 - .018, XF - .09 + .018, yRiel + .02, ya - .268, zc + q - .003, zc + q + .003);
      if (s > 0) sold(g, 'S11', V3(M.xT + .05, yRiel - .06, zc + .03));
      const sd = salidaDuro(p.duro); g = pieza('tDuro', fijo, [.12, .2, 0]); if (sd > .005) { cil(g, rojo, V3(M.xRiel, yRiel, zc), V3(M.xRiel + Math.max(.004, sd - .02), yRiel, zc), .012); cil(g, acero, V3(M.xRiel, yRiel, zc), V3(M.xRiel + .012, yRiel, zc), .02, 6); } cil(g, goma, V3(M.xRiel + Math.max(.004, sd - .02), yRiel, zc), V3(M.xRiel + Math.max(.01, sd), yRiel, zc), .023);
      if (s > 0) cota(g, V3(M.xRiel, yRiel - .01, zc + .03), V3(M.xRiel + sd, yRiel - .01, zc + .03), num(sd * 1000) + ' mm', V3(0, -.075, .02));
      const sp = salidaPrevia(p.previa); g = pieza('tApoyo', fijo, [-.2, .5, 0]); cil(g, acero, V3(M.xT, yTope, zc), V3(M.xT, yTope + sp - .02, zc), .01); cil(g, acero, V3(M.xT, yTope + .016, zc), V3(M.xT, yTope + .03, zc), .017, 6); const ta = cil(g, goma, V3(M.xT, yTope + sp - .02, zc), V3(M.xT, yTope + sp, zc), .02);
      if (s > 0) cota(g, V3(M.xT, yTope, zc + .02), V3(M.xT, yTope + sp, zc + .02), num(sp * 1000) + ' mm', V3(-.1, 0, .02));
      // amortiguador: ojo de atrás fijo, ojo de adelante en el balancín
      g = pieza('horq', fijo, [-.02, .1, 0]); for (const q of [-.022, .022]) caja(g, oscuro, M.xT + I2, XF - M.amo + .014, yr - .019, yr + .019, zc + q - .0024, zc + q + .0024); cil(g, acero, V3(XF - M.amo, yr, zc - .032), V3(XF - M.amo, yr, zc + .032), .006);
      const am = pieza('amort', fijo, [0, .1, .16 * s]), eje = new THREE.Group(); am.add(eje); const vas = cil(eje, mats.cromo, V3(0, .02, 0), V3(0, 1, 0), .007), cu = cil(eje, oscuro, V3(0, .015, 0), V3(0, .17, 0), .018), res = mesh(helice(.2, .027, 9), resorte, eje); res.position.y = .075;
      for (const q of [0, 1]) { const o = mesh(new THREE.TorusGeometry(.013, .006, 10, 24), acero, eje); o.userData.punta = q; }
      const bal = pieza('balan', fijo, [.02, .1, .22 * s]), bl = [-.019, .019].map(q => { const o = mesh(new THREE.BoxGeometry(.0254, 1, .0063), acero, bal); o.userData.q = q; return o; }), pi = cil(bal, acero, V3(0, 0, -.03), V3(0, 0, .03), .006), tc = pieza('taco', fijo, [.04, .1, .3 * s]), tac = cil(tc, goma, V3(0, 0, -.013), V3(0, 0, .013), RT);
      amo.push({ eje, vas, cu, res, bl, pi, tac, zc, s }); pi.position.set(XF - .09, ya - .28, zc);
      if (s > 0) cota(am, V3(0, ya, zc + .04), V3(0, yr, zc + .04), num(r * 1000) + ' mm', V3(.17, 0, .02));
    }
    for (const [x, d] of [[M.xT, -.25], [M.xb1 - .12, .25]]) { const g = pieza('trav', fijo, [d, 0, 0]); caja(g, oscuro, x - T2, x + T2, .001, M.tubo, -.432, .432); sold(g, 'S8', V3(x, .1, .43)); for (const s of [-1, 1]) { const h = pieza('chapaU', fijo, [d, 0, .18 * s]); caja(h, acero, x - .085, x + .085, .002, .078, s * .432, s * .4395); for (const q of [-.07, .07]) bulon(h, V3(x + q, .04, s * (M.zR + T2)), V3(0, 0, s), .006, .008); } }
    // ---- jaula
    for (const s of [-1, 1]) {
      const zz = (q, w) => s > 0 ? [q, w] : [-w, -q], N = V3(0, 0, s);
      let g = pieza('larg', gira, [0, 0, .28 * s]); caja(g, naranja, -.04, .04, y(M.h0), y(M.h1), ...zz(M.zL0, M.zL1));
      g = pieza('planR', gira, [0, 0, .33 * s]); caja(g, acero, -.038, .038, y(M.hp0), y(M.hp1), ...zz(M.zL1, M.zP1)); for (let h = M.hp0 + .025; h < M.hp1 - .01; h += .025) for (const x of [-.025, .025]) if (Math.abs(y(h)) > .118) agujero(g, x, y(h), s * M.zP1, N, .0055);
      for (let h = M.hp0 + .03; h < M.hp1; h += .1) for (const x of [-.038, .038]) cordon(g, V3(x, y(h), s * M.zL1), V3(x, y(h + .05), s * M.zL1)); if (s > 0) sold(g, 'S4', V3(.06, y(M.hp1) - .02, M.zP1));
      for (const h of M.zunchos) { // medio zuncho con orejas adelante y atrás
        g = pieza('zuncho', gira, [0, 0, .2 * s]); const pts = []; for (let i = 0; i <= 40; i++) { const t = -Math.PI / 2 + Math.PI * i / 40; pts.push([.294 * Math.sin(t), .294 * Math.cos(t)]); } const pos = [], ix = [];
        pts.forEach(([x, z], i) => { const w = 1 + M.ez / .294; for (const [f, hy] of [[1, -1], [w, -1], [w, 1], [1, 1]]) pos.push(x * f, hy * M.hz / 2, s * z * f); if (i) for (let j = 0; j < 4; j++) { const A = i * 4 + j, B = i * 4 + (j + 1) % 4; ix.push(A - 4, B - 4, A, B - 4, B, A); } });
        const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setIndex(ix); const gn = ge.toNonIndexed(); gn.computeVertexNormals(); ge.dispose(); const o = mesh(gn, mats.naranja2, g); o.position.y = y(h);
        for (const d of [-1, 1]) { caja(g, naranja, d * .294, d * .338, y(h) - M.hz / 2, y(h) + M.hz / 2, s * .002, s * .0068); if (s > 0) bulon(g, V3(d * .318, y(h), .0068), N, .005, .01); }
        for (const q of [-1, 1]) cordon(g, V3(-.03, y(h) + q * M.hz / 2, s * (M.zL0 + .001)), V3(.03, y(h) + q * M.hz / 2, s * (M.zL0 + .001))); if (s > 0 && h === 1.18) sold(g, 'S5', V3(.06, y(h) + .03, .32));
      }
      // placa + muñón + brazo: una sola pieza soldada
      g = pieza('placa', gira, [0, 0, .5 * s]); caja(g, acero, -.0635, .0635, -.115, .115, ...zz(M.zP1, M.zQ1)); for (const x of [-.025, .025]) for (const h of [-.075, .075]) { const o = caja(g, goma, x - .0065, x + .0065, h - .02, h + .02, ...zz(M.zQ1 - .001, M.zQ1 + .0006)); o.castShadow = false; bulon(g, V3(x, h, s * M.zQ1), N, .0062, .004); }
      for (const d of [-1, 1]) { caja(g, acero, -.03, .03, d * .165, d * .171, ...zz(M.zP1, M.zP1 + .05)); cil(g, acero, V3(0, d * .115, s * .357), V3(0, d * .19, s * .357), .006); cil(g, acero, V3(0, d * .19, s * .357), V3(0, d * .198, s * .357), .0105, 6); }
      if (s > 0) { sold(g, 'S1', V3(-.085, .05, .37)); sold(g, 'S3', V3(.085, .05, .39)); } for (const d of [-1, 1]) cordon(g, V3(-.0635, d * .031, s * M.zQ1), V3(.0635, d * .031, s * M.zQ1));
      g = pieza('brazo', gira, [0, 0, .62 * s]); caja(g, mats.brazo, -M.rAtras, M.rAdel, -M.b / 2, M.b / 2, ...zz(M.zQ1, M.zQ1 + M.b)); for (const q of [.125, .15, .175, .2]) if (q !== r) agujero(g, q, M.b / 2, s * M.zB, Y, .0105);
      g = pieza('munon', gira, [0, 0, .78 * s]); cil(g, mats.cromo, V3(0, 0, s * M.zP1), V3(0, 0, s * .52), M.dEje / 2, 36); const an = mesh(new THREE.TorusGeometry(.0225, .004, 10, 32), mats.cordon, g); an.position.z = s * (M.zQ1 + M.b); an.userData.nota = 'cord'; if (s > 0) sold(g, 'S2', V3(.055, .055, .43));
      const si = salidaInicio(p.inicio, r); g = pieza('tAtaque', gira, [0, -.12, .62 * s]); cil(g, rojo, V3(r, M.b / 2 + .02, s * M.zB), V3(r, -M.b / 2 - Math.max(.004, si) + .004, s * M.zB), .01); mesh(new THREE.SphereGeometry(.01, 18, 12), rojo, g).position.set(r, -M.b / 2 - Math.max(.004, si) + .01, s * M.zB); cil(g, acero, V3(r, M.b / 2 + .012, s * M.zB), V3(r, M.b / 2 + .025, s * M.zB), .017, 6); cil(g, acero, V3(r, -M.b / 2 - .003, s * M.zB), V3(r, -M.b / 2 + .002, s * M.zB), .017, 6);
      if (s > 0) cota(g, V3(r, -M.b / 2, s * M.zB + .02), V3(r, -M.b / 2 - si, s * M.zB + .02), num(si * 1000) + ' mm', V3(.1, 0, .02));
      // lastre
      const al = pilaLastre(p.lastre); g = pieza('varL', gira, [0, -.2, 0]); cil(g, acero, V3(0, y(0), s * .16), V3(0, y(-.06) - Math.max(.05, al) - .03, s * .16), .008); caja(g, oscuro, -.13, .13, y(-.002), y(-.007), s * .16 - .019, s * .16 + .019);
      if (p.lastre > 0) { g = pieza('lastre', gira, [0, -.34, 0]); const n = Math.max(1, Math.round(p.lastre / 2)); for (let i = 0; i < n; i++) caja(g, i % 2 ? acero : oscuro, -.0635, .0635, y(-.055) - al * i / n, y(-.055) - al * (i + .94) / n, s * .16 - .079, s * .16 + .079); cil(g, acero, V3(0, y(-.055) - al, s * .16), V3(0, y(-.055) - al - .014, s * .16), .013, 6); }
    }
    for (const x of [-.11, .11]) { const g = pieza('cruz', gira, [0, -.12, 0]); caja(g, naranja, x - .0254, x + .0254, y(-.0008), y(-.0055), -.295, .295); caja(g, naranja, x - .0024 + Math.sign(x) * .023, x + .0024 + Math.sign(x) * .023, y(-.0008), y(-.05), -.295, .295); }
    // ---- barriles: el de abajo conserva el fondo, los dos sin tapa
    for (const [id, h, d] of [['barA', 0, -.0], ['barB', LT, .45]]) {
      const g = pieza(id, gira, [0, d, 0]), c = mesh(new THREE.CylinderGeometry(RE - .003, RE - .003, LT, 72, 1, true), chapa, g); c.position.y = y(h + LT / 2); c.renderOrder = 3; c.castShadow = true;
      for (const q of [.006, .285, .565, LT - .006]) { const o = mesh(new THREE.TorusGeometry(RE - .001, q < .1 || q > .8 ? .006 : .004, 10, 72), mats.aro, g); o.position.y = y(h + q); o.rotation.x = Math.PI / 2; }
      if (!h) { const f = mesh(new THREE.CylinderGeometry(RE - .004, RE - .004, .003, 60), mats.aro, g); f.position.y = y(.004); }
    }
    { const g = pieza('manga', gira, [0, .2, 0]), o = mesh(new THREE.CylinderGeometry(RE + .0035, RE + .0035, .1, 72, 1, true), acero, g); o.position.y = y(LT); o.material.side = THREE.DoubleSide; }
    { const g = pieza('pasam', gira, [0, -.18, 0]); cil(g, pvc, V3(0, y(.02), 0), V3(0, y(-.09), 0), .031); cil(g, goma, V3(0, y(.006), 0), V3(0, y(.012), 0), .045); cil(g, pvc, V3(0, y(.012), 0), V3(0, y(.024), 0), .045, 6); cil(g, pvc, V3(0, y(-.008), 0), V3(0, y(-.024), 0), .045, 6); }
    cota(gira, V3(0, 0, .52), V3(0, y(0), .52), num(a * 1000) + ' mm al fondo', V3(.36, 0, 0));
    cota(fijo, V3(.05, 0, .56), V3(.05, ya, .56), num(ya * 1000) + ' mm', V3(.62, 0, 0));
    return { ya };
  }

  function poner(th) { // amortiguador, balancín y taco según el ángulo
    const { ya, r } = med, P = new THREE.Vector2(XF - .09, -.28), l = Math.hypot(.09, .28 - r), ini = new THREE.Vector2(XF, -r), g = Math.max(th, .6), s = Math.sin(g), c = Math.cos(g); let C = ini;
    const e = med.e + M.b / 2 + RT, q = new THREE.Vector2(r * c - e * s, -r * s - e * c), u = new THREE.Vector2(c, -s), d = q.clone().sub(P), b = d.dot(u), disc = b * b - d.lengthSq() + l * l;
    if (th > med.ini && disc > 0) { const t = [-b - Math.sqrt(disc), -b + Math.sqrt(disc)].sort((x, y) => Math.abs(x) - Math.abs(y))[0]; C = q.addScaledVector(u, t); }
    for (const A of amo) {
      const a = V3(XF - M.amo, ya - r, A.zc), f = V3(C.x, ya + C.y, A.zc), v = f.clone().sub(a), L = v.length(); A.eje.position.copy(a); A.eje.quaternion.setFromUnitVectors(Y, v.normalize()); A.vas.scale.y = (L - .02) / .98; A.vas.position.y = .02 + (L - .02) / 2; A.res.scale.y = (L - .075 - .03) / .2;
      A.eje.children.forEach(o => { if (o.userData.punta !== undefined) o.position.y = o.userData.punta * L; }); A.tac.position.copy(f);
      const b0 = V3(P.x, ya + P.y, A.zc); for (const o of A.bl) { o.position.copy(b0).lerp(f, .5).setZ(A.zc + o.userData.q); o.scale.y = l + .024; o.quaternion.setFromUnitVectors(Y, f.clone().sub(b0).normalize()); }
    }
    return L0(C);
  }
  const L0 = C => M.amo - Math.hypot(C.x - (XF - M.amo), C.y + med.r);                       // cuánto se comprimió
  return {
    fijo, gira, armar(k) { const q = armar(k); med.ini = k.p.inicio * rad; med.e = salidaInicio(k.p.inicio, med.r); poner(k.th); return q; }, poner,
    get piezas() { return piezas; },
    ver({ cotas, sold, t = 0, paso = 99, sel = null }) {
      for (const g of piezas) { g.position.copy(g.userData.ex).multiplyScalar(t); }
      for (const g of [fijo, gira]) g.traverse(o => { const n = o.userData.nota; if (n) o.visible = n === 'cota' ? cotas && t < .02 : n === 'sold' ? sold : true; });
      for (const g of piezas) { const q = mats.paso(g.userData.id); g.visible = q <= paso; const on = sel ? sel === g.userData.id : paso < 99 && q === paso; g.traverse(o => { if (o.isMesh) { o.userData.m ??= o.material; o.material = on && o.userData.m !== chapa ? mats.luz : o.userData.m; } }); }
    },
  };
}
