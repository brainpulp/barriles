import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { crearChorro } from './chorro.js';
import { crearModelo } from './modelo.js';
import { crearConstruccion, pasoDe } from './construccion.js';
import { Tanque, R, LB, R_EXT, tramos } from './fisica.js';
const BRAZO = .40;                                  // brazos de la variante acostada (dibujo)
const $ = i => document.getElementById(i), rad = Math.PI / 180, num = (v, d = 0) => v.toLocaleString('es-AR', { maximumFractionDigits: d, minimumFractionDigits: d }).replace(/^-(0(,0+)?)$/, '$1');
const AJUSTE = { columna: { bajoMitad: 12, lastre: 10, holgura: 690 }, acostados: { bajoMitad: 8, lastre: 30, holgura: 740 } };
const k = new Tanque(); let con = null, acel = 10, pausa = false, lenta = false;

// ---------- escena
const v = $('v'), ren = new THREE.WebGLRenderer({ antialias: true }); ren.localClippingEnabled = true; ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFShadowMap;
ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.15; v.prepend(ren.domElement);
const sc = new THREE.Scene(); sc.background = new THREE.Color('#34515f'); sc.fog = new THREE.Fog('#34515f', 7, 16);
const cam = new THREE.PerspectiveCamera(38, 1, .05, 40), orb = new OrbitControls(cam, ren.domElement);
orb.enableDamping = true; orb.maxPolarAngle = 1.54; orb.minDistance = 1.5; orb.maxDistance = 9; orb.enablePan = false;
sc.add(new THREE.HemisphereLight('#dcefff', '#4a5a55', 1.7));
const sol = new THREE.DirectionalLight('#fff0d8', 3); sol.position.set(-2.5, 5, 3.5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -3.5, right: 3.5, top: 3.5, bottom: -3.5 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .02; sc.add(sol);
const mat = (c, r = .6, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });
const acero = mat('#8fa0a8', .4, .6), oscuro = mat('#3a4950', .5, .5), naranja = mat('#e07a2f', .5, .1), pvc = mat('#e9ece8', .45), goma = mat('#15191b', .9), resorte = mat('#2fe0c4', .35, .1), rojo = mat('#d8402f', .5, .2), mangM = mat('#5aa9d6', .35, 0, { transparent: true, opacity: .9 });
const mesh = (g, m, p, s = true) => { const o = new THREE.Mesh(g, m); o.castShadow = s; o.receiveShadow = true; p.add(o); return o; };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const caja = (p, m, a, b, e = .05) => { // viga entre dos puntos
  const o = mesh(new THREE.BoxGeometry(e, 1, e), m, p), d = b.clone().sub(a);
  o.scale.y = d.length(); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return o;
};
function azulejo(a, b, rep) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = b; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = a[(i * 3 + j * 5 + i * j) % a.length]; x.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const modelo = crearModelo({ acero, oscuro: mat('#3f5560', .55, .35), naranja, goma, resorte, rojo, pvc, chapa: mat('#6fa7c4', .4, .25, { transparent: true, opacity: .26, side: THREE.DoubleSide, depthWrite: false }), aro: mat('#5c93b0', .4, .4),
  naranja2: mat('#e07a2f', .5, .1, { side: THREE.DoubleSide }), fundicion: mat('#4d6b4f', .6, .3), cromo: mat('#d5dde0', .2, .9), brazo: mat('#c9a227', .5, .2), cordon: mat('#ffe9a8', .5, .3, { emissive: '#c77b1a', emissiveIntensity: .45 }),
  luz: mat('#ffd166', .4, .1, { emissive: '#c98a12', emissiveIntensity: .5, side: THREE.DoubleSide }), paso: pasoDe });
const piso = mesh(new THREE.PlaneGeometry(30, 30), mat('#fff', .95, 0, { map: azulejo(['#8d9a98', '#87958f', '#929e9a'], '#75827f', [14, 14]) }), sc, false); piso.rotation.x = -Math.PI / 2;

// pileta que recibe
const PX0 = .42, PX1 = 3.0, PZ = .95, AGUA = .2, PC = (PX0 + PX1) / 2, bordeM = mat('#d9d4c6', .8);
const pileta = new THREE.Group(); sc.add(pileta);
const fondo = mesh(new THREE.PlaneGeometry(PX1 - PX0, 2 * PZ), mat('#fff', .5, 0, { map: azulejo(['#4fb0c9', '#62bdd2', '#45a3be', '#75c9da'], '#c8e6ea', [6, 4.4]) }), pileta, false); fondo.rotation.x = -Math.PI / 2; fondo.position.set(PC, .01, 0);
for (const [w, d, x, z] of [[PX1 - PX0 + .2, .1, PC, PZ + .05], [PX1 - PX0 + .2, .1, PC, -PZ - .05], [.1, 2 * PZ, PX0 - .05, 0], [.1, 2 * PZ, PX1 + .05, 0]]) mesh(new THREE.BoxGeometry(w, .28, d), bordeM, pileta).position.set(x, .14, z);
const pg = new THREE.PlaneGeometry(PX1 - PX0, 2 * PZ, 60, 44); pg.rotateX(-Math.PI / 2);
mesh(pg, mat('#3fa6d8', .12, .1, { transparent: true, opacity: .62, depthWrite: false }), pileta, false).position.set(PC, AGUA, 0);

const est = new THREE.Group(), tan = new THREE.Group(); sc.add(est, tan, modelo.fijo); tan.add(modelo.gira); let cuerpo, ya = 1; const ZA = .77;
const plano = new THREE.Plane(V3(0, -1, 0), 0);
const aguaM = mat('#2f8fe0', .15, 0, { transparent: true, opacity: .62, side: THREE.DoubleSide, clippingPlanes: [plano], depthWrite: false });
const capaM = mat('#7cc4f5', .08, .1, { transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false });
const chapa = mat('#f3dcc0', .35, .05, { transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false });

