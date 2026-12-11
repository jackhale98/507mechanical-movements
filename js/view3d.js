/* Optional 3D view for movements that work across planes (bevel and crown gears, universal joints, worms...).
   Loaded only when someone opens the 3D tab. Built on three.js (MIT).
   Each S3[n](kit, scene) builds the parts and returns update(ang, t), a pure function of the drive angle and time.
   update.checks declares what must hold (meshing, contact, bearings); test/s3check.py verifies it numerically. */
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
  const geom = (pos, idx) => { let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals(); return g; };

  // tooth outline of a spur gear (2D points); th = half the tooth thickness at the pitch circle, as a fraction of the pitch
  function toothOutline(z, m, r0 = m * z / 2, th = 0.25) {
    const r = r0, ra = r + m, rf = r - 1.25 * m, p = TAU / z, pts = [];
    for (let i = 0; i < z; i++) { const c = i * p; for (const [a, rr] of [[c - p / 2, rf], [c - p * (th + 0.05), rf], [c - p * th, r], [c - p * (th - 0.095), ra], [c + p * (th - 0.095), ra], [c + p * th, r], [c + p * (th + 0.05), rf]]) pts.push([rr * Math.cos(a), rr * Math.sin(a)]); }
    return pts;
  }
  const circle = (r, n = 24) => Array.from({ length: n }, (_, i) => [r * Math.cos(-i / n * TAU), r * Math.sin(-i / n * TAU)]);
  // a prism along Z (from -w/2 to w/2) on a 2D outline with holes; the far section is turned by `twist` (helical teeth)
  function prism(pts, holes, w, twist = 0) {
    const loops = [pts, ...holes], all = loops.flat(), n = all.length, pos = [], idx = [];
    for (const s of [-1, 1]) { const a = s * twist / 2, c = Math.cos(a), si = Math.sin(a); for (const [x, y] of all) pos.push(x * c - y * si, x * si + y * c, s * w / 2); }
    let o = 0; for (const L of loops) { for (let i = 0; i < L.length; i++) { const a = o + i, b = o + (i + 1) % L.length; idx.push(a, b, n + a, b, n + b, n + a); } o += L.length; }
    const V2 = p => new THREE.Vector2(p[0], p[1]);
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(pts.map(V2), holes.map(h => h.map(V2)))) { idx.push(a, c, b); idx.push(n + a, n + b, n + c); }
    return geom(pos, idx);
  }
  // spur gear lying in the XY plane, axis along Z (opt.twist makes the teeth helical across the face)
  function spur(z, m, width, fill = 'brass', opt = {}) {
    const r = m * z / 2, g = M(prism(toothOutline(z, m, r, opt.th ?? 0.25), [circle(opt.bore ?? Math.max(0.8, r * 0.12))], width, opt.twist || 0), fill);
    g.userData.pitch = r; return g;
  }
  // a solid through planar sections with matching points (3D), capped at both ends; `uv` picks the 2 coordinates of the cap planes
  function loft(secs, uv) {
    const n = secs[0].length, N = secs.length, pos = [], idx = [];
    for (const s of secs) for (const q of s) pos.push(...q);
    for (let k = 0; k + 1 < N; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = k * n; idx.push(a + i, a + j, a + n + i, a + j, a + n + j, a + n + i); }
    const e = (N - 1) * n;
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(secs[0].map(q => new THREE.Vector2(q[uv[0]], q[uv[1]])), [])) { idx.push(a, c, b); idx.push(e + a, e + b, e + c); }
    return geom(pos, idx);
  }
  // a solid whose cross-section is `pts` at y = 0 and the same shape scaled by k at y = h (all lines converge on one apex)
  function taper(pts, k, h) {
    const n = pts.length, pos = [], idx = [];
    for (const [x, y] of pts) pos.push(x, 0, y); for (const [x, y] of pts) pos.push(x * k, h, y * k);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(i, j, n + i, j, n + j, n + i); }
    const tri = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), []);
    for (const [a, b, c] of tri) { idx.push(a, c, b); idx.push(n + a, n + b, n + c); }
    return geom(pos, idx);
  }
  // bevel gear, axis +Y, back face at y = 0; its teeth taper toward the apex at y = rBack / tan(coneHalf)
  function bevel(z, rBack, face, coneHalf, fill = 'brass') {
    const g = new THREE.Group(), m = 2 * rBack / z, apex = rBack / Math.tan(coneHalf), h = face * Math.cos(coneHalf), k = 1 - h / apex;
    g.add(M(taper(toothOutline(z, m, rBack), k, h), fill));
    // a solid web behind the teeth and a boss on the back, clear of the shared apex
    const web = M(new THREE.CylinderGeometry(rBack - 1.25 * m - 0.05, rBack - 1.25 * m - 0.05, h * 0.5, 48), fill); web.position.y = -h * 0.25; g.add(web);
    const hub = M(new THREE.CylinderGeometry(rBack * 0.32, rBack * 0.32, h * 1.6, 20), 'steel'); hub.position.y = -h * 0.8; g.add(hub);
    g.userData.apex = [0, apex, 0];
    return g;
  }
  // annular sector (a clutch jaw) standing on the XZ plane from y = 0 to y = h; angles measured as atan2(z, x)
  function sector(r0, r1, a0, a1, h, fill) {
    const n = 8, pts = [];
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([r1 * Math.cos(a), -r1 * Math.sin(a)]); }
    for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; pts.push([r0 * Math.cos(a), -r0 * Math.sin(a)]); }
    const g = prism(pts, [], h); g.rotateX(-Math.PI / 2); g.translate(0, h / 2, 0); return M(g, fill);
  }
  const shaft = (len, r = 0.8, fill = 'steel') => M(new THREE.CylinderGeometry(r, r, len, 16), fill); // along Y
  const box = (x, y, z, fill) => M(new THREE.BoxGeometry(x, y, z), fill);
  const cyl = (r, h, fill, seg = 24, r2 = r) => M(new THREE.CylinderGeometry(r, r2, h, seg), fill);
  const torus = (R, r, fill, arc = TAU) => M(new THREE.TorusGeometry(R, r, 12, 48, arc), fill);
  const tube = (pts, r, fill) => M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), pts.length * 4, r, 10, false), fill);
  const ball = (r, fill) => M(new THREE.SphereGeometry(r, 24, 16), fill);
  // checks shared by every pair of meshing bevel gears (kinds: see test/s3check.js)
  const bevelPair = (a, b, at, tag = '') => [
    { kind: 'dist', label: tag + 'cones share one apex', p: { obj: a, p: a.userData.apex }, to: { obj: b, p: b.userData.apex }, value: 0 },
    { kind: 'axis', label: tag + 'axes meet', a: { obj: a, d: [0, 1, 0] }, b: { obj: b, d: [0, 1, 0] }, dist: 0 },
    { kind: 'vel', label: tag + 'pitch cones roll together', a, b, at },
    { kind: 'apart', label: tag + 'teeth interleave without overlap', a: [a], b: [b] },
  ];
  return { THREE, spur, bevel, sector, loft, shaft, box, cyl, torus, tube, ball, M, mat, bevelPair };
}

