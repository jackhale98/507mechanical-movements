/* Optional 3D view for movements that work across planes (bevel and crown gears, universal joints, worms...).
   Loaded only when someone opens the 3D tab. Built on three.js (MIT). */
import * as THREE from './three.module.min.js';

const TAU = Math.PI * 2;
const css = (el, k, d) => (getComputedStyle(el).getPropertyValue('--m-' + k).trim() || d);

/* ---------- parts ---------- */
function kit(root) {
  const col = k => new THREE.Color(css(root, k, '#999'));
  const mat = {};
  for (const k of ['brass', 'steel', 'iron', 'wood']) mat[k] = new THREE.MeshStandardMaterial({ color: col(k), roughness: 0.55, metalness: 0.25, flatShading: true, side: THREE.DoubleSide });
  const inkMat = new THREE.LineBasicMaterial({ color: col('ink'), transparent: true, opacity: 0.75 });
  const outline = mesh => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 32), inkMat); mesh.add(e); return mesh; };
  const M = (geo, k) => outline(new THREE.Mesh(geo, mat[k] || mat.steel));

  // spur gear lying in the XY plane, axis along Z
  function spur(z, m, width, fill = 'brass', opt = {}) {
    const r = m * z / 2, ra = r + m, rf = r - 1.25 * m, p = TAU / z, sh = new THREE.Shape();
    for (let i = 0; i < z; i++) {
      const c = i * p, seq = [[c - p / 2, rf], [c - p * 0.3, rf], [c - p * 0.25, r], [c - p * 0.155, ra], [c + p * 0.155, ra], [c + p * 0.25, r], [c + p * 0.3, rf]];
      seq.forEach(([a, rr], j) => { const x = rr * Math.cos(a), y = rr * Math.sin(a); (i === 0 && j === 0) ? sh.moveTo(x, y) : sh.lineTo(x, y); });
    }
    const hole = new THREE.Path(); hole.absarc(0, 0, opt.bore ?? Math.max(0.8, r * 0.12), 0, TAU, true); sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: false, curveSegments: 6 }); geo.translate(0, 0, -width / 2);
    return M(geo, fill);
  }
  // tooth outline of a spur gear (2D points), shared by spur and bevel gears
  function toothOutline(z, m, r0 = m * z / 2) {
    const r = r0, ra = r + m, rf = r - 1.25 * m, p = TAU / z, pts = [];
    for (let i = 0; i < z; i++) { const c = i * p; for (const [a, rr] of [[c - p / 2, rf], [c - p * 0.3, rf], [c - p * 0.25, r], [c - p * 0.155, ra], [c + p * 0.155, ra], [c + p * 0.25, r], [c + p * 0.3, rf]]) pts.push([rr * Math.cos(a), rr * Math.sin(a)]); }
    return pts;
  }
  // a solid whose cross-section is `pts` at y = 0 and the same shape scaled by k at y = h (all lines converge on one apex)
  function taper(pts, k, h) {
    const n = pts.length, pos = [], idx = [];
    for (const [x, y] of pts) pos.push(x, 0, y); for (const [x, y] of pts) pos.push(x * k, h, y * k);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(i, j, n + i, j, n + j, n + i); }
    const tri = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), []);
    for (const [a, b, c] of tri) { idx.push(a, c, b); idx.push(n + a, n + b, n + c); }
    let geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
    geo = geo.toNonIndexed(); geo.computeVertexNormals();
    return geo;
  }
  // bevel gear, axis +Y, back face at y = 0; its teeth taper toward the apex at y = rBack / tan(coneHalf)
  function bevel(z, rBack, face, coneHalf, fill = 'brass') {
    const g = new THREE.Group(), m = 2 * rBack / z, apex = rBack / Math.tan(coneHalf), h = face * Math.cos(coneHalf), k = 1 - h / apex;
    g.add(M(taper(toothOutline(z, m, rBack), k, h), fill));
    // a solid web behind the teeth and a boss on the back, clear of the shared apex
    const web = M(new THREE.CylinderGeometry(rBack - 1.25 * m - 0.05, rBack - 1.25 * m - 0.05, h * 0.5, 48), fill); web.position.y = -h * 0.25; g.add(web);
    const hub = M(new THREE.CylinderGeometry(rBack * 0.32, rBack * 0.32, h * 1.6, 20), 'steel'); hub.position.y = -h * 0.8; g.add(hub);
    return g;
  }
  const shaft = (len, r = 0.8, fill = 'steel') => M(new THREE.CylinderGeometry(r, r, len, 16), fill); // along Y
  const box = (x, y, z, fill) => M(new THREE.BoxGeometry(x, y, z), fill);
  const cyl = (r, h, fill, seg = 24) => M(new THREE.CylinderGeometry(r, r, h, seg), fill);
  const torus = (R, r, fill, arc = TAU) => M(new THREE.TorusGeometry(R, r, 10, 40, arc), fill);
  const tube = (pts, r, fill) => M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), pts.length * 4, r, 8, false), fill);
  return { THREE, spur, bevel, shaft, box, cyl, torus, tube, M, mat };
}