function contorno(r) { // perfil abierto de los dos barriles acostados
  const al = Math.atan2(Math.sqrt(R * R - .04), .2), P = [];
  const arc = (cy, a, b, n) => { for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; P.push(new THREE.Vector2(r * Math.cos(t), cy + r * Math.sin(t))); } };
  arc(3 * R, al, -al, 24); arc(R, al, -Math.PI - al, 60); arc(3 * R, Math.PI + al, Math.PI - al, 24); return P;
}

function armarCuerpo() {
  if (cuerpo) { tan.remove(cuerpo); cuerpo.traverse(o => o.geometry?.dispose()); }
  cuerpo = new THREE.Group(); tan.add(cuerpo); const f = k.f;
  const T = (g, m, y, s = true) => { const o = mesh(g, m, cuerpo, s); o.position.y = y; return o; };
  if (f.tipo === 'columna') {
    T(new THREE.CylinderGeometry(R, R, f.H, 72), aguaM, f.H / 2, false).renderOrder = 1;
    return;                                  // barriles, jaula y brazos los dibuja el modelo constructivo
  } else {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(contorno(R)), { depth: LB, bevelEnabled: false, steps: 1 }); g.translate(0, 0, -LB / 2); T(g, aguaM, 0, false).renderOrder = 1;
    const ce = contorno(R_EXT), p = [], ix = [];
    ce.forEach((q, i) => { p.push(q.x, q.y, -LB / 2, q.x, q.y, LB / 2); if (i) { const b = i * 2; ix.push(b - 2, b - 1, b, b - 1, b + 1, b); } });
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); s.setIndex(ix); s.computeVertexNormals(); T(s, chapa, 0, false).renderOrder = 3;
    for (const z of [-1, 1]) { const e = T(new THREE.ShapeGeometry(new THREE.Shape(ce)), chapa, 0, false); e.position.z = z * LB / 2; e.renderOrder = 3; }
    const cv = new THREE.CatmullRomCurve3(ce.map(q => V3(q.x, q.y, 0)), false, 'centripetal');
    for (const z of [-.5, -.17, .17, .5]) T(new THREE.TubeGeometry(cv, 260, Math.abs(z) === .5 ? .011 : .008, 8), naranja, 0).position.z = z * LB;
    cuerpo.collar = new THREE.Group(); cuerpo.add(cuerpo.collar);
    for (const z of [-1, 1]) mesh(new THREE.BoxGeometry(.3, .12, .014), acero, cuerpo.collar).position.z = z * (LB / 2 + .016);
  }
  for (const z of [-ZA, ZA]) { const o = mesh(new THREE.BoxGeometry(2 * BRAZO + .05, .03, .035), acero, cuerpo); o.position.z = z; (cuerpo.brazos ??= []).push(o); }
  cuerpo.last = T(new THREE.BoxGeometry(.3, 1, LB * .9), oscuro, 0);
}

