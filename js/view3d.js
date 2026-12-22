/* Optional 3D view for movements that work across planes (bevel and crown gears, universal joints, worms...).
   Loaded only when someone opens the 3D tab. Built on three.js (MIT).
   Each S3[n](kit, scene) builds the parts and returns update(ang), a pure function of the drive angle. Where the movement also has a
   drawing, ang is that drawing's phase (the same input part, speed, sense and starting pose), because the page's curves and readouts,
   which are the drawing's, follow ang while the 3D view shows. update.rate: the pace of ang against the usual 1.2 rad/s.
   update.labels = [[letter, part or null, [x, y, z], [dx, dy]?], ...]: Brown's letters, at a point of a part (or of the scene), moved by
   dx, dy pixels.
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
  const edges = new WeakMap(); // one outline per geometry: a wheel's teeth share theirs
  const outline = mesh => { let g = edges.get(mesh.geometry); if (!g) edges.set(mesh.geometry, g = new THREE.EdgesGeometry(mesh.geometry, 32)); mesh.add(new THREE.LineSegments(g, inkMat)); return mesh; };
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
  // spur gear lying in the XY plane, axis along Z (opt.twist makes the teeth helical across the face; opt.r: a pitch radius other than
  // m·z/2, e.g. a helical wheel's transverse pitch radius with the tooth heights of its normal module m)
  function spur(z, m, width, fill = 'brass', opt = {}) {
    const r = opt.r ?? m * z / 2, g = M(prism(toothOutline(z, m, r, opt.th ?? 0.25), [circle(opt.bore ?? Math.max(0.8, r * 0.12))], width, opt.twist || 0), fill);
    g.userData.pitch = r; return g;
  }
  // a solid through planar sections with matching points (3D), capped at both ends; `uv` picks the 2 coordinates of the cap planes
  function loft(secs, uv) {
    const n = secs[0].length, N = secs.length, pos = [], idx = [];
    for (const s of secs) for (const q of s) pos.push(...q);
    for (let k = 0; k + 1 < N; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = k * n; idx.push(a + i, a + j, a + n + i, a + j, a + n + j, a + n + i); }
    const e = (N - 1) * n, tri = sec => THREE.ShapeUtils.triangulateShape(sec.map(q => new THREE.Vector2(q[uv[0]], q[uv[1]])), []);
    for (const [a, b, c] of tri(secs[0])) idx.push(a, c, b);
    for (const [a, b, c] of tri(secs[N - 1])) idx.push(e + a, e + b, e + c); // each end its own triangulation (the end sections may differ in shape)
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
  const tube = (pts, r, fill, seg = pts.length * 4) => M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 10, false), fill);
  const ball = (r, fill) => M(new THREE.SphereGeometry(r, 24, 16), fill);
  // checks shared by every pair of meshing bevel gears (kinds: see test/s3check.js)
  const bevelPair = (a, b, at, tag = '') => [
    { kind: 'dist', label: tag + 'cones share one apex', p: { obj: a, p: a.userData.apex }, to: { obj: b, p: b.userData.apex }, value: 0 },
    { kind: 'axis', label: tag + 'axes meet', a: { obj: a, d: [0, 1, 0] }, b: { obj: b, d: [0, 1, 0] }, dist: 0 },
    { kind: 'vel', label: tag + 'pitch cones roll together', a, b, at },
    { kind: 'apart', label: tag + 'teeth interleave without overlap', a: [a], b: [b] },
  ];
  return { THREE, spur, bevel, sector, loft, prism, circle, geom, shaft, box, cyl, torus, tube, ball, M, mat, bevelPair, ink: col('ink') };
}

/* ---------- scenes: each returns update(ang) with update.checks ---------- */
const S3 = {};
const toothPts = (z, m, th = 0.25) => { const r = m * z / 2, ra = r + m, rf = r - 1.25 * m, p = TAU / z;
  return [[-p * (th + 0.05), rf], [-p * th, r], [-p * (th - 0.095), ra], [p * (th - 0.095), ra], [p * th, r], [p * (th + 0.05), rf]].map(([a, rr]) => [rr * Math.cos(a), rr * Math.sin(a)]); };
// 25: mitre gears on shafts at right angles, placed as Brown draws them: one above with its shaft standing up, one at the left
S3[25] = (k, scene) => {
  const a = k.bevel(24, 8, 4.6, Math.PI / 4), b = k.bevel(24, 8, 4.6, Math.PI / 4);
  const A = new k.THREE.Group(), B = new k.THREE.Group(); A.add(a); B.add(b);
  const sa = k.shaft(22); sa.position.y = -6; a.add(sa); const sb = k.shaft(22); sb.position.y = -6; b.add(sb);
  // A: axis vertical, teeth face down. B: axis horizontal, rotated so the cones share an apex
  A.rotation.z = Math.PI; A.position.set(0, 8, 0); B.rotation.z = -Math.PI / 2; B.position.set(-8, 0, 0);
  scene.add(A, B);
  const up = ang => { a.rotation.y = -ang; b.rotation.y = ang + Math.PI / 24; }; // the upper gear goes anticlockwise seen from above, as in the drawing
  up.checks = [...k.bevelPair(a, b, [-8, 8, 0]), { kind: 'axis', label: 'shafts at right angles', a: { obj: a, d: [0, 1, 0] }, b: { obj: b, d: [0, 1, 0] }, angle: Math.PI / 2 }];
  up.cam = [0.4, 1.4];
  return up;
};
/* The teeth of a crown wheel (26, 219) are cut by its own pinion: as the wheel goes round, each section x of a tooth (at x from the rim's
   centre) meets the pinion's teeth, followed along the pinion's axis to that section's plane; the tooth's half-width at height y is the
   nearest the pinion's outline ever comes to the tooth's middle there. The teeth's slant to the pinion on either side of its line, and
   any eccentricity e, are in it, so a big pinion, which reaches several teeth, is no different from a small one.
   fs: the wheel angles to try; alpha(f): the angle about the rim's centre, in the wheel, of the point under the pinion's line;
   pinAng(f): the pinion's angle; yc: height of the pitch plane; lv: heights; returns the half-widths [section][height]. */
function crownCut({ e = 0, zc, zp, m, th, yc, xs, lv, fs, alpha, pinAng }) {
  const rp = m * zp / 2, pc = TAU / zc, pp = TAU / zp, nl = lv.length, ytop = lv[nl - 1], dy = lv[1] - lv[0];
  const tp = toothPts(zp, m, th), outl = []; for (let i = 0; i < zp; i++) { const c = Math.cos(i * pp), sn = Math.sin(i * pp); for (const [a, b] of tp) outl.push([a * c - b * sn, a * sn + b * c]); }
  const ptsP = []; for (let i = 0; i < outl.length; i++) { const A = outl[i], B = outl[(i + 1) % outl.length], n = Math.max(3, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / dy)); for (let f = 0; f < 1 - 1e-9; f += 1 / n) ptsP.push([A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f]); }
  const hmin = xs.map(x => lv.map(() => Math.PI * x / zc)), nj = 1 + Math.ceil(Math.asin(Math.min(0.95, (2 * Math.sqrt(rp * m) + m) / (xs[0] - e))) / pc);
  for (const f of fs) { const ps = pinAng(f), cp = Math.cos(ps), sp = Math.sin(ps), j0 = Math.round(alpha(f) / pc);
    const Cx = e * Math.cos(f), Cz = -e * Math.sin(f), wp = [];
    for (const [a, b] of ptsP) { const y = yc + rp + a * sp + b * cp; if (y < ytop + dy) wp.push([y, -(a * cp - b * sp)]); } // world (y, z) of the pinion's lower outline
    for (let j = j0 - nj; j <= j0 + nj; j++) { const t0 = j * pc + f, rx = Math.cos(t0), rz = -Math.sin(t0), tx = Math.sin(t0), tz = Math.cos(t0); if (rx < 0.3) continue;
      for (const [y, z] of wp) { let was = 0; const l0 = Math.max(0, Math.ceil((y - dy - lv[0]) / dy)), l1 = Math.min(nl - 1, Math.floor((y + dy - lv[0]) / dy));
        for (let n = 0; n < xs.length; n++) { const X = Cx + (xs[n] - (z - Cz) * rz) / rx, t = (X - Cx) * tx + (z - Cz) * tz, H = hmin[n];
          for (let l = l0; l <= l1; l++) { if (Math.abs(t) < H[l]) H[l] = Math.abs(t); if (was * t < 0) H[l] = hmin[n - 1][l] = 0; } // it would cross the tooth's middle between two sections
          was = t; } } } }
  return hmin;
}
// 26: crown wheel and spur pinion
S3[26] = (k, scene, prm) => { // crown wheel: teeth cut on the face of a disk, meshing with a spur pinion whose axis lies along a radius
  // parametric (Tune panel): teeth on the crown z and on the pinion zp; the crown's pitch radius stays 12, so the module follows z.
  // The teeth are short along the radius (fw), as Brown draws them ("must necessarily be thin")
  const T = k.THREE, z = prm.z, Rc = 12, m = 2 * Rc / z, zp = prm.zp, rp = m * zp / 2, yp = 0.8 + 1.25 * m, fw = 1.2;
  const g = new T.Group(); g.add(k.cyl(Rc + fw / 2 + 0.3, 1.6, 'iron', 64));
  const p = TAU / z, nl = 13, lv = Array.from({ length: nl }, (_, j) => yp - m + 2 * m * j / (nl - 1)), xs = Array.from({ length: 5 }, (_, i) => Rc - fw / 2 + fw * i / 4);
  const pinAt = f => f * z / zp - Math.PI / zp - Math.PI / 2; // the pinion when the crown has turned f: a space straddles the crown tooth under it (any zp)
  const cut = crownCut({ zc: z, zp, m, th: 0.25, yc: yp, xs, lv, fs: Array.from({ length: 48 }, (_, i) => p * i / 48), alpha: f => -f, pinAng: pinAt });
  let thin = 1e9; // the narrowest tooth from the pitch plane down, before clamping
  const sec = (x, n) => { const raw = cut[n].map(h => h - 0.05 * m), jp = (nl - 1) / 2; for (let j = 0; j <= jp; j++) thin = Math.min(thin, raw[j]);
    const hw = raw.map(w => Math.max(0.03, w)); // tooth centred between two spaces
    // where the tooth would come to a point below its full height it is topped: cut off flat
    let jt = jp; while (jt + 1 < nl && raw[jt + 1] >= 0.03) jt++;
    const yy = lv.map((y, j) => j > jt ? lv[jt] : y); for (let j = jt + 1; j < nl; j++) hw[j] = hw[jt];
    return [[hw[0], 0.8], ...yy.map((y, j) => [hw[j], y]), ...yy.map((y, j) => [-hw[j], y]).reverse(), [-hw[0], 0.8]].map(([t, y]) => [x, y, t]); };
  const tg = k.loft(xs.map(sec), [2, 1]), teeth = [];
  for (let i = 0; i < z; i++) { const t = k.M(tg, 'iron'); t.rotation.y = -i * p; g.add(t); teeth.push(t); }
  const shf = k.shaft(18); shf.position.y = -8; g.add(shf); scene.add(g);
  const bore = Math.min(0.8, 0.6 * (rp - 1.25 * m)), pin = k.spur(zp, m, fw + 0.8, 'brass', { bore }); const P = new T.Group(); P.add(pin); // a small pinion's bore inside its root
  const ps = k.shaft(15, Math.min(0.8, 0.85 * bore)); ps.rotation.x = Math.PI / 2; ps.position.z = 6.5; pin.add(ps); // the pinion's shaft runs outward along the radius
  P.rotation.y = Math.PI / 2; P.position.set(Rc, yp + rp, 0); scene.add(P);
  // ang is the pinion's angle, as in the drawing; the crown turns zp/z as far, clockwise seen from its toothed face
  const up = ang => { const f = -ang * zp / z; g.rotation.y = f; pin.rotation.z = pinAt(f); };
  up.checks = [
    { kind: 'axis', label: 'pinion axis on a radius of the crown', a: { obj: pin, d: [0, 0, 1] }, b: { obj: g, d: [0, 1, 0] }, dist: 0, angle: Math.PI / 2 },
    { kind: 'dist', label: 'pinion pitch circle on crown pitch plane', p: { obj: pin, p: [0, 0, 0] }, to: { obj: g, p: [0, yp, 0], n: [0, 1, 0] }, value: rp },
    { kind: 'vel', label: 'pitch surfaces roll together', a: g, b: pin, at: [Rc, yp, 0] },
    { kind: 'rate', label: 'crown wheel turns zp/z of the pinion', a: { obj: pin, d: [0, 0, 1] }, b: { obj: g, d: [0, 1, 0] }, k: zp / z },
    { kind: 'apart', label: 'teeth interleave without overlap', a: [pin], b: teeth },
    { kind: 'apart', label: 'pinion clear of the crown’s disk', a: [pin], b: [g.children[0]] },
    { kind: 'reach', label: 'teeth engage', a: [pin], b: teeth, dir: [0, -1, 0], min: 1.5 * m },
  ];
  up.steps = 360; up.rate = 2;
  up.thin = thin / m; // narrowest tooth at or below the pitch plane, in modules
  if (thin < 0.1 * m) up.invalid = `With ${zp} teeth on the pinion against ${z} on the crown, the pinion would cut the crown’s teeth away almost to nothing. Give the crown more teeth or the pinion fewer.`;
  return up;
};
/* 31: worm and worm wheel. The dimensions are the 2D drawing's (src/scenes/031.js, in mm; here the module 1.6 mm is one unit): teeth
   on the wheel z, module mod, and threads (starts) on the worm n. The worm's pitch radius is 3.25 modules, as in the drawing; it is long
   enough to cover the whole of the wheel's engagement. The wheel advances n teeth per turn of the worm.
   The wheel's teeth are cut by the worm itself, as a hob cuts them: in each section across the wheel's face (a plane parallel to the
   worm's axis) the worm's section is a rack that moves along as the worm turns, and the tooth is what that rack leaves of the blank
   while the wheel turns n teeth per turn (the hob is the worm with its thread a quarter module deeper, for root clearance, and a
   little fatter, for backlash). So the teeth fit the thread for any number of teeth or starts: few teeth come out undercut at the
   root, a steep lead makes them lean and narrow at the faces. */