/* ---------- scenes: each returns an update(angle) function ---------- */
const S3 = {};
// 25: mitre gears on shafts at right angles
S3[25] = (k, scene) => {
  const a = k.bevel(24, 8, 4.6, Math.PI / 4), b = k.bevel(24, 8, 4.6, Math.PI / 4);
  const A = new k.THREE.Group(), B = new k.THREE.Group(); A.add(a); B.add(b);
  const sa = k.shaft(22); sa.position.y = -6; A.add(sa); const sb = k.shaft(22); sb.position.y = -6; B.add(sb);
  // A: axis vertical, teeth face up. B: axis horizontal, rotated so the cones share an apex
  A.position.set(0, -8, 0); B.rotation.z = -Math.PI / 2; B.position.set(-8, 0, 0);
  scene.add(A, B);
  return ang => { a.rotation.y = ang; b.rotation.y = -ang + Math.PI / 24; };
};
// 26: crown wheel and spur pinion
S3[26] = (k, scene) => { // crown wheel: teeth cut on the face of a disk, meshing with a spur pinion whose axis lies along a radius
  const z = 40, Rc = 12, m = 2 * Rc / z, zp = 10, rp = m * zp / 2;
  const g = new k.THREE.Group(); g.add(k.cyl(Rc + 1.5, 1.6, 'iron', 64));
  // one tooth: the spur tooth profile (in the plane of the pitch circle) swept 3 units along the radius
  const p = TAU / z, prof = [[-p * 0.3 * Rc, -1.25 * m], [-p * 0.25 * Rc, 0], [-p * 0.155 * Rc, m], [p * 0.155 * Rc, m], [p * 0.25 * Rc, 0], [p * 0.3 * Rc, -1.25 * m]];
  const sh = new k.THREE.Shape(); prof.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); sh.closePath();
  const tg = new k.THREE.ExtrudeGeometry(sh, { depth: 3.4, bevelEnabled: false }); tg.translate(0, 0, -1.7);
  for (let i = 0; i < z; i++) { const a = i * p, t = k.M(tg, 'iron'); const o = new k.THREE.Group(); o.add(t); t.rotation.y = Math.PI / 2; t.position.set(Rc, 0.8 + 1.25 * m, 0); o.rotation.y = -a; g.add(o); }
  const shf = k.shaft(18); shf.position.y = -8; g.add(shf); scene.add(g);
  const pin = k.spur(zp, m, 2.8, 'brass'); const P = new k.THREE.Group(); P.add(pin); const ps = k.shaft(18); ps.rotation.x = Math.PI / 2; ps.position.z = -6; P.add(ps);
  P.rotation.y = Math.PI / 2; P.position.set(Rc, 0.8 + 1.25 * m + rp, 0); scene.add(P);
  // phase: crown tooth at angle 0 under the pinion; pinion gap at its bottom
  // the crown teeth under the pinion move towards -z; the pinion turns about +x so its lowest teeth move with them
  return ang => { g.rotation.y = ang; pin.rotation.z = ang * z / zp + Math.PI / zp + Math.PI / 2; };
};
// 31: worm and worm wheel
S3[31] = (k, scene) => { // worm with a cut thread; the wheel advances one tooth per turn of the worm
  const zw = 30, m = 1, r = m * zw / 2, pitch = Math.PI * m, Rw = 3.2; // worm pitch radius
  const wheel = k.spur(zw, m, 3, 'brass'); scene.add(wheel); const ws = k.shaft(14); ws.rotation.x = Math.PI / 2; scene.add(ws);
  // worm surface: radius varies with a trapezoid thread profile along the axis, advancing one pitch per turn
  const L = 22, nu = 96, nv = 260, pos = [], idx = [];
  const prof = u => { const f = ((u % 1) + 1) % 1; const tri = f < 0.5 ? f * 2 : 2 - f * 2; return Math.min(1, Math.max(0, (tri - 0.2) / 0.6)); };
  for (let j = 0; j <= nv; j++) { const y = -L / 2 + L * j / nv; for (let i = 0; i <= nu; i++) { const a = i / nu * TAU, rr = Rw - 1.25 * m + 2.25 * m * prof((y - a / TAU * pitch) / pitch); pos.push(rr * Math.cos(a), y, rr * Math.sin(a)); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const geo = new k.THREE.BufferGeometry(); geo.setAttribute('position', new k.THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const worm = new k.THREE.Mesh(geo, k.mat.steel);
  const W = new k.THREE.Group(); W.add(worm); const ex = k.shaft(36, 1.1); W.add(ex);
  W.rotation.z = Math.PI / 2; W.position.set(0, r + Rw, 0); scene.add(W);
  return ang => { worm.rotation.y = -ang * 4; wheel.rotation.z = -ang * 4 / zw + Math.PI / 2 + Math.PI / zw; };
};
// 42 and 43: bevel gears on shafts set at an oblique angle
const oblique = (angle) => (k, scene) => { // equal bevel gears whose shafts meet at `angle`; the cones share an apex at the origin
  const half = angle / 2, rB = 7, apex = rB / Math.tan(half);
  const a = k.bevel(20, rB, Math.min(4.2, rB / Math.tan(half) * 0.6 / Math.cos(half)), half), b = k.bevel(20, rB, Math.min(4.2, rB / Math.tan(half) * 0.6 / Math.cos(half)), half);
  const A = new k.THREE.Group(), B = new k.THREE.Group();
  const sa = k.shaft(20); sa.position.y = -9; const sb = k.shaft(20); sb.position.y = -9;
  A.add(a, sa); B.add(b, sb);
  A.position.set(0, -apex, 0);
  B.rotation.z = -angle; B.position.set(-apex * Math.sin(angle), -apex * Math.cos(angle), 0);
  scene.add(A, B);
  return ang => { a.rotation.y = ang; b.rotation.y = -ang + Math.PI / 20; };
};
S3[42] = oblique(Math.PI * 0.62);
S3[43] = oblique(Math.PI * 0.36);
// 50 and 51: Hooke's universal joint; the driven shaft speeds up and slows down twice a turn
const hooke = (beta, style) => (k, scene) => { // Hooke's joint: two forked yokes and a cross; the driven shaft speeds up and slows down twice a turn
  const T = k.THREE, armR = 4.2;
  const yoke = fill => { const g = new T.Group(); const s = k.shaft(16, 1.2); s.position.y = -14; g.add(s);
    const hub = k.cyl(2, 3, fill); hub.position.y = -6.5; g.add(hub);
    const base = k.box(2 * armR + 2.4, 1.6, 2.6, fill); base.position.y = -5; g.add(base);
    for (const sx of [-1, 1]) { const arm = k.box(1.6, 6, 2.6, fill); arm.position.set(sx * armR, -2, 0); g.add(arm); const boss = k.cyl(1.5, 1.8, fill); boss.rotation.z = Math.PI / 2; boss.position.set(sx * armR, 0, 0); g.add(boss); }
    return g; };
  const Y1 = new T.Group(), y1 = yoke('iron'); Y1.add(y1); Y1.rotation.z = Math.PI; // driving shaft comes down from above
  const Y2 = new T.Group(), y2 = yoke('steel'); Y2.add(y2); Y2.rotation.z = beta;    // driven shaft leaves below at angle beta
  const cross = new T.Group(); const c1 = k.cyl(1.0, 2 * armR + 1.6, 'brass'); c1.rotation.z = Math.PI / 2; const c2 = k.cyl(1.0, 2 * armR + 1.6, 'brass'); c2.rotation.x = Math.PI / 2;
  cross.add(c1, c2, k.box(2.4, 2.4, 2.4, 'brass'));
  if (style === 'ring') { const ring = k.torus(armR + 0.2, 0.5, 'brass'); ring.rotation.x = Math.PI / 2; cross.add(ring); }
  scene.add(Y1, Y2, cross);
  const X = new T.Vector3(1, 0, 0), qZ1 = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.PI), qZ2 = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), beta);
  const a2 = new T.Vector3(0, -1, 0).applyQuaternion(qZ2);
  return ang => {
    y1.rotation.y = ang;
    const p1 = X.clone().applyAxisAngle(new T.Vector3(0, 1, 0), ang).applyQuaternion(qZ1);   // driving fork's pin axis
    const p2 = new T.Vector3().crossVectors(a2, p1).normalize();                          // driven fork's pin axis, square to both
    const loc = p2.clone().applyQuaternion(qZ2.clone().invert());                          // into the driven yoke's frame
    y2.rotation.y = Math.atan2(-loc.z, loc.x);
    const n = new T.Vector3().crossVectors(p1, p2).normalize();
    cross.setRotationFromMatrix(new T.Matrix4().makeBasis(p1, n, p2));
  };
};
S3[50] = hooke(0.5, 'cross');
S3[51] = hooke(0.42, 'ring');
// 53: double clutch between two bevel gears on a horizontal shaft
S3[53] = (k, scene) => { // the upright bevel drives the two loose bevels opposite ways; the double clutch between them, on a feather,
  // locks the shaft to one or the other. Same timing as the 2D view: middle, left, middle, right.
  const T = k.THREE, z = 18, top = k.bevel(z, 6, 3, Math.PI / 4), L = k.bevel(z, 6, 3, Math.PI / 4), Rr = k.bevel(z, 6, 3, Math.PI / 4);
  const Tg = new T.Group(); Tg.add(top); const ts = k.shaft(16); ts.position.y = -10; Tg.add(ts); Tg.rotation.z = Math.PI; Tg.position.y = 6; scene.add(Tg);
  const jaws = (g, y, dir, off) => { for (let i = 0; i < 4; i++) { const j = k.box(0.9, 0.6, 0.9, 'brass'); const a = i * Math.PI / 2 + off; j.position.set(1.25 * Math.cos(a), y + dir * 0.3, 1.25 * Math.sin(a)); g.add(j); } };
  for (const g of [L, Rr]) { const hub = k.cyl(1.7, 2.2, 'brass'); hub.position.y = 6 - 2.2 - 1.1; g.add(hub); jaws(g, 6 - 2.2, 1, 0); }
  const GL = new T.Group(); GL.add(L); GL.rotation.z = -Math.PI / 2; GL.position.x = -6; const GR = new T.Group(); GR.add(Rr); GR.rotation.z = Math.PI / 2; GR.position.x = 6; scene.add(GL, GR);
  const sh = new T.Group(); const shaft = k.shaft(46, 0.6); sh.add(shaft); sh.rotation.z = Math.PI / 2; scene.add(sh);
  const cl = new T.Group(), body = k.cyl(1.7, 1.8, 'iron'); cl.add(body); jaws(cl, 0.9, 1, Math.PI / 4); jaws(cl, -0.9, -1, Math.PI / 4);
  const Cl = new T.Group(); Cl.add(cl); Cl.rotation.z = -Math.PI / 2; scene.add(Cl); // clutch axis along +x
  const u = 0.8, P = Math.PI / 2, w = P / u, C = 12 * u, sm = x => x * x * (3 - 2 * x);
  return (ang, t) => { const c = Math.floor(t / C), v = t - c * C, gam = w * t;
    const x = v < 2 * u ? 0 : v < 3 * u ? -2 * sm(v - 2 * u) : v < 5 * u ? -2 : v < 6 * u ? -2 + 2 * sm(v - 5 * u) : v < 8 * u ? 0 : v < 9 * u ? 2 * sm(v - 8 * u) : v < 11 * u ? 2 : 2 - 2 * sm(v - 11 * u);
    const psi = v < 3 * u ? 0 : v < 6 * u ? w * (v - 3 * u) : v < 9 * u ? 3 * P : 3 * P - w * (v - 9 * u);
    // at each pitch point the surfaces must move together: with these mountings both loose bevels take -gam about their own axes
    top.rotation.y = gam; L.rotation.y = -gam; Rr.rotation.y = -gam;
    Cl.position.x = x * 0.35; cl.rotation.y = -psi; shaft.rotation.y = -psi; };
};
// 28: brush wheels: the small wheel's shaft lies along a radius of the disk; sliding it outward makes it turn faster
S3[28] = (k, scene) => {
  const T = k.THREE, RD = 14, rw = 3, A = 8.5, B = 4, c = 0.12;
  const D = new T.Group(); D.add(k.cyl(RD, 1.6, 'wood', 64)); const mark = k.box(3, 1.7, 0.8, 'iron'); mark.position.set(RD - 2, 0, 0); D.add(mark); scene.add(D);
  const ds = k.shaft(14, 0.8); ds.position.y = -7.5; scene.add(ds);
  const sh = k.shaft(22, 0.5); sh.rotation.z = Math.PI / 2; sh.position.set(11, 0.8 + rw, 0); scene.add(sh);
  const brg = k.box(2, 3, 2.4, 'iron'); brg.position.set(21, 0.8 + rw, 0); scene.add(brg);
  const W = new T.Group(), wheel = new T.Group(); const wc = k.cyl(rw, 1.2, 'brass', 32); wc.rotation.z = Math.PI / 2; wheel.add(wc); const wm = k.box(1.3, 0.8, 0.8, 'iron'); wm.position.set(0, rw - 0.3, 0); wheel.add(wm); W.add(wheel); scene.add(W);
  return ang => { const r = A + B * Math.sin(c * ang), wa = (A * ang - B / c * (Math.cos(c * ang) - 1)) / rw;
    D.rotation.y = ang; W.position.set(r, 0.8 + rw, 0); wheel.rotation.x = wa; };
};
// 29: spiral thread on the face of a disk; the gear's shaft lies across the disk and its lowest teeth sit in the thread like a rack
S3[29] = (k, scene) => {
  const T = k.THREE, RD = 15, p = 2.6, r0 = 3.5, turns = 3.8, z = 12, mm = p / Math.PI, rw = mm * z / 2, xc = 9;
  const D = new T.Group(); D.add(k.cyl(RD, 1.4, 'iron', 64)); const pts = []; for (let i = 0; i <= 300; i++) { const u = i / 300 * turns * 2 * Math.PI, r = r0 + p * u / (2 * Math.PI); pts.push([r * Math.cos(u), 0.95, -r * Math.sin(u)]); }
  D.add(k.tube(pts, 0.38, 'brass')); scene.add(D); const ds = k.shaft(12, 0.8); ds.position.y = -6.5; scene.add(ds);
  const gear = k.spur(z, mm, 1.6, 'brass'); const G = new T.Group(); G.add(gear); G.position.set(xc, 0.7 + 0.38 + rw - 0.4, 0); scene.add(G);
  const gs = k.shaft(34, 0.45); gs.rotation.x = Math.PI / 2; G.add(gs);
  return ang => { D.rotation.y = ang; gear.rotation.z = -ang * (p / (2 * Math.PI)) / rw; };
};
// 95: swash plate
S3[95] = (k, scene) => {
  const sh = k.shaft(30, 1); scene.add(sh);
  const plate = new k.THREE.Group(); plate.add(k.cyl(10, 1.4, 'brass', 40)); plate.rotation.x = 0.35; const P = new k.THREE.Group(); P.add(plate); scene.add(P);
  const rod = k.shaft(18, 0.8, 'steel'); scene.add(rod); const foot = k.cyl(1.4, 1, 'iron'); scene.add(foot);
  // the tilted plate's surface under the rod (x = 7, z = 0): its normal turns with the shaft, so the height there is -7·tan(tilt)·sin(angle)
  return ang => { P.rotation.y = ang; const y = -7 * Math.tan(0.35) * Math.sin(ang) + 0.7 / Math.cos(0.35); rod.position.set(7, y + 9 + 0.7, 0); foot.position.set(7, y + 0.5, 0); };
};