// ---------- bastidor, tope blando (en la variante acostada se dibuja como resorte), tope duro y apoyo de regreso
const ZP = .62, MAN = V3(-1.42, .07, 0); let bufs = [], apoyos = [], libre = .3;
const helice = (l, rr, n) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n * 12 + 1 }, (_, i) => V3(rr * Math.cos(i * Math.PI / 6), l * i / (n * 12), rr * Math.sin(i * Math.PI / 6)))), n * 14, .0085, 8);
const enBrazo = (r, th, z) => V3(r * Math.cos(th), ya - r * Math.sin(th), z), empuje = th => V3(-Math.sin(th), -Math.cos(th), 0);
function armarEstructura() {
  est.traverse(o => o.geometry?.dispose()); est.clear(); modelo.fijo.visible = modelo.gira.visible = k.f.col;
  if (k.f.col) { ya = modelo.armar(k).ya; tan.position.y = ya; cuerpo.position.y = -k.a; modelo.ver(con?.on ? con.st : { cotas: false, sold: false }); canio(); manguera(true); return; }
  const a = k.a, r = k.f.H - a, col = k.f.col, e = Math.max(.002, k.p.lastre / 200), fin = k.rDuro;
  let baja = Math.hypot(a, R_EXT) + e;
  for (let g = 0; g <= fin / rad + 2; g++) baja = Math.max(baja, R_EXT * Math.sin(g * rad) - (r + (col ? 0 : .05)) * Math.cos(g * rad));
  ya = baja + .3; tan.position.y = ya; cuerpo.position.y = -a; cuerpo.collar.position.y = a; for (const b of cuerpo.brazos) b.position.y = a;
  cuerpo.last.visible = k.p.lastre > 0; cuerpo.last.scale.y = e; cuerpo.last.position.y = -.014 - e / 2;
  for (const z of [-ZP, ZP]) {
    for (const x of [-.42, .3]) caja(est, oscuro, V3(x, 0, z), V3(0, ya - .02, z), .055);
    caja(est, oscuro, V3(-.46, .03, z), V3(.34, .03, z), .055);
    const c = mesh(new THREE.CylinderGeometry(.062, .062, .09, 32), acero, est); c.rotation.x = Math.PI / 2; c.position.set(0, ya, z);
  }
  caja(est, oscuro, V3(.3, .03, -ZP), V3(.3, .03, ZP), .055);
  const zi = col ? R_EXT : LB / 2 + .01;
  for (const s of [-1, 1]) { const o = mesh(new THREE.CylinderGeometry(.022, .022, ZA + .05 - zi, 24), acero, est); o.rotation.x = Math.PI / 2; o.position.set(0, ya, s * (zi + ZA + .05) / 2); }
  bufs = []; apoyos = []; const ini = k.ang.inicio * rad, dir = empuje((ini + fin) / 2);
  for (const s of [-1, 1]) {
    const z = s * ZA, zf = s * ZP, base = enBrazo(BRAZO, fin, z).addScaledVector(dir, .17), punta = enBrazo(BRAZO, ini, z).addScaledVector(dir, .035);
    const g = new THREE.Group(); est.add(g); g.position.copy(base); libre = base.distanceTo(punta);
    mesh(new THREE.CylinderGeometry(.027, .027, .14, 20), acero, g).position.y = .065;
    const vas = mesh(new THREE.CylinderGeometry(.011, .011, 1, 14), acero, g), res = mesh(helice(libre, .043, 6), resorte, g), pad = mesh(new THREE.CylinderGeometry(.05, .05, .028, 28), goma, g);
    bufs.push({ g, vas, res, pad, base, z });
    const duro = enBrazo(.25, fin, z).addScaledVector(empuje(fin), .015 + .035), b = mesh(new THREE.BoxGeometry(.07, .07, .06), rojo, est); b.position.copy(duro); b.rotation.z = -fin;
    const q = base.clone().setZ(zf), h = duro.clone().setZ(zf);
    caja(est, oscuro, base, q, .05); caja(est, oscuro, duro, h, .04); caja(est, oscuro, h, q, .04); caja(est, oscuro, V3(0, ya, zf), h, .04); caja(est, oscuro, q, V3(-.42, .03, zf), .04);
    const ap = enBrazo(-BRAZO, k.p.previa * rad, z); const t = mesh(new THREE.CylinderGeometry(.035, .035, .06, 24), goma, est); t.position.copy(ap).add(V3(0, -.045, 0)); apoyos.push(t);
    const pi = ap.clone().add(V3(0, -.09, 0)); caja(est, oscuro, pi, pi.clone().setZ(zf), .035); caja(est, oscuro, pi.clone().setZ(zf), V3(-.42, .03, zf), .035);
  }
  canio(); manguera(true);
}
function canio() {
  const ca = caja(est, pvc, V3(-3.2, MAN.y, 0), V3(MAN.x + .03, MAN.y, 0), .01); ca.geometry.dispose(); ca.geometry = new THREE.CylinderGeometry(.036, .036, 1, 20);
  mesh(new THREE.CylinderGeometry(.046, .046, .07, 20), acero, est).position.copy(MAN); est.children.at(-1).rotation.z = Math.PI / 2;
}
function ponerTopes() {
  if (k.f.col) return modelo.poner(k.th);
  // la punta del buffer sigue a la palanca del tanque
  const th = Math.max(k.ang.inicio * rad, k.th), dir = empuje((k.ang.inicio * rad + k.rDuro) / 2);
  for (const b of bufs) {
    const d = enBrazo(BRAZO, th, b.z).addScaledVector(dir, .035).sub(b.base), l = d.length(); b.g.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize());
    b.vas.scale.y = l; b.vas.position.y = l / 2; b.res.scale.y = l / libre; b.pad.position.y = l;
  }
  const g = Math.max(0, k.p.previa * rad - k.th) * BRAZO; for (const t of apoyos) t.scale.y = Math.max(.3, 1 - g / .06);
}

// ---------- manguera: cadena de largo fijo, con peso y rigidez, atada al caño y al fondo del tanque
const NM = 34, MR = .03, mp = Array.from({ length: NM }, () => V3()), mo = mp.map(() => V3()); let mseg = .05, mResto = 0;
const mang = new THREE.Mesh(new THREE.BufferGeometry(), mangM); mang.castShadow = true; mang.frustumCulled = false; sc.add(mang);
function atar() {
  const s = Math.sin(k.th), c = Math.cos(k.th), b = k.f.col ? k.a + .085 : k.a + .014 + (k.p.lastre > 0 ? Math.max(.002, k.p.lastre / 200) : 0);
  mp[0].copy(MAN); mp[1].copy(MAN).add(V3(mseg, 0, 0));
  mp[NM - 1].set(-b * s, ya - b * c, 0); mp[NM - 2].set(-(b + mseg) * s, ya - (b + mseg) * c, 0);
}
const tira = (i, j, l, f) => { const d = mp[j].clone().sub(mp[i]), n = d.length() || 1, q = (n - l) / n * f, a = i > 1, b = j < NM - 2; d.multiplyScalar(q / ((a ? 1 : 0) + (b ? 1 : 0) || 1)); if (a) mp[i].add(d); if (b) mp[j].sub(d); };
function pasoMang(dt) {
  for (let i = 2; i < NM - 2; i++) { const v = mp[i].clone().sub(mo[i]).multiplyScalar(.975); mo[i].copy(mp[i]); mp[i].add(v); mp[i].y -= 9.81 * dt * dt; }
  atar();
  for (let n = 0; n < 30; n++) {
    for (let i = 0; i < NM - 1; i++) tira(i, i + 1, mseg, 1);
    for (let i = 0; i < NM - 4; i++) if (mp[i].distanceTo(mp[i + 4]) < 3.75 * mseg) tira(i, i + 4, 3.75 * mseg, .35);
    for (let i = 2; i < NM - 2; i++) if (mp[i].y < MR + .012) mp[i].y = MR + .012;
  }
}
function manguera(nueva, dt = 0) {
  if (nueva) {
    let l = 0; const b = k.a + .12; for (let g = 0; g <= k.rDuro + .05; g += .05) l = Math.max(l, Math.hypot(-b * Math.sin(g) - MAN.x, ya - b * Math.cos(g) - MAN.y));
    mseg = (l * 1.06 + .08) / (NM - 1); atar(); const A = mp[1], B = mp[NM - 2];
    for (let i = 2; i < NM - 2; i++) { const t = (i - 1) / (NM - 3); mp[i].lerpVectors(A, B, t); mp[i].y = Math.max(.05, mp[i].y - .5 * Math.sin(Math.PI * t)); }
    mp.forEach((q, i) => mo[i].copy(q)); for (let i = 0; i < 260; i++) pasoMang(1 / 240);
  } else { mResto = Math.min(mResto + dt, 10 / 240); while (mResto > 1 / 240) { mResto -= 1 / 240; pasoMang(1 / 240); } }
  mang.geometry.dispose(); mang.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mp, false, 'centripetal'), 90, MR, 12);
}

