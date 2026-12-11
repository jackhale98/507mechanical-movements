/* Numerical checker for the 3D views (app/js/view3d.js).
   Each scene's update(ang, t) carries update.checks: a list of declarations. This file steps `ang` over the scene's cycle
   (t = ang / 1.2, as in mount() at speed 1), reads world matrices from three.js and evaluates every declaration:

   vel     {a, b, at, dir?}         material points of parts a and b at world point `at` move alike (relative error);
                                    with dir only that component is compared (rolling direction)
   pattern {a, axis, lead, along, b, at}  a screw or scroll pattern cut on a (advancing `lead` per turn of a about `axis`,
                                    along the axis or radially) moves with b's material point at `at` (worm thread, disk spiral)
   rate    {a:{obj,d}, b:{obj,d}, k, when?}  b turns k times as fast as a about the given local axes
   axis    {a:{obj,o?,d}, b:{obj,o?,d}, dist?, angle?}  distance and angle between two axis lines
   dist    {p:{obj,p}, to:{obj,p,n?,line?}, value}  point-point, point-plane (n) or point-line (n, line:true) distance
   inside  {p:{obj,p}, b:[meshes]}  a point (a pin, a journal) lies inside one of b's solids (its bearing)
   apart   {a:[objs], b:[objs]}     no sample of a's surfaces (vertices, edge and face points) lies inside b's solids deeper
                                    than tol, and vice versa (raycast parity; or mesh.userData.sdf for analytic solids)
   touch   {a:[objs], b:[objs], dir}  signed gap from a to b along dir is ~0 (touches, neither floats nor sinks in)
   reach   {a, b, dir, min}         a's extreme along dir passes b's near extreme by at least min (teeth engage)
   fn      {fn}                     fn() stays ~0
   Any check may carry when() to limit the frames it applies to; a check whose when() never holds fails. */
import * as THREE from '../../js/three.module.min.js';
import { build, has3d } from '../../js/view3d.js';

const V = a => new THREE.Vector3(a[0], a[1], a[2]);
const TOL = { vel: 0.01, pattern: 0.01, rate: 0.01, axis: 1e-3, dist: 1e-3, inside: 0, apart: 0.03, touch: 0.05, fn: 1e-3, reach: 0 };

