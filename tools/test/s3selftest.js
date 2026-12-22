/* Mutation tests for the 3D checker: each case breaks a pose on purpose and expects the named check to fail
   (and the same check to pass without the mutation). Run with: python3 s3selftest.py
   Checks are found by how their label begins, never by their place in the list, so adding a check to a scene breaks nothing here;
   a label that is gone or no longer unique stops the run and says so. */
const find = (n, checks, start) => { const hit = checks.filter(c => c.label.startsWith(start)); if (hit.length !== 1) throw new Error(`No. ${n}: ${hit.length} checks begin with “${start}”; there are: ${checks.map(c => c.label).join(' | ')}`); return hit[0]; };
export const cases = [
  // [scene, ang, how the check's label begins, mutate(get, ang) -> disturbs a part referenced by a check: get(start of its label)]
  [25, 0.7, 'teeth interleave without overlap', get => get('teeth interleave').b[0].rotation.y += 0.06],
  [26, 0.7, 'teeth interleave without overlap', get => get('teeth interleave').a[0].rotation.z += 0.15],
  [26, 0.7, 'pitch surfaces roll together', (get, a) => get('pitch surfaces').b.rotation.z += 0.3 * a],
  [26, 0.7, 'crown wheel turns zp/z of the pinion', (get, a) => get('pitch surfaces').a.rotation.y += 0.05 * a],
  [28, 3.0, 'wheel rim rests on the disk', get => get('wheel rim rests').a[0].parent.parent.position.y += 0.2],
  [28, 3.0, 'wheel rolls on the disk without slip', (get, a) => get('wheel rolls on the disk').b.rotation.x += 0.3 * a],
  [29, 2.0, 'teeth sit in the thread without overlap', get => get('teeth sit in the thread').a[0].rotation.z += 0.12],
  [29, 2.0, 'teeth clear of the disk face', get => get('teeth clear of the disk face').a[0].parent.position.y -= 0.3],
  [31, 0.5, 'thread and teeth do not overlap', get => get('thread and teeth').a[0].parent.rotation.z += 0.05],
  [31, 0.5, 'thread advances with the wheel teeth', (get, a) => get('thread advances').b.rotation.z += 0.05 * a],
  [31, 0.5, 'wheel turns n/z of the worm', (get, a) => get('wheel turns n/z').b.obj.rotation.z -= 0.05 * a],
  [42, 1.1, 'teeth interleave without overlap', get => get('teeth interleave').a[0].rotation.z += 0.12],
  [42, 1.1, 'spur wheel turns z1/z2 as fast', (get, a) => get('spur wheel turns').b.obj.rotation.z += 0.1 * a],
  [43, 1.1, 'teeth interleave without overlap', get => get('teeth interleave').a[0].rotation.y += 0.08],
  // 50: the double joint. Each joint's cross and forks, and the laws of the two speeds
  [50, 0.8, 'first joint: cross pin in the eye of the driving fork, far', get => get('first joint: cross pins on the axis of the driving').a.obj.rotateZ(0.5)],
  [50, 0.8, 'first joint: cross pins on the axis of the driving fork', get => get('first joint: cross pins on the axis of the driving').b.obj.rotateY(0.05)],
  [50, 0.8, 'first joint: cross pins on the axis of the link’s fork', get => get('middle link turns by the law').b.obj.rotateY(0.05)],
  [50, 0.8, 'second joint: cross pins on the axis of the link’s other fork', get => get('middle link turns by the law').b.obj.rotateY(0.05)],
  [50, 0.8, 'second joint: cross pins on the axis of the driven fork', get => get('driven shaft turns by the law').b.obj.position.y += 0.1],
  [50, 0.8, 'first joint: driving fork and link’s fork clear each other', get => get('first joint: driving fork and').a[0].position.x += 3],
  [50, 0.8, 'second joint: cross clear of the driven fork', get => get('second joint: cross clear of the driven fork').a[0].parent.scale.setScalar(1.3)],
  [50, 0.8, 'middle link turns by the law of the first joint', (get, a) => get('middle link turns by the law').b.obj.rotateY(0.1 * a)],
  [50, 0.8, 'driven shaft turns by the law of both joints', (get, a) => get('driven shaft turns by the law').b.obj.rotateY(0.1 * a)],
  [50, 0.8, 'equal bends, forks in line: the driven shaft keeps step', (get, a) => get('equal bends').b.obj.rotateY(0.01 * a)],
  [51, 0.8, 'cross clear of the driving fork', get => get('cross clear of the driving fork').a[0].parent.scale.setScalar(1.35)],
  [51, 0.8, 'cross pins on the axis of the driven fork', get => get('cross pins on the axis of the driven').b.obj.rotateY(0.05)],
  [51, 0.8, 'driven shaft turns by Hooke’s law', (get, a) => get('driven shaft turns by Hooke').b.obj.rotateY(0.1 * a)],
  [53, 3.6, 'clutch clear of the left hub and its jaws', get => get('clutch clear of the left').a[0].rotation.y += 0.25],
  [53, 3.6, 'left: teeth interleave without overlap', get => get('left: teeth interleave').b[0].rotation.y += 0.1],
  [53, 3.6, 'the bell crank’s pins are in the groove', get => get('bell crank clear').a[0].rotation.z += 0.05],
  [53, 3.6, 'bell crank clear of the clutch', get => get('bell crank clear').a[0].rotation.z += 0.08],
  [95, 1.0, 'ball end rests on the plate', get => get('ball end rests').a[0].parent.position.y -= 0.3],
  [95, 1.0, 'rod never enters the plate', get => get('rod never enters').a[0].parent.position.y -= 0.3],
  [219, 1.0, 'teeth interleave without overlap', get => get('teeth interleave').a[0].rotation.z += 0.2],
  [226, 0.9, 'E turns 3 times per turn of B', (get, a) => get('E turns 3 times').b.obj.rotation.y -= a],
  [234, 0.5, 'no tooth inside a pallet', get => get('no tooth inside').a[0].parent.rotation.x += 0.15],
  [234, 0.5, 'the pallets hold the wheel', get => get('verge square').b.obj.rotation.y -= 0.02],
  [237, 1.6, 'driving: the wheel turns with the arm', (get, a) => get('driving: the wheel turns').b.obj.rotation.y -= 0.1 * a],
  [272, 0.6, 'the rod\'s ball end rests on the bevel', get => get('the rod\'s ball end').a[0].parent.position.x -= 0.3],
  [300, 0.3, 'no tooth inside the pallet', get => get('no tooth inside').a[0].parent.rotation.x += 0.3],
];
export function runAll() {
  return cases.map(([n, ang, start, mut]) => {
    const c = find(n, S3CHECK.build(n, document.body).checks, start);
    const clean = S3CHECK.probe(n, ang, c.label, () => {}), broken = S3CHECK.probe(n, ang, c.label, (checks, a) => mut(s => find(n, checks, s), a));
    return { n, label: c.label, tol: c.tol ?? S3CHECK.TOL[c.kind], clean, broken };
  });
}
window.SELFTEST = { runAll, cases };