const wormWheel31 = new Map(); // memo: tooth sections by (z, n); they scale with the module
function wormWheelTeeth(zw, n) {
  const key = zw + ':' + n; if (wormWheel31.has(key)) return wormWheel31.get(key);
  const m = 1, r = m * zw / 2, pitch = Math.PI * m, lead = n * pitch, Rw = 3.25 * m, H = r + Rw, fw = 3 * m, p = TAU / zw, phi0 = Math.PI / 2 + n * Math.PI / zw;
  const rr = Rw - 1.25 * m, ro = Rw + 1.25 * m, bl = 0.03; // hob: worm's root .. a quarter module beyond its tip; backlash (fraction of the pitch) each side
  const L = Math.max(22 * m, 4 * Math.sqrt(r * m) + 6 * m);
  const inHob = (x, y, zc, be) => { if (Math.abs(x) > L / 2) return false; const s = y - H, rho = Math.hypot(s, zc); if (rho >= ro) return false; if (rho <= rr) return true;
    const xi = (-x - (Math.atan2(zc, s) + be) * lead / TAU) / pitch, f = xi - Math.floor(xi);
    return Math.abs(f - 0.5) < 0.4 - 0.3 * (rho - rr) / (2.25 * m) + bl; };
  const rf = r - 1.25 * m, ra = r + m, nl = 11, Rs = Array.from({ length: nl }, (_, i) => rf + (ra - rf) * i / (nl - 1)), ns = 7, zs = Array.from({ length: ns }, (_, j) => -fw / 2 + fw * j / (ns - 1));
  const D = Math.acos((r - 1.25 * m) / ra) + p, b0 = (Math.PI / 2 - D - phi0) * zw / n, b1 = (Math.PI / 2 + D - phi0) * zw / n, db = 0.2 / n, nb = Math.ceil((b1 - b0) / db);
  // each section's tooth is centred on the helix the thread makes with the wheel (it leans by the lead angle across the face)
  const tl = lead / (TAU * Rw), psc = zs.map(zc => -zc * tl / r);
  const hw = zs.map(() => Rs.map(() => [p / 2, p / 2])); // [right, left] half-widths (angle) of the tooth from that centre, at each section and radius
  const ext = p / 2 + Math.max(...psc.map(Math.abs)), dpsi = p / 2 / 12, ylo = zs.map(zc => H - Math.sqrt(ro * ro - zc * zc)); // the hob reaches no lower than ylo in each section
  for (let ib = 0; ib <= nb; ib++) { const be = b0 + (b1 - b0) * ib / nb, g = be * n / zw + phi0; // the tooth's centre line (wheel angle) at this worm angle
    const top = Math.abs(g - Math.PI / 2) < ext ? 1 : Math.max(Math.sin(g - ext), Math.sin(g + ext)); // highest the tooth's arc reaches
    zs.forEach((zc, j) => Rs.forEach((R, i) => { if (R * top < ylo[j] - 1e-9) return; const gc = g + psc[j];
      for (let side = 0; side < 2; side++) { const sg = side ? -1 : 1, H0 = hw[j][i][side];
        for (let q = 1; q * dpsi < H0 + dpsi; q++) { const ps = Math.min(H0, q * dpsi), a = gc + sg * ps;
          if (inHob(R * Math.cos(a), R * Math.sin(a), zc, be)) { let lo = Math.max(0, (q - 1) * dpsi), hi = ps;
            for (let t = 0; t < 10; t++) { const md = (lo + hi) / 2, aa = gc + sg * md; if (inHob(R * Math.cos(aa), R * Math.sin(aa), zc, be)) hi = md; else lo = md; }
            hw[j][i][side] = lo; break; } } } })); }
  // the thinnest tooth anywhere (in modules of arc): few teeth are undercut at the root, the tips are narrowest
  const minW = Math.min(...zs.flatMap((_, j) => Rs.map((R, i) => (hw[j][i][0] + hw[j][i][1]) * R)));
  const secs = zs.map((zc, j) => { const c = psc[j], H2 = hw[j].map(([a, b]) => [c + Math.max(a, 0.02 / Rs[0]), c - Math.max(b, 0.02 / Rs[0])]), pts = [];
    pts.push([(rf - 0.3) * Math.cos(H2[0][0]), (rf - 0.3) * Math.sin(H2[0][0]), zc]);
    Rs.forEach((R, i) => pts.push([R * Math.cos(H2[i][0]), R * Math.sin(H2[i][0]), zc]));
    for (let i = nl - 1; i >= 0; i--) pts.push([Rs[i] * Math.cos(H2[i][1]), Rs[i] * Math.sin(H2[i][1]), zc]);
    pts.push([(rf - 0.3) * Math.cos(H2[0][1]), (rf - 0.3) * Math.sin(H2[0][1]), zc]);
    return pts; });
  const out = { secs, minW }; wormWheel31.set(key, out); return out;
}
S3[31] = (k, scene, prm) => {
  const T = k.THREE, zw = prm.z, n = prm.n, m = prm.mod / 1.6, r = m * zw / 2, pitch = Math.PI * m, lead = n * pitch, Rw = 3.25 * m, fw = 3 * m; // Rw: worm pitch radius
  const G = wormWheelTeeth(zw, n), tg = k.loft(G.secs.map(sec => sec.map(q => q.map(v => v * m))), [0, 1]);
  const wheel = new T.Group(); scene.add(wheel);
  const rim = k.M(k.prism(k.circle(r - 1.25 * m + 0.01 * m, 96).reverse(), [k.circle(0.8, 24)], fw), 'brass'); wheel.add(rim);
  const teeth = []; for (let i = 0; i < zw; i++) { const t = k.M(tg, 'brass'); t.rotation.z = i * TAU / zw; wheel.add(t); teeth.push(t); }
  const ws = k.shaft(14 * m, 0.8); ws.rotation.x = Math.PI / 2; wheel.add(ws);
  // worm surface: radius varies with a trapezoid thread profile along the axis; n threads, advancing one lead (n pitches) per turn
  const L = Math.max(22 * m, 4 * Math.sqrt(r * m) + 6 * m), nu = 96, nv = Math.ceil(38 * L / pitch), pos = [], idx = [];
  const prof = s => { const f = ((s % 1) + 1) % 1; const tri = f < 0.5 ? f * 2 : 2 - f * 2; return Math.min(1, Math.max(0, (tri - 0.2) / 0.6)); };
  const rad = (y, a) => Rw - 1.25 * m + 2.25 * m * prof((y - a / TAU * lead) / pitch);
  for (let j = 0; j <= nv; j++) { const y = -L / 2 + L * j / nv; for (let i = 0; i <= nu; i++) { const a = i / nu * TAU, rr = rad(y, a); pos.push(rr * Math.cos(a), y, rr * Math.sin(a)); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const c0 = pos.length / 3; pos.push(0, -L / 2, 0, 0, L / 2, 0); // end faces
  for (let i = 0; i < nu; i++) { idx.push(c0, i, i + 1); const e = nv * (nu + 1); idx.push(c0 + 1, e + i + 1, e + i); }
  const geo = new k.THREE.BufferGeometry(); geo.setAttribute('position', new k.THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const worm = new k.THREE.Mesh(geo, k.mat.steel);
  worm.userData.sdf = ([x, y, z]) => Math.abs(y) > L / 2 ? 1e3 : Math.hypot(x, z) - rad(y, Math.atan2(z, x)); // for the checker
  const W = new k.THREE.Group(); W.add(worm); const ex = k.shaft(L + 14 * m, 1.1 * m); worm.add(ex);
  W.rotation.z = Math.PI / 2; W.position.set(0, r + Rw, 0); scene.add(W);
  // ang is the worm's angle, as in the drawing: the wheel goes round anticlockwise seen from the front, n teeth per turn of the worm
  const up = ang => { worm.rotation.y = ang; wheel.rotation.z = ang * n / zw + Math.PI / 2 + n * Math.PI / zw; }; // as the teeth were cut (wormWheelTeeth: phi0)
  up.checks = [
    { kind: 'axis', label: 'worm square to the wheel at r + Rw', a: { obj: worm, d: [0, 1, 0] }, b: { obj: wheel, d: [0, 0, 1] }, dist: r + Rw, angle: Math.PI / 2 },
    { kind: 'pattern', label: `thread advances with the wheel teeth (${n > 1 ? n + ' teeth' : 'one tooth'} per turn of the worm)`, a: worm, axis: [0, 1, 0], lead, along: 'axis', b: wheel, at: [0, r, 0] },
    { kind: 'apart', label: 'thread and teeth do not overlap', a: teeth, b: [worm] },
    { kind: 'apart', label: 'thread clear of the wheel’s rim', a: [rim], b: [worm] },
    { kind: 'reach', label: 'teeth engage', a: teeth, b: [worm], dir: [0, 1, 0], min: 1.5 * m },
  ];
  up.checks.push({ kind: 'rate', label: 'wheel turns n/z of the worm', a: { obj: worm, d: [0, 1, 0] }, b: { obj: wheel, d: [0, 0, 1] }, k: n / zw });
  up.cycle = 3 * TAU; up.steps = 360; up.rate = 3.5; up.cam = [0.45, 1.2]; up.thin = G.minW; // thin: the thinnest tooth anywhere, in modules
  up.reads = [['Worm turns per turn of the wheel', () => (zw / n).toFixed(n > 1 ? 2 : 0)], ['Lead angle of the thread', () => (Math.atan(lead / (TAU * Rw)) * 180 / Math.PI).toFixed(1) + '°']];
  return up;
};
S3[31].params = [ // the same as S[31].params in src/scenes/031.js
  { key: 'z', label: 'Teeth on the wheel', min: 12, max: 60, step: 1, value: 30, unit: '' },
  { key: 'mod', label: 'Module (tooth size)', min: 0.8, max: 2.4, step: 0.1, value: 1.6, unit: 'mm' },
  { key: 'n', label: 'Threads (starts) on the worm', min: 1, max: 4, step: 1, value: 1, unit: '' }
];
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
  { key: 'zp', label: 'Teeth on the pinion', min: 6, max: 36, step: 1, value: 10, unit: '' }
];
S3[26].feasible = p => p.zp > p.z ? `With ${p.zp} teeth the “pinion” would be larger than the crown wheel (${p.z} teeth) and reach across its shaft. Give the pinion no more teeth than the crown.` : null;
/* 42: Brown's figure is not a pair of bevels: above, a narrow wheel whose teeth run slantwise across its face on a horizontal shaft;
   below, a wheel with straight teeth whose shaft is also horizontal but turned in plan, so the shafts cross without meeting
   (skew gears: a helical wheel driving a spur wheel). The spur wheel's teeth lie along the helical wheel's teeth where they meet,
   so its shaft is turned by the helix angle. Both wheels have the same normal module; the helical one's pitch radius is mn·z/(2 cos b). */
S3[42] = (k, scene, prm) => {
  const T = k.THREE, b = prm.angle * Math.PI / 180, z1 = prm.z1, z2 = prm.z2, mn = 0.9, w1 = 2.6, w2 = 3.4;
  const r1 = mn * z1 / (2 * Math.cos(b)), r2 = mn * z2 / 2, p1 = TAU / z1, p2 = TAU / z2;
  // helical wheel: transverse outline at r1 with the normal tooth heights; turned across the face so its teeth run at b to the axis
  const g1 = k.spur(z1, mn, w1, 'brass', { r: r1, th: 0.2, twist: -w1 * Math.tan(b) / r1 });
  const g2 = k.spur(z2, mn, w2, 'iron', { th: 0.2 });
  const s1 = k.shaft(30, 0.8); s1.rotation.x = Math.PI / 2; g1.add(s1);
  for (const sg of [-1, 1]) { const c = k.cyl(1.7, 1.2, 'steel', 20); c.rotation.x = Math.PI / 2; c.position.z = sg * (w1 / 2 + 0.6); g1.add(c); } // collars, as Brown draws
  const s2 = k.shaft(30, 0.8); s2.rotation.x = Math.PI / 2; g2.add(s2);
  const hub = k.cyl(2.4, 2.2, 'iron', 24); hub.rotation.x = Math.PI / 2; hub.position.z = w2 / 2 + 1.1; g2.add(hub);
  const U = new T.Group(), L = new T.Group(); U.add(g1); L.add(g2);
  U.rotation.y = Math.PI / 2; U.position.set(0, r1 + r2, 0);       // upper axis along +x
  L.rotation.y = Math.PI / 2 - b;                                  // lower axis along (cos b, 0, sin b): square to the teeth where they meet
  scene.add(U, L);
  // the lower wheel turns z1/z2 as fast; at the meeting point a space of the helical wheel straddles a spur tooth
  const up = ang => { g1.rotation.z = ang - Math.PI / 2 + p1 / 2; g2.rotation.z = -ang * z1 / z2 + Math.PI / 2; };
  const n = [-Math.sin(b), 0, Math.cos(b)]; // across the teeth at the meeting point (they slide along them)
  up.checks = [
    { kind: 'axis', label: 'shafts cross at the helix angle, r1 + r2 apart', a: { obj: g1, d: [0, 0, 1] }, b: { obj: g2, d: [0, 0, 1] }, dist: r1 + r2, angle: b },
    { kind: 'vel', label: 'teeth move together across their length at the pitch point (they slide along it)', a: g1, b: g2, at: [0, r2, 0], dir: n },
    { kind: 'rate', label: 'spur wheel turns z1/z2 as fast', a: { obj: g1, d: [0, 0, 1] }, b: { obj: g2, d: [0, 0, 1] }, k: -z1 / z2 },
    { kind: 'apart', label: 'teeth interleave without overlap', a: [g1], b: [g2] },
    { kind: 'reach', label: 'teeth engage', a: [g1], b: [g2], dir: [0, -1, 0], min: 1.5 * mn },
  ];
  up.steps = 240;
  up.reads = [['Spur wheel turns per turn of the helical wheel', () => (z1 / z2).toFixed(3) + ' (' + z1 + '/' + z2 + ')']];
  return up;
};
S3[42].params = [
  { key: 'angle', label: 'Shaft angle (= helix angle of the upper wheel)', min: 15, max: 60, step: 1, value: 45, unit: '°' },
  { key: 'z1', label: 'Teeth on the helical wheel', min: 10, max: 30, step: 1, value: 16, unit: '' },
  { key: 'z2', label: 'Teeth on the spur wheel', min: 10, max: 40, step: 1, value: 22, unit: '' },
];
S3[43] = oblique(Math.PI * 0.36);
/* 204: rolling hyperboloids. Shafts that neither meet nor are parallel can be coupled by rolling contact only along a straight line,
   the instantaneous screw axis of their relative motion; each roller is the hyperboloid that line sweeps about its own shaft
   (its throat radius a and its angle alpha to the shaft). With the common perpendicular vertical and the line of contact along x
   through the origin: a1 + a2 = centre distance, alpha1 + alpha2 = shaft angle, a1/a2 = tan alpha1 / tan alpha2, and the driven
   roller turns sin alpha1 / sin alpha2 as fast. Across the line the surfaces move together; along it they slide (they must). */
S3[204] = (k, scene, prm) => {
  const T = k.THREE, Sig = prm.angle * Math.PI / 180, q = prm.ratio, D = 7.6, half = 13;   // half the length of the line of contact
  const al1 = Math.atan2(q * Math.sin(Sig), 1 + q * Math.cos(Sig)), al2 = Sig - al1;
  const a1 = D * Math.tan(al1) / (Math.tan(al1) + Math.tan(al2)), a2 = D - a1;
  const lineMat = new T.LineBasicMaterial({ color: k.ink });
  // a hyperboloid roller about local +Y: generators p(th, t) = a·R(th) + t (cos al Y + sin al R(th) x Y), |y| <= h
  const roller = (a, al, h, fill) => {
    const nth = 96, nsec = 9, ta = Math.tan(al), secs = [];
    const P = (th, y) => { const t = y / Math.cos(al), c = Math.cos(th), s = Math.sin(th); return [a * c - t * Math.sin(al) * s, y, a * s + t * Math.sin(al) * c]; };
    for (let j = 0; j < nsec; j++) { const y = -h + 2 * h * j / (nsec - 1); secs.push(Array.from({ length: nth }, (_, i) => P(-i / nth * TAU, y))); }
    const m = k.M(k.loft(secs, [0, 2]), fill);
    m.userData.sdf = ([x, y, z]) => { const R = Math.sqrt(a * a + y * y * ta * ta), sl = y * ta * ta / R; return Math.max((Math.hypot(x, z) - R) / Math.sqrt(1 + sl * sl), Math.abs(y) - h); };
    // four straight generators scribed on the surface: they show the line of contact is straight
    const g = []; for (let i = 0; i < 4; i++) { const th = i * Math.PI / 2; for (const y of [-h, h]) { const v = P(th, y), f = 1.004; g.push(v[0] * f, v[1], v[2] * f); } }
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(g, 3)); m.add(new T.LineSegments(lg, lineMat));
    const sh = k.shaft(2 * h + 9, 0.7); m.add(sh);
    return m;
  };
  const h1 = half * Math.cos(al1), h2 = half * Math.cos(al2);
  const r1 = roller(a1, al1, h1, 'wood'), r2 = roller(a2, al2, h2, 'wood');
  const u1 = new T.Vector3(Math.cos(al1), 0, Math.sin(al1)), u2 = new T.Vector3(Math.cos(al2), 0, -Math.sin(al2)), Y = new T.Vector3(0, 1, 0);
  const G1 = new T.Group(), G2 = new T.Group(); G1.add(r1); G2.add(r2);
  G1.quaternion.setFromUnitVectors(Y, u1); G1.position.set(0, -a1, 0);
  G2.quaternion.setFromUnitVectors(Y, u2); G2.position.set(0, a2, 0);
  scene.add(G1, G2);
  const kq = Math.sin(al1) / Math.sin(al2);
  const up = ang => { r1.rotation.y = ang; r2.rotation.y = -ang * kq; };
  const along = s => [s, 0, 0];
  up.checks = [
    { kind: 'axis', label: 'shafts skew: centre distance and angle', a: { obj: r1, d: [0, 1, 0] }, b: { obj: r2, d: [0, 1, 0] }, dist: D, angle: Sig },
    ...[-0.9, 0, 0.9].flatMap(f => [
      { kind: 'vel', label: `no slip across the line of contact (${f ? (f < 0 ? 'one end' : 'other end') : 'middle'}, sideways)`, a: r1, b: r2, at: along(f * half), dir: [0, 0, 1] },
      { kind: 'vel', label: `surfaces neither part nor press (${f ? (f < 0 ? 'one end' : 'other end') : 'middle'}, normal)`, a: r1, b: r2, at: along(f * half), dir: [0, 1, 0] }]),
    { kind: 'touch', label: 'rollers touch along the line', a: [r1], b: [r2], dir: [0, 1, 0] },
    { kind: 'apart', label: 'rollers do not overlap', a: [r1], b: [r2] },
    { kind: 'rate', label: 'driven roller turns sin a1 / sin a2 as fast, the other way', a: { obj: r1, d: [0, 1, 0] }, b: { obj: r2, d: [0, 1, 0] }, k: -kq },
  ];
  up.steps = 120; up.cam = [0.3, 1.25];
  // sliding along the line, per unit of surface speed across it: the same all along (the relative motion is a screw about it)
  const slide = Math.abs(a1 * Math.sin(al1) + kq * a2 * Math.sin(al2)) / (a1 * Math.cos(al1));
  up.reads = [['Driven roller turns', () => kq.toFixed(3) + ' × the driver'], ['Sliding along the line of contact', () => (slide * 100).toFixed(0) + '% of the rolling speed']];
  return up;
};
S3[204].params = [
  { key: 'angle', label: 'Angle between the shafts', min: 10, max: 70, step: 1, value: 30, unit: '°' },
  { key: 'ratio', label: 'Driven roller turns per turn of the driver', min: 0.5, max: 2, step: 0.05, value: 1, unit: '' },
];
/* 219: crown wheel set eccentrically on its shaft, driving a long pinion whose shaft lies along a radius of the shaft (Brown's figure:
   a toothed rim on three arms of unequal length, the pinion lying over the rim). The rim passes under the pinion at a distance
   rho from the shaft that swings between Rc - e and Rc + e, so the pinion turns fast and slow; it is long enough to cover that.
   Not a true mesh: the crown's teeth point at the rim's own centre, so where they pass under the pinion they lie slantwise to its
   teeth (by gamma, up to asin(e/Rc)), and the tooth count, not rolling, sets the pinion's speed: it turns one tooth for every crown
   tooth that crosses its line, about 1/cos(gamma) faster than pure rolling at rho; the difference is slip. The teeth are given the
   backlash the slant needs. */
S3[219] = (k, scene, prm) => {
  const T = k.THREE, e = prm.e, zc = prm.zc, zp = prm.zp, Rc = 12, m = 2 * Rc / zc, rp = m * zp / 2, pc = TAU / zc, pp = TAU / zp;
  const w = 1.0, hw = 2, yc = hw + 1.25 * m;
  const Wg = new T.Group(); scene.add(Wg);
  // rim (a ring about C = (e, 0, 0)), three arms to the hub on the shaft, and the teeth on the rim's top edge
  const ring = k.M(new T.LatheGeometry([[Rc - w / 2, 0], [Rc + w / 2, 0], [Rc + w / 2, hw], [Rc - w / 2, hw], [Rc - w / 2, 0]].map(([x, y]) => new T.Vector2(x, y)), 120), 'iron');
  ring.position.x = e; Wg.add(ring);
  // where the pinion's line crosses the rim's middle: rho from the shaft, and that point's angle about C in the wheel
  const rho = f => e * Math.cos(f) + Math.sqrt(Rc * Rc - e * e * Math.sin(f) ** 2);
  const alpha = f => { const r = rho(f), a = Math.atan2(-r * Math.sin(f), r * Math.cos(f) - e); return a + TAU * Math.round((-f - a) / TAU); };
  const pinAng = f => -alpha(f) * zc / zp - Math.PI / 2 + pp / 2; // one pinion tooth per crown tooth crossing its line
  // the teeth are cut by the pinion itself over a whole turn of the wheel (crownCut), less a backlash; the slant and the changing speed are in it
  const nl = 13, ytop = yc + m, lv = Array.from({ length: nl }, (_, i) => hw - 0.1 * m + (ytop - hw + 0.1 * m) * i / (nl - 1));
  const xs = Array.from({ length: 5 }, (_, i) => Rc - w / 2 + w * i / 4), nf = zc * 24;
  const hmin = crownCut({ e, zc, zp, m, th: 0.17, yc, xs, lv, fs: Array.from({ length: nf }, (_, i) => i / nf * TAU), alpha, pinAng });
  let gone = false; hmin.forEach(H => H.forEach((h, l) => { if (lv[l] > yc - m && h - 0.06 * m < 0.01) gone = true; })); // nothing left of the tooth there
  let thin = 1e9; hmin.forEach((H, n) => H.forEach((h, l) => { if (lv[l] > yc - m) thin = Math.min(thin, h / (Math.PI * xs[n] / zc)); }));
  const sec = (x, n) => { const hwid = hmin[n].map(h => Math.max(0.04, h - 0.06 * m));
    return [...lv.map((y, i) => [hwid[i], y]), ...lv.map((y, i) => [-hwid[i], y]).reverse()].map(([t, y]) => [x, y, t]); };
  const tg = k.loft(xs.map(sec), [2, 1]), teeth = [];
  for (let j = 0; j < zc; j++) { const t = k.M(tg, 'iron'); t.rotation.y = j * pc; t.position.x = e; Wg.add(t); teeth.push(t); }
  const hub = k.cyl(1.5, 1.8, 'iron', 24); hub.position.y = 0.3; Wg.add(hub);
  for (const a of [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6]) { const d = [Math.cos(a), -Math.sin(a)], dc = d[0] * e, t = dc + Math.sqrt(dc * dc - e * e + (Rc - w / 2) ** 2) + 0.3;
    const arm = k.box(t, 0.6, 1.5, 'iron'); arm.position.set(d[0] * t / 2, 0.3, d[1] * t / 2); arm.rotation.y = a; Wg.add(arm); }
  const sh = k.shaft(18, 0.8); sh.position.y = -8; Wg.add(sh);
  // the pinion: axis along +x at the pitch height, long enough for rho = Rc - e .. Rc + e
  const x0 = Rc - e - w / 2 - 0.8, x1 = Rc + e + w / 2 + 0.8, Lp = x1 - x0;
  const rb = Math.min(0.5, 0.55 * (rp - 1.25 * m)), pin = k.spur(zp, m, Lp, 'brass', { th: 0.17, bore: rb }), P = new T.Group(); P.add(pin);
  const ps = k.shaft(12, rb); ps.rotation.x = Math.PI / 2; ps.position.z = Lp / 2 + 5; pin.add(ps);
  P.rotation.y = Math.PI / 2; P.position.set((x0 + x1) / 2, yc + rp, 0); scene.add(P);
  const at = [Rc + e, yc, 0];
  const up = ang => { Wg.rotation.y = ang; pin.rotation.z = pinAng(ang); at[0] = rho(ang); };
  const gmax = Math.asin(Math.min(0.99, e / Rc));
  up.checks = [
    { kind: 'axis', label: "pinion's axis level, on a line through the wheel's shaft", a: { obj: pin, d: [0, 0, 1] }, b: { obj: Wg, d: [0, 1, 0] }, dist: 0, angle: Math.PI / 2 },
    { kind: 'dist', label: "pinion's pitch circle on the crown's pitch plane", p: { obj: pin, p: [0, 0, 0] }, to: { obj: Wg, p: [0, yc, 0], n: [0, 1, 0] }, value: rp },
    { kind: 'vel', label: `pitch surfaces roll together within the slip the slant brings (${((1 / Math.cos(gmax) - 1) * 100).toFixed(1)}% at most)`, a: Wg, b: pin, at, dir: [0, 0, 1], tol: 1 / Math.cos(gmax) - 1 + 0.004 },
    { kind: 'apart', label: 'teeth interleave without overlap', a: [pin], b: teeth },
    { kind: 'reach', label: 'teeth engage', a: [pin], b: teeth, dir: [0, -1, 0], min: 1.5 * m },
    { kind: 'apart', label: "pinion clear of the rim and the arms", a: [pin], b: [ring, hub, ...Wg.children.filter(c => c.geometry && c.geometry.type === 'BoxGeometry')] },
  ];
  up.steps = 360; up.thin = thin;
  if (thin < 0.1 || gone) up.invalid = `With the wheel ${e} off centre, the pinion’s teeth would sweep so far across the crown’s slanting teeth that hardly anything of them would be left. Set the wheel less off centre${zp > 8 ? ' or give the pinion fewer teeth' : ''}.`;
  const ratio = f => (zc / zp) * Math.abs(alpha(f + 1e-4) - alpha(f - 1e-4)) / 2e-4;
  let lo = 1e9, hi = 0; for (let i = 0; i < 360; i++) { const r = ratio(i / 360 * TAU); lo = Math.min(lo, r); hi = Math.max(hi, r); }
  up.reads = [['Pinion turns per turn of the wheel', ang => ratio(ang).toFixed(2) + ' now (' + lo.toFixed(2) + ' to ' + hi.toFixed(2) + ')']];
  up.cam = [0.5, 0.95];
  return up;
};
S3[219].params = [
  { key: 'e', label: 'Eccentricity of the crown wheel', min: 0, max: 3.5, step: 0.1, value: 2.4, unit: '' },
  { key: 'zc', label: 'Teeth on the crown wheel', min: 24, max: 60, step: 1, value: 40, unit: '' },
  { key: 'zp', label: 'Teeth on the pinion', min: 6, max: 14, step: 1, value: 8, unit: '' },
];
/* 226: Brown's "doubling" train of six equal bevels. B's bevel drives two bevels facing each other on F's axis the opposite ways: the right
   one is fast on F, the left one on the hollow shaft C (loose on F). C carries a second bevel at its other end; it and E (loose on F)
   gear with D, which turns on a stud in the frame A, fast on F. With every gear alike, omega_E + omega_C = 2·omega_A (a bevel
   differential), and omega_A = omega_F = -omega_C = omega_B, so omega_E = 3·omega_B, not 2 as Brown says: relative to the frame, C turns
   back two turns for each turn of B, so D gives E two turns on top of the frame's one. The frame is fixed to F by the boss that
   carries D's stud; its ends run on the sleeves of C and E. B's shaft ends in a hand wheel, E's sleeve in a crank (the output). */
S3[226] = (k, scene, prm) => {
  const T = k.THREE, z = prm.z, rB = 5, face = 2.6, xB = 12, xD = -10, h = face * Math.cos(Math.PI / 4), PZ = Math.PI / z;
  const bev = () => k.bevel(z, rB, face, Math.PI / 4);
  // the bridge, as in No. 53: B above pointing down, C's bevel (left) and F's bevel (right) facing each other, apexes at (xB, 0, 0)
  const Bg = bev(), GC = bev(), GF = bev();
  const TB = new T.Group(); TB.add(Bg); TB.rotation.z = Math.PI; TB.position.set(xB, rB, 0);
  const TL = new T.Group(); TL.add(GC); TL.rotation.z = -Math.PI / 2; TL.position.x = xB - rB;
  const TR = new T.Group(); TR.add(GF); TR.rotation.z = Math.PI / 2; TR.position.x = xB + rB;
  scene.add(TB, TL, TR);
  const bs = k.shaft(9, 0.7); bs.position.y = -h * 1.6 - 3.5; Bg.add(bs);
  const hand = k.cyl(3.2, 1.4, 'wood', 32); hand.position.y = -h * 1.6 - 6.5; Bg.add(hand);
  const knob = k.cyl(0.45, 2.2, 'wood', 12); knob.position.set(2.4, -h * 1.6 - 8.2, 0); Bg.add(knob); // B, a hand wheel with a knob
  // F: the solid shaft, fast in the right bevel (local +Y of GF is world -x)
  const F = k.shaft(46, 0.6); F.position.y = (xB + rB) - (-1); GF.add(F); // spans x = -24 .. 22
  const collar = k.cyl(1.1, 1.0, 'steel', 20); collar.position.y = (xB + rB) - 21; GF.add(collar);
  // C: the hollow shaft from the bridge's left bevel to the differential's right bevel
  const lenC = (xB - rB) - (xD + rB), sleeveC = k.cyl(1.2, lenC, 'steel', 24); sleeveC.position.y = -lenC / 2; GC.add(sleeveC);
  // the differential: E (left) and C's second bevel (right) about F's axis, D on a stud in the frame A; at a = 0 the trio is
  // No. 53's turned a quarter turn about x, so D's axis points along +z
  const E = bev(), GC2 = bev(), D = bev();
  const S = new T.Group(); S.rotation.x = Math.PI / 2; scene.add(S);
  const TE = new T.Group(); TE.add(E); TE.rotation.z = -Math.PI / 2; TE.position.x = xD - rB;
  const TC = new T.Group(); TC.add(GC2); TC.rotation.z = Math.PI / 2; TC.position.x = xD + rB; S.add(TE, TC);
  const lenE = 6.5, sleeveE = k.cyl(1.2, lenE, 'steel', 24); sleeveE.position.y = -lenE / 2; E.add(sleeveE);
  const crank = k.box(1.0, 1.2, 7, 'iron'); crank.position.set(0, -lenE + 0.6, 2.6); E.add(crank); // the output crank on E's sleeve
  const cpin = k.cyl(0.5, 2.4, 'steel', 12); cpin.position.set(0, -lenE - 0.6, 5.4); E.add(cpin);
  // frame A (local: x along F, D's stud along +y; turned a quarter turn about x, as the trio): a boss on F with the stud and two arms out to a rectangle about E, D and C's bevel,
  // whose ends are bearings on the sleeves of E and C
  const A = new T.Group(); scene.add(A);
  const TD = new T.Group(); TD.add(D); TD.rotation.z = Math.PI; TD.position.set(xD, rB, 0); A.add(TD);
  const boss = k.cyl(1.1, 1.4, 'iron', 20); boss.rotation.z = Math.PI / 2; boss.position.x = xD;
  const stud = k.cyl(0.55, rB + 1.6 * h + 0.9, 'steel', 14); stud.position.set(xD, (rB + 1.6 * h + 0.9) / 2, 0);
  const nut = k.cyl(1.0, 0.6, 'steel', 6); nut.position.set(xD, rB + 1.6 * h + 0.5, 0);
  const W = 7.4, xl = xD - 9.2, xr = xD + 9.2, arms = k.box(1.0, 0.8, 2 * W, 'iron'); arms.position.x = xD;
  const bars = [-1, 1].map(sg => { const b = k.box(xr - xl + 1.0, 0.8, 1.2, 'iron'); b.position.set((xl + xr) / 2, 0, sg * W); return b; });
  const ends = [xl, xr].map(x => { const g = new T.Group(); g.position.x = x;
    for (const sg of [-1, 1]) { const b = k.box(1.0, 0.8, W - 1.9, 'iron'); b.position.z = sg * (W + 1.9) / 2; g.add(b); }
    const ring = k.M(k.prism(k.circle(2.0, 28).reverse(), [k.circle(1.32, 28)], 1.0), 'iron'); ring.rotation.y = Math.PI / 2; g.add(ring); return g; });
  const frame = [boss, stud, nut, arms, ...bars, ...ends]; A.add(...frame);
  const up = ang => { const a = ang, c = -ang;
    Bg.rotation.y = ang + PZ; GC.rotation.y = -ang; GF.rotation.y = -ang;        // bridge: F turns +ang about +x, C -ang
    A.rotation.x = Math.PI / 2 + a; E.rotation.y = 2 * a - c; GC2.rotation.y = -c; D.rotation.y = c - a + PZ; // differential
  };
  const ax = { obj: A, d: [1, 0, 0] };
  up.checks = [
    ...k.bevelPair(Bg, GC, [xB - rB, rB, 0], 'B and C: '), ...k.bevelPair(Bg, GF, [xB + rB, rB, 0], 'B and F: '),
    ...k.bevelPair(D, E, { obj: A, p: [xD - rB, rB, 0] }, 'D and E: '), ...k.bevelPair(D, GC2, { obj: A, p: [xD + rB, rB, 0] }, "D and C's bevel: "),
    { kind: 'rate', label: 'frame A turns with F, once per turn of B', a: { obj: Bg, d: [0, 1, 0] }, b: ax, k: 1 },
    { kind: 'rate', label: 'F turns once per turn of B', a: { obj: Bg, d: [0, 1, 0] }, b: { obj: GF, d: [0, -1, 0] }, k: 1 },
    { kind: 'rate', label: 'C turns once per turn of B, the other way', a: { obj: Bg, d: [0, 1, 0] }, b: { obj: GC2, d: [0, -1, 0] }, k: -1 },
    { kind: 'rate', label: 'E turns 3 times per turn of B (Brown: 2)', a: { obj: Bg, d: [0, 1, 0] }, b: { obj: E, d: [0, 1, 0] }, k: 3 },
    { kind: 'rate', label: 'D spins on its stud twice per turn of B, relative to the frame', a: { obj: Bg, d: [0, 1, 0] }, b: { obj: D, d: [0, 1, 0] }, k: -2 },
    { kind: 'apart', label: 'frame clear of E, D and the bevel on C', a: frame.filter(o => o !== stud), b: [E, D, GC2] },
    { kind: 'apart', label: 'B clear of the shafts', a: [Bg], b: [sleeveC, F] },
    { kind: 'apart', label: 'crank clear of the frame', a: [crank, cpin], b: frame },
    { kind: 'axis', label: "E's sleeve runs in the frame's left end", a: { obj: E, d: [0, 1, 0] }, b: { obj: ends[0].children[2], d: [0, 0, 1] }, dist: 0, angle: 0 },
    { kind: 'axis', label: "C's sleeve runs in the frame's right end", a: { obj: GC2, d: [0, 1, 0] }, b: { obj: ends[1].children[2], d: [0, 0, 1] }, dist: 0, angle: 0 },
    { kind: 'apart', label: 'sleeves clear of the frame ends (bearings with clearance)', a: [sleeveE, sleeveC], b: ends },
  ];
  up.steps = 360;
  up.reads = [['E turns per turn of B', () => '3 (Brown says 2)'], ['so far: B, frame A, D on its stud, E', ang => [1, 1, -2, 3].map(f => (f * ang / TAU).toFixed(2)).join(', ')]];
  up.labels = [['A', A, [xl + 2, 0.4, -W]], ['B', null, [xB, rB + h * 1.6 + 7.2, 0], [0, -18]], ['C', null, [(xD + xB) / 2, 0, 0]], ['D', A, [xD, rB + 1.6 * h + 0.8, 0]], ['E', null, [xD - rB - 1.4, 0, 0]], ['F', null, [xB, 0, 0]]];
  up.cam = [0.35, 1.2];
  return up;
};
S3[226].params = [{ key: 'z', label: 'Teeth on each of the six bevels', min: 12, max: 30, step: 2, value: 18, unit: '' }];
/* 237: crown ratchet (rag wheel). Saw teeth stand up from the rim of a drum; an arm swings to and fro about a stud on the drum's axis
   and carries a pawl hung on the arm's own rod, lying on the teeth. Going forward the pawl's tip meets the upright face of a tooth
   and takes the wheel with it; coming back it rides up the slope of the tooth behind, drops off the crest and falls into the next
   space. The pawl's angle is wherever it comes to rest on the teeth (the lowest angle at which no part of it is inside the wheel,
   found from the tooth profile), except just after it leaves a crest, where it falls. */
S3[237] = (k, scene, prm) => {
  const T = k.THREE, Z = prm.z, p = TAU / Z, ri = 8.6, ro = 9.4, Rm = (ri + ro) / 2, hw = 3.2, H = prm.h, f = 0.3 * p, wp = ro - ri - 0.1;
  const lp = prm.lp, ya = hw + Math.max(H + 0.9, lp * Math.cos(0.6)), tp = 0.35, c = 0.45; // the pawl lies about 35° from upright on the root
  // tooth profile in the wheel: s = angle past a face; crest at s = 0+, slope down to the root at p - f, root flat up to the next face
  const prof = th => { const s = ((th % p) + p) % p; return s < p - f ? hw + H * (1 - s / (p - f)) : hw; };
  const Wg = new T.Group(); scene.add(Wg);
  const base = k.cyl(ro, 0.8, 'brass', 64); base.position.y = -0.4; Wg.add(base);
  const secs = []; for (let i = 0; i <= 16; i++) { const th = i < 15 ? (p - f) * i / 14 : p - f + f * (i - 14) / 2, y = th < p - f ? hw + H * (1 - th / (p - f)) : hw;
    secs.push([[ri, 0], [ro, 0], [ro, y], [ri, y]].map(([r, yy]) => [r * Math.cos(th), yy, -r * Math.sin(th)])); }
  const tg = k.loft(secs, [0, 1]), teeth = [];
  for (let j = 0; j < Z; j++) { const t = k.M(tg, 'brass'); t.rotation.y = j * p; Wg.add(t); teeth.push(t); }
  const hub = k.cyl(1.5, 1.6, 'brass', 24); hub.position.y = 0.8; Wg.add(hub);
  const stud = k.shaft(ya + 1.2, 0.55); stud.position.y = (ya + 1.2) / 2; Wg.add(stud);
  const sh = k.shaft(14, 0.8); sh.position.y = -7; Wg.add(sh);
  // the arm: a boss on the stud and a rod out past the rim; the pawl hangs on the rod at the middle of the rim
  const Ag = new T.Group(); scene.add(Ag);
  const aboss = k.M(k.prism(k.circle(1.2, 24).reverse(), [k.circle(0.62, 24)], 1.2), 'iron'); aboss.rotation.x = Math.PI / 2; aboss.position.y = ya; Ag.add(aboss);
  const rod = k.shaft(ro + 4 - 1.1, 0.3, 'iron'); rod.rotation.z = Math.PI / 2; rod.position.set(1.1 + (ro + 4 - 1.1) / 2, ya, 0); Ag.add(rod);
  const Pg = new T.Group(); Pg.position.set(Rm, ya, 0); Ag.add(Pg);
  const pawl = new T.Group(); Pg.add(pawl);
  // the pawl's side outline (x = -z, y): front face through the hinge, tip at (0, -lp), a chamfer, the back (underside) face; the points
  // along the chamfer and the back are the ones tested against the teeth, so they are vertices of the mesh too
  const back = Array.from({ length: 13 }, (_, i) => [-tp, -lp + c + (lp - c - 0.45) * i / 12]);
  const poly = [[0, -0.45], [0, -lp], [-tp / 2, -lp + c / 2], ...back];
  const plate = k.M(k.prism(poly, [], wp), 'steel'); plate.rotation.y = Math.PI / 2; pawl.add(plate);
  const eye = k.M(k.prism(k.circle(0.65, 20).reverse(), [k.circle(0.36, 20)], wp), 'steel'); eye.rotation.y = Math.PI / 2; pawl.add(eye);
  // points of the pawl's lower edge (pawl frame [x, y, z]; x along the arm); the first is the tip at the inner end, which meets the faces
  const inPoly = (X, Y) => { let o = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > Y) !== (yj > Y) && X < (xj - xi) * (Y - yi) / (yj - yi) + xi) o = !o; } return o; };
  // which constraint holds the pawl: 0 none, 1 a point of the pawl on the teeth, 2 a tooth's crest against the pawl's underside
  const cross2 = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
  const block = (ph, psi, W) => {
    // each point of the outline is an edge across the pawl (x from Rm - wp/2 to Rm + wp/2, in the arm); the profile is monotonic along it,
    // so its ends, or where it enters and leaves the rim, are the points to test
    const cp = Math.cos(ph), sp = Math.sin(ph), x0 = Rm - wp / 2, x1 = Rm + wp / 2;
    for (const [X, Y] of poly.slice(1)) { const yy = ya + Y * cp + X * sp, z1 = Y * sp - X * cp;
      for (const rr of [0, ri, ro]) { const x = rr ? Math.sqrt(Math.max(0, rr * rr - z1 * z1)) : x0; for (const xx of rr ? [x] : [x0, x1]) { if (xx < x0 - 1e-12 || xx > x1 + 1e-12) continue;
        const r = Math.hypot(xx, z1); if (r < ri - 1e-9 || r > ro + 1e-9) continue; if (yy < prof(Math.atan2(-z1, xx) + psi - W) - 1e-9) return 1; } } }
    // a tooth's crest is a radial segment; in the pawl's side view it is a straight segment (r from where it enters the pawl's width to
    // where it leaves it, or the rim's limits): it may not touch the pawl's outline
    const j0 = Math.round((psi - W) / p), dy = hw + H - ya;
    for (let j = j0 - 3; j <= j0 + 3; j++) { const D = j * p + W + 1e-6 - psi, cd = Math.cos(D); if (cd < 0.5) continue;
      const r0 = Math.max(ri, (Rm - wp / 2) / cd), r1 = Math.min(ro, (Rm + wp / 2) / cd); if (r0 >= r1) continue;
      const S2 = [r0, r1].map(r => { const z = -r * Math.sin(D); return [-(-dy * sp + z * cp), dy * cp + z * sp]; });
      if (inPoly(...S2[0]) || inPoly(...S2[1])) return 2;
      for (let i = 0, k = poly.length - 1; i < poly.length; k = i++) if (cross2(S2[0], S2[1], poly[k], poly[i])) return 2; }
    return 0; };
  const free = (ph, psi, W) => block(ph, psi, W) === 0;
  // The run, tabulated over one double stroke of the arm (from its back end): going forward the pawl, kept on the teeth, pushes the
  // wheel on as far as it must (it can't pass through a face); coming back the wheel stands and the pawl is lifted by the slopes, then
  // falls under gravity. Several strokes until one repeats the one before; the last is the table.
  const phOf = ph => Math.min(1.5, Math.max(0, ph));
  const fe = Math.acos(Math.min(1, (ya - hw) / lp)), fc = Math.acos(Math.min(1, (ya - hw - H) / lp)), lift = lp * (Math.sin(fc) - Math.sin(fe)) / Rm;
  const Sw = Math.min(1.85 * p, p + lift + 0.25 * p), N = 480, g = 2.5e-3;
  let psiMin = -0.5 * p;
  const run = (W, ph) => { const tab = []; let v = 0, pp0 = psiMin;
    for (let i = 0; i <= N; i++) { const u = i / N * TAU, psi = psiMin + Sw * (1 - Math.cos(u)) / 2, fwd = u <= Math.PI, dps = Math.abs(psi - pp0); pp0 = psi;
      let eng = false;
      if (fwd && !free(ph, psi, W)) { let lo = W, hi = W + 2 * dps + 1e-6; for (let n = 0; n < 40; n++) { const m = (lo + hi) / 2; if (free(ph, psi, m)) hi = m; else lo = m; } W = hi; eng = true; }
      if (!free(ph, psi, W)) { let hi = ph; while (hi < 1.5 && !free(hi, psi, W)) hi += 0.03; let lo = Math.max(ph, hi - 0.03); for (let n = 0; n < 26; n++) { const m = (lo + hi) / 2; if (free(m, psi, W)) hi = m; else lo = m; } ph = hi; v = 0; }
      else { const floor = Math.max(0, ph - v - g);
        if (free(floor, psi, W)) { v = ph - floor; ph = floor; }        // falling (or still hanging free)
        else { let a = floor, b = ph; for (let n = 0; n < 26; n++) { const m = (a + b) / 2; if (free(m, psi, W)) b = m; else a = m; } ph = b; v = 0; } }
      tab.push({ psi, W, ph: phOf(ph), eng, fall: v > 0, blk: block(ph - 2e-4, psi, W) }); }
    return tab; };
  let tab = run(0, 1.5), adv = 0, rep = 1;
  for (let it = 0; it < 3; it++) { const nt = run(tab[N].W, tab[N].ph); adv = nt[N].W - nt[0].W; rep = Math.abs(nt[N].ph - nt[0].ph) + Math.abs(nt[0].ph - tab[N].ph); tab = nt; if (rep < 1e-6 && Math.abs(adv - p) < 1e-6) break; }
  const W0 = tab[0].W, ok = Math.abs(adv - p) < 1e-4;
  // made exactly periodic: the (tiny) excess over one tooth is taken out while the wheel is moving
  { const ex = adv - p, iw = tab.findIndex(r => r.eng); if (iw >= 0) for (let i = iw; i <= N; i++) tab[i].W -= ex * Math.min(1, (i - iw) / 20); }
  const pose = ang => { const kk = Math.floor(ang / TAU), x = (ang - kk * TAU) / TAU * N, i = Math.min(N - 1, Math.floor(x)), fr = x - i, a = tab[i], b = tab[i + 1];
    const psi = a.psi + (b.psi - a.psi) * fr, W = b.eng ? Math.max(a.W, psi - (b.psi - b.W)) : a.W + (b.W - a.W) * fr; // pushed: the wheel keeps the tip's step exactly
    return { psi, W: kk * p + W, ph: a.ph + (b.ph - a.ph) * fr, eng: a.eng && b.eng, face: a.eng || b.eng, fall: a.fall || b.fall, blk: fr < 0.5 ? a.blk : b.blk, settled: a.blk === b.blk && !a.fall && !b.fall, still: a.W === b.W && !a.eng && !b.eng }; };
  let state = {};
  // where the pawl rests between two samples (the support has corners, so a straight line between them can sink in): found again
  const settle = q => { if (q.fall || q.face) return q.ph; let lo = q.ph - 0.01, hi = q.ph + 0.01; if (free(lo, q.psi, q.W) || !free(hi, q.psi, q.W)) return q.ph;
    for (let n = 0; n < 24; n++) { const m = (lo + hi) / 2; if (free(m, q.psi, q.W)) hi = m; else lo = m; } return hi; };
  const up = ang => { const q = pose(ang); q.ph = settle(q); Wg.rotation.y = q.W; Ag.rotation.y = q.psi; pawl.rotation.x = q.ph; state = q; };
  if (!ok) up.invalid = 'With these proportions the arm’s swing doesn’t carry the pawl back over exactly one tooth. Make the pawl longer or the teeth lower.';
  // the tip's inner end against the face it pushes: angle from the nearest face, measured on the posed parts
  const tipGap = () => { const v = new T.Vector3(Rm - wp / 2 - Rm, -lp, 0); pawl.localToWorld(v); Wg.worldToLocal(v); const th = Math.atan2(-v.z, v.x); return Rm * (Math.round(th / p) * p - th); };
  up.checks = [
    { kind: 'fn', label: 'the run: one tooth per double stroke, the same every time', fn: () => (ok ? 0 : 1) + rep },
    // resting: as posed (angles read from the parts) the pawl is clear of the teeth (to 1e-4 rad), and 0.004 rad lower it would be in them
    // (not tested with the tip within 0.006·lp + 0.01 of a face: there it is against the face, or on the crest's very edge, about to drop)
    { kind: 'fn', label: 'pawl lies on the teeth (except while it falls off a crest)', fn: () => { const ph = pawl.rotation.x, psi = Ag.rotation.y, W = Wg.rotation.y;
      const nearFace = state.face || Math.abs(tipGap()) < 0.006 * lp + 0.01; // the tip on a crest's very edge, or against a face
      return (nearFace || block(ph - 0.004, psi, W) ? 0 : 1) + (nearFace || !block(ph + 1e-4, psi, W) ? 0 : 1); }, when: () => state.settled },
    { kind: 'fn', label: "driving: the pawl's tip bears on a tooth's face", fn: tipGap, when: () => state.eng },
    { kind: 'rate', label: 'driving: the wheel turns with the arm', a: { obj: Ag, d: [0, 1, 0] }, b: { obj: Wg, d: [0, 1, 0] }, k: 1, when: () => state.eng },
    { kind: 'rate', label: 'returning: the wheel stands', a: { obj: Ag, d: [0, 1, 0] }, b: { obj: Wg, d: [0, 1, 0] }, k: 0, when: () => state.still },
    { kind: 'apart', label: 'pawl never inside a tooth', a: [plate, eye], b: teeth },
    { kind: 'apart', label: 'arm and rod clear of the wheel', a: [aboss, rod], b: [...teeth, hub] },
    { kind: 'apart', label: "pawl's eye clear of the rod", a: [eye], b: [rod] },
    { kind: 'axis', label: 'pawl hangs on the rod', a: { obj: eye, d: [0, 0, 1] }, b: { obj: rod, d: [0, 1, 0] }, dist: 0, angle: 0 },
  ];
  up.steps = 480; up.cycle = 2 * TAU;
  up.reads = [['Wheel turns per stroke of the arm', () => `one tooth (1/${Z} turn); arm swings ${(Sw * 180 / Math.PI).toFixed(1)}°`]];
  up.cam = [0.25, 1.0];
  return up;
};
S3[237].params = [
  { key: 'z', label: 'Teeth on the wheel', min: 12, max: 40, step: 1, value: 24, unit: '' },
  { key: 'h', label: 'Height of a tooth', min: 0.6, max: 2, step: 0.1, value: 1.2, unit: '' },
  { key: 'lp', label: 'Length of the pawl', min: 2.4, max: 5, step: 0.1, value: 3.6, unit: '' },
];
/* 234: verge escapement. The crown wheel's teeth stand up from its rim; the verge S lies across the wheel above a diameter, its two
   pallets A, A (flags on the staff, about 100° apart) reaching down into the teeth at the two ends of that diameter, where the
   teeth move opposite ways. The verge is swung to and fro (by a balance, not drawn); the wheel, urged forward, goes as far as the
   pallets let it: a tooth on one pallet drives it round (the impulse), slips off its end (the drop), and a tooth on the other side
   falls on the other pallet, which, still swinging the same way, pushes the wheel back a little (the recoil). Odd teeth, so the
   two sides are half a tooth apart. The wheel's motion is not prescribed: it is found from the contacts, as in the 2D escapements
   (No. 288): over a swing, at each verge angle the wheel stands as far forward as no tooth is inside a pallet; the run is repeated
   until one swing repeats the last and then made exactly periodic (one tooth per swing). */