/* ---------- mesh data: triangles in a BVH, surface samples ---------- */
const cache = new Map();
function meshData(mesh) {
  if (cache.has(mesh)) return cache.get(mesh);
  const g = mesh.geometry, pos = g.attributes.position, idx = g.index;
  const nT = idx ? idx.count / 3 : pos.count / 3, T = new Float64Array(nT * 9);
  const vi = i => idx ? idx.getX(i) : i;
  for (let t = 0; t < nT; t++) for (let j = 0; j < 3; j++) { const v = vi(t * 3 + j); T[t * 9 + j * 3] = pos.getX(v); T[t * 9 + j * 3 + 1] = pos.getY(v); T[t * 9 + j * 3 + 2] = pos.getZ(v); }
  // BVH
  const ids = Array.from({ length: nT }, (_, i) => i), cen = i => [0, 1, 2].map(a => (T[i * 9 + a] + T[i * 9 + 3 + a] + T[i * 9 + 6 + a]) / 3);
  const C = ids.map(cen);
  const bounds = list => { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const i of list) for (let j = 0; j < 3; j++) for (let a = 0; a < 3; a++) { const v = T[i * 9 + j * 3 + a]; if (v < mn[a]) mn[a] = v; if (v > mx[a]) mx[a] = v; } return [mn, mx]; };
  const node = list => { const [mn, mx] = bounds(list); if (list.length <= 6) return { mn, mx, list };
    const ax = [0, 1, 2].reduce((b, a) => (mx[a] - mn[a] > mx[b] - mn[b] ? a : b), 0); list.sort((p, q) => C[p][ax] - C[q][ax]);
    const h = list.length >> 1; return { mn, mx, l: node(list.slice(0, h)), r: node(list.slice(h)) }; };
  const root = node(ids);
  // samples: vertices, edge points, face centroids (deduplicated)
  const S = [], seen = new Set(), add = (x, y, z) => { const key = `${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`; if (!seen.has(key)) { seen.add(key); S.push(x, y, z); } };
  for (let t = 0; t < nT; t++) { const o = t * 9;
    for (let j = 0; j < 3; j++) { const a = o + j * 3, b = o + ((j + 1) % 3) * 3; for (const f of [0, 0.25, 0.5, 0.75]) add(T[a] + (T[b] - T[a]) * f, T[a + 1] + (T[b + 1] - T[a + 1]) * f, T[a + 2] + (T[b + 2] - T[a + 2]) * f); }
    add((T[o] + T[o + 3] + T[o + 6]) / 3, (T[o + 1] + T[o + 4] + T[o + 7]) / 3, (T[o + 2] + T[o + 5] + T[o + 8]) / 3); }
  let samples = S;
  if (S.length / 3 > 30000) { const k = Math.ceil(S.length / 3 / 30000); samples = []; for (let i = 0; i < S.length / 3; i += k) samples.push(S[i * 3], S[i * 3 + 1], S[i * 3 + 2]); }
  const verts = []; for (let i = 0; i < pos.count; i++) verts.push(pos.getX(i), pos.getY(i), pos.getZ(i));
  const d = { T, root, samples: new Float64Array(samples), verts: new Float64Array(verts), box: new THREE.Box3(V(root.mn), V(root.mx)) };
  cache.set(mesh, d); return d;
}
// all hits of a ray (o, d) with the mesh (local coordinates): returns sorted distances > 1e-9
function hits(md, o, d) {
  const out = [], st = [md.root], T = md.T;
  while (st.length) { const n = st.pop();
    let t0 = -1e-9, t1 = 1e18;
    for (let a = 0; a < 3; a++) { if (Math.abs(d[a]) < 1e-15) { if (o[a] < n.mn[a] - 1e-9 || o[a] > n.mx[a] + 1e-9) { t0 = 2; t1 = 1; break; } continue; }
      let ta = (n.mn[a] - o[a]) / d[a], tb = (n.mx[a] - o[a]) / d[a]; if (ta > tb) [ta, tb] = [tb, ta]; t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) break; }
    if (t0 > t1 + 1e-9) continue;
    if (n.list) { for (const i of n.list) { const k = i * 9;
        const e1x = T[k + 3] - T[k], e1y = T[k + 4] - T[k + 1], e1z = T[k + 5] - T[k + 2], e2x = T[k + 6] - T[k], e2y = T[k + 7] - T[k + 1], e2z = T[k + 8] - T[k + 2];
        const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz;
        if (Math.abs(det) < 1e-14) continue; const inv = 1 / det, sx = o[0] - T[k], sy = o[1] - T[k + 1], sz = o[2] - T[k + 2];
        const u = (sx * px + sy * py + sz * pz) * inv; if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) * inv; if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) * inv; if (t > 1e-9) out.push(t); } }
    else st.push(n.l, n.r); }
  return out.sort((a, b) => a - b);
}
const PAR = [[0.5773, 0.6123, 0.5401], [-0.7071, 0.3122, 0.6345], [0.2087, -0.8611, 0.4637]].map(v => { const l = Math.hypot(...v); return v.map(x => x / l); });
const DIRS = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) { const l = Math.hypot(x, y, z); DIRS.push([x / l, y / l, z / l]); }
const inv = new THREE.Matrix4(), tmp = new THREE.Vector3();
const toLocal = (mesh, w) => { inv.copy(mesh.matrixWorld).invert(); tmp.copy(w).applyMatrix4(inv); return [tmp.x, tmp.y, tmp.z]; };
// depth of a local point inside the mesh's solid (0 if outside)
function depthLocal(mesh, p) {
  const sdf = mesh.userData.sdf; if (sdf) { const d = sdf(p); return d < 0 ? -d : 0; }
  const md = meshData(mesh); if (!md.box.containsPoint(V(p))) return 0;
  let odd = 0; for (const d of PAR) if (hits(md, p, d).length % 2) odd++;
  if (odd < 2) return 0;
  let dep = 1e9; for (const d of DIRS) { const h = hits(md, p, d); if (h.length) dep = Math.min(dep, h[0]); } return dep;
}
const meshesOf = list => { const out = []; for (const o of [].concat(list)) o.traverse(c => { if (c.isMesh) out.push(c); }); return out; };
const worldBox = m => { const md = m.userData.sdf ? null : meshData(m); const b = new THREE.Box3(); if (md) b.copy(md.box).applyMatrix4(m.matrixWorld); else b.setFromObject(m); return b; };
function worldSamples(m, field = 'samples') { const s = meshData(m)[field], out = [], v = new THREE.Vector3(); for (let i = 0; i < s.length; i += 3) out.push(v.set(s[i], s[i + 1], s[i + 2]).applyMatrix4(m.matrixWorld).clone()); return out; }