/* ---------- scenes: each returns update(ang, t) with update.checks ---------- */
const S3 = {};
const toothPts = (z, m, th = 0.25) => { const r = m * z / 2, ra = r + m, rf = r - 1.25 * m, p = TAU / z;
  return [[-p * (th + 0.05), rf], [-p * th, r], [-p * (th - 0.095), ra], [p * (th - 0.095), ra], [p * th, r], [p * (th + 0.05), rf]].map(([a, rr]) => [rr * Math.cos(a), rr * Math.sin(a)]); };
// 25: mitre gears on shafts at right angles
S3[25] = (k, scene) => {
  const a = k.bevel(24, 8, 4.6, Math.PI / 4), b = k.bevel(24, 8, 4.6, Math.PI / 4);
  const A = new k.THREE.Group(), B = new k.THREE.Group(); A.add(a); B.add(b);
  const sa = k.shaft(22); sa.position.y = -6; a.add(sa); const sb = k.shaft(22); sb.position.y = -6; b.add(sb);
  // A: axis vertical, teeth face up. B: axis horizontal, rotated so the cones share an apex
  A.position.set(0, -8, 0); B.rotation.z = -Math.PI / 2; B.position.set(-8, 0, 0);
  scene.add(A, B);
  const up = ang => { a.rotation.y = ang; b.rotation.y = -ang + Math.PI / 24; };
  up.checks = [...k.bevelPair(a, b, [-8, -8, 0]), { kind: 'axis', label: 'shafts at right angles', a: { obj: a, d: [0, 1, 0] }, b: { obj: b, d: [0, 1, 0] }, angle: Math.PI / 2 }];
  return up;
};
// 26: crown wheel and spur pinion
S3[26] = (k, scene, prm) => { // crown wheel: teeth cut on the face of a disk, meshing with a spur pinion whose axis lies along a radius
  // parametric (Tune panel): teeth on the crown z and on the pinion zp; the crown's pitch radius stays 12, so the module follows z
  const T = k.THREE, z = prm.z, Rc = 12, m = 2 * Rc / z, zp = prm.zp, rp = m * zp / 2, yp = 0.8 + 1.25 * m, fw = 2.6;
  const g = new T.Group(); g.add(k.cyl(Rc + fw / 2 + 0.2, 1.6, 'iron', 64));
  // one tooth runs fw along a radius. At radius x the crown moves x/Rc times as fast as at the pitch radius, so there the pinion
  // works like a pinion of pitch radius rp·x/Rc rolling on a rack: each section of a crown tooth is cut by the envelope of the
  // pinion's tooth in that rolling (a face gear). G(x, y): half-width of the space the pinion tooth sweeps at height y.
  const p = TAU / z, tooth = toothPts(zp, m), bl = 0.05 * m, lv = 13, ys = Array.from({ length: lv }, (_, j) => yp - m + 2 * m * j / (lv - 1));
  const G = (x, y) => { const re = rp * x / Rc; let g = 0;
    for (let i = 0; i <= 600; i++) { const f = (i / 300 - 1) * 1.3, c = Math.cos(f - Math.PI / 2), s = Math.sin(f - Math.PI / 2), sc = -re * f, yc = yp + rp;
      const q = tooth.map(([a, b]) => [sc + a * c - b * s, yc + a * s + b * c]);
      for (let e = 0; e + 1 < q.length; e++) { const [a, b] = [q[e], q[e + 1]]; if ((a[1] - y) * (b[1] - y) > 0 || a[1] === b[1]) continue; g = Math.max(g, Math.abs(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]))); } }
    return g; };
  const dy = 2 * m / (lv - 1), Gw = (x, y) => Math.max(...[-1, -0.5, 0, 0.5, 1].map(f => G(x, y + f * dy))); // worst over the neighbouring levels
  let thin = { w: 1e9, x: Rc }; // the narrowest tooth at the pitch plane, before clamping: undercut (inner end) or pointed (outer end)
  const sec = x => { const raw = ys.map(y => Math.PI * x / z - Gw(x, y) - bl), jp = (lv - 1) / 2; if (raw[jp] < thin.w) thin = { w: raw[jp], x };
    const hw = raw.map(w => Math.max(0.03, w)); // tooth centred between two spaces
    return [[hw[0], 0.8], ...ys.map((y, j) => [hw[j], y]), ...ys.map((y, j) => [-hw[j], y]).reverse(), [-hw[0], 0.8]].map(([t, y]) => [x, y, t]); };
  const tg = k.loft(Array.from({ length: 7 }, (_, i) => sec(Rc - fw / 2 + fw * i / 6)), [2, 1]);
  const teeth = [];
  for (let i = 0; i < z; i++) { const t = k.M(tg, 'iron'); t.rotation.y = -i * p; g.add(t); teeth.push(t); }
  const shf = k.shaft(18); shf.position.y = -8; g.add(shf); scene.add(g);
  const pin = k.spur(zp, m, fw + 0.4, 'brass'); const P = new T.Group(); P.add(pin);
  const ps = k.shaft(15); ps.rotation.x = Math.PI / 2; ps.position.z = 6.5; pin.add(ps); // the pinion's shaft runs outward along the radius
  P.rotation.y = Math.PI / 2; P.position.set(Rc, yp + rp, 0); scene.add(P);
  // the crown teeth under the pinion move towards -z; the pinion turns about +x so its lowest teeth move with them
  const up = ang => { g.rotation.y = ang; pin.rotation.z = ang * z / zp - Math.PI / zp - Math.PI / 2; }; // a space of the pinion straddles the crown tooth under it (any zp)
  up.checks = [
    { kind: 'axis', label: 'pinion axis on a radius of the crown', a: { obj: pin, d: [0, 0, 1] }, b: { obj: g, d: [0, 1, 0] }, dist: 0, angle: Math.PI / 2 },
    { kind: 'dist', label: 'pinion pitch circle on crown pitch plane', p: { obj: pin, p: [0, 0, 0] }, to: { obj: g, p: [0, yp, 0], n: [0, 1, 0] }, value: rp },
    { kind: 'vel', label: 'pitch surfaces roll together', a: g, b: pin, at: [Rc, yp, 0] },
    { kind: 'apart', label: 'teeth interleave without overlap', a: [pin], b: teeth },
    { kind: 'reach', label: 'teeth engage', a: [pin], b: teeth, dir: [0, -1, 0], min: 1.5 * m },
  ];
  up.steps = 360;
  up.thin = thin.w / m; // narrowest tooth at the pitch plane, in modules
  if (thin.w < 0.12 * m) up.invalid = thin.x < Rc
    ? `With ${zp} teeth on the pinion against ${z} on the crown, the pinion would cut the crown’s teeth away at their inner end (undercut). Give the crown more teeth or the pinion fewer.`
    : `With ${zp} teeth on the pinion against ${z} on the crown, the crown’s teeth would come to a point at their outer end. Give the pinion more teeth or the crown fewer.`;
  return up;
};
// 31: worm and worm wheel
S3[31] = (k, scene) => { // worm with a cut thread; the wheel advances one tooth per turn of the worm
  const zw = 30, m = 1, r = m * zw / 2, pitch = Math.PI * m, Rw = 3.2, fw = 3; // Rw: worm pitch radius
  // the wheel's teeth lie along the thread: helical, at the worm's lead angle (straight teeth would cut through the thread)
  const wheel = k.spur(zw, m, fw, 'brass', { twist: -fw * pitch / (TAU * Rw) / r, th: 0.2 }); scene.add(wheel);
  const ws = k.shaft(14); ws.rotation.x = Math.PI / 2; wheel.add(ws);
  // worm surface: radius varies with a trapezoid thread profile along the axis, advancing one pitch per turn
  const L = 22, nu = 96, nv = 260, pos = [], idx = [];
  const prof = u => { const f = ((u % 1) + 1) % 1; const tri = f < 0.5 ? f * 2 : 2 - f * 2; return Math.min(1, Math.max(0, (tri - 0.2) / 0.6)); };
  const rad = (y, a) => Rw - 1.25 * m + 2.25 * m * prof((y - a / TAU * pitch) / pitch);
  for (let j = 0; j <= nv; j++) { const y = -L / 2 + L * j / nv; for (let i = 0; i <= nu; i++) { const a = i / nu * TAU, rr = rad(y, a); pos.push(rr * Math.cos(a), y, rr * Math.sin(a)); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const c0 = pos.length / 3; pos.push(0, -L / 2, 0, 0, L / 2, 0); // end faces
  for (let i = 0; i < nu; i++) { idx.push(c0, i, i + 1); const e = nv * (nu + 1); idx.push(c0 + 1, e + i + 1, e + i); }
  const geo = new k.THREE.BufferGeometry(); geo.setAttribute('position', new k.THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const worm = new k.THREE.Mesh(geo, k.mat.steel);
  worm.userData.sdf = ([x, y, z]) => Math.abs(y) > L / 2 ? 1e3 : Math.hypot(x, z) - rad(y, Math.atan2(z, x)); // for the checker
  const W = new k.THREE.Group(); W.add(worm); const ex = k.shaft(36, 1.1); worm.add(ex);
  W.rotation.z = Math.PI / 2; W.position.set(0, r + Rw, 0); scene.add(W);
  const up = ang => { worm.rotation.y = -ang * 4; wheel.rotation.z = -ang * 4 / zw + Math.PI / 2 + Math.PI / zw; };
  up.checks = [
    { kind: 'axis', label: 'worm square to the wheel at r + Rw', a: { obj: worm, d: [0, 1, 0] }, b: { obj: wheel, d: [0, 0, 1] }, dist: r + Rw, angle: Math.PI / 2 },
    { kind: 'pattern', label: 'thread advances with the wheel teeth', a: worm, axis: [0, 1, 0], lead: pitch, along: 'axis', b: wheel, at: [0, r, 0] },
    { kind: 'apart', label: 'thread and teeth do not overlap', a: [wheel], b: [worm] },
    { kind: 'reach', label: 'teeth engage', a: [wheel], b: [worm], dir: [0, 1, 0], min: 1.5 * m },
  ];
  up.cycle = TAU / 4 * 3; up.steps = 360;
  return up;
};
// 42 and 43: bevel gears on shafts set at an oblique angle
const oblique = (angle) => (k, scene) => { // equal bevel gears whose shafts meet at `angle`; the cones share an apex at the origin
  const half = angle / 2, rB = 7, apex = rB / Math.tan(half);
  const a = k.bevel(20, rB, Math.min(4.2, rB / Math.tan(half) * 0.6 / Math.cos(half)), half), b = k.bevel(20, rB, Math.min(4.2, rB / Math.tan(half) * 0.6 / Math.cos(half)), half);
  const A = new k.THREE.Group(), B = new k.THREE.Group();
  const sa = k.shaft(20); sa.position.y = -9; const sb = k.shaft(20); sb.position.y = -9;
  a.add(sa); b.add(sb); A.add(a); B.add(b);
  A.position.set(0, -apex, 0);
  B.rotation.z = -angle; B.position.set(-apex * Math.sin(angle), -apex * Math.cos(angle), 0);
  scene.add(A, B);
  const up = ang => { a.rotation.y = ang; b.rotation.y = -ang + Math.PI / 20; };
  up.checks = [...k.bevelPair(a, b, [-rB, -apex, 0]), { kind: 'axis', label: 'shaft angle', a: { obj: a, d: [0, 1, 0] }, b: { obj: b, d: [0, 1, 0] }, angle }];
  return up;
};
S3[26].params = [
  { key: 'z', label: 'Teeth on the crown wheel', min: 16, max: 72, step: 1, value: 40, unit: '' },
  { key: 'zp', label: 'Teeth on the pinion', min: 6, max: 24, step: 1, value: 10, unit: '' }
];
// a big pinion's flat inner face fouls the crown's teeth, which curve round beneath it (checked with s3check: 1/3 works, 1/2 does not)
S3[26].feasible = p => p.zp * 3 > p.z + 1e-9 ? `A pinion of ${p.zp} is too big for a crown of ${p.z}: at its inner face it would foul the crown’s teeth, which curve round beneath it. Keep the pinion to a third of the crown’s teeth or fewer.` : null;
S3[42] = oblique(Math.PI * 0.62);
S3[43] = oblique(Math.PI * 0.36);
// 50 and 51: Hooke's universal joint; the driven shaft speeds up and slows down twice a turn
const hooke = (beta, style) => (k, scene) => { // two forked yokes and a cross (50) or a ring carrying four pins (51)
  const T = k.THREE, armR = 4.2;
  const yoke = fill => { const g = new T.Group(); const s = k.shaft(16, 1.2); s.position.y = -14; g.add(s);
    const hub = k.cyl(2, 3, fill); hub.position.y = -6.5; g.add(hub);
    const base = k.box(2 * armR + 2.4, 1.6, 2.6, fill); base.position.y = -5; g.add(base);
    g.userData.bosses = [];
    for (const sx of [-1, 1]) { const arm = k.box(1.6, 5, 2.6, fill); arm.position.set(sx * armR, -2.5, 0); g.add(arm); const boss = k.cyl(1.5, 1.8, fill); boss.rotation.z = Math.PI / 2; boss.position.set(sx * armR, 0, 0); g.add(boss); g.userData.bosses.push(boss); }
    return g; };
  const Y1 = new T.Group(), y1 = yoke('iron'); Y1.add(y1); Y1.rotation.z = Math.PI; // driving shaft comes down from above
  const Y2 = new T.Group(), y2 = yoke('steel'); Y2.add(y2); Y2.rotation.z = beta;    // driven shaft leaves below at angle beta
  // the cross: pins along its local x (in the driving fork) and z (in the driven fork)
  const cross = new T.Group(), c1 = new T.Group(), c2 = new T.Group(), body = [];
  if (style === 'ring') { // a ring inside the forks with four short pins
    const ring = k.torus(2.4, 0.45, 'brass'); ring.rotation.x = Math.PI / 2; cross.add(ring); body.push(ring);
    for (const s of [-1, 1]) { const a = k.cyl(0.6, 2.8, 'brass', 16); a.rotation.z = Math.PI / 2; a.position.x = s * 3.6; c1.add(a); const b = k.cyl(0.6, 2.8, 'brass', 16); b.rotation.x = Math.PI / 2; b.position.z = s * 3.6; c2.add(b); }
  } else {
    const a = k.cyl(1.0, 2 * armR + 1.6, 'brass'); a.rotation.z = Math.PI / 2; c1.add(a); const b = k.cyl(1.0, 2 * armR + 1.6, 'brass'); b.rotation.x = Math.PI / 2; c2.add(b);
    const cb = k.box(2.4, 2.4, 2.4, 'brass'); cross.add(cb); body.push(cb);
  }
  cross.add(c1, c2); scene.add(Y1, Y2, cross);
  const X = new T.Vector3(1, 0, 0), qZ1 = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.PI), qZ2 = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), beta);
  const a2 = new T.Vector3(0, -1, 0).applyQuaternion(qZ2);
  const up = ang => {
    y1.rotation.y = ang;
    const p1 = X.clone().applyAxisAngle(new T.Vector3(0, 1, 0), ang).applyQuaternion(qZ1);   // driving fork's pin axis
    const p2 = new T.Vector3().crossVectors(a2, p1).normalize();                          // driven fork's pin axis, square to both
    const loc = p2.clone().applyQuaternion(qZ2.clone().invert());                          // into the driven yoke's frame
    y2.rotation.y = Math.atan2(-loc.z, loc.x);
    const n = new T.Vector3().crossVectors(p2, p1).normalize();                            // right-handed: p1 x n = p2
    cross.setRotationFromMatrix(new T.Matrix4().makeBasis(p1, n, p2));
  };
  const pins = (Y, ax) => [-1, 1].map(s => ({ kind: 'inside', label: 'cross pin in its bearing (' + (ax ? 'driven' : 'driving') + (s < 0 ? ', near)' : ', far)'), p: { obj: cross, p: ax ? [0, 0, s * armR] : [s * armR, 0, 0] }, b: Y.userData.bosses }));
  up.checks = [
    { kind: 'axis', label: 'cross pins on the driving fork axis', a: { obj: cross, d: [1, 0, 0] }, b: { obj: y1, d: [1, 0, 0] }, dist: 0, angle: 0 },
    { kind: 'axis', label: 'cross pins on the driven fork axis', a: { obj: cross, d: [0, 0, 1] }, b: { obj: y2, d: [1, 0, 0] }, dist: 0, angle: 0 },
    ...pins(y1, 0), ...pins(y2, 1),
    { kind: 'apart', label: 'forks clear each other', a: [y1], b: [y2] },
    { kind: 'apart', label: 'driving pins clear of the driven fork', a: [c1], b: [y2] },
    { kind: 'apart', label: 'driven pins clear of the driving fork', a: [c2], b: [y1] },
    { kind: 'apart', label: (style === 'ring' ? 'ring' : 'centre') + ' clear of both forks', a: body, b: [y1, y2] },
  ];
  return up;
};
S3[50] = hooke(0.5, 'cross');
S3[51] = hooke(0.42, 'ring');
// 53: double clutch between two bevel gears on a horizontal shaft
S3[53] = (k, scene) => { // the upright bevel drives the two loose bevels opposite ways; the double clutch between them, on a feather,
  // locks the shaft to one or the other. Same timing as the 2D view: middle, left, middle, right.
  const T = k.THREE, z = 18, top = k.bevel(z, 6, 3, Math.PI / 4), L = k.bevel(z, 6, 3, Math.PI / 4), Rr = k.bevel(z, 6, 3, Math.PI / 4);
  const Tg = new T.Group(); Tg.add(top); const ts = k.shaft(16); ts.position.y = -10; top.add(ts); Tg.rotation.z = Math.PI; Tg.position.y = 6; scene.add(Tg);
  // jaws: four sectors of 40° on each face; the clutch's sit half a jaw pitch (45°) round from the hubs'
  const P = Math.PI / 2, half = 0.35, jh = 0.7, hf = 2.8, cb = 0.6, D = hf - cb - jh, rj = 2.3; // hub faces at |x| = hf, clutch body half-length cb, travel D
  const jaws = (g, y, dir, off) => [0, 1, 2, 3].map(i => { const a = i * P + off, j = k.sector(0.75, rj, a - half, a + half, jh, 'brass'); j.position.y = y; if (dir < 0) j.rotation.x = Math.PI; g.add(j); return j; });
  const hubJ = {}, hubs = {};
  for (const [nm, g] of [['L', L], ['R', Rr]]) { const hub = k.cyl(rj, 2, 'brass', 32); hub.position.y = 6 - hf - 1; g.add(hub); hubs[nm] = hub; hubJ[nm] = jaws(g, 6 - hf, 1, 0); }
  const GL = new T.Group(); GL.add(L); GL.rotation.z = -Math.PI / 2; GL.position.x = -6; const GR = new T.Group(); GR.add(Rr); GR.rotation.z = Math.PI / 2; GR.position.x = 6; scene.add(GL, GR);
  const sh = new T.Group(); const shaft = k.shaft(46, 0.6); sh.add(shaft); sh.rotation.z = Math.PI / 2; scene.add(sh);
  const cl = new T.Group(), core = k.cyl(1.7, 2 * cb, 'iron', 32); cl.add(core); // two flanges with the shifter's groove between
  for (const s of [-1, 1]) { const f = k.cyl(rj, 0.4, 'iron', 32); f.position.y = s * (cb - 0.2); cl.add(f); }
  const cjR = jaws(cl, cb, 1, P / 2), cjL = jaws(cl, -cb, -1, P / 2);
  const Cl = new T.Group(); Cl.add(cl); Cl.rotation.z = -Math.PI / 2; scene.add(Cl); // clutch axis along +x
  // timing (unit u): middle 0-2, slide left 2-3, left 3-5, back 5-6, middle 6-8, slide right 8-9, right 9-11, back 11-12.
  // The jaws overlap once the clutch has gone (D - jh) of its travel D: from then on it turns with that bevel. The shaft's rest
  // angles are chosen so the jaws arrive exactly between the hub's jaws (they never pass through them).
  const u = 0.8, w = P / u, C = 12 * u, sm = x => x * x * (3 - 2 * x);
  let f0 = 0.5; for (let lo = 0, hi = 1, i = 0; i < 40; i++) { f0 = (lo + hi) / 2; if (sm(f0) < (D - jh) / D) lo = f0; else hi = f0; }
  const v0L = (2 + f0) * u, v1L = (6 - f0) * u, v0R = (8 + f0) * u, v1R = (12 - f0) * u;
  const up = (ang, t) => { const c = Math.floor(t / C), v = t - c * C, gam = w * t;
    const s = v < 2 * u ? 0 : v < 3 * u ? -sm(v / u - 2) : v < 5 * u ? -1 : v < 6 * u ? -1 + sm(v / u - 5) : v < 8 * u ? 0 : v < 9 * u ? sm(v / u - 8) : v < 11 * u ? 1 : 1 - sm(v / u - 11);
    const psi = v < v0L ? w * v0L : v < v1L ? w * v : v < v0R ? w * v1L : v < v1R ? w * (v1L - (v - v0R)) : w * v0L;
    // at each pitch point the surfaces must move together: with these mountings both loose bevels take -gam about their own axes
    top.rotation.y = gam + Math.PI / z; L.rotation.y = -gam; Rr.rotation.y = -gam;
    Cl.position.x = s * D; cl.rotation.y = -psi; shaft.rotation.y = -psi; };
  // the jaws overlap along the shaft (from the world boxes): only then may the clutch turn, and then with that bevel
  const box = list => { const b = new T.Box3(); for (const o of list) b.expandByObject(o); return b; };
  const ov = (a, b) => { const A = box(a), B = box(b); return Math.min(A.max.x, B.max.x) - Math.max(A.min.x, B.min.x) > 1e-3; };
  const inL = () => ov(cjL, hubJ.L), inR = () => ov(cjR, hubJ.R);
  up.checks = [
    ...k.bevelPair(top, L, [-6, 6, 0], 'left: '), ...k.bevelPair(top, Rr, [6, 6, 0], 'right: '),
    { kind: 'apart', label: 'clutch clear of the left hub and its jaws', a: [cl], b: [...hubJ.L, hubs.L] },
    { kind: 'apart', label: 'clutch clear of the right hub and its jaws', a: [cl], b: [...hubJ.R, hubs.R] },
    { kind: 'apart', label: 'upright bevel clear of the hubs and the clutch', a: [top], b: [hubs.L, hubs.R, ...hubJ.L, ...hubJ.R, cl] },
    { kind: 'touch', label: 'engaged left: clutch jaws home against the hub', a: cjL, b: [hubs.L], dir: [-1, 0, 0], when: () => Cl.position.x < -D + 1e-9 },
    { kind: 'touch', label: 'engaged right: clutch jaws home against the hub', a: cjR, b: [hubs.R], dir: [1, 0, 0], when: () => Cl.position.x > D - 1e-9 },
    { kind: 'rate', label: 'jaws in mesh left: clutch turns with the left bevel', a: { obj: L, d: [0, 1, 0] }, b: { obj: cl, d: [0, 1, 0] }, k: 1, when: inL },
    { kind: 'rate', label: 'jaws in mesh right: clutch turns with the right bevel', a: { obj: Rr, d: [0, 1, 0] }, b: { obj: cl, d: [0, 1, 0] }, k: -1, when: inR },
    { kind: 'rate', label: 'out of gear: shaft stands still', a: { obj: top, d: [0, 1, 0] }, b: { obj: cl, d: [0, 1, 0] }, k: 0, when: () => !inL() && !inR() },
    { kind: 'rate', label: 'shaft turns with the clutch (feather)', a: { obj: cl, d: [0, 1, 0] }, b: { obj: shaft, d: [0, 1, 0] }, k: 1 },
  ];
  up.cycle = 1.2 * C; up.steps = 480;
  return up;
};
// 28: brush wheels: the small wheel's shaft lies along a radius of the disk; sliding it outward makes it turn faster
S3[28] = (k, scene) => {
  const T = k.THREE, RD = 14, rw = 3, A = 8.5, B = 4, c = 0.12;
  const D = new T.Group(), disk = k.cyl(RD, 1.6, 'wood', 64); D.add(disk);
  const mark = k.box(1.0, 1.64, 0.8, 'iron'); mark.position.set(RD - 0.4, 0, 0); D.add(mark); // a mark on the rim, outside the wheel's track
  const flare = k.cyl(3.2, 2.4, 'wood', 32, 1.4); flare.position.y = -2; D.add(flare); const ds = k.shaft(14, 0.8); ds.position.y = -9; D.add(ds); scene.add(D);
  const sh = k.shaft(20, 0.5); sh.rotation.z = Math.PI / 2; sh.position.set(13, 0.8 + rw, 0); scene.add(sh); // the wheel slides along it on a feather
  const W = new T.Group(), wheel = new T.Group(); const wc = k.cyl(rw, 1.2, 'brass', 32); wc.rotation.z = Math.PI / 2; wheel.add(wc);
  const hub = k.cyl(0.9, 2.4, 'brass', 16); hub.rotation.z = Math.PI / 2; wheel.add(hub);
  const wm = k.box(1.3, 0.8, 0.8, 'iron'); wm.position.set(0, rw - 0.6, 0); wheel.add(wm); W.add(wheel); scene.add(W);
  const up = ang => { const r = A + B * Math.sin(c * ang), wa = (A * ang - B / c * (Math.cos(c * ang) - 1)) / rw; // wa' = r / rw
    D.rotation.y = ang; W.position.set(r, 0.8 + rw, 0); wheel.rotation.x = wa; };
  up.checks = [
    { kind: 'touch', label: 'wheel rim rests on the disk', a: [wc], b: [disk], dir: [0, -1, 0] },
    { kind: 'apart', label: 'wheel clear of the disk and its mark', a: [wheel], b: [D] },
    { kind: 'vel', label: 'wheel rolls on the disk without slip', a: D, b: wheel, at: { obj: W, p: [0, -rw, 0] }, dir: [0, 0, 1] },
    { kind: 'axis', label: 'wheel on its shaft', a: { obj: wheel, d: [1, 0, 0] }, b: { obj: sh, d: [0, 1, 0] }, dist: 0, angle: 0 },
    { kind: 'inside', label: 'wheel within the length of its shaft', p: { obj: W, p: [0, 0, 0] }, b: [sh] },
  ];
  up.cycle = TAU / c; up.steps = 360;
  return up;
};
// 29: spiral thread on the face of a disk; the gear's shaft lies across the disk and its lowest teeth sit in the thread like a rack
S3[29] = (k, scene) => { // Brown's disk: a single-turn thread at one radius, stepping out one tooth pitch over a short stretch, ends overlapping
  // with a gap. The gear's lowest teeth straddle it: the circular part holds the gear, the step moves it one tooth per revolution.
  const T = k.THREE, RD = 15, p = 2.0, z = 24, mm = p / Math.PI, rw = mm * z / 2, r0 = 9, xc = r0 + p / 2, dl = 1.2, rho = 0.42, yt = 1.05;
  const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const rAt = u => r0 + p * sm((u - (TAU - dl)) / dl);
  const D = new T.Group(); D.add(k.cyl(RD, 1.4, 'iron', 64)); const pts = [];
  for (let i = 0; i <= 360; i++) { const u = 0.04 + (TAU - 0.08) * i / 360, r = rAt(u); pts.push([r * Math.cos(u), yt, -r * Math.sin(u)]); }
  const thread = k.tube(pts, rho, 'brass'); D.add(thread); scene.add(D);
  for (const q of [pts[0], pts[pts.length - 1]]) { const e = k.ball(rho, 'brass'); e.position.set(...q); thread.add(e); } // rounded ends
  thread.userData.sdf = ([x, y, zz]) => { const r = Math.hypot(x, zz); let u = Math.atan2(-zz, x); if (u < 0) u += TAU; // for the checker
    if (u < 0.04 || u > TAU - 0.04) return Math.min(...[pts[0], pts[pts.length - 1]].map(q => Math.hypot(x - q[0], y - q[1], zz - q[2]) - rho));
    return Math.hypot(r - rAt(u), y - yt) - rho; };
  const flare = k.cyl(3, 2.2, 'iron', 32, 1.4); flare.position.y = -1.8; D.add(flare); const ds = k.shaft(12, 0.8); ds.position.y = -7.5; D.add(ds);
  const gear = k.spur(z, mm, 1.0, 'brass'); const G = new T.Group(); G.add(gear); G.position.set(xc, 0.8 + mm + rw, 0); scene.add(G);
  const gs = k.shaft(24, 0.45); gs.rotation.x = Math.PI / 2; gear.add(gs);
  // under the gear (world +x) lies the disk's own angle u = -ang: the step passes in the first dl of each turn, carrying the lowest teeth inward
  const advance = ang => { const kk = Math.floor(ang / TAU), u = ang - kk * TAU; return kk + sm(u / dl); };
  const ph = -Math.PI / 2; // a tooth space sits over the thread at r0 when the gear is at rest
  const up = ang => { D.rotation.y = ang; gear.rotation.z = ph - advance(ang) * TAU / z; };
  up.checks = [
    { kind: 'apart', label: 'teeth sit in the thread without overlap', a: [gear], b: [thread] },
    { kind: 'apart', label: 'teeth clear of the disk face', a: [gear], b: [D.children[0]] },
    { kind: 'reach', label: 'lowest teeth reach down into the thread', a: [gear], b: [thread], dir: [0, -1, 0], min: 0.6 * mm },
  ];
  up.cycle = TAU * 2; up.steps = 360;
  return up;
};
// 95: swash plate
S3[95] = (k, scene) => { // upright shaft with the oblique disk on its top; the upright rod rests on the disk through a ball end
  const T = k.THREE, tilt = 0.35, R = 7, rho = 0.9;
  const P = new T.Group(); scene.add(P);
  const plate = k.cyl(10, 1.4, 'brass', 48); plate.rotation.x = tilt; P.add(plate);
  const sh = k.shaft(16, 1); sh.position.y = -8.6; P.add(sh); const boss = k.cyl(1.8, 2, 'brass'); boss.position.y = -1.6; P.add(boss);
  const rod = new T.Group(), stem = k.shaft(15, 0.55); stem.position.y = 7.5; const foot = k.ball(rho, 'iron'); rod.add(stem, foot); scene.add(rod);
  // frame: a standard with a guide for the rod and a bearing for the shaft
  const post = k.box(1.6, 30, 1.6, 'wood'); post.position.set(14, -2, 0); const arm1 = k.box(7.2, 1.2, 1.4, 'wood'); arm1.position.set(10.2, 12, 0);
  const guide = k.box(2.4, 1.6, 2.4, 'wood'); guide.position.set(R, 12, 0); const arm2 = k.box(12.2, 1.2, 1.4, 'wood'); arm2.position.set(7.4, -7, 0);
  const brg = k.box(3.2, 1.8, 3.2, 'wood'); brg.position.set(0, -7, 0); scene.add(post, arm1, guide, arm2, brg);
  // the ball sits on the plate's top face n.x = 0.7 (n: the plate's normal): its centre lies rho above it, on the rod's line x = R, z = 0
  const up = ang => { P.rotation.y = ang; const nx = Math.sin(tilt) * Math.sin(ang), ny = Math.cos(tilt); rod.position.set(R, (0.7 + rho - R * nx) / ny, 0); };
  up.checks = [
    { kind: 'touch', label: 'ball end rests on the plate', a: [foot], b: [plate], dir: [0, -1, 0] },
    { kind: 'apart', label: 'rod never enters the plate', a: [stem, foot], b: [plate, boss] },
    { kind: 'apart', label: 'plate clears the frame', a: [plate, boss], b: [post, arm1, guide, arm2] },
    { kind: 'axis', label: 'rod runs in its guide', a: { obj: rod, d: [0, 1, 0] }, b: { obj: guide, d: [0, 1, 0] }, dist: 0, angle: 0 },
    { kind: 'inside', label: 'rod passes through the guide', p: { obj: guide, p: [0, 0, 0] }, b: [stem] },
  ];
  return up;
};