S3[234] = (k, scene, prm) => { // the run, parts and checks are vergeCore's (below, shared with 298 and 299), with 234's own proportions
  const c = vergeCore(k, scene, prm, {}), up = c.up;
  up.checks = c.checks.map(ch => ch.label === 'the verge clears the teeth' ? { ...ch, label: 'the staff clears the teeth' } : ch);
  up.steps = 720;
  if (c.invalid) up.invalid = c.invalid;
  up.labels = [['S', null, [-11, c.yv, 0], [0, -13]], ...c.pallets.map((m, i) => ['A', m, c.mid[i], [i ? -15 : 15, 0]])];
  up.reads = [['Wheel per swing of the verge', () => 'one tooth (1/' + c.Z + ' turn), half at each pallet'], ['Recoil, drop', () => c.rec.toFixed(2) + ' tooth, ' + c.drop.toFixed(2) + ' tooth']];
  up.cam = [0.5, 0.9];
  return up;
};
S3[234].params = [
  { key: 'z', label: 'Teeth on the crown wheel (odd)', min: 9, max: 21, step: 2, value: 15, unit: '' },
  { key: 'angle', label: 'Angle between the pallets', min: 90, max: 120, step: 1, value: 100, unit: '°' },
  { key: 'amp', label: 'Swing of the verge (each way)', min: 25, max: 60, step: 1, value: 40, unit: '°' },
  { key: 'lp', label: 'Length of the pallets (for 15 teeth; they go with the teeth)', min: 1.3, max: 2.2, step: 0.1, value: 1.8, unit: '' },
];
S3[234].feasible = p => vergeOdd(p);
/* 50 and 51: universal joints. 51 is Hooke's single joint: two forks, their eyes on the ends of one cross. While the driving shaft turns
   steadily the driven one speeds up and slows down twice a turn, between cos b and 1/cos b of its speed, b being the angle between them.
   50 is the double joint: a middle link with a fork at each end (Brown's figure of eight) and two crosses. The second joint undoes what
   the first does when the link's two forks are in line and its two bends are equal, so the driven shaft keeps step with the driver and
   only the link runs unevenly. All the shafts lie in one plane, x-y here, bent downwards at each joint as he draws them.
   A joint turned from an axis u to an axis v (unit vectors along the flow): the driving fork's pin p is square to u; the driven fork's
   pin q is square to both p and v; and the driven shaft turns (u.n)/(v.n) times as fast, n = p x q being square to the cross. */