function penetration(A, B, tol) { // deepest point of A's surfaces inside B's solids
  let worst = { d: 0 };
  for (const a of meshesOf(A)) for (const b of meshesOf(B)) { if (a === b) continue;
    const bb = worldBox(b).expandByScalar(tol); if (!bb.intersectsBox(worldBox(a))) continue;
    for (const w of worldSamples(a)) { if (!bb.containsPoint(w)) continue; const d = depthLocal(b, toLocal(b, w)); if (d > worst.d) worst = { d, a: a.name || a.uuid.slice(0, 4), b: b.name || b.uuid.slice(0, 4), w: w.toArray().map(x => +x.toFixed(2)) }; } }
  return worst;
}
function signedGap(A, B, dir) {
  const D = V(dir).normalize(); let gap = 1e9;
  for (const a of meshesOf(A)) for (const w of worldSamples(a, 'verts')) for (const b of meshesOf(B)) {
    const p = toLocal(b, w), dl = D.clone().transformDirection(inv.copy(b.matrixWorld).invert()); const d = [dl.x, dl.y, dl.z];
    if (b.userData.sdf) { const s = b.userData.sdf(p); if (s < gap) gap = s; continue; }
    const md = meshData(b), dep = depthLocal(b, p);
    if (dep > 0) { const h = hits(md, p, d.map(x => -x)); gap = Math.min(gap, -(h[0] ?? dep)); }
    else { const h = hits(md, p, d); if (h.length && h[0] < gap) gap = h[0]; } }
  return gap;
}
const wp = s => Array.isArray(s) ? V(s) : V(s.p).applyMatrix4(s.obj.matrixWorld);
const wd = s => V(s.d).transformDirection(s.obj.matrixWorld);
const wo = s => V(s.o || [0, 0, 0]).applyMatrix4(s.obj.matrixWorld);
// velocity (per unit ang) of the material point of obj at world point X, from the matrices now (M) and at ang + h (M1)
const matVel = (M1, obj, X, h) => X.clone().applyMatrix4(new THREE.Matrix4().copy(obj.matrixWorld).invert()).applyMatrix4(M1.get(obj)).sub(X).divideScalar(h);
const omega = (M1, obj, h) => { const q0 = new THREE.Quaternion().setFromRotationMatrix(obj.matrixWorld), q1 = new THREE.Quaternion().setFromRotationMatrix(M1.get(obj));
  const r = q1.multiply(q0.invert()); if (r.w < 0) { r.x = -r.x; r.y = -r.y; r.z = -r.z; r.w = -r.w; } return new THREE.Vector3(r.x, r.y, r.z).multiplyScalar(2 / h); };

function evalCheck(c, M1, h) {
  switch (c.kind) {
    case 'vel': { const X = wp(c.at), va = matVel(M1, c.a, X, h), vb = matVel(M1, c.b, X, h), sc = Math.max(va.length(), vb.length(), 1e-9);
      if (c.dir) { const d = V(c.dir).normalize(); return { e: Math.abs(va.dot(d) - vb.dot(d)) / sc, info: `a ${va.dot(d).toFixed(3)} b ${vb.dot(d).toFixed(3)}` }; }
      return { e: va.clone().sub(vb).length() / sc, info: `a ${va.toArray().map(x => x.toFixed(2))} b ${vb.toArray().map(x => x.toFixed(2))}` }; }
    case 'pattern': { const X = wp(c.at), ax = V(c.axis).transformDirection(c.a.matrixWorld), w = omega(M1, c.a, h).dot(ax);
      let dir = ax; if (c.along === 'radial') { const o = new THREE.Vector3().setFromMatrixPosition(c.a.matrixWorld), r = X.clone().sub(o); r.addScaledVector(ax, -r.dot(ax)); dir = r.normalize(); }
      const vp = c.lead / (2 * Math.PI) * w, vb = matVel(M1, c.b, X, h).dot(dir), sc = Math.max(Math.abs(vp), Math.abs(vb), 1e-9);
      return { e: Math.abs(vp - vb) / sc, info: `pattern ${vp.toFixed(3)} part ${vb.toFixed(3)}` }; }
    case 'rate': { const wa = omega(M1, c.a.obj, h).dot(wd(c.a)), wb = omega(M1, c.b.obj, h).dot(wd(c.b)), sc = Math.max(Math.abs(wa) * Math.max(1, Math.abs(c.k)), Math.abs(wb), 1e-9);
      return { e: Math.abs(wb - c.k * wa) / sc, info: `wa ${wa.toFixed(3)} wb ${wb.toFixed(3)}` }; }
    case 'axis': { const da = wd(c.a), db = wd(c.b), oa = wo(c.a), ob = wo(c.b), cr = new THREE.Vector3().crossVectors(da, db); let e = 0, info = '';
      const dist = cr.length() < 1e-6 ? ob.clone().sub(oa).cross(da).length() : Math.abs(ob.clone().sub(oa).dot(cr)) / cr.length();
      const ang = Math.acos(Math.min(1, Math.abs(da.dot(db))));
      if (c.dist !== undefined) e = Math.max(e, Math.abs(dist - c.dist)); if (c.angle !== undefined) e = Math.max(e, Math.abs(ang - Math.min(c.angle, Math.PI - c.angle)));
      return { e, info: `dist ${dist.toFixed(4)} angle ${(ang * 180 / Math.PI).toFixed(2)}°` }; }
    case 'dist': { const p = wp(c.p), o = wp(c.to); let d;
      if (c.to.n) { const n = V(c.to.n).transformDirection(c.to.obj.matrixWorld), r = p.clone().sub(o); d = c.to.line ? r.addScaledVector(n, -r.dot(n)).length() : Math.abs(r.dot(n)); } else d = p.distanceTo(o);
      return { e: Math.abs(d - c.value), info: `distance ${d.toFixed(4)}` }; }
    case 'inside': { const p = wp(c.p); const ok = meshesOf(c.b).some(m => depthLocal(m, toLocal(m, p)) > 0); return { e: ok ? 0 : 1, info: ok ? '' : `point ${p.toArray().map(x => x.toFixed(2))} outside` }; }
    case 'apart': { const tol = c.tol ?? TOL.apart, p = penetration(c.a, c.b, tol), q = penetration(c.b, c.a, tol), w = p.d >= q.d ? p : q;
      return { e: w.d, info: w.d ? `depth ${w.d.toFixed(3)} at ${w.w}` : '' }; }
    case 'touch': { const g = signedGap(c.a, c.b, c.dir); return { e: Math.abs(g), info: `gap ${g.toFixed(3)}` }; }
    case 'reach': { const d = V(c.dir).normalize(); let ea = -1e9, eb = 1e9;
      for (const m of meshesOf(c.a)) for (const w of worldSamples(m, 'verts')) ea = Math.max(ea, w.dot(d));
      for (const m of meshesOf(c.b)) for (const w of worldSamples(m, 'verts')) eb = Math.min(eb, w.dot(d));
      const depth = ea - eb; return { e: depth < c.min ? c.min - depth : 0, info: `engagement ${depth.toFixed(3)} (need ${c.min.toFixed(3)})` }; }
    case 'fn': { const v = c.fn(); return { e: Math.abs(v), info: `value ${v.toFixed(4)}` }; }
  }
  throw new Error('unknown check kind ' + c.kind);
}