// ---------- superficie del agua: hasta 4 tramos de la recta de nivel
const NU = 33, NW = 9, capa = new THREE.BufferGeometry(), capaP = new Float32Array(4 * NU * NW * 3), capaI = [];
capa.setAttribute('position', new THREE.BufferAttribute(capaP, 3));
for (let s = 0; s < 4; s++) for (let i = 0; i < NU - 1; i++) for (let j = 0; j < NW - 1; j++) { const b = s * NU * NW + i * NW + j; capaI.push(b, b + 1, b + NW, b + 1, b + NW + 1, b + NW); }
capa.setIndex(capaI);
const capaO = new THREE.Mesh(capa, capaM); capaO.frustumCulled = false; capaO.renderOrder = 2; tan.add(capaO);
let tv = 0;
function actualizarAgua() { // dibuja la superficie que calcula la física, sin agregados
  const be = k.beta, psi = k.psi, niv = k.liq.niv, s = Math.sin(psi), c = Math.cos(psi);
  plano.normal.set(Math.sin(be), -Math.cos(be), 0); plano.constant = niv + ya * Math.cos(be);
  const seg = k.V > 1e-5 ? tramos(k.f, k.a, psi, niv) : []; let o = 0; capaP.fill(0);
  for (const [u0, u1] of seg.slice(0, 4)) for (let i = 0; i < NU; i++) {
    const u = (u0 + u1) / 2 - (u1 - u0) / 2 * Math.cos(Math.PI * i / (NU - 1)), x = u * c - niv * s, p = u * s + niv * c, hw = k.f.col ? Math.sqrt(Math.max(0, R * R - x * x)) : LB / 2;
    for (let j = 0; j < NW; j++) { capaP[o++] = x; capaP[o++] = p; capaP[o++] = hw * (2 * j / (NW - 1) - 1); }
  }
  capa.attributes.position.needsUpdate = true; capa.computeVertexNormals(); capaO.visible = seg.length > 0;
}

// ---------- agua que cae: una masa continua; al pegar en la pileta, espuma y pocas gotas
const chorro = crearChorro(sc, AGUA);
const NG = 260, gotas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat('#9fd4f7', .2, 0, { transparent: true, opacity: .7, depthWrite: false }), NG);
gotas.frustumCulled = false; gotas.renderOrder = 5; sc.add(gotas);
const gp = new Float32Array(NG * 8), rnd = (a = 1) => (Math.random() * 2 - 1) * a; let gi = 0, resto = 0, agite = 0;
const gota = (x, y, z, vx, vy, vz, r) => { gp.set([x, y, z, vx, vy, vz, r, 1], gi * 8); gi = (gi + 1) % NG; };
const espT = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); for (let i = 0; i < 900; i++) { const a = Math.random() * 6.3, d = Math.random() ** .7 * 118, r = 3 + Math.random() * 9; x.fillStyle = `rgba(255,255,255,${.34 * (1 - d / 122)})`; x.beginPath(); x.arc(128 + d * Math.cos(a), 128 + d * Math.sin(a), r, 0, 7); x.fill(); } return new THREE.CanvasTexture(c); })();
const espuma = [0, 1].map(i => { const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: espT, transparent: true, depthWrite: false, color: '#e6f5ff' })); o.rotation.x = -Math.PI / 2; o.position.y = AGUA + .035 + i * .004; o.renderOrder = 6; sc.add(o); return o; });
function salpicar(dt) {
  const F = chorro.st.F, a = Math.min(1, F / 900); agite += (Math.max(a, agite) - agite) * Math.min(1, dt * 14);
  if (chorro.st.x > PX0 && F > 25) { resto += dt * 130 * Math.sqrt(a); while (resto > 1) { resto--; const z = rnd(chorro.st.ancho + .08), x = chorro.st.x + rnd(.16); gota(x, AGUA + .02, z, rnd(.9) + .35, .7 + Math.random() * 1.5 * Math.sqrt(a) + .2, z * 1.6 + rnd(.4), .005 + Math.random() * .007); } }
  espuma.forEach((o, i) => { const q = .45 + 1.5 * Math.sqrt(agite) * (1 + i * .3); o.position.x = Math.max(PX0 + .25, Math.min(PX1 - q / 2, chorro.st.x + .05 + i * .1)); o.scale.set(q, Math.min(2 * PZ, q * 1.05), 1); o.material.opacity = Math.min(.85, agite * 1.5) * (i ? .5 : 1); o.material.rotation = 0; o.visible = agite > .01; });
}
const M4 = new THREE.Matrix4(), QQ = new THREE.Quaternion(), UP = V3(0, 1, 0), dir = V3(), pos = V3(), esc = V3();
function moverGotas(dt) {
  for (let i = 0; i < NG; i++) {
    const q = i * 8;
    if (gp[q + 6] > 0) {
      gp[q + 4] -= 9.81 * dt; gp[q] += gp[q + 3] * dt; gp[q + 1] += gp[q + 4] * dt; gp[q + 2] += gp[q + 5] * dt;
      const enP = gp[q] > PX0 && gp[q] < PX1 && Math.abs(gp[q + 2]) < PZ;
      if (gp[q + 1] < (enP ? AGUA : .01)) gp[q + 6] = 0;
    }
    const r = gp[q + 6];
    if (r > 0) { dir.set(gp[q + 3], gp[q + 4], gp[q + 5]); const vv = dir.length() || 1; QQ.setFromUnitVectors(UP, dir.divideScalar(vv)); M4.compose(pos.set(gp[q], gp[q + 1], gp[q + 2]), QQ, esc.set(r, r * (1 + vv * .7), r)); } else M4.makeScale(0, 0, 0);
    gotas.setMatrixAt(i, M4);
  }
  gotas.instanceMatrix.needsUpdate = true;
}
// ---------- centros de masa
const marcas = new THREE.Group(); sc.add(marcas);
const marca = (g, c, o, r) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, toneMapped: false })); m.renderOrder = o; m.scale.setScalar(r); marcas.add(m); return m; };
const esf = new THREE.SphereGeometry(1, 24, 16), cubo = new THREE.BoxGeometry(1, 1, 1);
const lEje = marca(cubo, '#ffffff', 9, .005), dAgua = marca(esf, '#1769d6', 10, .026), dTot = marca(esf, '#ffd166', 10, .033), dEje = marca(esf, '#ffffff', 10, .02);
function etiqueta(t, c) {
  const q = document.createElement('canvas'); q.width = 512; q.height = 80; const x = q.getContext('2d'); x.font = '600 44px Segoe UI,system-ui,sans-serif'; x.lineWidth = 9; x.lineJoin = 'round'; x.strokeStyle = '#10202a'; x.strokeText(t, 10, 54); x.fillStyle = c; x.fillText(t, 10, 54);
  const tx = new THREE.CanvasTexture(q); tx.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, toneMapped: false })); s.scale.set(.83, .13, 1); s.center.set(0, .5); s.renderOrder = 11; marcas.add(s); return s;
}
const tEje = etiqueta('eje', '#ffffff'), tTot = etiqueta('peso total', '#ffd166');
function ponerMarcas() {
  const l = k.liq, tq = k.tq, ma = l.V * 1000, M = ma + tq.M, X = (ma * l.X + tq.M * tq.p * Math.sin(k.th) + tq.mx * Math.cos(k.th)) / M, Y = (ma * l.Y + tq.M * tq.p * Math.cos(k.th) - tq.mx * Math.sin(k.th)) / M;
  dEje.position.set(0, ya, 0); dAgua.visible = ma > 1; dAgua.position.set(l.X, ya + l.Y, 0); dTot.position.set(X, ya + Y, 0);
  lEje.scale.y = 1.1; lEje.position.set(0, ya, 0);
  const der = V3().setFromMatrixColumn(cam.matrixWorld, 0); tEje.position.set(0, ya, 0).addScaledVector(der, .38);
  tTot.position.set(X, ya + (Math.abs(Y) < .13 ? (Y < 0 ? -.13 : .13) : Y), 0).addScaledVector(der, .38);
}