const jointR = 4.2, jointPin = (u, v, p) => new THREE.Vector3().crossVectors(v, p).normalize();
const jointRatio = (u, v, p) => { const n = p.clone().cross(jointPin(u, v, p)); return u.dot(n) / v.dot(n); };
// a fork: a bow of flat bar (axis +Y towards the joint, whose centre is the origin; pins along X) with an eye at each end
function jointFork(k, fill, depth) {
  const T = k.THREE, g = new T.Group(), t = 0.8, w = 2, arc = (a, b) => Array.from({ length: 33 }, (_, i) => { const f = Math.PI * i / 32; return [a * Math.cos(f), -b * Math.sin(f)]; });
  g.add(k.M(k.prism([...arc(jointR + t / 2, depth + t / 2).reverse(), ...arc(jointR - t / 2, depth - t / 2)], [], w), fill));
  g.userData.bosses = [-1, 1].map(s => { const e = k.cyl(1.3, t + 0.1, fill, 28); e.rotation.z = Math.PI / 2; e.position.x = s * jointR; g.add(e); return e; });
  return g;
}
// a cross: a flat star with hollow sides, as Brown draws it, and a pin on each point, riveted over outside the eye (x: driving pins, z: driven)
function jointCross(k) {
  const T = k.THREE, g = new T.Group(), L = jointR - 0.55, h = 0.55, side = Array.from({ length: 9 }, (_, i) => { const s = i / 8; return [h + (L - h) * (1 - s) ** 2, h + (L - h) * s * s]; });
  const pts = [0, 1, 2, 3].flatMap(q => { const c = [1, 0, -1, 0][q], n = [0, 1, 0, -1][q]; return side.map(([x, y]) => [x * c - y * n, x * n + y * c]); });
  const star = k.M(k.prism(pts, [], 0.9), 'brass'); star.rotation.x = Math.PI / 2; g.add(star);
  const pins = [[1, 0], [0, 1]].map(([x, z]) => { const G = new T.Group(); for (const s of [-1, 1]) for (const [r, l, at] of [[0.45, 1.5, jointR - 0.1], [0.7, 0.25, jointR + 0.6]]) {
    const c = k.cyl(r, l, 'steel', 18); if (x) c.rotation.z = Math.PI / 2; else c.rotation.x = Math.PI / 2; c.position.set(s * at * x, 0, s * at * z); G.add(c); } g.add(G); return G; });
  return { g, star, pins };
}
// a fork on the end of a shaft
const jointShaft = (k, fill) => { const g = jointFork(k, fill, 5.2); const n = k.cyl(1.6, 3, fill, 24, 1); n.position.y = -6.9; g.add(n); const sh = k.shaft(14, 1); sh.position.y = -14; g.add(sh); return g; };
const basisOf = (g, x, y) => g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)));
// the checks of one joint: cross c between forks A and B (joint: its name in the labels)
const jointChecks = (tag, c, A, B, an, bn) => {
  const pins = (Y, ax) => [-1, 1].map(s => ({ kind: 'inside', label: `${tag}cross pin in the eye of the ${ax ? bn : an}, ${s < 0 ? 'near' : 'far'}`, p: { obj: c.g, p: ax ? [0, 0, s * jointR] : [s * jointR, 0, 0] }, b: Y.userData.bosses }));
  return [
    { kind: 'axis', label: `${tag}cross pins on the axis of the ${an}`, a: { obj: c.g, d: [1, 0, 0] }, b: { obj: A, d: [1, 0, 0] }, dist: 0, angle: 0 },
    { kind: 'axis', label: `${tag}cross pins on the axis of the ${bn}`, a: { obj: c.g, d: [0, 0, 1] }, b: { obj: B, d: [1, 0, 0] }, dist: 0, angle: 0 },
    ...pins(A, 0), ...pins(B, 1),
    { kind: 'apart', label: `${tag}${an} and ${bn} clear each other`, a: [A], b: [B] },
    { kind: 'apart', label: `${tag}cross clear of the ${an}, but for its own pins`, a: [c.star, c.pins[1]], b: [A] },
    { kind: 'apart', label: `${tag}cross clear of the ${bn}, but for its own pins`, a: [c.star, c.pins[0]], b: [B] },
  ]; };
const slow = (lo, hi) => `${lo.toFixed(2)} to ${hi.toFixed(2)}`;
S3[50] = (k, scene, prm) => {
  const T = k.THREE, r = Math.PI / 180, b1 = prm.b1 * r, b2 = prm.b2 * r, off = prm.off * r, dl = 5.2, half = dl + 0.4, Z = new T.Vector3(0, 0, 1);
  const u = new T.Vector3(Math.cos(b1), Math.sin(b1), 0), l = new T.Vector3(1, 0, 0), v = new T.Vector3(Math.cos(b2), -Math.sin(b2), 0); // driving shaft, middle link, driven shaft, along the flow
  const y1 = jointShaft(k, 'iron'), y2 = jointShaft(k, 'steel'), c1 = jointCross(k), c2 = jointCross(k), link = new T.Group();
  y1.position.x = c1.g.position.x = -half; y2.position.x = c2.g.position.x = half;
  // the link: two forks back to back, the second turned `off` round the link from the first
  const L1 = jointFork(k, 'brass', dl), L2 = jointFork(k, 'brass', dl), G1 = new T.Group(), G2 = new T.Group(); G1.add(L1); G2.add(L2);
  const waist = k.cyl(1.4, 1.4, 'brass', 24); link.add(G1, G2, waist); // (link axis: +Y along the flow, pins of its first fork along X)
  G1.rotation.x = Math.PI; G1.position.y = -half; G2.position.y = half; G2.rotation.y = off;
  scene.add(y1, y2, c1.g, c2.g, link);
  const pinsAt = ang => { const p1 = Z.clone().applyAxisAngle(u, ang), q1 = jointPin(u, l, p1), p2 = q1.clone().applyAxisAngle(l, off), q2 = jointPin(l, v, p2); return { p1, q1, p2, q2 }; };
  const cross = (c, p, q) => c.g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(p, q.clone().cross(p), q));
  const up = ang => { const { p1, q1, p2, q2 } = pinsAt(ang);
    basisOf(y1, p1, u); basisOf(link, q1, l); basisOf(y2, q2, v.clone().negate()); cross(c1, p1, q1); cross(c2, p2, q2); };
  const turned = () => [new T.Vector3(1, 0, 0).applyQuaternion(y1.quaternion), new T.Vector3(1, 0, 0).applyQuaternion(link.quaternion)]; // the pins as posed
  const ratios = (p1, q1) => { const a = jointRatio(u, l, p1); return [a, a * jointRatio(l, v, q1.clone().applyAxisAngle(l, off))]; };
  const now = ang => { const q = pinsAt(ang); return ratios(q.p1, q.q1); };
  let lo = [9, 9], hi = [0, 0]; for (let i = 0; i < 180; i++) now(i / 180 * TAU).forEach((q, j) => { lo[j] = Math.min(lo[j], q); hi[j] = Math.max(hi[j], q); });
  const even = hi[1] - lo[1] < 1e-6, A = { obj: y1, d: [0, 1, 0] };
  up.checks = [
    ...jointChecks('first joint: ', c1, y1, L1, 'driving fork', 'link’s fork'), ...jointChecks('second joint: ', c2, L2, y2, 'link’s other fork', 'driven fork'),
    { kind: 'apart', label: 'driving and driven forks clear each other', a: [y1, c1.g], b: [y2, c2.g] },
    { kind: 'rate', label: 'middle link turns by the law of the first joint', a: A, b: { obj: link, d: [0, 1, 0] }, get k() { return ratios(...turned())[0]; } },
    { kind: 'rate', label: 'driven shaft turns by the law of both joints', a: A, b: { obj: y2, d: [0, -1, 0] }, get k() { return ratios(...turned())[1]; } },
    ...(even ? [{ kind: 'rate', label: 'equal bends, forks in line: the driven shaft keeps step with the driving shaft', a: A, b: { obj: y2, d: [0, -1, 0] }, k: 1, tol: 1e-4 }] : []),
  ];
  up.reads = [['Middle link turns', ang => `${now(ang)[0].toFixed(2)} × the driving shaft now (${slow(lo[0], hi[0])})`],
    ['Driven shaft turns', ang => even ? 'exactly with the driving shaft' : `${now(ang)[1].toFixed(2)} × the driving shaft now (${slow(lo[1], hi[1])})`]];
  up.cam = [0.3, 1.25];
  return up;
};
S3[50].params = [
  { key: 'b1', label: 'Bend at the first joint', min: 0, max: 50, step: 1, value: 45, unit: '°' },
  { key: 'b2', label: 'Bend at the second joint', min: 0, max: 50, step: 1, value: 45, unit: '°' },
  { key: 'off', label: 'Middle link’s two forks out of line by', min: 0, max: 90, step: 5, value: 0, unit: '°' },
];
S3[51] = (k, scene, prm) => {
  const T = k.THREE, b = prm.b * Math.PI / 180, Z = new T.Vector3(0, 0, 1);
  const u = new T.Vector3(Math.cos(b / 2), Math.sin(b / 2), 0), v = new T.Vector3(Math.cos(b / 2), -Math.sin(b / 2), 0); // driving and driven shafts, along the flow
  const y1 = jointShaft(k, 'iron'), y2 = jointShaft(k, 'steel'), c = jointCross(k); scene.add(y1, y2, c.g);
  const pinAt = ang => Z.clone().applyAxisAngle(u, ang);
  const up = ang => { const p = pinAt(ang), q = jointPin(u, v, p); basisOf(y1, p, u); basisOf(y2, q, v.clone().negate()); c.g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(p, q.clone().cross(p), q)); };
  // the well-known law, from the driving fork's own angle past the normal to the plane of the shafts
  const law = th => Math.cos(b) / (1 - Math.sin(b) ** 2 * Math.sin(th) ** 2);
  const turned = () => { const p = new T.Vector3(1, 0, 0).applyQuaternion(y1.quaternion); return Math.acos(Math.max(-1, Math.min(1, p.z))); };
  up.checks = [
    ...jointChecks('', c, y1, y2, 'driving fork', 'driven fork'),
    { kind: 'axis', label: 'shafts meet at the joint, at the angle set', a: { obj: y1, d: [0, 1, 0] }, b: { obj: y2, d: [0, 1, 0] }, dist: 0, angle: b },
    { kind: 'rate', label: 'driven shaft turns by Hooke’s law, cos b / (1 − sin² b sin² θ) as fast', a: { obj: y1, d: [0, 1, 0] }, b: { obj: y2, d: [0, -1, 0] }, get k() { return law(turned()); } },
  ];
  up.reads = [['Driven shaft turns', ang => `${law(ang).toFixed(2)} × the driving shaft now (${slow(Math.cos(b), 1 / Math.cos(b))})`]];
  up.cam = [0.3, 1.25];
  return up;
};
S3[51].params = [{ key: 'b', label: 'Angle between the shafts', min: 0, max: 50, step: 1, value: 40, unit: '°' }];
// 53: double clutch between two bevel gears on a horizontal shaft
S3[53] = (k, scene) => { // the upright bevel drives the two loose bevels opposite ways; the double clutch between them, on a feather,
  // locks the shaft to one or the other. ang is the time, as in the 2D view, and the stages come in the same order: middle, left, middle, right (the
  // drawing also dwells on the jaws rubbing till they are in line).
  // As Brown draws it, a bell crank on a fixed fulcrum, worked by a rod, shifts the clutch: pins on its fork ride in the clutch's groove.
  const T = k.THREE, z = 18, top = k.bevel(z, 6, 3, Math.PI / 4), L = k.bevel(z, 6, 3, Math.PI / 4), Rr = k.bevel(z, 6, 3, Math.PI / 4);
  const Tg = new T.Group(); Tg.add(top); const ts = k.shaft(16); ts.position.y = -10; top.add(ts); Tg.rotation.z = Math.PI; Tg.position.y = 6; scene.add(Tg);
  // jaws: four sectors of 40° on each face; the clutch's sit half a jaw pitch (45°) round from the hubs'
  const P = Math.PI / 2, half = 0.35, jh = 0.7, hf = 2.8, cb = 0.9, D = hf - cb - jh, rj = 2.3; // hub faces at |x| = hf, clutch body half-length cb, travel D
  const jaws = (g, y, dir, off) => [0, 1, 2, 3].map(i => { const a = i * P + off, j = k.sector(0.75, rj, a - half, a + half, jh, 'brass'); j.position.y = y; if (dir < 0) j.rotation.x = Math.PI; g.add(j); return j; });
  const hubJ = {}, hubs = {};
  for (const [nm, g] of [['L', L], ['R', Rr]]) { const hub = k.cyl(rj, 2, 'brass', 32); hub.position.y = 6 - hf - 1; g.add(hub); hubs[nm] = hub; hubJ[nm] = jaws(g, 6 - hf, 1, 0); }
  const GL = new T.Group(); GL.add(L); GL.rotation.z = -Math.PI / 2; GL.position.x = -6; const GR = new T.Group(); GR.add(Rr); GR.rotation.z = Math.PI / 2; GR.position.x = 6; scene.add(GL, GR);
  const sh = new T.Group(); const shaft = k.shaft(46, 0.6); sh.add(shaft); sh.rotation.z = Math.PI / 2; scene.add(sh);
  const cl = new T.Group(), core = k.cyl(1.7, 2 * cb, 'iron', 32); cl.add(core); // two flanges with the shifter's groove between
  for (const s of [-1, 1]) { const f = k.cyl(rj, 0.3, 'iron', 32); f.position.y = s * (cb - 0.15); cl.add(f); }
  const cjR = jaws(cl, cb, 1, P / 2), cjL = jaws(cl, -cb, -1, P / 2);
  const Cl = new T.Group(); Cl.add(cl); Cl.rotation.z = -Math.PI / 2; scene.add(Cl); // clutch axis along +x
  // the bell crank: fulcrum La below the shaft, an upright fork about the clutch, an arm to the left with the rod hung from it
  const La = 10, Lb = 6, Lv = new T.Group(), za = 2.8; Lv.position.y = -La; scene.add(Lv);
  const boss = k.cyl(0.9, 1.4, 'iron', 24); boss.rotation.x = Math.PI / 2; Lv.add(boss);
  const add = (o, x, y, zz) => { o.position.set(x, y, zz); Lv.add(o); return o; };
  add(k.box(0.8, 2.6, 0.8, 'iron'), 0, 1.6, 0); add(k.box(0.8, 0.8, 2 * za + 0.5, 'iron'), 0, 2.9, 0); add(k.box(Lb, 0.7, 0.8, 'iron'), -Lb / 2, 0, 0);
  const fpins = [-1, 1].map(sg => { add(k.box(0.8, La - 2.5 + 0.5, 0.5, 'iron'), 0, (La + 2.5 + 0.5) / 2, sg * za); const c = add(k.cyl(0.32, 0.9, 'steel', 16), 0, La, sg * (za - 0.5)); c.rotation.x = Math.PI / 2; return c; });
  const eye = add(k.cyl(0.7, 1.2, 'iron', 20), -Lb, 0, 0); eye.rotation.x = Math.PI / 2;
  const ful = k.cyl(0.35, 2.6, 'steel', 16); ful.rotation.x = Math.PI / 2; ful.position.set(0, -La, -0.5); scene.add(ful);
  const foot = k.box(2.2, 2.6, 0.8, 'wood'); foot.position.set(0, -La, -1.5); scene.add(foot); // the frame that carries the fulcrum
  const rod = k.shaft(5, 0.35); scene.add(rod);
  // timing (unit u): middle 0-2, slide left 2-3, left 3-5, back 5-6, middle 6-8, slide right 8-9, right 9-11, back 11-12.
  // The jaws overlap once the clutch has gone (D - jh) of its travel D: from then on it turns with that bevel. The shaft's rest
  // angles are chosen so the jaws arrive exactly between the hub's jaws (they never pass through them).
  const u = 0.8, w = P / u, C = 12 * u, sm = x => x * x * (3 - 2 * x);
  let f0 = 0.5; for (let lo = 0, hi = 1, i = 0; i < 40; i++) { f0 = (lo + hi) / 2; if (sm(f0) < (D - jh) / D) lo = f0; else hi = f0; }
  const v0L = (2 + f0) * u, v1L = (6 - f0) * u, v0R = (8 + f0) * u, v1R = (12 - f0) * u;
  const up = ang => { const t = ang, c = Math.floor(t / C), v = t - c * C, gam = -w * t; // the upright shaft goes anticlockwise seen from above, as in the drawing
    const s = v < 2 * u ? 0 : v < 3 * u ? -sm(v / u - 2) : v < 5 * u ? -1 : v < 6 * u ? -1 + sm(v / u - 5) : v < 8 * u ? 0 : v < 9 * u ? sm(v / u - 8) : v < 11 * u ? 1 : 1 - sm(v / u - 11);
    const psi = v < v0L ? w * v0L : v < v1L ? w * v : v < v0R ? w * v1L : v < v1R ? w * (v1L - (v - v0R)) : w * v0L;
    // at each pitch point the surfaces must move together: with these mountings both loose bevels take -gam about their own axes
    top.rotation.y = gam + Math.PI / z; L.rotation.y = -gam; Rr.rotation.y = -gam;
    Cl.position.x = s * D; cl.rotation.y = psi; shaft.rotation.y = psi;
    const tip = -Math.asin(s * D / La); Lv.rotation.z = tip; rod.position.set(-Lb * Math.cos(tip), -La - Lb * Math.sin(tip) - 2.5, 0.9); };
  // the jaws overlap along the shaft (from the world boxes): only then may the clutch turn, and then with that bevel
  const box = list => { const b = new T.Box3(); for (const o of list) b.expandByObject(o); return b; };
  const ov = (a, b) => { const A = box(a), B = box(b); return Math.min(A.max.x, B.max.x) - Math.max(A.min.x, B.min.x) > 1e-3; };
  const inL = () => ov(cjL, hubJ.L), inR = () => ov(cjR, hubJ.R);
  up.checks = [
    ...k.bevelPair(top, L, [-6, 6, 0], 'left: '), ...k.bevelPair(top, Rr, [6, 6, 0], 'right: '),
    { kind: 'apart', label: 'clutch clear of the left hub and its jaws', a: [cl], b: [...hubJ.L, hubs.L] },
    { kind: 'apart', label: 'clutch clear of the right hub and its jaws', a: [cl], b: [...hubJ.R, hubs.R] },
    { kind: 'apart', label: 'upright bevel clear of the hubs and the clutch', a: [top], b: [hubs.L, hubs.R, ...hubJ.L, ...hubJ.R, cl] },
    { kind: 'fn', label: 'the bell crank’s pins are in the groove, at the middle of the clutch', fn: () => Math.max(...fpins.map(c => { const v = c.getWorldPosition(new T.Vector3()); return Math.max(Math.abs(v.x - Cl.position.x), Math.max(0, Math.abs(v.y) - 0.15)); })) },
    { kind: 'apart', label: 'bell crank clear of the clutch, the hubs and the bevels', a: [Lv, rod], b: [cl, L, Rr, top, shaft] },
    { kind: 'touch', label: 'engaged left: clutch jaws home against the hub', a: cjL, b: [hubs.L], dir: [-1, 0, 0], when: () => Cl.position.x < -D + 1e-9 },
    { kind: 'touch', label: 'engaged right: clutch jaws home against the hub', a: cjR, b: [hubs.R], dir: [1, 0, 0], when: () => Cl.position.x > D - 1e-9 },
    { kind: 'rate', label: 'jaws in mesh left: clutch turns with the left bevel', a: { obj: L, d: [0, 1, 0] }, b: { obj: cl, d: [0, 1, 0] }, k: 1, when: inL },
    { kind: 'rate', label: 'jaws in mesh right: clutch turns with the right bevel', a: { obj: Rr, d: [0, 1, 0] }, b: { obj: cl, d: [0, 1, 0] }, k: -1, when: inR },
    { kind: 'rate', label: 'out of gear: shaft stands still', a: { obj: top, d: [0, 1, 0] }, b: { obj: cl, d: [0, 1, 0] }, k: 0, when: () => !inL() && !inR() },
    { kind: 'rate', label: 'shaft turns with the clutch (feather)', a: { obj: cl, d: [0, 1, 0] }, b: { obj: shaft, d: [0, 1, 0] }, k: 1 },
  ];
  up.cycle = C; up.steps = 480; up.rate = 0.85; up.cam = [0.35, 1.3];
  return up;
};
/* 28: brush wheels: the small wheel's shaft lies along a radius of the disk; sliding it outward makes it turn faster. The dimensions are
   the 2D drawing's (src/scenes/028.js, in mm; here half a unit to the mm): disk radius RD, small wheel radius rw, and the range rmin to
   rmax over which the wheel is slid, its distance from the centre being A + B sin(0.12 ang) as in the drawing. */
