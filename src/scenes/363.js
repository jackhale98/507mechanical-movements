/* No. 363: see-saw: a plank turning on a post near its middle, one of the simplest oscillating motions. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  /* Brown's figure: the plank on a pin through the top of a braced post, a seat with a back-board at each end. */
  S[363] = m => {
    const { b, amp } = m.params, a0 = 40, A = amp * PI / 180, yG = -Math.max(26, Math.max(a0, b) * Math.sin(A) + 6);
    m.baseSpeed = 1.2;
    const at = t => -A * Math.cos(t);   // the riders keep it going: a swing to and fro
    const plank = m.kin(0, 0, 0, 1); plank.label = 'plank';
    m.draw(plank, R => { R.rect(-a0, -1.2, a0 + b, 2.4, 'wood', 1.2);
      for (const s of [-1, 1]) { const e = s < 0 ? a0 : b; R.rect(s > 0 ? e - 2 : -e, 1.2, 2, 11, 'wood', 1); R.rect(s > 0 ? e - 14 : -e + 13, 1.2, 1.2, 3.4, 'wood', 0.9); } });   // the back-boards, and the hand-hold in front of each seat
    m.script(plank, t => ({ x: 0, y: 0, a: at(t) }));
    m.drawUnder(R => { for (const s of [-1, 1]) R.poly([[s * 2, -10], [s * 4, -10], [s * 8, yG * 0.72], [s * 16, yG], [s * 12, yG], [s * 3, yG * 0.5]], 'wood', 1);
      R.ground(-a0 - 6, yG, b + 6, yG); });
    m.drawOver(R => { R.poly([[-2.6, yG], [-2.6, 2], ...K.arcPts(0, 2, 2.6, PI, 0, 10), [2.6, yG]], 'wood', 1.1); R.pinAt(0, 0); });
    // ---- what must hold
    const end = x => plank.body.getWorldPoint({ x, y: 0 }).y;
    m.touch('one end rises as the other falls, in proportion to its distance from the pin', () => end(b) + end(-a0) * b / a0, 1e-9);
    m.touch('the plank turns about the pin in the post', () => { const p = plank.body.getWorldPoint({ x: 0, y: 0 }); return Math.hypot(p.x, p.y); }, 1e-9);
    m.touch('neither end strikes the ground', () => Math.max(0, yG + 1.2 - Math.min(end(-a0), end(b))), 1e-9);
    m.setView(-a0 - 8, yG - 4, b + 8, Math.max(a0, b) * Math.sin(A) + 14);
    m.analysis = {
      input: { label: 'Left-hand end (height)', unit: 'mm', fn: () => end(-a0), effort: { value: 300, label: 'Weight on the left-hand end', scaleFree: true } },
      outputs: [{ label: 'Right-hand end (height)', unit: 'mm', fn: () => end(b) }, { label: 'Plank', unit: '°', fn: () => at(m.phase()) * 180 / PI, force: false }],
      keys: ['travel'],
      notes: ['A lever of the first order: the two ends move, and the weights that balance on them stand, in the ratio of their distances from the pin, ' + (b / a0).toFixed(2) + ' : 1 here' + (b === a0 ? ', so equal riders balance.' : '; the lighter rider needs the longer end.')]
    };
  };
  S[363].params = [
    { key: 'b', label: 'Right-hand end, from the pin', min: 25, max: 60, step: 1, value: 40, unit: 'mm' },
    { key: 'amp', label: 'Tilt each way', min: 5, max: 30, step: 1, value: 20, unit: '°' }
  ];
})();