// ---------- gráficos
const hist = [], VENT = 30; let tp = 0, ult = -1, cursor = null;
const tMaxF = () => { let m = 50; for (const h of hist) m = Math.max(m, h.F, h.D); const p = 10 ** Math.floor(Math.log10(m)); return Math.ceil(m / p) * p; }, eMax = () => { let m = 20; for (const h of hist) m = Math.max(m, h.E); return Math.ceil(m / 20) * 20; };
const qTop = () => { let m = 10; for (const h of hist) m = Math.max(m, h.Q); const p = 10 ** Math.floor(Math.log10(m)); return Math.ceil(m / p) * p; };
const GR = [
  { c: $('gV'), k: 'V', col: '#3987e5', u: ' L', r: () => [0, 450], m: () => [0, 200, 400] },
  { c: $('gQ'), k: 'Q', col: '#4fc3e8', u: ' L/s', r: () => [0, qTop() * 1.05], m: () => [0, qTop() / 2, qTop()] },
  { c: $('gA'), k: 'A', col: '#d95926', u: '°', r: () => [-5, k.rDuro / rad + 8], m: () => [0, 45, 90] },
  { c: $('gB'), k: 'B', col: '#9085e9', u: '°', r: () => [-60, 60], m: () => [-45, 0, 45] },
  { c: $('gT'), k: 'T', col: '#199e70', u: ' N·m', r: () => [-tMax() * 1.1, tMax() * 1.1], m: () => [-tMax(), 0, tMax()] },
  { c: $('gF'), k: 'F', k2: 'D', col: '#c98500', col2: '#e66767', u: ' kg', r: () => [0, tMaxF() * 1.05], m: () => [0, tMaxF()] },
  { c: $('gE'), k: 'E', col: '#d55181', u: ' J', r: () => [0, eMax() * 1.05], m: () => [0, eMax()] }];