S3[28] = (k, scene, prm) => {
  const T = k.THREE, u = 0.5, RD = prm.RD * u, rw = prm.rw * u, A = (prm.rmin + prm.rmax) / 2 * u, B = (prm.rmax - prm.rmin) / 2 * u, c = 0.12, th = 3 * u;
  const D = new T.Group(), disk = k.cyl(RD, 1.6, 'wood', 64); D.add(disk);
  const mark = k.box(0.6, 1.2, 0.8, 'iron'); mark.position.set(RD + 0.3, -0.2, 0); D.add(mark); // a lug on the rim, below the face: shows the disk turning, clear of the wheel
  const flare = k.cyl(3.6, 4.4, 'wood', 32, 1.5); flare.position.y = -3; D.add(flare); const ds = k.shaft(14, 0.8); ds.position.y = -9; D.add(ds); scene.add(D);
  // the wheel's shaft, along the radius, from inside the wheel's innermost place to beyond the rim; the wheel slides along it on a feather
  const hh = th / 2 + 0.6, xs0 = A - B - hh - 0.6, xs1 = RD + 3;
  const sh = k.shaft(xs1 - xs0, 0.5); sh.rotation.z = Math.PI / 2; sh.position.set((xs0 + xs1) / 2, 0.8 + rw, 0); scene.add(sh);
  const W = new T.Group(), wheel = new T.Group(); const wc = k.cyl(rw, th, 'brass', 32); wc.rotation.z = Math.PI / 2; wheel.add(wc);
  const hub = k.cyl(Math.min(0.9, rw - 0.15), 2 * hh, 'brass', 16); hub.rotation.z = Math.PI / 2; wheel.add(hub);
  const mh = Math.min(0.8, 0.4 * rw), wm = k.box(th + 0.1, mh, 0.8, 'iron'); wm.position.set(0, rw - 0.1 - mh / 2, 0); wheel.add(wm); W.add(wheel); scene.add(W);
  const rOf = ang => A + B * Math.sin(c * ang);
  const up = ang => { const wa = (A * ang - B / c * (Math.cos(c * ang) - 1)) / rw; // wa' = r / rw: rolls without slip
    D.rotation.y = ang; W.position.set(rOf(ang), 0.8 + rw, 0); wheel.rotation.x = wa; };
  up.checks = [
    { kind: 'touch', label: 'wheel rim rests on the disk', a: [wc], b: [disk], dir: [0, -1, 0] },
    { kind: 'apart', label: 'wheel clear of the disk and its mark', a: [wheel], b: [D] },
    { kind: 'vel', label: 'wheel rolls on the disk without slip', a: D, b: wheel, at: { obj: W, p: [0, -rw, 0] }, dir: [0, 0, 1] },
    { kind: 'axis', label: 'wheel on its shaft', a: { obj: wheel, d: [1, 0, 0] }, b: { obj: sh, d: [0, 1, 0] }, dist: 0, angle: 0 },
    { kind: 'inside', label: 'wheel within the length of its shaft', p: { obj: W, p: [0, 0, 0] }, b: [sh] },
    { kind: 'fn', label: 'the whole of the wheel’s rim stays on the disk', fn: () => Math.max(0, W.position.x + th / 2 - RD + 1e-9) },
  ];
  up.cycle = TAU / c; up.steps = 360; up.cam = [0.3, 1.32]; // low enough to see the flare and shaft under the disk
  up.reads = [['Speed of the small wheel', ang => `${(rOf(ang) / rw).toFixed(2)} × the disk (${((A - B) / rw).toFixed(2)} to ${((A + B) / rw).toFixed(2)})`]];
  return up;
};
S3[28].params = [ // the same as S[28].params in src/scenes/028.js (the panel uses those; these serve the 3D checker)
  { key: 'RD', label: 'Disk radius', min: 16, max: 40, step: 1, value: 28, unit: 'mm' },
  { key: 'rw', label: 'Small wheel radius', min: 2, max: 12, step: 0.5, value: 6, unit: 'mm' },
  { key: 'rmin', label: 'Small wheel slid in to', min: 4, max: 30, step: 0.5, value: 8, unit: 'mm' },
  { key: 'rmax', label: 'Small wheel slid out to', min: 6, max: 38, step: 0.5, value: 24, unit: 'mm' }
];
S3[28].feasible = p => p.rmin >= p.rmax ? 'The wheel must slide out further than it slides in.' : p.rmax + 1.5 > p.RD ? 'Slid that far out the small wheel would run off the edge of the disk.' : p.rmin < 4 ? 'The small wheel cannot come nearer the centre than the disk’s shaft.' : null;
/* 29: spiral thread on the face of a disk; the gear's shaft lies across the disk and its lowest teeth sit in the thread like a rack.
   Brown's disk: a single-turn thread that draws in by one tooth pitch in going round (measured on his figure, the radius falls all the
   way round, fastest over the quarter after the outer end), its ends overlapping with a gap. The gear's lowest teeth straddle it and move
   in with it, one tooth per revolution. The step may be gathered into a shorter part of the turn; the rest, circular, then holds the gear. The dimensions are
   the 2D drawing's (src/scenes/029.js, in mm; here 0.6 unit to the mm): teeth z, tooth pitch p (= the step), the thread's radius r0 and
   the part of the turn over which it steps. The thread's section and the teeth's depth go with the pitch: a round thread 0.3 pitch
   across, under a gear 0.36 pitch wide (slender, so that the step can be fairly steep). A step too steep for the teeth is refused
   (up.invalid, found from the parts): roughly where 1.5 p / (r0 x step in radians), the thread's greatest slope, passes 0.8. */
S3[29] = (k, scene, prm) => {
  const T = k.THREE, u = 0.6, z = prm.z, p = prm.p * u, mm = p / Math.PI, rw = mm * z / 2, r0 = prm.r0 * u, xc = r0 + p / 2, dl = prm.step * Math.PI / 180;
  const RD = Math.max(26, prm.r0 + prm.p + 8) * u, rho = 0.15 * p, yt = 0.7 + 0.175 * p, fw = 0.36 * p; // disk face at y = 0.7
  const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const rAt = v => r0 + p * sm((v - (TAU - dl)) / dl);
  const D = new T.Group(), face = k.cyl(RD, 1.4, 'iron', 96); D.add(face); const pts = [];
  // the thread's centre line, sampled finely along the step
  const v0 = 0.04, v1 = TAU - 0.04, vs = []; const ns = Math.max(120, Math.round(300 * dl / TAU)), nc = 360 - ns; for (let i = 0; i <= nc; i++) vs.push(v0 + (TAU - dl - v0) * i / nc);
  for (let i = 1; i <= ns; i++) vs.push(TAU - dl + (v1 - (TAU - dl)) * i / ns);
  for (const v of vs) { const r = rAt(v); pts.push([r * Math.cos(v), yt, -r * Math.sin(v)]); }
  const thread = k.tube(pts, rho, 'brass', pts.length * 2); D.add(thread); scene.add(D);
  for (const q of [pts[0], pts[pts.length - 1]]) { const e = k.ball(rho, 'brass'); e.position.set(...q); thread.add(e); } // rounded ends
  // for the checker: the true distance to the centre line (on the step the line runs slantwise, so a radial section of the tube is wider)
  const cl = v => { const r = rAt(v); return [r * Math.cos(v), -r * Math.sin(v)]; };
  thread.userData.sdf = ([x, y, zz]) => { const dy = y - yt, r = Math.hypot(x, zz);
    if (Math.abs(dy) > rho + 0.5 || r < r0 - rho - 0.5 || r > r0 + p + rho + 0.5) return Math.max(Math.abs(dy), r0 - r, r - r0 - p) - rho; // far from it
    let va = Math.atan2(-zz, x); if (va < 0) va += TAU;
    const d2 = v => { v = Math.min(v1, Math.max(v0, v)); const [a, b] = cl(v); return (x - a) ** 2 + (zz - b) ** 2; };
    const w = (p + 2 * rho + 0.5) / r0; let best = va, bd = 1e18;
    for (const off of [0, TAU, -TAU]) for (let i = -16; i <= 16; i++) { const v = va + off + w * i / 16; if (v < v0 - w || v > v1 + w) continue; const d = d2(v); if (d < bd) { bd = d; best = v; } }
    let lo = best - w / 16, hi = best + w / 16; for (let n = 0; n < 30; n++) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (d2(a) < d2(b)) hi = b; else lo = a; }
    return Math.sqrt(d2((lo + hi) / 2) + dy * dy) - rho; };
  const flare = k.cyl(3, 2.2, 'iron', 32, 1.4); flare.position.y = -1.8; D.add(flare); const ds = k.shaft(12, 0.8); ds.position.y = -7.5; D.add(ds);
  const bore = Math.min(0.45, 0.4 * (rw - 1.25 * mm)), gear = k.spur(z, mm, fw, 'brass', { bore }); const G = new T.Group(); G.add(gear); G.position.set(xc, 0.7 + 0.05 * p + mm + rw, 0); scene.add(G);
  const gs = k.shaft(2 * Math.max(0.8 * RD, rw + 3), bore); gs.rotation.x = Math.PI / 2; gear.add(gs);
  // under the gear (world +x) lies the disk's own angle -ang: the step passes in the first dl of each turn, carrying the lowest teeth inward
  const advance = ang => { const kk = Math.floor(ang / TAU), v = ang - kk * TAU; return kk + sm(v / dl); };
  const ph = -Math.PI / 2; // a tooth space sits over the thread at r0 when the gear is at rest
  const up = ang => { D.rotation.y = ang; gear.rotation.z = ph - advance(ang) * TAU / z; };
  up.checks = [
    { kind: 'apart', label: 'teeth sit in the thread without overlap', a: [gear], b: [thread] },
    { kind: 'apart', label: 'teeth clear of the disk face', a: [gear], b: [face] },
    { kind: 'reach', label: 'lowest teeth reach down into the thread', a: [gear], b: [thread], dir: [0, -1, 0], min: 0.6 * mm },
    { kind: 'fn', label: 'the thread under the gear moves with its lowest teeth (one tooth per turn)', fn: () => { const v = ((-D.rotation.y % TAU) + TAU) % TAU;
      if (v < 0.05 || v > TAU - 0.05) return 0; return (rAt(v) - r0) - (p - (advance(D.rotation.y) - Math.floor(D.rotation.y / TAU)) * p); } },
  ];
  // Over the step the thread runs slantwise under the teeth and carries them along a straight line while their spaces swing round the
  // gear's centre: steep steps and small gears make the teeth cut into the thread. Found here (teeth's outlines at both faces and the
  // middle of the gear, the thread's true distance) so that such a setting is refused with a reason.
  { const tp = toothPts(z, mm), ol = []; for (let i = 0; i < tp.length; i++) { const A = tp[i], Bq = tp[(i + 1) % tp.length]; for (let f = 0; f < 1; f += 0.25) ol.push([A[0] + (Bq[0] - A[0]) * f, A[1] + (Bq[1] - A[1]) * f]); }
    const yc = G.position.y, sdf = thread.userData.sdf; let worst = 0;
    for (let i = 0; i <= 32; i++) { const ang = dl * i / 32, ga = ph - advance(ang) * TAU / z, ca = Math.cos(ang), sa = Math.sin(ang);
      for (let j = -1; j <= 1; j++) { const a = ga + j * TAU / z, c = Math.cos(a), s = Math.sin(a);
        for (const [px, py] of ol) { const wx = xc + px * c - py * s, wy = yc + px * s + py * c; if (wy > yt + rho + 0.05) continue;
          for (const zc of [-fw / 2, 0, fw / 2]) worst = Math.max(worst, -sdf([wx * ca - zc * sa, wy, wx * sa + zc * ca])); } } }
    up.clash = worst / p;
    if (worst > 0.02) up.invalid = `Stepping one tooth over only ${prm.step}° of the turn, the thread runs so steeply across the gear’s teeth that it would cut into them. Spread the step over more of the turn, or make the thread’s circle larger or the pitch finer.`; }
  up.cycle = TAU * 2; up.steps = 360;
  up.reads = [['Gear advance', () => `one tooth (${(360 / z).toFixed(1)}°) per turn of the disk`]];
  return up;
};
S3[29].params = [ // the same as S[29].params in src/scenes/029.js
  { key: 'z', label: 'Teeth on the spur gear', min: 8, max: 48, step: 1, value: 24, unit: '' },
  { key: 'p', label: 'Tooth pitch (thread step)', min: 1.2, max: 5, step: 0.1, value: 2.6, unit: 'mm' },
  { key: 'r0', label: 'Radius of the thread', min: 8, max: 30, step: 0.5, value: 15, unit: 'mm' },
  { key: 'step', label: 'Part of the turn over which the thread steps', min: 20, max: 330, step: 5, value: 300, unit: '°' }
];
S3[29].feasible = p => p.p * p.z / TAU > p.r0 + 6 ? 'The gear would be wider than the thread’s circle: its far side would foul the disk’s shaft. Use fewer or finer teeth, or a larger thread.' : null;
/* 95: swash plate: an upright shaft with the oblique plate on its top; the upright rod rests on the plate through a ball end. The
   dimensions are the 2D drawing's (src/scenes/095.js, in mm; here half a unit to the mm): the plate's tilt, the rod's distance from the
   shaft rx and the plate's radius Rd; the plate is 3.6 mm thick and the ball 3.6 mm across, as drawn. As in the drawing the rod is at
   the top of its stroke at the start: it rises and falls rx·tan(tilt) either side of its middle. The frame grows to clear the plate. */
S3[95] = (k, scene, prm) => {
  const T = k.THREE, u = 0.5, tilt = prm.tilt * Math.PI / 180, R = prm.rx * u, Rp = prm.Rd * u, hp = 1.8 * u, rho = 1.8 * u;
  const P = new T.Group(); scene.add(P);
  const plate = k.cyl(Rp, 2 * hp, 'brass', 64); plate.rotation.z = tilt; P.add(plate); // tilted about z: its high side faces +x (the rod) at ang = 0
  const boss = k.cyl(1.8, 2, 'brass'); boss.position.y = -1.6; P.add(boss);
  // the ball sits on the plate's top face n·x = hp (n: the plate's normal): its centre lies rho above it, on the rod's line x = R, z = 0
  const yAt = ang => (hp + rho + R * Math.sin(tilt) * Math.cos(ang)) / Math.cos(tilt), yHi = yAt(0), yLo = yAt(Math.PI);
  const low = Rp * Math.sin(tilt) + hp * Math.cos(tilt);                   // the plate's rim reaches this far below its centre
  const yb = Math.min(-7, -Math.max(low, 2.6) - 1.8), gy = Math.max(12, yHi + rho + 1.6), xp = Rp + 2; // bearing, guide, post
  const shL = -yb + 3 - 0.6, sh = k.shaft(shL, 1); sh.position.y = -0.6 - shL / 2; P.add(sh);
  const Ls = Math.max(15, gy + 2 - yLo);                                   // the rod's stem: through the guide at the bottom of its stroke
  const rod = new T.Group(), stem = k.shaft(Ls, 0.55); stem.position.y = Ls / 2; const foot = k.ball(rho, 'iron'); rod.add(stem, foot); scene.add(rod);
  // frame: a standard with a guide for the rod and a bearing for the shaft
  const post = k.box(1.6, gy + 1 - (yb - 1), 1.6, 'wood'); post.position.set(xp, (gy + 1 + yb - 1) / 2, 0);
  const arm1 = k.box(xp - R - 1.1, 1.2, 1.4, 'wood'); arm1.position.set((xp + R + 1.1) / 2, gy, 0); // from the guide's side to the post
  const guide = k.box(2.4, 1.6, 2.4, 'wood'); guide.position.set(R, gy, 0);
  const arm2 = k.box(xp - 1.0, 1.2, 1.4, 'wood'); arm2.position.set((xp + 1.6) / 2, yb, 0); // from the bearing's side to the post
  const brg = k.box(3.2, 1.8, 3.2, 'wood'); brg.position.set(0, yb, 0); scene.add(post, arm1, guide, arm2, brg);
  const up = ang => { P.rotation.y = ang; rod.position.set(R, yAt(ang), 0); };
  up.checks = [
    { kind: 'touch', label: 'ball end rests on the plate', a: [foot], b: [plate], dir: [0, -1, 0] },
    { kind: 'apart', label: 'rod never enters the plate', a: [stem, foot], b: [plate, boss] },
    { kind: 'apart', label: 'plate clears the frame', a: [plate, boss], b: [post, arm1, guide, arm2, brg] },
    { kind: 'apart', label: 'ball end clears the guide', a: [foot], b: [guide] },
    { kind: 'apart', label: 'rod clear of the frame but for its guide', a: [stem, foot], b: [post, arm1, arm2] },
    { kind: 'axis', label: 'rod runs in its guide', a: { obj: rod, d: [0, 1, 0] }, b: { obj: guide, d: [0, 1, 0] }, dist: 0, angle: 0 },
    { kind: 'inside', label: 'rod passes through the guide', p: { obj: guide, p: [0, 0, 0] }, b: [stem] },
    { kind: 'inside', label: 'shaft runs in its bearing', p: { obj: brg, p: [0, 0, 0] }, b: [sh] },
  ];
  up.reads = [['Stroke of the rod', () => (2 * prm.rx * Math.tan(tilt)).toFixed(1) + ' mm (2 rx tan tilt)']];
  return up;
};
S3[95].params = [ // the same as S[95].params in src/scenes/095.js
  { key: 'tilt', label: 'Tilt of the plate', min: 4, max: 35, step: 1, value: 18, unit: '°' },
  { key: 'rx', label: 'Rod from the shaft', min: 6, max: 26, step: 0.5, value: 14, unit: 'mm' },
  { key: 'Rd', label: 'Plate radius', min: 14, max: 32, step: 0.5, value: 24, unit: 'mm' }
];
// as the 2D scene's, and one more: the ball touches the plate about rx / cos(tilt) from its centre, measured along the plate (at the top
// of the stroke), so a steep plate's rim comes in under the rod; the ball must bear at least its own radius (1.8 mm) inside the rim
const reach95 = p => { const t = p.tilt * Math.PI / 180, c0 = 3.6, y = (c0 + p.rx * Math.sin(t)) / Math.cos(t); return Math.sqrt(p.rx * p.rx + y * y - c0 * c0); };
S3[95].feasible = p => p.rx + 2.5 > p.Rd ? 'The rod would run off the edge of the plate: keep it at least 2.5 mm inside the rim.' : (p.rx < 3 + 2.5 ? 'The rod would foul the shaft.'
  : reach95(p) + 1.8 > p.Rd + 1e-9 ? `Tilted ${p.tilt}°, the plate’s rim comes in under the rod: at the top of its stroke the ball would bear ${reach95(p).toFixed(1)} mm from the plate’s centre, measured along the plate, too near the rim of a ${p.Rd} mm plate. Tilt it less, bring the rod in, or make the plate larger.` : null);