export const has3d = new Set(Object.keys(S3).map(Number));

/* ---------- dimensions (the Tune panel) ----------
   A 3D scene is S3[n] = (k, scene, params) => update. Its params are the 2D scene's (SCENES[n].params, the same keys and values),
   or its own S3[n].params when only the 3D view is parametric; S3[n].feasible(p) may say in plain words why some can't work,
   and update.invalid may say so after building. */
export const paramDecl = n => (window.SCENES && window.SCENES[n] && window.SCENES[n].params) || (S3[n] && S3[n].params) || null;
const paramsFor = (n, given) => { const o = {}; for (const d of paramDecl(n) || []) { const v = given && given[d.key]; o[d.key] = typeof v === 'number' && isFinite(v) ? v : d.value; } return o; };
export const overrides = {}; // test hook: dimensions build() uses for scene n when none are given (test/s3tune.py)

/* Build scene n into a fresh THREE.Scene. update(ang, t) poses it; update.checks lists what must hold (see test/s3check.js). */
export function build(n, root, params) {
  const k = kit(root), scene = new THREE.Scene();
  const update = S3[n](k, scene, paramsFor(n, params || overrides[n]));
  return { THREE, scene, update, checks: update.checks || [], cycle: update.cycle || TAU, steps: update.steps || 240 };
}