const tMax = () => { let m = 150; for (const h of hist) m = Math.max(m, Math.abs(h.T)); return Math.ceil(m / 100) * 100; };
function grafico(g) {
  const w = g.c.clientWidth, h = g.c.clientHeight, d = Math.min(2, devicePixelRatio), x = g.c.getContext('2d');
  if (g.c.width !== Math.round(w * d)) { g.c.width = Math.round(w * d); g.c.height = Math.round(h * d); }
  x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
  const iz = 40, [a, b] = g.r(), X = t => iz + (w - iz - 6) * (1 - (tp - t) / VENT), Y = q => h - 7 - (h - 14) * (q - a) / (b - a);
  x.fillStyle = '#20343f'; let s = null;
  for (let i = 0; i <= hist.length; i++) { const q = hist[i]; if (q?.f) s ??= q.t; else if (s !== null) { x.fillRect(X(s), 0, X((q ?? hist.at(-1)).t) - X(s), h); s = null; } }
  x.font = '11px Segoe UI,system-ui,sans-serif'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.lineWidth = 1;
  for (const q of g.m()) { x.strokeStyle = q === 0 ? '#4a6673' : '#2d4552'; x.beginPath(); x.moveTo(iz, Math.round(Y(q)) + .5); x.lineTo(w - 6, Math.round(Y(q)) + .5); x.stroke(); x.fillStyle = '#a9bcc4'; x.fillText(num(q), iz - 6, Y(q)); }
  x.save(); x.beginPath(); x.rect(iz, 0, w - iz, h); x.clip(); x.lineWidth = 2; x.lineJoin = 'round';
  for (const [c, n] of [[g.col2, g.k2], [g.col, g.k]]) if (n) { x.strokeStyle = c; x.beginPath(); hist.forEach((q, i) => i ? x.lineTo(X(q.t), Y(q[n])) : x.moveTo(X(q.t), Y(q[n]))); x.stroke(); } x.restore();
  if (cursor === null || !hist.length) return;
  const t = tp - VENT * (1 - (cursor - iz) / (w - iz - 6)); let q = hist[0]; for (const z of hist) if (Math.abs(z.t - t) < Math.abs(q.t - t)) q = z;
  const px = X(q.t), tx = num(q[g.k]) + g.u + (g.k2 ? ` · duro ${num(q[g.k2])} kg` : ''); x.strokeStyle = '#a9bcc4'; x.lineWidth = 1; x.beginPath(); x.moveTo(px, 0); x.lineTo(px, h); x.stroke();
  x.beginPath(); x.arc(px, Y(q[g.k]), 4, 0, 7); x.fillStyle = g.col; x.fill(); x.strokeStyle = '#14222b'; x.lineWidth = 2; x.stroke();
  x.font = '600 13px Segoe UI,system-ui,sans-serif'; const tw = x.measureText(tx).width + 12, lx = px + tw + 8 > w ? px - tw - 8 : px + 8;
  x.fillStyle = '#eef4f5'; x.fillRect(lx, 4, tw, 20); x.fillStyle = '#14222b'; x.textAlign = 'left'; x.fillText(tx, lx + 6, 14.5);
}
for (const g of GR) { g.c.addEventListener('pointermove', e => { cursor = e.offsetX; }); g.c.addEventListener('pointerleave', () => { cursor = null; }); }

// ---------- controles
const CT = [
  ['caudal', 'Retorno del filtro', 0, 500, 10, q => num(q) + ' L/min'], ['acel', 'Acelerar el llenado', 1, 30, 1, q => '× ' + q],
  ['bajoMitad', 'Eje por debajo de la mitad', 0, 25, .5, q => num(q, 1) + ' cm'], ['previa', 'Inclinación previa', 0, 15, .5, q => num(q, 1) + '°'],
  ['lastre', 'Lastre en el fondo', 0, 50, 1, q => num(q) + ' kg'], ['friccion', 'Roce del eje', 0, 30, 1, q => num(q) + ' N·m'], ['ola', 'Freno propio del chapoteo', 0, 30, 1, q => num(q) + ' %'],
  ['peso', 'Contrapeso, cada lado (provisorio)', 5, 120, 1, q => num(q) + ' kg', 1], ['recorrido', 'Recorrido del contrapeso (provisorio)', 50, 600, 10, q => num(q) + ' mm', 1],
  ['holgura', 'Holgura de la soga (provisorio)', 0, 1200, 10, q => num(q) + ' mm', 1], ['amarre', 'Distancia del eje al amarre (provisorio)', 200, 700, 10, q => num(q) + ' mm', 1]], ui = {};
