/* Mutation tests for the 3D checker: each case breaks a pose on purpose and expects the named check to fail
   (and the same check to pass without the mutation). Run with: python3 s3selftest.py */
export const cases = [
  // [scene, ang, check label, mutate(checks) -> disturbs a part referenced by the checks]
  [25, 0.7, 'teeth interleave without overlap', c => c[3].b[0].rotation.y += 0.06],
  [26, 0.7, 'teeth interleave without overlap', c => c[3].a[0].rotation.z += 0.15],
  [26, 0.7, 'pitch surfaces roll together', (c, a) => c[2].b.rotation.z += 0.3 * a],
  [31, 0.5, 'thread and teeth do not overlap', c => c[2].a[0].rotation.z += 0.05],
  [31, 0.5, 'thread advances with the wheel teeth', (c, a) => c[1].b.rotation.z -= 0.2 * a],
  [42, 1.1, 'teeth interleave without overlap', c => c[3].a[0].rotation.y += 0.08],
  [43, 1.1, 'teeth interleave without overlap', c => c[3].a[0].rotation.y += 0.08],
  [50, 0.8, 'cross pin in its bearing (driven, far)', c => c[0].a.obj.rotation.y += 0.5],
  [50, 0.8, 'cross pins on the driving fork axis', c => c[0].a.obj.rotation.x += 0.05],
  [51, 0.8, 'ring clear of both forks', c => c[c.length - 1].a[0].scale.setScalar(1.35)],
  [53, 4.2, 'clutch clear of the left hub and its jaws', c => c[8].a[0].rotation.y += 0.25],
  [53, 4.2, 'left: teeth interleave without overlap', c => c[3].b[0].rotation.y += 0.1],
  [28, 3.0, 'wheel rim rests on the disk', c => c[0].a[0].parent.parent.position.y += 0.2],
  [28, 3.0, 'wheel rolls on the disk without slip', (c, a) => c[2].b.rotation.x += 0.3 * a],
  [29, 2.0, 'teeth sit in the thread without overlap', c => c[1].a[0].rotation.z += 0.25],
  [29, 2.0, 'teeth clear of the disk face', c => c[2].a[0].parent.position.y -= 0.3],
  [95, 1.0, 'ball end rests on the plate', c => c[0].a[0].parent.position.y -= 0.3],
  [95, 1.0, 'rod never enters the plate', c => c[1].a[0].parent.position.y -= 0.3],
];
export function runAll() {
  const out = [];
  for (const [n, ang, label, mut] of cases) {
    const ok = S3CHECK.probe(n, ang, label, () => {}), bad = S3CHECK.probe(n, ang, label, mut);
    out.push({ n, label, clean: ok, broken: bad });
  }
  return out;
}
window.SELFTEST = { runAll, cases };