/* ---------- verge escapements 234, 298 and 299: the crown wheel and verge, by contact, with its proportions as parameters ----------
   The crown wheel turns about +y, its teeth standing up from its rim (upright face leading); the verge lies along x above a diameter
   at yv, its two pallets (flags `angle` apart) reaching down into the teeth at x = ±R, where the teeth move opposite ways. The verge's
   swing is prescribed (amp each way, one full swing per unit of phase); the wheel goes as far as no tooth is inside a pallet, run until
   one swing repeats the last and then made exactly periodic. cfg: R, H (tooth height at 15 teeth), vh (how high the verge stands: see
   below), staff [x0, x1] (the verge's extent).
   The teeth's height and the verge (pallets, staff, height) go with the tooth pitch, so every number of teeth works alike. The verge's
   height over the tips is not free: too low and the longer pallets jam the wheel, too high and they let it run. It must rise with the
   pallets' length and swing and fall as the angle between them opens; vh gives it in the middle of what works (found by trying each
   setting of the sliders: an interval 0.2 to 0.4 wide at 15 teeth), nearer the low side, where the recoil is least. */
const vergeHeight = (c, prm) => { const g = (prm.angle - 105) / 15; return c[0] + c[1] * prm.lp + g * (c[2] + c[3] * (prm.lp - 1.7)) + c[4] * (prm.amp - 40) / 20; };
const vergeVh = { 234: [-0.43, 0.679, -0.128, -0.117, 0.024], 299: [-0.432, 0.740, -0.141, -0.096, 0.013] };
const vergeRuns = new Map(); // memo: the run by its dimensions (the panel tries a setting and then builds it)
// the run alone, in numbers: hit(W, th) says whether, with the wheel at W and the verge at th, a tooth is in a pallet
function vergeRun(o) {
  const key = JSON.stringify(o); if (vergeRuns.has(key)) return vergeRuns.get(key);
  const { Z, R, H, hw, h0, rs, tp, lp, a, A, wall, wp } = o, p = TAU / Z, ri = R - wall / 2, ro = R + wall / 2, ytip = hw + H, yv = ytip + h0;
  const prof = th => { const s = ((th % p) + p) % p; return hw + H * s / p; };
  const pal = [{ x0: R - wp / 2, x1: R + wp / 2, a, sg: 1 }, { x0: -R - wp / 2, x1: -R + wp / 2, a: -a, sg: -1 }];
  const frame = (kk, th) => { const pk = pal[kk], f = pk.a + th; return [[-Math.cos(f), -Math.sin(f)], [-Math.sin(f) * pk.sg, Math.cos(f) * pk.sg]]; };
  // does the segment (u1, v1)-(u2, v2) pass through the pallet's section, rs < u < lp, -tp < v < 0?
  const seg = (u1, v1, u2, v2) => { let t0 = 0, t1 = 1; const du = u2 - u1, dv = v2 - v1;
    if (du === 0) { if (u1 <= rs || u1 >= lp) return false; } else { const q = (rs - u1) / du, r = (lp - u1) / du; t0 = Math.max(t0, Math.min(q, r)); t1 = Math.min(t1, Math.max(q, r)); }
    if (dv === 0) { if (v1 <= -tp || v1 >= 0) return false; } else { const q = (-tp - v1) / dv, r = -v1 / dv; t0 = Math.max(t0, Math.min(q, r)); t1 = Math.min(t1, Math.max(q, r)); }
    return t0 < t1; };
  const E = [[lp, 0], [lp, -tp], [lp, -tp / 2], [(rs + lp) / 2, 0], [(rs + lp) / 2, -tp]], yt = ytip - yv, yh = hw - yv;
  // hit(W, th, rec): with rec (an array) every contact that is in is listed ('top' kk j: a tooth's top edge in a pallet; 'face' kk j:
  // a tooth's upright edge; 'pallet' kk: a pallet's edge in the teeth) instead of stopping at the first
  function hit(W, th, rec) {
    for (let kk = 0; kk < 2; kk++) { const pk = pal[kk], f = pk.a + th, d0 = -Math.cos(f), d1 = -Math.sin(f), n0 = -Math.sin(f) * pk.sg, n1 = Math.cos(f) * pk.sg, c0 = kk ? Math.PI : 0;
      for (let j = Math.ceil((c0 - 0.7 - W) / p), j1 = Math.floor((c0 + 0.7 - W) / p); j <= j1; j++) { const t = j * p + W - 1e-7, ct = Math.cos(t), st = Math.sin(t);
        const r0 = Math.max(ri, Math.min(pk.x0 / ct, pk.x1 / ct)), r1 = Math.min(ro, Math.max(pk.x0 / ct, pk.x1 / ct)); if (r0 >= r1) continue;
        const z0 = -r0 * st, z1 = -r1 * st;
        if (seg(yt * d0 + z0 * d1, yt * n0 + z0 * n1, yt * d0 + z1 * d1, yt * n0 + z1 * n1)) { if (!rec) return true; rec.push('top ' + kk + ' ' + j); }
        for (let i = 0; i < 2; i++) { const r = i ? ro : ri, x = r * ct, z = -r * st; if (x < pk.x0 || x > pk.x1) continue; if (seg(yh * d0 + z * d1, yh * n0 + z * n1, yt * d0 + z * d1, yt * n0 + z * n1)) { if (!rec) return true; rec.push('face ' + kk + ' ' + j); } } }
      for (let q = 0; q < 5; q++) { const u = E[q][0], v = E[q][1], Y = u * d0 + v * n0 + yv, Zc = u * d1 + v * n1; if (Y >= ytip) continue;
        for (let i = 0; i <= 6; i++) { const x = pk.x0 + (pk.x1 - pk.x0) * i / 6, r = Math.hypot(x, Zc); if (r < ri || r > ro) continue; if (Y < prof(Math.atan2(-Zc, x) - W)) { if (!rec) return true; rec.push('pallet ' + kk); } }
        for (let i = 0; i < 2; i++) { const rr = i ? ro : ri, xx = Math.sqrt(Math.max(0, rr * rr - Zc * Zc)) * (kk ? -1 : 1); if (xx < pk.x0 || xx > pk.x1) continue; if (Y < prof(Math.atan2(-Zc, xx) - W) - 1e-9) { if (!rec) return true; rec.push('pallet ' + kk); } } } }
    return rec ? rec.length > 0 : false;
  }
  const N = 360, eps = p / 150, thv = t => A * Math.sin(TAU * t);
  const bis = (lo, hi, t) => { for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (hit(m, t)) hi = m; else lo = m; } return lo - 1e-10; };
  let trouble = 0;
  const settle = (W, t) => {
    if (hit(W, t)) { let n = 1; while (n < 300 && hit(W - n * eps, t) && hit(W + n * eps, t)) n++; if (!hit(W - n * eps, t)) W = bis(W - n * eps, W - (n - 1) * eps, t); else { W += n * eps; trouble++; } }
    if (!hit(W + 1e-7, t)) { let lo = W, n = 0; while (!hit(lo + eps, t) && n++ < 600) lo += eps; if (n > 600) trouble++; W = bis(lo, lo + eps, t); }
    return W; };
  let W = 0.3 * p; const periods = [];
  const runP = n => { const tab = new Float64Array(n + 1); for (let i = 0; i <= n; i++) { if (!trouble) W = settle(W, thv(i / n)); tab[i] = W; } periods.push(tab); return tab; }; // jammed or run away: no use going on
  runP(N / 4); runP(N / 4);
  for (let rep = 0; rep < 3 && !trouble; rep++) { const tab = runP(N), pr = periods[periods.length - 2], q = (pr.length - 1) / (N / 4), ad = tab[N] - tab[0]; let e = 0;
    for (let j = 0; j <= N / 4; j++) e = Math.max(e, Math.abs(tab[j * 4] - pr[j * q] - ad)); if (pr.length === N + 1 && e < 1e-7) break; }
  if (trouble) runP(N);
  const tab = periods[periods.length - 1], prev = periods[periods.length - 2], adv = tab[N] - tab[0];
  let repErr = 0; { const q = (prev.length - 1) / N; for (let j = 0; j <= N; j += (q < 1 ? 4 : 1)) repErr = Math.max(repErr, Math.abs(tab[j] - prev[Math.round(j * q)] - adv)); }
  const held = new Uint8Array(N + 1); for (let i = 0; i <= N; i++) held[i] = hit(tab[i] + 1e-6, thv(i / N)) ? 1 : 0;
  const tabP = Float64Array.from(tab); { const ex = adv - p; let i0 = 1; while (i0 < N && Math.abs(tab[i0] - tab[i0 - 1]) < 1e-6) i0++; for (let i = i0; i <= N; i++) tabP[i] -= ex; }
  let rec = 0, hi = -1e9, drop = 0; for (let i = 0; i <= N; i++) { hi = Math.max(hi, tab[i]); rec = Math.max(rec, hi - tab[i]); if (i) drop = Math.max(drop, tab[i] - tab[i - 1]); }
  const out = { hit, bis, frame, pal, N, thv, tab, tabP, held, adv, repErr, trouble, rec, drop, p, ri, ro, ytip, yv };
  if (vergeRuns.size > 40) vergeRuns.clear(); vergeRuns.set(key, out); return out;
}
function vergeCore(k, scene, prm, cfg) {
  const T = k.THREE, Z = prm.z, sc = 15 / Z, R = cfg.R ?? 8, wall = 1.0, hw = cfg.hw ?? 2.5, H = (cfg.H ?? 1.8) * sc, h0 = vergeHeight(cfg.vh ?? vergeVh[234], prm) * sc, rs = 0.35 * sc, lp = prm.lp * sc, tp = 0.3 * sc, wp = 1.3;
  const A = prm.amp * Math.PI / 180, q0 = vergeRun({ Z, R, H, hw, h0, rs, tp, lp, a: prm.angle / 2 * Math.PI / 180, A, wall, wp });
  const { hit, bis, frame, pal, N, thv, tab, tabP, held, adv, repErr, trouble, rec, drop, p, ri, ro, ytip, yv } = q0;
  const poly = [[rs, 0], [lp, 0], [lp, -tp], [rs, -tp]], toUV = ([d, n], Y, Zc) => [Y * d[0] + Zc * d[1], Y * n[0] + Zc * n[1]];
  const o2 = (P, Q, S) => (Q[0] - P[0]) * (S[1] - P[1]) - (Q[1] - P[1]) * (S[0] - P[0]);
  // ---- the parts
  const Wg = new T.Group(); scene.add(Wg);
  const base = k.cyl(ro, 0.7, 'brass', 64); base.position.y = -0.35; Wg.add(base);
  const secs = []; for (let i = 0; i <= 14; i++) { const th = p * i / 14; secs.push([[ri, 0], [ro, 0], [ro, hw + H * i / 14], [ri, hw + H * i / 14]].map(([r, y]) => [r * Math.cos(th), y, -r * Math.sin(th)])); }
  const tg = k.loft(secs, [0, 1]), teeth = []; for (let j = 0; j < Z; j++) { const t = k.M(tg, 'brass'); t.rotation.y = j * p; Wg.add(t); teeth.push(t); }
  const hub = k.cyl(1.4, 1.2, 'brass', 24); hub.position.y = 0.4; Wg.add(hub);
  const sL = cfg.shaftLen ?? 14, sh = k.shaft(sL, 0.7); sh.position.y = -sL / 2; Wg.add(sh);
  const V = new T.Group(); V.position.y = yv; scene.add(V);
  const [sx0, sx1] = cfg.staff || [-R - 4, R + 6], staff = k.shaft(sx1 - sx0, rs); staff.rotation.z = Math.PI / 2; staff.position.x = (sx0 + sx1) / 2; V.add(staff);
  const pallets = pal.map((pk, kk) => { const [d, n] = frame(kk, 0); const pts = poly.map(([u, v]) => { const Y = u * d[0] + v * n[0], Zc = u * d[1] + v * n[1]; return [-Zc, Y]; });
    if (o2(pts[0], pts[1], pts[2]) < 0) pts.reverse();
    const m = k.M(k.prism(pts, [], pk.x1 - pk.x0), 'steel'); m.rotation.y = Math.PI / 2; m.position.x = (pk.x0 + pk.x1) / 2; V.add(m); return m; });
  const wheelAt = ang => { const t = ang / TAU, kk = Math.floor(t), f = (t - kk) * N, i = Math.min(N - 1, Math.floor(f)), v = f - i;
    return { W: kk * p + tabP[i] * (1 - v) + tabP[i + 1] * v, held: held[i] && held[i + 1] && Math.abs(tab[i + 1] - tab[i]) < 0.02 * p }; };
  const cAt = [0, 0, 0], cDir = [0, 0, 1]; let state = { held: false, tip: false };
  const up = ang => { const th = thv(ang / TAU), q = wheelAt(ang); let Wn = q.W;
    if (q.held) { if (hit(Wn, th)) { const lo = Wn - 0.01 * p; if (!hit(lo, th)) Wn = bis(lo, Wn, th); } else if (hit(Wn + 0.01 * p, th)) Wn = bis(Wn, Wn + 0.01 * p, th); }
    Wg.rotation.y = Wn; V.rotation.x = th;
    state = { held: q.held, tip: false, moving: Math.abs(Math.cos(ang)) > 0.05 };
    // (a tooth's top edge is a radial segment: it bears on the face at one end, the nearer; when it passes square under the verge both
    // ends are within a hair of the face, and the one that bears is the one with the smaller gap)
    let best = 2e-4, near = 0;
    if (q.held) for (let kk = 0; kk < 2; kk++) { const pk = pal[kk], F = frame(kk, th), c0 = kk ? Math.PI : 0, j0 = Math.ceil((c0 - 0.7 - Wn) / p), j1 = Math.floor((c0 + 0.7 - Wn) / p);
      for (let j = j0; j <= j1; j++) { const t = j * p + Wn - 1e-7, ct = Math.cos(t), st = Math.sin(t), rr = [Math.max(ri, Math.min(pk.x0 / ct, pk.x1 / ct)), Math.min(ro, Math.max(pk.x0 / ct, pk.x1 / ct))];
        if (rr[0] >= rr[1]) continue;
        for (const r of rr) { const [u, v] = toUV(F, ytip - yv, -r * st); if (u > rs && u < lp && Math.abs(v) < 5e-5) near++; if (u > rs && u < lp && Math.abs(v) < best) { best = Math.abs(v); cAt[0] = r * ct; cAt[1] = ytip; cAt[2] = -r * st; cDir[0] = 0; cDir[1] = F[1][0]; cDir[2] = F[1][1]; state.tip = 'top ' + kk + ' ' + j; } } } } // (that tooth's top edge or its upright edges, which meet it at the tip)
    if (near > 1) state.tip = false; // two ends bearing at once: the instant the bearing passes from one end to the other (no single velocity)
    // and the tip must be what holds the wheel: a hair further on, that tooth's top edge and nothing else would be in a pallet (when a
    // pallet's edge also bears on another tooth, the wheel follows whichever binds and the tip may be just parting from its face)
    if (state.tip) { const rec = [], me = state.tip.slice(4); hit(Wn + 2e-4, th, rec); if (!rec.length || rec.some(c => !c.endsWith(' ' + me) || c.startsWith('pallet'))) state.tip = false; }
  };
  const checks = [
    { kind: 'fn', label: 'contact run: the wheel goes on exactly one tooth per swing of the verge, the same every swing', fn: () => Math.abs(adv / p - 1) + repErr / p + trouble },
    { kind: 'fn', label: 'the pallets hold the wheel: a hair further on and a tooth would be in a pallet (except in the drop)', fn: () => hit(Wg.rotation.y + 2e-4, V.rotation.x) ? 0 : 1, when: () => state.held },
    { kind: 'vel', label: 'tooth tip and pallet face move together across the face (they slide along it)', a: Wg, b: V, at: cAt, dir: cDir, when: () => state.tip && state.moving },
    { kind: 'apart', label: 'no tooth inside a pallet', a: pallets, b: teeth },
    { kind: 'apart', label: 'the verge clears the teeth', a: [staff], b: teeth },
    { kind: 'axis', label: "verge square across the wheel's axis", a: { obj: V, d: [1, 0, 0] }, b: { obj: Wg, d: [0, 1, 0] }, dist: 0, angle: Math.PI / 2 },
  ];
  const invalid = (Math.abs(adv / p - 1) > 1e-4 || trouble) ? 'With these proportions the pallets don’t let the wheel through one tooth per swing: it jams or runs away. Try another length of the pallets, angle between them or swing.' : null;
  const mid = pallets.map(m => { m.geometry.computeBoundingBox(); return m.geometry.boundingBox.getCenter(new T.Vector3()).toArray(); }); // for the letters
  return { up, checks, mid, invalid, Wg, V, teeth, pallets, staff, hub, base, p, A, yv, R, ro, ytip, rec: rec / p, drop: drop / p, thv, Z };
}
const vergeParams = (z, angle, amp, lp, lmin, lmax) => [
  { key: 'z', label: 'Teeth on the crown wheel (odd)', min: 9, max: 21, step: 2, value: z, unit: '' },
  { key: 'angle', label: 'Angle between the pallets', min: 90, max: 120, step: 1, value: angle, unit: '°' },
  { key: 'amp', label: 'Swing of the verge (each way)', min: 25, max: 60, step: 1, value: amp, unit: '°' },
  { key: 'lp', label: 'Length of the pallets (for 15 teeth; they go with the teeth)', min: lmin, max: lmax, step: 0.1, value: lp, unit: '' },
];
const vergeOdd = p => p.z % 2 ? null : 'A crown wheel for a verge needs an odd number of teeth, so that a tooth on one side faces a space on the other.';
/* 299: an old clock escapement, as Brown draws it: looking along the verge, the pallets standing out from it like two arms and the
   crown wheel's rim edge-on below, the teeth of its near side and of its far side (which move opposite ways) both in view. The
   crown wheel and verge of No. 234 with Brown's proportions for this figure: pallets about 120° apart (they measure 115-125° in his
   figure), long teeth. The view opens along the verge. */
S3[299] = (k, scene, prm) => {
  const c = vergeCore(k, scene, prm, { R: 6, H: 2.4, hw: 1.2, vh: vergeVh[299], staff: [-9, 9], shaftLen: 4 }), up = c.up;
  up.checks = c.checks;
  up.steps = 720; if (c.invalid) up.invalid = c.invalid;
  up.reads = [['Wheel per swing of the verge', () => 'one tooth (1/' + c.Z + ' turn), half at each pallet'], ['Recoil, drop', () => c.rec.toFixed(2) + ' tooth, ' + c.drop.toFixed(2) + ' tooth']];
  up.cam = [Math.PI / 2 - 0.1, 1.22];
  return up;
};
S3[299].params = vergeParams(15, 120, 40, 1.8, 1.2, 1.9);
S3[299].feasible = vergeOdd;
/* 298: an old watch escapement. Brown draws the balance C on an upright staff that does not carry the pallets: a pinion on the staff
   is turned by a toothed sector on a horizontal verge, whose two pallets work in the saw teeth of the escape (crown) wheel. Here the
   crown wheel lies flat, as the balance does (axes parallel, as in a watch), and the verge crosses it along a diameter as in No. 234;
   the sector and pinion are a pair of bevels on axes at right angles, the pinion's axis passing through the verge's line beyond its
   end. The balance swings zs/zp times as far as the verge. */