for (const [id, t, a, b, s, f, tp] of CT) {
  const l = document.createElement('label'); l.className = 'c'; l.innerHTML = `<span>${t}</span><output></output><input type="range" id="c-${id}" min="${a}" max="${b}" step="${s}">`; $(tp ? 'ctlT' : 'ctl').append(l);
  const i = l.querySelector('input'), o = l.querySelector('output'); ui[id] = q => { i.value = q; o.textContent = f(+q); };
  i.oninput = () => { const q = +i.value; o.textContent = f(q); if (id === 'acel') acel = q; else { k.p[id] = q; cambio(id); } };
}
const pintar = () => { for (const [id] of CT) ui[id](id === 'acel' ? acel : k.p[id]); };
function cambio(id) {
  if (id === 'previa' && (k.quieto || con?.on) || k.th < k.p.previa * rad) k.poner(k.V, k.p.previa * rad); else if (k.th > k.rDuro) k.poner(k.V, k.rDuro); else k.evaluar();
  if (['bajoMitad', 'previa', 'lastre', 'peso', 'recorrido', 'holgura', 'amarre'].includes(id)) armarEstructura(); avisar(); if (con?.on) { con.pintar(); con.ver(); }
}
function avisar() {
  const u = k.umbral(), c = k.capacidad() * 1000;
  $('aviso').textContent = k.p.previa === 0 ? 'Sin inclinación previa el peso queda justo sobre el eje: nada lo desempareja y desborda sin volcar.'
    : u === null ? `Con estos ajustes no vuelca: llega al borde (${num(c)} L) y desborda parado. Bajá el eje o sacá lastre.`
    : (u < 1 ? 'Con estos ajustes no se sostiene parado ni vacío.' : `Con estos ajustes empieza a inclinarse con unos ${num(u)} L (al ras entran ${num(c)} L).`) + (k.tq.p > -.02 ? ' Ojo: vacío no vuelve solo, le falta lastre abajo.' : '');
}
let filas = [], ev = null;
const pintarFilas = () => { $('hist').innerHTML = filas.length ? filas.slice(-5).reverse().map(f => `<tr><td>${f.n}</td><td>${num(f.a)} L</td><td>${num(f.s)} L</td><td>${num(f.q)} L/s</td><td>${num(f.g)} kg</td><td>${num(f.f)} kg</td><td>${f.d > 1 ? num(f.d) + ' kg' : 'no tocó'}</td><td>${f.t ? num(f.t, 1) + ' s' : '…'}</td></tr>`).join('') : '<tr><td colspan="8">Todavía no volcó.</td></tr>'; };
function cero() { k.reiniciar(); gp.fill(0); chorro.limpiar(); agite = 0; hist.length = 0; filas = []; ev = null; manguera(true); pintarFilas(); avisar(); }
$('tipo').onchange = e => { Object.assign(k.p, { tipo: e.target.value, ...AJUSTE[e.target.value] }); cero(); armarCuerpo(); armarEstructura(); pintar(); encuadrar(); };
$('br').onclick = cero; $('bp').onclick = () => { pausa = !pausa; $('bp').textContent = pausa ? 'Seguir' : 'Pausa'; };
$('bc').onclick = () => { lenta = !lenta; $('bc').textContent = lenta ? 'Velocidad real' : 'Cámara lenta'; };
$('bl').onclick = () => { if (ev) { filas.pop(); ev = null; pintarFilas(); } const u = k.umbral() ?? k.capacidad() * 1000; k.volcando = false; k.limpiarTope(); k.poner(Math.max(0, u - 6) / 1000, k.p.previa * rad); };
$('be').onclick = () => { k.y[2] += 60 / k.I; k.evaluar(); };
$('cm').onchange = e => { marcas.visible = e.target.checked; };
const pico = { F: 0, D: 0, Q: 0 }; let golpe = 0;
function simular(dt) {
  const n0 = k.volcadas, V0 = k.V, t0 = k.t; k.paso(dt);
  pico.F = Math.max(pico.F, -k.tp.buf / k.brazo / 9.81); pico.D = Math.max(pico.D, -k.tp.duro / k.brazoD / 9.81); pico.Q = Math.max(pico.Q, k.Qsale * 1000);
  if (k.volcadas > n0) { ev = { n: k.volcadas, a: V0 * 1000, s: 0, t: 0, f: 0, q: 0, g: 0, d: 0, t0, s0: k.salio }; filas.push(ev); }
  if (ev) { ev.s = (k.salio - ev.s0) * 1000; ev.f = k.fMax / 9.81; ev.q = k.qMax * 1000; ev.g = Math.max(ev.g, golpe); ev.d = k.dMax / 9.81; if (!k.volcando) { ev.t = k.t - ev.t0; ev = null; pintarFilas(); } }
}
function fase() {
  if (k.volcando) {
    if (k.tp.duro < 0) return 'Llegó al tope duro';
    if (k.tp.buf < -5 && k.w > .02) return 'La soga levanta el contrapeso y lo frena';
    if (k.w > .02) return 'Volcando: el agua se corre y empuja más';
    if (k.w < -.4 || k.w < -.02 && k.V < .02) return k.V > .06 ? 'Vuelve antes de vaciarse' : 'Vacío: el fondo pesa más y lo endereza';
    if (k.V < .02 && k.Qsale < 1e-5) return k.tor + k.tp.buf > -k.p.friccion ? 'Vacío, pero no vuelve: le falta lastre abajo' : 'Vacío';
    return 'Vaciándose';
  }
  if (!k.quieto) return k.w < 0 ? 'Enderezándose' : k.th / rad > k.p.previa + 2 && k.w < .02 ? 'Quedó a medio inclinar: desborda sin volcar' : 'El peso pasó por encima del eje: empieza a volcar';
  if (k.Qsale > 1e-5) return 'Lleno al ras: desborda sin volcar';
  return k.p.caudal === 0 ? 'Retorno cerrado' : 'Llenando: el peso todavía lo mantiene parado';
}