/* the declared checks that need no mesh queries (vel, rate, axis, dist, fn, reach), over `steps` poses of one cycle: the quick test run
   in the page before a new setting is shown. The mesh checks (apart, touch, inside) are left to test/s3check.py. */
const V3 = a => new THREE.Vector3(a[0], a[1], a[2]);
function quickCheck(update, scene, steps = 48) {
  const cyc = update.cycle || TAU, h = 1e-4, objs = []; scene.traverse(o => objs.push(o));
  const wp = s => Array.isArray(s) ? V3(s) : V3(s.p).applyMatrix4(s.obj.matrixWorld), wd = s => V3(s.d).transformDirection(s.obj.matrixWorld), wo = s => V3(s.o || [0, 0, 0]).applyMatrix4(s.obj.matrixWorld);
  const matVel = (M1, obj, X) => X.clone().applyMatrix4(new THREE.Matrix4().copy(obj.matrixWorld).invert()).applyMatrix4(M1.get(obj)).sub(X).divideScalar(h);
  const omega = (M1, obj) => { const q0 = new THREE.Quaternion().setFromRotationMatrix(obj.matrixWorld), r = new THREE.Quaternion().setFromRotationMatrix(M1.get(obj)).multiply(q0.invert()); if (r.w < 0) r.set(-r.x, -r.y, -r.z, -r.w); return new THREE.Vector3(r.x, r.y, r.z).multiplyScalar(2 / h); };
  const verts = list => { const out = []; for (const o of list) o.traverse(c => { if (!c.isMesh) return; const p = c.geometry.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i += 3) out.push(v.fromBufferAttribute(p, i).applyMatrix4(c.matrixWorld).clone()); }); return out; };
  const TOL = { vel: 0.01, rate: 0.01, axis: 1e-3, dist: 1e-3, fn: 1e-3, reach: 0 };
  for (let i = 0; i <= steps; i++) {
    const ang = cyc * i / steps + 1e-3;
    update(ang + h, (ang + h) / 1.2); scene.updateMatrixWorld(true); const M1 = new Map(objs.map(o => [o, o.matrixWorld.clone()]));
    update(ang, ang / 1.2); scene.updateMatrixWorld(true);
    for (const c of update.checks || []) {
      if (!(c.kind in TOL) || (c.when && !c.when())) continue; let e = 0;
      if (c.kind === 'vel') { const X = wp(c.at), va = matVel(M1, c.a, X), vb = matVel(M1, c.b, X), sc = Math.max(va.length(), vb.length(), 1e-9); e = c.dir ? Math.abs(va.dot(V3(c.dir).normalize()) - vb.dot(V3(c.dir).normalize())) / sc : va.sub(vb).length() / sc; }
      else if (c.kind === 'rate') { const wa = omega(M1, c.a.obj).dot(wd(c.a)), wb = omega(M1, c.b.obj).dot(wd(c.b)); e = Math.abs(wb - c.k * wa) / Math.max(Math.abs(wa) * Math.max(1, Math.abs(c.k)), Math.abs(wb), 1e-9); }
      else if (c.kind === 'axis') { const da = wd(c.a), db = wd(c.b), oa = wo(c.a), ob = wo(c.b), cr = new THREE.Vector3().crossVectors(da, db);
        const dist = cr.length() < 1e-6 ? ob.clone().sub(oa).cross(da).length() : Math.abs(ob.clone().sub(oa).dot(cr)) / cr.length(), an = Math.acos(Math.min(1, Math.abs(da.dot(db))));
        if (c.dist !== undefined) e = Math.abs(dist - c.dist); if (c.angle !== undefined) e = Math.max(e, Math.abs(an - Math.min(c.angle, Math.PI - c.angle))); }
      else if (c.kind === 'dist') { const p = wp(c.p), o = wp(c.to); let d; if (c.to.n) { const nn = V3(c.to.n).transformDirection(c.to.obj.matrixWorld), r = p.clone().sub(o); d = c.to.line ? r.addScaledVector(nn, -r.dot(nn)).length() : Math.abs(r.dot(nn)); } else d = p.distanceTo(o); e = Math.abs(d - c.value); }
      else if (c.kind === 'fn') e = Math.abs(c.fn());
      else if (c.kind === 'reach') { if (i % 12) continue; const d = V3(c.dir).normalize(); let ea = -1e9, eb = 1e9; for (const w of verts(c.a)) ea = Math.max(ea, w.dot(d)); for (const w of verts(c.b)) eb = Math.min(eb, w.dot(d)); e = Math.max(0, c.min - (ea - eb)); }
      if (!(e <= (c.tol ?? TOL[c.kind]) + 1e-12)) return c.label;
    }
  }
  return null;
}
// try dimensions offscreen: { ok, error } before anything visible changes
export function trial(n, root, params) {
  const p = paramsFor(n, params), f = S3[n].feasible && S3[n].feasible(p); if (f) return { ok: false, error: f };
  let B; try { B = build(n, root, p); } catch (e) { console.warn(e); return { ok: false, error: 'These dimensions don’t make a mechanism in 3D.' }; }
  if (B.update.invalid) return { ok: false, error: B.update.invalid };
  const bad = quickCheck(B.update, B.scene); if (bad) return { ok: false, error: `In the 3D model it doesn’t work as it should: “${bad}” fails.` };
  return { ok: true, B };
}

/* ---------- viewer with touch orbit ---------- */
export function mount(el, n, getState, opts = {}) {
  const k = kit(el);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  el.appendChild(renderer.domElement); renderer.domElement.className = 'gl';
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 0.1, 500);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x667788, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(20, 40, 30); scene.add(sun);
  const lights = new Set(scene.children);
  let update = S3[n](k, scene, paramsFor(n, opts.params));
  update(0, 0); scene.updateMatrixWorld(true);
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
  // new dimensions: tried offscreen first; if they work the parts are swapped in, keeping the camera and the angle
  function rebuild(params) {
    const t = trial(n, el, params); if (!t.ok) return t.error;
    for (const o of scene.children.slice()) if (!lights.has(o)) { scene.remove(o); o.traverse(c => { if (c.geometry) c.geometry.dispose(); }); }
    for (const o of t.B.scene.children.slice()) scene.add(o);
    update = t.B.update; return null;
  }
  return { destroy() { cancelAnimationFrame(raf); renderer.dispose(); cv.remove(); }, rebuild, reset() { ang = 0; t = 0; } };
}