S3[298] = (k, scene, prm) => {
  const T = k.THREE, R = 8, zs = 24, zp = prm.zp, ms = 0.5, Rs = ms * zs / 2, rp = ms * zp / 2, gs = Math.atan2(zs, zp), gp = Math.PI / 2 - gs, q = zs / zp;
  const xa = R + 2.2 + rp, aps = Rs / Math.tan(gs), app = rp / Math.tan(gp), fw = 1.5; // the balance staff's line x = xa; cone apexes on the sector and pinion
  const c = vergeCore(k, scene, prm, { R, staff: [-R - 4, xa - aps - 0.3] }), up0 = c.up, V = c.V, yv = c.yv;
  // the sector: bevel teeth round the top of a cone about the verge (local +Y toward the apex), on a fan and a boss
  const Sg = new T.Group(); Sg.rotation.z = -Math.PI / 2; Sg.position.x = xa - aps; V.add(Sg); Sg.userData.apex = [0, aps, 0];
  // bevel teeth (axis +Y, back face at y = 0, apex at r/tan(cone)), tooth centres at the angles given (atan2(z, x)); a little thinner
  // than half the pitch at the pitch circle, for backlash: the straight-flanked outline of a few-toothed pinion needs it
  const bevelTeeth = (z, r, cone, fill, angles) => { const m = 2 * r / z, h = fw * Math.cos(cone), kk = 1 - h * Math.tan(cone) / r, tp1 = toothPts(z, m, 0.2);
    return angles.map(al => { const ca = Math.cos(al), sa = Math.sin(al), pts = tp1.map(([x, y]) => [x * ca - y * sa, x * sa + y * ca]);
      return k.M(k.loft([pts.map(([x, zz]) => [x, 0, zz]), pts.map(([x, zz]) => [x * kk, h, zz * kk])], [0, 2]), fill); }); };
  const ps = TAU / zs, nT = Math.ceil(c.A / ps) + 2, sTeeth = bevelTeeth(zs, Rs, gs, 'brass', Array.from({ length: 2 * nT + 1 }, (_, i) => Math.PI + (i - nT) * ps));
  for (const m of sTeeth) Sg.add(m);
  const rfS = Rs - 1.25 * ms, span = (nT + 0.45) * ps, fan = k.sector(0.6, rfS + 0.02, Math.PI - span, Math.PI + span, 0.5, 'brass'); fan.position.y = -0.5; Sg.add(fan);
  const boss = k.cyl(0.8, 0.7, 'brass', 24); boss.position.y = -0.55; Sg.add(boss);
  // the pinion and the balance on the upright staff: apex below, on the verge's line
  const Pg = new T.Group(); Pg.position.set(xa, yv, 0); scene.add(Pg);
  const pin = new T.Group(), pTeeth = bevelTeeth(zp, rp, gp, 'steel', Array.from({ length: zp }, (_, i) => i * TAU / zp)); for (const m of pTeeth) pin.add(m);
  const pweb = k.cyl(rp - 1.25 * ms + 0.02, 0.5, 'steel', 32); pweb.position.y = -0.25; pin.add(pweb); const phub = k.cyl(0.6, 1.4, 'steel', 20); phub.position.y = -1.1; pin.add(phub);
  const PinG = new T.Group(); PinG.add(pin); PinG.rotation.x = Math.PI; PinG.position.y = app; Pg.add(PinG);
  const Bg = new T.Group(); Pg.add(Bg);                                    // turns with the pinion about +y
  const yb = app + 3.6, Rb = 10;
  const bstaff = k.shaft(yb + 1.2 + 5, 0.3); bstaff.position.y = (yb + 1.2 - 5) / 2; Bg.add(bstaff);
  const rim = k.M(new T.LatheGeometry([[Rb - 0.8, -0.3], [Rb, -0.3], [Rb, 0.3], [Rb - 0.8, 0.3], [Rb - 0.8, -0.3]].map(([x, y]) => new T.Vector2(x, y)), 96), 'brass'); rim.position.y = yb; Bg.add(rim);
  const bhub = k.cyl(1.0, 0.9, 'brass', 24); bhub.position.y = yb; Bg.add(bhub);
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3, arm = k.box(Rb - 0.9, 0.4, 0.6, 'brass'); arm.position.set(Math.cos(a) * (Rb - 0.1) / 2, yb, -Math.sin(a) * (Rb - 0.1) / 2); arm.rotation.y = a; Bg.add(arm); }
  // the pinion turns q times the verge, about +y (the sector's top moves +z as the verge turns +x); a space of the pinion faces the
  // sector's middle tooth at rest
  const up = ang => { up0(ang); const be = V.rotation.x * q; Bg.rotation.y = be; pin.rotation.y = -be + Math.PI / zp; };
  const pitch = [xa - rp, yv + Rs, 0];
  up.checks = [...c.checks,
    { kind: 'dist', label: 'sector and pinion cones share one apex', p: { obj: Sg, p: [0, aps, 0] }, to: { obj: PinG, p: [0, app, 0] }, value: 0 },
    { kind: 'axis', label: "pinion's axis square to the verge and through its line", a: { obj: V, d: [1, 0, 0] }, b: { obj: Pg, d: [0, 1, 0] }, dist: 0, angle: Math.PI / 2 },
    { kind: 'vel', label: 'sector and pinion pitch cones roll together', a: V, b: pin, at: pitch },
    { kind: 'rate', label: `balance turns ${q.toFixed(2)} times as far as the verge`, a: { obj: V, d: [1, 0, 0] }, b: { obj: Bg, d: [0, 1, 0] }, k: q },
    { kind: 'apart', label: 'sector and pinion teeth interleave without overlap', a: sTeeth, b: [pin] },
    { kind: 'apart', label: "the pinion's web and boss clear the sector", a: [pweb, phub], b: [...sTeeth, fan] },
    { kind: 'reach', label: 'sector and pinion teeth engage', a: [pin], b: sTeeth, dir: [-1, 0, 0], min: 1.2 * ms },
    { kind: 'apart', label: 'sector, pinion and balance clear of the crown wheel', a: [...sTeeth, fan, boss, pin, rim, ...Bg.children], b: [...c.teeth, c.base, c.hub] },
    { kind: 'apart', label: 'balance staff clear of the verge and the sector', a: [bstaff], b: [c.staff, ...sTeeth, fan, boss, ...c.pallets] },
    { kind: 'apart', label: 'balance clear of the verge and the sector', a: [rim, bhub, ...Bg.children.filter(o => o.geometry && o.geometry.type === 'BoxGeometry')], b: [c.staff, ...sTeeth, fan, boss] },
  ];
  up.steps = 720; if (c.invalid) up.invalid = c.invalid;
  up.reads = [['Wheel per swing of the verge', () => 'one tooth (1/' + c.Z + ' turn), half at each pallet'], ['Recoil, drop', () => c.rec.toFixed(2) + ' tooth, ' + c.drop.toFixed(2) + ' tooth'],
    ['Balance swings', () => '±' + (prm.amp * q).toFixed(0) + '° (' + zs + '/' + zp + ' × the verge)']];
  up.labels = [['C', Bg, [Rb * 0.5 * Math.cos(Math.PI / 3), yb, -Rb * 0.5 * Math.sin(Math.PI / 3)]]];
  up.cam = [0.3, 1.15];
  return up;
};
S3[298].params = [...vergeParams(15, 100, 40, 1.8, 1.3, 2.2), { key: 'zp', label: 'Teeth on the balance pinion (sector: 24 to the circle)', min: 6, max: 12, step: 1, value: 8, unit: '' }];
S3[298].feasible = vergeOdd;
/* 300 and 301: the two-wheel escapement. Two equal escape wheels, fast on one arbor, their teeth half a tooth apart; below them the
   pallet arbor lies across the wheels' plane (horizontal in Brown's front view 300), and on it one pallet: a thin half-round plate
   (the D Brown shows end-on in the side view 301) square to its arbor, so that it turns in its own plane. Its straight edge runs
   through the arbor, between the two wheels' planes and wider than both: turned one way its half covers the place where one wheel's
   teeth cross its plane, turned the other way the other wheel's. The pallet stands a little to the side of the wheels' centre, where
   their teeth move slantwise downward, so a tooth let in rides over the straight edge and presses it down: the impulse (the tooth's tip
   is a ramp, Brown's hooked head). The next tooth, of the other wheel, then stops against the flat side of the plate: a dead rest,
   since a push along the arbor cannot turn it. Coordinates: pallet arbor along x through the origin; wheels' arbor along z at
   (0, Yc); wheels at z = ±d; the plate at x = a. The pallet's swing is prescribed; the wheels go as far as no tooth is in the plate
   (tabulated over one swing, run until it repeats, made exactly periodic), as in No. 234. */
S3[300] = (k, scene, prm) => {
  const T = k.THREE, Z = prm.z, A = prm.amp * Math.PI / 180, d = prm.gap / 2, tw = 0.6, t = 0.7, a = -1.1, rho = Math.max(5.4, prm.gap / 2 + 1.6), Yc = 10, c1 = 0.5, zo = d + tw / 2;
  // the rims stand clear of the plate at the end of its swing: the further it swings, or the further out the wheels, the longer the teeth
  const rr = Math.min(7.8, Math.hypot(a - t / 2, Yc - 0.25 - zo * Math.tan(A)));
  const p = TAU / Z, xL = a - t / 2, rIn = rr - 0.3;
  // the tooth's head (its ramp wr, root wb) takes about 4/5 of the half pitch at the tips, so the drop stays small for any number of teeth
  const wr = Math.max(0.8, Math.min(2.0, 0.8 * (Yc + 0.7) * Math.PI / Z - t)), wb = wr + 1.0;
  // the impulse ends when a tooth's tip, at its lowest by the plate's near edge, leaves the straight edge; the tips reach just far enough
  // below the pallet arbor (c2) for that to come 2.5° before the end of the swing, and no further than 0.7
  const c2 = Math.min(0.7, Math.sqrt((a + t / 2) ** 2 + (Yc + (d - tw / 2) * Math.tan(A - 0.0436)) ** 2 - (a - t / 2 - wr) ** 2) - Yc);
  // one tooth, drawn where it locks (wheel 1 at W = 0): its leading face upright on the plate's side face, its tip a ramp falling back
  const rimY = x => Yc - Math.sqrt(rIn * rIn - x * x);
  const lock = [[xL, rimY(xL)], [xL, c1], [xL - wr, -c2], [xL - wb, rimY(xL - wb)]];   // world, relative to the pallet arbor
  const local = lock.map(([x, y]) => [x, y - Yc]);                                      // in the wheel (W = 0), about its centre
  const rot = (P, w) => { const c = Math.cos(w), s = Math.sin(w); return P.map(([x, y]) => [x * c - y * s, x * s + y * c]); };
  const offs = [0, -p / 2];                                                             // wheel 2's teeth lock half a tooth later
  const zs = [d, -d];
  // the lowest point of a tooth (wheel at W, offset o, tooth j) between x = a - t/2 and a + t/2 (world), or Infinity
  const xa0 = a - t / 2, xa1 = a + t / 2;
  const lowIn = Pw => { let lo = Infinity; const n = Pw.length;
    for (let i = 0; i < n; i++) { const [x, y] = Pw[i], [x2, y2] = Pw[(i + 1) % n]; if (x >= xa0 && x <= xa1) lo = Math.min(lo, y);
      for (const X of [xa0, xa1]) if ((x - X) * (x2 - X) < 0) lo = Math.min(lo, y + (y2 - y) * (X - x) / (x2 - x)); }
    return lo; };
  const toothW = (W, o, j) => rot(local, W + o + j * p).map(([x, y]) => [x, y + Yc]);
  const low = (kk, W) => { let lo = Infinity; const j0 = Math.round(-(W + offs[kk]) / p); for (let j = j0 - 1; j <= j0 + 1; j++) lo = Math.min(lo, lowIn(toothW(W, offs[kk], j))); return lo; };
  // the plate covers y <= z·tan(ph) (within rho); over a wheel's thickness the highest it reaches
  const top = (kk, ph) => { const tn = Math.tan(ph), z0 = zs[kk] - tw / 2, z1 = zs[kk] + tw / 2; return Math.max(z0 * tn, z1 * tn); };
  const hit = (W, ph) => low(0, W) < top(0, ph) || low(1, W) < top(1, ph);
  // ---- the run (one full swing of the pallet per unit of phase)
  const N = 360, eps = p / 300, phv = u => A * Math.sin(TAU * u);
  const bis = (lo, hi, u) => { for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (hit(m, u)) hi = m; else lo = m; } return lo - 1e-10; };
  let trouble = 0;
  const settle = (W, ph) => {
    if (hit(W, ph)) { let n = 1; while (n < 300 && hit(W - n * eps, ph) && hit(W + n * eps, ph)) n++; if (!hit(W - n * eps, ph)) W = bis(W - n * eps, W - (n - 1) * eps, ph); else { W += n * eps; trouble++; } }
    if (!hit(W + 1e-7, ph)) { let lo = W, n = 0; while (!hit(lo + eps, ph) && n++ < 900) lo += eps; if (n > 900) trouble++; W = bis(lo, lo + eps, ph); }
    return W; };
  let W = -0.05 * p; const periods = [];
  const runP = n => { const tab = new Float64Array(n + 1); trouble = 0; for (let i = 0; i <= n; i++) { W = settle(W, phv(i / n)); tab[i] = W; } periods.push(tab); return tab; }; // trouble: in the last run only
  runP(N / 4); runP(N / 4);
  for (let rep = 0; rep < 3; rep++) { const tab = runP(N), pr = periods[periods.length - 2], q = (pr.length - 1) / (N / 4), ad = tab[N] - tab[0]; let e = 0;
    for (let j = 0; j <= N / 4; j++) e = Math.max(e, Math.abs(tab[j * 4] - pr[j * q] - ad)); if (pr.length === N + 1 && e < 1e-7) break; }
  const tab = periods[periods.length - 1], prev = periods[periods.length - 2], adv = tab[N] - tab[0];
  let repErr = 0; { const q = (prev.length - 1) / N; for (let j = 0; j <= N; j += (q < 1 ? 4 : 1)) repErr = Math.max(repErr, Math.abs(tab[j] - prev[Math.round(j * q)] - adv)); }
  const held = new Uint8Array(N + 1); for (let i = 0; i <= N; i++) held[i] = hit(tab[i] + 1e-6, phv(i / N)) ? 1 : 0;
  const tabP = Float64Array.from(tab); { const ex = adv - p; let i0 = 1; while (i0 < N && Math.abs(tab[i0] - tab[i0 - 1]) < 1e-6) i0++; for (let i = i0; i <= N; i++) tabP[i] -= ex; }
  let rec = 0, hi = -1e9, drop = 0, beats = 0; for (let i = 0; i <= N; i++) { hi = Math.max(hi, tab[i]); rec = Math.max(rec, hi - tab[i]); if (i) { const dw = tab[i] - tab[i - 1]; drop = Math.max(drop, dw); } }
  // ---- the parts: two wheels (rim, arms, teeth) on one arbor
  const Wg = new T.Group(); Wg.position.set(0, Yc, 0); scene.add(Wg);
  const teeth = [[], []], wheels = [];
  const tpoly = (() => { const P = local.slice(); let s = 0; for (let i = 0; i < P.length; i++) { const [x, y] = P[i], [x2, y2] = P[(i + 1) % P.length]; s += x * y2 - x2 * y; } return s < 0 ? P.reverse() : P; })();
  const tg = k.prism(tpoly, [], tw);
  for (let kk = 0; kk < 2; kk++) { const G = new T.Group(); G.position.z = zs[kk]; G.rotation.z = offs[kk]; Wg.add(G); wheels.push(G);
    const ring = k.M(k.prism(k.circle(rr, 96).reverse(), [k.circle(rr - 1.0, 96)], tw), 'brass'); G.add(ring);
    for (let j = 0; j < Z; j++) { const m = k.M(tg, 'brass'); m.rotation.z = j * p; G.add(m); teeth[kk].push(m); }
    for (let i = 0; i < 3; i++) { const al = i * TAU / 3 + 0.3, arm = k.box(rr - 1.4, 0.8, tw, 'brass'); arm.position.set(Math.cos(al) * (rr - 0.6) / 2, Math.sin(al) * (rr - 0.6) / 2, 0); arm.rotation.z = al; G.add(arm); }
    const hb = k.cyl(1.3, tw + 0.8, 'brass', 24); hb.rotation.x = Math.PI / 2; G.add(hb); }
  const arbor = k.shaft(2 * d + 9, 0.55); arbor.rotation.x = Math.PI / 2; Wg.add(arbor);
  // the pallet: a half-round plate on its arbor (the plate turned -ph about x covers y <= z tan ph)
  const Pg = new T.Group(); scene.add(Pg);
  const half = Array.from({ length: 41 }, (_, i) => { const s = Math.PI + Math.PI * i / 40; return [-rho * Math.cos(s), rho * Math.sin(s)]; });
  const dg = k.prism(half.reverse(), [], t); dg.rotateY(Math.PI / 2); const plate = k.M(dg, 'steel'); plate.position.x = a; Pg.add(plate);
  const parb = k.shaft(26, 0.32); parb.rotation.z = Math.PI / 2; parb.position.x = 2; Pg.add(parb);
  const coll = k.cyl(0.7, 1.2, 'steel', 20); coll.rotation.z = Math.PI / 2; coll.position.x = a + t / 2 + 0.6; Pg.add(coll);
  // ---- pose
  const wheelAt = ang => { const u = ang / TAU, kk = Math.floor(u), f = (u - kk) * N, i = Math.min(N - 1, Math.floor(f)), v = f - i;
    return { W: kk * p + tabP[i] * (1 - v) + tabP[i + 1] * v, held: held[i] && held[i + 1] && Math.abs(tab[i + 1] - tab[i]) < 0.02 * p }; };
  const cAt = [0, 0, 0], cDir = [0, 1, 0]; let state = {};
  const up = ang => { const ph = phv(ang / TAU), q = wheelAt(ang); let Wn = q.W;
    if (q.held) { if (hit(Wn, ph)) { const lo = Wn - 0.01 * p; if (!hit(lo, ph)) Wn = bis(lo, Wn, ph); } else if (hit(Wn + 0.01 * p, ph)) Wn = bis(Wn, Wn + 0.01 * p, ph); }
    Wg.rotation.z = Wn; Pg.rotation.x = -ph;
    // the impulse: a tooth's ramp (an edge on the wheel's face) pressing on the plate's corner (its side face meets its straight edge),
    // or the tooth's trailing tip on the straight edge; the contact point and the common normal there
    state = { held: q.held, tip: false, moving: Math.abs(Math.cos(ang)) > 0.05, ph, W: Wn };
    if (q.held) for (let kk = 0; kk < 2 && !state.tip; kk++) { const j0 = Math.round(-(Wn + offs[kk]) / p), tn = Math.tan(ph), z = zs[kk] + (tn >= 0 ? 1 : -1) * tw / 2, Y = z * tn;
      for (let j = j0 - 1; j <= j0 + 1 && !state.tip; j++) { const P = toothW(Wn, offs[kk], j), [x1, y1] = P[1], [x2, y2] = P[2];
        if (x2 > xa0 + 0.02 && x2 < xa1 - 0.02 && Math.abs(y2 - Y) < 1e-5) { cAt.splice(0, 3, x2, y2, z); cDir.splice(0, 3, 0, Math.cos(ph), -Math.sin(ph)); state.tip = 'tip'; }
        else if ((x1 - xa0) * (x2 - xa0) < 0) { const yr = y1 + (y2 - y1) * (xa0 - x1) / (x2 - x1); if (Math.abs(yr - Y) > 1e-5) continue;
          const rx = x2 - x1, ry = y2 - y1, n = [ry * Math.cos(ph), -rx * Math.cos(ph), rx * Math.sin(ph)], l = Math.hypot(...n);
          cAt.splice(0, 3, xa0, yr, z); cDir.splice(0, 3, ...n.map(v => v / l)); state.tip = 'ramp'; } } }
  };
  up.checks = [
    { kind: 'fn', label: 'contact run: the wheels go on exactly one tooth per swing of the pallet (half a tooth at each beat), the same every swing', fn: () => Math.abs(adv / p - 1) + repErr / p + trouble },
    { kind: 'fn', label: 'the pallet holds the wheels: a hair further on and a tooth would be in it (except in the drop)', fn: () => hit(Wg.rotation.z + 2e-4, -Pg.rotation.x) ? 0 : 1, when: () => state.held },
    { kind: 'fn', label: 'no recoil: the wheels never turn back', fn: () => rec / p },
    { kind: 'vel', label: "impulse: the tooth's ramp and the pallet's corner move together across their common normal", a: Wg, b: Pg, at: cAt, dir: cDir, when: () => state.tip === 'ramp' && state.moving },
    { kind: 'apart', label: 'no tooth inside the pallet', a: [plate], b: [...teeth[0], ...teeth[1]] },
    { kind: 'apart', label: "the pallet clears the wheels' rims, arms and arbor", a: [plate, parb, coll], b: [...wheels.flatMap(G => G.children.filter(c => !teeth[0].includes(c) && !teeth[1].includes(c))), arbor] },
    { kind: 'apart', label: 'the teeth clear the pallet arbor', a: [parb, coll], b: [...teeth[0], ...teeth[1]] },
    { kind: 'axis', label: "pallet arbor square to the wheels' arbor, in the wheels' plane", a: { obj: Pg, d: [1, 0, 0] }, b: { obj: Wg, d: [0, 0, 1] }, dist: Yc, angle: Math.PI / 2 },
  ];
  up.steps = 720;
  if (Math.abs(adv / p - 1) > 1e-4 || trouble) up.invalid = 'With these proportions the pallet doesn’t let the wheels through one tooth per swing: they jam or run away. Swing the pallet further, or set the wheels further apart (a shorter impulse).';
  // where, in the swing, a tooth is let in and where the impulse ends (the drop), from the run: the first beat with the pallet going down
  let ph1 = 0, ph2 = 0; for (let i = 1; i <= N; i++) { const dw = tab[i] - tab[i - 1], dw0 = i > 1 ? tab[i - 1] - tab[i - 2] : 0, ph = Math.abs(phv((i - 1) / N)) * 180 / Math.PI;
    if (phv(i / N) > phv((i - 1) / N)) continue; if (dw > 1e-9 && dw0 <= 1e-12 && !ph1) ph1 = ph; if (ph1 && dw > 0.02 * p) { ph2 = ph; break; } }
  up.reads = [['Wheels per swing of the pallet', () => 'one tooth (1/' + Z + ' turn), half at each beat'], ['Recoil, drop', () => (rec / p).toFixed(2) + ' tooth, ' + (drop / p).toFixed(2) + ' tooth'],
    ['Let in, impulse ends', () => `${ph1.toFixed(1)}° before, ${ph2.toFixed(1)}° past mid-swing`]];
  up.cam = [0.3, 1.3];
  return up;
};
S3[300].params = [
  { key: 'z', label: 'Teeth on each wheel', min: 8, max: 16, step: 1, value: 12, unit: '' },
  { key: 'amp', label: 'Swing of the pallet (each way)', min: 18, max: 36, step: 1, value: 30, unit: '°' },
  { key: 'gap', label: 'Distance between the wheels', min: 5, max: 8, step: 0.2, value: 6.4, unit: '' },
];
// 301: Brown's side elevation of the same escapement: the same model, seen along the pallet arbor
S3[301] = (k, scene, prm) => { const up = S3[300](k, scene, prm); up.cam = [Math.PI / 2 - 0.12, 1.42]; return up; };
S3[301].params = S3[300].params;
/* 272: bevelled disk cam. Brown's figure: a thick disk on a horizontal shaft, its edge bevelled and its face waved (the face's outline
   is an S), and a rod held in two guides, inclined to the shaft, bearing on the rim. Built as: the disk's rim is a conical band (the
   bevel) cut square to the rod, and the band, with the face inside it, is set along the shaft by w(θ) = e·cos(nθ) round the disk (n
   waves to the turn); the far face and the boss are plain. The rod lies in a plane through the shaft, at angle beta to it, and rests on
   the bevel through a ball end (by its own weight: it slopes down to the disk). As a wave passes under it the bevel moves along the
   shaft and pushes the rod along its guides by about e·cos(beta) either way; the contact is found exactly (the ball's nearest point
   on the waved bevel), so the slant of the wave across the rod is in it. */