// ---------- cuadro
function encuadrar() {
  if (con?.on) { const d = v.clientWidth / v.clientHeight < 1.1 ? 5 : 4.5; orb.target.set(-.06, ya * .93, 0); cam.position.copy(orb.target).add(V3(-.42, .24, .88).normalize().multiplyScalar(d)); orb.update(); return; }
  const an = v.clientWidth / v.clientHeight, d = an < 1.1 ? 7.2 : 6.3;
  orb.target.set(.85, ya * .9, 0); cam.position.copy(orb.target).add(V3(.28, .2, .94).normalize().multiplyScalar(d)); orb.update();
}
function tam() { const w = v.clientWidth, h = v.clientHeight; ren.setPixelRatio(Math.min(2, devicePixelRatio)); ren.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
new ResizeObserver(tam).observe(v);
function avanzar(dt) { // dt de pantalla
  let sim = 0, rapido = false;
  if (!pausa) {
    let queda = dt; const vel = lenta ? .25 : 1, lim = performance.now() + 30; let n = 0; tp += dt;
    while (queda > 1e-6) {
      if (!window.__manual && ++n % 32 === 0 && performance.now() > lim) break; // equipo lento: va más despacio, no peor calculado
      if (k.quieto) { const real = Math.min(queda, .004 / acel); simular(real * acel); chorro.emitir(k, ya, real); queda -= real; sim += real; if (acel > 1) rapido = true; }
      else { const real = Math.min(queda, .001 / vel); simular(real * vel); chorro.emitir(k, ya, real * vel); queda -= real; sim += real * vel; }
    }
    tv += sim; tan.rotation.z = -k.th; chorro.mover(k, ya, sim); golpe = chorro.st.F / 9.81; salpicar(sim); moverGotas(sim);
    if (tp - ult > .05) { ult = tp; hist.push({ t: tp, V: k.V * 1000, A: k.th / rad, T: k.tor, B: k.V > .003 ? k.beta / rad : 0, F: pico.F, D: pico.D, Q: pico.Q, E: k.eBuf, f: rapido }); pico.F = pico.D = pico.Q = 0; while (hist.length && hist[0].t < tp - VENT) hist.shift(); }
  }
  actualizarAgua(); tan.rotation.z = -k.th; ponerTopes(); if (sim > 0) manguera(false, Math.min(sim, dt)); ponerMarcas(); agite *= Math.exp(-sim * .9);
  const P = pg.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); const dx = x + PC - chorro.st.x, r = Math.hypot(dx, z * .8); P.setY(i, agite * (.05 * Math.sin(9 * r - tv * 11) * Math.exp(-r * 1.3) - .05 * Math.exp(-r * r * 14)) + (.003 + .012 * agite) * (Math.sin(7 * x + tv * 5) * Math.cos(6 * z - tv * 4) + .6 * Math.sin(15 * x - 11 * z + tv * 9))); }
  P.needsUpdate = true; pg.computeVertexNormals();
}
const CU = [['Peso del agua', () => k.torAgua], ['Peso del tanque y el lastre', () => k.torTanque], ['Roce del eje', () => k.roce], ['Agua que se mueve y que sale', () => k.acople], ['Soga y contrapeso', () => k.tp.buf], ['Tope duro', () => k.tp.duro], ['Apoyo de goma al volver', () => k.tp.apoyo]];
$('cu').innerHTML = CU.map(c => `<tr><td>${c[0]}</td><td></td></tr>`).join('') + ['Suma', 'Inercia de tanque más agua', 'Aceleración = suma ÷ inercia', 'Velocidad de giro', 'Ritmo natural del chapoteo'].map(t => `<tr class="s"><td>${t}</td><td></td></tr>`).join(''); const cuV = [...$('cu').querySelectorAll('td:last-child')];
function cuenta() {
  const pon = (i, t) => { cuV[i].textContent = t; }, g = (v, d = 0) => (v > .5 * 10 ** -d ? '+' : '') + num(v, d); CU.forEach((c, i) => pon(i, g(c[1]()) + ' N·m'));
  pon(7, g(k.I * k.alfa) + ' N·m'); pon(8, num(k.I, 1) + ' kg·m²'); pon(9, g(k.alfa / rad) + ' °/s²'); pon(10, g(k.w / rad) + ' °/s'); pon(11, k.V > .003 ? num(k.fSlosh, 2) + ' por segundo' : 'sin agua');
  $('rB').textContent = k.V > .003 ? num(k.beta / rad, 1) + '°' : '–'; $('rF').textContent = num(-k.tp.buf / k.brazo / 9.81) + ' kg'; $('rE').textContent = num(k.eBuf) + ' J';
}
// ---------- pestañas: simulación y construcción
con = crearConstruccion({
  k, modelo, cambiar: (id, q) => { k.p[id] = q; ui[id]?.(q); cambio(id); },
  alVer: st => {
    const th = (st.ang ?? k.p.previa) * rad; tan.rotation.z = -th; modelo.poner(th); est.visible = st.paso >= 9; mang.visible = est.visible && st.t < .02;
    if (mang.visible) { const y = k.y; k.y = [th, ...y.slice(1)]; manguera(true); k.y = y; }
  },
});
function modo(c) {
  con.on = c; $('tSim').setAttribute('aria-selected', !c); $('tCon').setAttribute('aria-selected', c); $('pSim').hidden = c; $('pCon').hidden = !c; $('barra').hidden = c; $('barraC').hidden = !c; $('panel').scrollTop = 0;
  if (c && !k.f.col) { $('tipo').value = 'columna'; $('tipo').onchange({ target: $('tipo') }); $('avT').hidden = false; }
  pileta.visible = !c; for (const o of [cuerpo, capaO, gotas, chorro.malla, ...espuma]) o.visible = !c; marcas.visible = !c && $('cm').checked;
  if (c) { con.st.ang = null; $('cInc').min = k.p.previa; $('cInc').max = k.ang.duro; $('cInc').value = k.p.previa; con.pintar(); con.ver(); } else { est.visible = mang.visible = true; $('sub').textContent = ''; armarEstructura(); pintar(); } encuadrar();
}
$('tSim').onclick = () => modo(false); $('tCon').onclick = () => modo(true);
{ let x0 = 0, y0 = 0; const ray = new THREE.Raycaster(), idDe = o => { while (o && !o.userData.id) o = o.parent; return o?.userData.id ?? null; }, seVe = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  ren.domElement.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; });
  ren.domElement.addEventListener('pointerup', e => {
    if (!con.on || Math.hypot(e.clientX - x0, e.clientY - y0) > 6) return; const b = ren.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam);
    const h = []; for (const g of modelo.piezas) g.traverse(o => { if (o.isMesh && seVe(o)) h.push(...ray.intersectObject(o, false)); }); h.sort((p, q) => p.distance - q.distance);
    con.elegir(h.length ? idDe((h.find(q => !/^bar[AB]/.test(idDe(q.object))) ?? h[0]).object) : null);
  }); }
let cua = 0, tAnt = performance.now();
function pintarTodo() {
  orb.update(); ren.render(sc, cam); if (cua++ % 3 || con.on) return;
  $('rV').textContent = num(k.V * 1000) + ' L'; $('rQ').textContent = num(k.Qsale * 1000, k.Qsale < .01 ? 1 : 0) + ' L/s'; $('rG').textContent = golpe > 1 ? `golpe en la pileta: ${num(golpe)} kg` : ''; $('rA').textContent = num(k.th / rad) + '°'; $('rT').textContent = (k.tor > .5 ? '+' : '') + num(k.tor) + ' N·m';
  const f = fase(); if ($('fase').textContent !== f) $('fase').textContent = f; GR.forEach(grafico); cuenta(); if (ev) pintarFilas();
}
function cuadro(t) { const dt = Math.max(0, Math.min(.05, (t - tAnt) / 1000)); tAnt = t; if (!window.__manual) { if (!con.on) avanzar(dt); pintarTodo(); } requestAnimationFrame(cuadro); }
moverGotas(0); salpicar(0); armarCuerpo(); armarEstructura(); pintar(); avisar(); pintarFilas(); tam(); encuadrar(); requestAnimationFrame(cuadro);
window.__app = { k, cam, orb, modo, con, avanzar, fase, pintarTodo: () => { cua = 0; pintarTodo(); } };