export const has3d = new Set(Object.keys(S3).map(Number));

/* ---------- viewer with touch orbit ---------- */
export function mount(el, n, getState, opts = {}) {
  const k = kit(el);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  el.appendChild(renderer.domElement); renderer.domElement.className = 'gl';
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 0.1, 500);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x667788, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(20, 40, 30); scene.add(sun);
  const update = S3[n](k, scene);
  const bb = new THREE.Box3().setFromObject(scene), ctr = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3()).length();
  let th = opts.th ?? 0.75, ph = opts.ph ?? 1.05, rad = size * 1.25;
  const place = () => { camera.position.set(ctr.x + rad * Math.sin(ph) * Math.sin(th), ctr.y + rad * Math.cos(ph), ctr.z + rad * Math.sin(ph) * Math.cos(th)); camera.lookAt(ctr); };
  const pts = new Map(); let pinch0 = 0;
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; const p = pts.get(e.pointerId);
    if (pts.size === 1) { th -= (e.clientX - p[0]) * 0.01; ph = Math.max(0.15, Math.min(Math.PI - 0.15, ph - (e.clientY - p[1]) * 0.01)); }
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch0) rad = Math.max(size * 0.4, Math.min(size * 4, rad * pinch0 / d)); pinch0 = d; } });
  const up = e => { pts.delete(e.pointerId); pinch0 = 0; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); rad = Math.max(size * 0.4, Math.min(size * 4, rad * (1 + e.deltaY * 0.001))); }, { passive: false });
  let ang = 0, t = 0, last = performance.now(), raf = 0;
  const loop = now => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const s = getState(); if (s.playing) { ang += dt * 1.2 * s.speed * s.dir; t += dt * s.speed; }
    const w = el.clientWidth, h = el.clientHeight; if (cv.width !== Math.round(w * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    update(ang, t); place(); renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);
  return { destroy() { cancelAnimationFrame(raf); renderer.dispose(); cv.remove(); } };
}