export function run(n, opts = {}) {
  const B = build(n, document.body), { scene, update, checks } = B;
  const steps = opts.steps || B.steps, cycle = B.cycle, h = 1e-4;
  const objs = new Set(); scene.traverse(o => objs.add(o));
  const st = checks.map(c => ({ label: c.label, kind: c.kind, tol: c.tol ?? TOL[c.kind], worst: 0, at: null, info: '', frames: 0 }));
  const sel = opts.only ? new RegExp(opts.only) : null;
  for (let i = 0; i <= steps; i++) {
    const ang = cycle * i / steps + 1e-3, t = ang / 1.2;
    update(ang + h, t + h / 1.2); scene.updateMatrixWorld(true);
    const M1 = new Map(); for (const o of objs) M1.set(o, o.matrixWorld.clone());
    update(ang, t); scene.updateMatrixWorld(true);
    checks.forEach((c, j) => { if (sel && !sel.test(c.label)) return; if (c.when && !c.when()) return; const s = st[j]; s.frames++;
      const r = evalCheck(c, M1, h); if (r.e > s.worst || s.at === null) { s.worst = r.e; s.at = +ang.toFixed(3); s.info = r.info; } });
  }
  return st.filter((s, j) => !sel || sel.test(checks[j].label)).map(s => ({ ...s, pass: s.frames > 0 && s.worst <= s.tol + 1e-12 }));
}
// Mutation self-test support: pose scene n at ang, let mutate(checks, ang, M1) disturb parts (found through the checks' references),
// then evaluate the named check. Motion checks compare the poses at ang and ang + h, both disturbed by mutate.
export function probe(n, ang, label, mutate) {
  const { scene, update, checks } = build(n, document.body), h = 1e-4, objs = []; scene.traverse(o => objs.push(o));
  const c = checks.find(c => c.label === label); if (!c) throw new Error('no check ' + label);
  update(ang + h, (ang + h) / 1.2); mutate(checks, ang + h); scene.updateMatrixWorld(true); const M1 = new Map(objs.map(o => [o, o.matrixWorld.clone()]));
  update(ang, ang / 1.2); mutate(checks, ang); scene.updateMatrixWorld(true);
  return evalCheck(c, M1, h).e;
}
// poses scene n at ang (for debugging from the console)
export const ids = [...has3d];
window.S3CHECK = { run, probe, TOL, ids, build, THREE, penetration, depthLocal, signedGap, meshData };
window.ready = true;