S3[272] = (k, scene, prm) => {
  const T = k.THREE, e = prm.e, n = prm.n, be = prm.beta * Math.PI / 180, sb = Math.sin(be), cb = Math.cos(be);
  const Lb = 3.2, ra = 6.4, xl = -2.6, rB = 0.75, xd = 3.2, rd = 5.4, rb = 0.6;               // bevel length, its inner radius, the faces, the bore
  const Rr = ra + Lb * cb, xr = xl + Lb * sb;                                                 // the ridge (largest radius) at w = 0
  const w = th => e * Math.cos(n * th);
  // the profile in the half-plane at disk angle th: (x, r) round a closed loop (left face, bevel, ridge, right chamfer, right face, bore)
  const prof = th => { const s = w(th); return [[xl, rB], [xl, 3.2], [xl + s, ra - 0.9], [xl + s, ra], [xl + s + Lb * sb * 0.5, ra + Lb * cb * 0.5], [xr + s, Rr], [xr + s + 0.4, Rr], [xd, rd], [xd, rB]]; }; // the waved band from r = 3.2 out, the middle plain
  const NT = 240, P = prof(0).length, pos = [], idx = [];
  for (let i = 0; i < NT; i++) { const th = i / NT * TAU, c = Math.cos(th), s = Math.sin(th); for (const [x, r] of prof(th)) pos.push(x, r * c, r * s); }
  for (let i = 0; i < NT; i++) { const i2 = (i + 1) % NT; for (let j = 0; j < P; j++) { const j2 = (j + 1) % P, A = i * P + j, B = i * P + j2, C = i2 * P + j, D = i2 * P + j2; idx.push(A, C, B, B, C, D); } }
  const disk = k.M(k.geom(pos, idx), 'steel');
  const Dg = new T.Group(); Dg.add(disk); scene.add(Dg);
  const boss = k.cyl(1.7, 1.4, 'iron', 32); boss.rotation.z = Math.PI / 2; boss.position.x = xd + 0.7; Dg.add(boss);
  const sh = k.shaft(24, rB); sh.rotation.z = Math.PI / 2; sh.position.x = 1; Dg.add(sh);
  // the rod: its line in the plane z = 0 above the shaft, square to the bevel, through the bevel's middle when w = 0
  const d = [cb, -sb, 0], M0 = [xl + Lb / 2 * sb, ra + Lb / 2 * cb, 0];
  // distance from a point C (z = 0) to the waved bevel with the disk turned by ang: nearest generator over psi (its world angle)
  const genDist = (C, ang, psi) => { const s = w(psi - ang), Ax = xl + s, Ay = ra * Math.cos(psi), Az = ra * Math.sin(psi), Dx = sb, Dy = cb * Math.cos(psi), Dz = cb * Math.sin(psi);
    const vx = C[0] - Ax, vy = C[1] - Ay, vz = C[2] - Az, u = vx * Dx + vy * Dy + vz * Dz, sg = -cb * vx + sb * (vy * Math.cos(psi) + vz * Math.sin(psi)) < 0 ? -1 : 1; // outside the bevel (+) or in it (-)
    return { dist: sg * Math.sqrt(Math.max(0, vx * vx + vy * vy + vz * vz - u * u)), u }; };
  // (golden section on the unsigned distance over generators within 0.3 rad of the rod's plane: the contact is within a few hundredths)
  const nearest = (C, ang) => { let lo = -0.3, hi = 0.3; const g = (Math.sqrt(5) - 1) / 2, D = psi => Math.abs(genDist(C, ang, psi).dist); let x1 = hi - g * (hi - lo), x2 = lo + g * (hi - lo), f1 = D(x1), f2 = D(x2);
    for (let i = 0; i < 46; i++) { if (f1 < f2) { hi = x2; x2 = x1; f2 = f1; x1 = hi - g * (hi - lo); f1 = D(x1); } else { lo = x1; x1 = x2; f1 = f2; x2 = lo + g * (hi - lo); f2 = D(x2); } }
    const psi = (lo + hi) / 2; return { psi, ...genDist(C, ang, psi) }; };
  const at = s => [M0[0] + s * d[0], M0[1] + s * d[1], 0];
  // the rod's position s along its line (ball centre at M0 + s d) where the ball just touches the bevel
  const sOf = ang => { let lo = -rb - 2 * e - 0.5, hi = -rb + 2 * e + 0.5; for (let i = 0; i < 44; i++) { const m = (lo + hi) / 2; if (nearest(at(m), ang).dist > rb) lo = m; else hi = m; } return (lo + hi) / 2; };
  // pressure angle (between the push and the rod) and stroke, over a turn
  let sMin = 1e9, sMax = -1e9, pMax = 0, uMin = 1e9, uMax = -1e9;
  for (let i = 0; i < 180; i++) { const ang = i / 180 * TAU / n, s = sOf(ang), C = at(s), q = nearest(C, ang); sMin = Math.min(sMin, s); sMax = Math.max(sMax, s); uMin = Math.min(uMin, q.u); uMax = Math.max(uMax, q.u);
    // the normal: from the contact point to the ball's centre
    const sw = w(q.psi - ang), Px = xl + sw + q.u * sb, Pr = ra + q.u * cb, Pp = [Px, Pr * Math.cos(q.psi), Pr * Math.sin(q.psi)], nv = [C[0] - Pp[0], C[1] - Pp[1], C[2] - Pp[2]], nl = Math.hypot(...nv);
    pMax = Math.max(pMax, Math.acos(Math.min(1, -(nv[0] * d[0] + nv[1] * d[1]) / nl))); }
  const Rg = new T.Group(); scene.add(Rg);
  const Ls = 18, stem = k.shaft(Ls, 0.38), ball = k.ball(rb, 'steel'); stem.position.y = Ls / 2 + 0.2; Rg.add(stem, ball);
  Rg.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(-d[0], -d[1], 0)); // the rod's +y points back up its line
  // two guides along the line, clear of the disk at the rod's highest
  const guides = [6.5, 13].map(g => { const b = k.box(1.6, 2.2, 1.6, 'wood'); const pt = at(-g); b.position.set(pt[0], pt[1], 0); b.quaternion.copy(Rg.quaternion); scene.add(b); return b; });
  let cur = { s: 0 };
  const up = ang => { const s = sOf(ang); cur = { s, ang }; Dg.rotation.x = ang; const C = at(s); Rg.position.set(C[0], C[1], 0); };
  up.checks = [
    { kind: 'touch', label: "the rod's ball end rests on the bevel", a: [ball], b: [disk], dir: d },
    { kind: 'apart', label: 'the rod never enters the disk', a: [ball, stem], b: [disk, boss] },
    { kind: 'fn', label: 'the ball bears on the bevel, inside its edges', fn: () => { const q = nearest(at(cur.s), cur.ang); return (q.u < 0.25 || q.u > Lb - 0.25) ? 1 : 0; } },
    { kind: 'axis', label: 'the rod runs in its guides', a: { obj: Rg, d: [0, 1, 0] }, b: { obj: guides[0], d: [0, 1, 0] }, dist: 0, angle: 0 },
    ...guides.map((g, i) => ({ kind: 'inside', label: `the rod passes through guide ${i + 1}`, p: { obj: g, p: [0, 0, 0] }, b: [stem] })),
    { kind: 'apart', label: 'the guides clear the disk', a: guides, b: [disk, boss] },
    { kind: 'axis', label: "the rod's line meets the shaft's line at beta", a: { obj: Rg, d: [0, 1, 0] }, b: { obj: Dg, d: [1, 0, 0] }, dist: 0, angle: be },
  ];
  up.steps = 360;
  up.reads = [['Stroke of the rod', () => (sMax - sMin).toFixed(2) + `, ${n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times'} a turn`], ['Rod out now', ang => (sOf(ang) - sMin).toFixed(2)],
    ['Greatest pressure angle', () => (pMax * 180 / Math.PI).toFixed(1) + '°']];
  if (pMax > 30 * Math.PI / 180) up.invalid = `The waves would be too steep under the rod: it would be pushed at ${(pMax * 180 / Math.PI).toFixed(0)}° to its length (keep it under 30°). Fewer waves or a smaller throw.`;
  up.cam = [0.12, 1.22]; // nearly Brown's view: the waved edge in profile on the left, the plain chamfer and the boss on the right
  return up;
};
S3[272].params = [
  { key: 'e', label: 'Throw of the waved rim along the shaft (each way)', min: 0.3, max: 1.6, step: 0.1, value: 1.0, unit: '' },
  { key: 'n', label: 'Waves round the rim', min: 1, max: 4, step: 1, value: 2, unit: '' },
  { key: 'beta', label: 'Rod to the shaft', min: 20, max: 60, step: 1, value: 34, unit: '°' },
];
// the ball must stay on the bevel (it slides along it e·sin(beta) either way); the pressure angle is checked after building (update.invalid)
S3[272].feasible = p => p.e * Math.sin(p.beta * Math.PI / 180) > 1.6 - 0.45 ? 'The ball would run off the bevel: make the throw smaller or set the rod at a smaller angle to the shaft.' : null;

export const has3d = new Set(Object.keys(S3).map(Number));

/* ---------- dimensions (the Tune panel) ----------
   A 3D scene is S3[n] = (k, scene, params) => update. One set of dimensions serves both views:
   - a movement whose 2D scene has dimensions (SCENES[n].params: 26, 28, 29, 31, 95) uses those, with the same keys, defaults and
     meaning; the page shows the 2D panel in both views, and each change is tried in the 3D model too while it shows (app.js `extra`).
     S3[n].params repeats the 2D declaration (the checker, test/s3check.html, loads no 2D scenes); a mismatch is reported in the console.
   - a movement whose 3D view alone is parametric (42, 50, 51, 204, 219, 226, 234, 237, 272, 298 to 301) declares S3[n].params; the page gives it its own
     panel while the 3D view shows.
   S3[n].feasible(p) says in plain words why some dimensions can't work (it repeats the 2D scene's conditions and adds any the 3D
   model needs), and update.invalid may say so after building. */
const checkedDecl = new Set();
export const paramDecl = n => {
  const d2 = window.SCENES && window.SCENES[n] && window.SCENES[n].params, d3 = S3[n] && S3[n].params;
  if (d2 && d3 && !checkedDecl.has(n)) { checkedDecl.add(n);
    const same = (a, b) => ['key', 'value', 'min', 'max', 'step'].every(f => a[f] === b[f]);
    if (d2.length !== d3.length || d2.some(a => !d3.find(b => same(a, b)))) console.warn(`No. ${n}: the 3D view's dimensions (S3[${n}].params) differ from the 2D scene's; the 3D view follows the 2D ones.`); }
  return d2 || d3 || null;
};
const paramsFor = (n, given) => { const o = {}; for (const d of paramDecl(n) || []) { const v = given && given[d.key]; o[d.key] = typeof v === 'number' && isFinite(v) ? v : d.value; } return o; };
export const overrides = {}; // test hook: dimensions build() uses for scene n when none are given (test/s3tune.py)

/* Build scene n into a fresh THREE.Scene. update(ang) poses it; update.checks lists what must hold (see test/s3check.js). */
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
    update(ang + h); scene.updateMatrixWorld(true); const M1 = new Map(objs.map(o => [o, o.matrixWorld.clone()]));
    update(ang); scene.updateMatrixWorld(true);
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
  el.appendChild(renderer.domElement); renderer.domElement.className = 'gl'; const cv = renderer.domElement;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 0.1, 500);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x667788, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(20, 40, 30); scene.add(sun);
  const lights = new Set(scene.children);
  // a note under the model, for dimensions the 3D model can't take (set in the 2D view, where the 3D model isn't tried)
  const note = document.createElement('div'); note.className = 'n3'; note.hidden = true;
  note.style.cssText = 'position:absolute;left:8px;right:8px;bottom:6px;font:13px/1.35 var(--cond,sans-serif);color:var(--ink,#222);pointer-events:none';
  el.appendChild(note);
  const shown = p => { cv.dataset.params = JSON.stringify(p); }; // what the model was built to (read by tests)
  // dimensions other than Brown's are tried offscreen first; if the 3D model can't take them it shows Brown's and says why
  let update = null, p0 = paramsFor(n, opts.params);
  const decl = paramDecl(n), isDefault = !decl || decl.every(d => Math.abs(p0[d.key] - d.value) < 1e-9);
  if (!isDefault) { const t = trial(n, el, p0);
    if (t.ok) { for (const o of t.B.scene.children.slice()) scene.add(o); update = t.B.update; }
    else { note.textContent = `The 3D model can’t be built to these dimensions: ${t.error} It shows Brown’s proportions until you choose a setting that works.`; note.hidden = false; p0 = paramsFor(n, null); } }
  if (!update) update = S3[n](k, scene, p0);
  update(0); scene.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(scene); let ctr = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3()).length();
  let th = opts.th ?? (update.cam ? update.cam[0] : 0.75), ph = opts.ph ?? (update.cam ? update.cam[1] : 1.05), rad = size * 1.25, fit = 1; // update.cam: a scene's own first view; fit: further off when the readouts take room
  const place = () => { const r = rad * fit; camera.position.set(ctr.x + r * Math.sin(ph) * Math.sin(th), ctr.y + r * Math.cos(ph), ctr.z + r * Math.sin(ph) * Math.cos(th)); camera.lookAt(ctr); };
  const pts = new Map(); let pinch0 = 0;
  shown(p0);
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; const p = pts.get(e.pointerId);
    if (pts.size === 1) { th -= (e.clientX - p[0]) * 0.01; ph = Math.max(0.15, Math.min(Math.PI - 0.15, ph - (e.clientY - p[1]) * 0.01)); }
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch0) rad = Math.max(size * 0.4, Math.min(size * 4, rad * pinch0 / d)); pinch0 = d; } });
  const up = e => { pts.delete(e.pointerId); pinch0 = 0; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); rad = Math.max(size * 0.4, Math.min(size * 4, rad * (1 + e.deltaY * 0.001))); }, { passive: false });
  let ang = 0, last = performance.now(), raf = 0, fr = 0, cur = '';
  // live readouts a scene may declare: update.reads = [[label, ang => text], ...] (a ratio, a state)
  const rd = document.createElement('div'); rd.className = 'r3'; rd.setAttribute('aria-live', 'off');
  rd.style.cssText = 'position:absolute;left:8px;top:6px;font:14px/1.3 var(--cond,sans-serif);color:var(--ink,#222);right:56px;pointer-events:none;white-space:pre-wrap;font-variant-numeric:tabular-nums';
  el.appendChild(rd);
  // Brown's letters (update.labels), laid over the picture at a point of the part they name, with a halo so they read on any part and in
  // either theme; `off`: the picture is moved down, and drawn a little smaller, to clear the readouts
  const letters = document.createElement('div'); letters.className = 'l3'; letters.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none'; el.insertBefore(letters, note);
  let spans = [], off = 0; const lv = new THREE.Vector3();
  const setLetters = () => { letters.textContent = ''; spans = (update.labels || []).map(([t]) => { const e = document.createElement('span'); e.textContent = t;
    e.style.cssText = 'position:absolute;left:0;top:0;font:600 17px/1 var(--cond,sans-serif);color:var(--m-ink,#222);text-shadow:' + ['1px 0', '-1px 0', '0 1px', '0 -1px', '1px 1px', '-1px -1px', '1px -1px', '-1px 1px', '0 0'].map(p => `${p} 2px var(--m-paper,#fff)`).join(',');
    letters.appendChild(e); return e; }); };
  const placeLetters = (w, h) => spans.forEach((e, i) => { const [, o, p, d = [0, 0]] = update.labels[i]; lv.set(...p); if (o) o.localToWorld(lv); lv.project(camera);
    e.style.transform = `translate(${((lv.x + 1) / 2 * w + d[0]).toFixed(1)}px,${((1 - lv.y) / 2 * h + d[1]).toFixed(1)}px) translate(-50%,-50%)`; });
  setLetters();
  const reads = () => { const r = update.reads; rd.hidden = !r || !r.length; if (r) rd.textContent = r.map(([k, f]) => { let v = ''; try { v = f(ang); } catch (e) { v = ''; } return k + ': ' + v; }).join('\n'); off = r && r.length ? rd.offsetHeight : 0; };
  const loop = now => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const s = getState(); if (s.playing) { ang += dt * 1.2 * (update.rate || 1) * s.speed * s.dir; }
    const w = el.clientWidth, h = el.clientHeight; if (cv.width !== Math.round(w * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); cur = ''; }
    if (fr++ % 6 === 0) reads();
    if (cur !== (cur = w + ' ' + h + ' ' + off)) { if (off) camera.setViewOffset(w, h, 0, -off / 2, w, h); else camera.clearViewOffset(); fit = h / Math.max(h / 2, h - off * 0.8); }
    update(ang); place(); renderer.render(scene, camera); placeLetters(w, h); if (opts.onframe) opts.onframe(ang);
  };
  raf = requestAnimationFrame(loop);
  // new dimensions: tried offscreen first; if they work the parts are swapped in, keeping the camera and the angle
  function rebuild(params) {
    const tr = trial(n, el, params); if (!tr.ok) return tr.error;
    for (const o of scene.children.slice()) if (!lights.has(o)) { scene.remove(o); o.traverse(c => { if (c.geometry) c.geometry.dispose(); }); }
    for (const o of tr.B.scene.children.slice()) scene.add(o);
    update = tr.B.update; setLetters(); note.hidden = true; shown(paramsFor(n, params));
    // keep the view on the model when the dimensions change its size: same direction, same zoom relative to the model
    update(ang); scene.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(scene), s2 = b2.getSize(new THREE.Vector3()).length();
    if (s2 > 0 && isFinite(s2)) { rad *= s2 / size; size = s2; ctr = b2.getCenter(new THREE.Vector3()); }
    return null;
  }
  return { destroy() { cancelAnimationFrame(raf); renderer.dispose(); cv.remove(); rd.remove(); letters.remove(); note.remove(); }, rebuild, reset() { ang = 0; }, setAngle(a) { ang = a; } };
}
