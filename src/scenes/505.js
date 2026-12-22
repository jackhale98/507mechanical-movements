/* No. 505: epicyclic train of a spur wheel A, a pinion B on the arm D and an annular wheel C: with either A or C held, turning the arm drives the other. */
(function () {
  'use strict';
  const { S, PI, wrap } = window.SceneKit;
  /* Brown's figure: A at the centre, B on the arm gearing with A inside and with C outside, the arm carried on beyond C's rim as a
     handle. B fits between the two, so C has as many teeth as A and twice B together; the numbers are about those of the figure. By
     Willis's rule, relative to the arm C turns zA/zC as much as A, the opposite way. */
  S[505] = m => {
    const { zA, zB, held } = m.params, zC = zA + 2 * zB, md = 72.8 / zC, d = md * (zA + zB) / 2, Rarm = 50, sunHeld = held < 1.5;
    const sun = m.gear({ x: 0, y: 0, z: zA, m: md, fill: 'steel', kin: true });
    const ring = m.gear({ x: 0, y: 0, z: zC, m: md, internal: true, ro: 41, fill: 'iron', kin: true });
    const arm = m.kin(0, 0, 0, 4); m.draw(arm, R => { R.link(Rarm, 3.4, 'wood', [0, d], null, []); R.circle(0, 0, 3.2, 'wood', 1.1); R.circle(0, 0, 1.4, 'paper', 0.9); });
    const pl = m.gear({ x: d, y: 0, z: zB, m: md, fill: 'brass', kin: true });
    m.baseSpeed = 0.6;
    sun.label = sunHeld ? 'A (held)' : 'A'; pl.label = 'B'; ring.label = sunHeld ? 'C' : 'C (held)'; arm.label = 'arm D';
    const kA = sunHeld ? 0 : 1 + zC / zA, kC = sunHeld ? 1 + zA / zC : 0, kB = sunHeld ? 1 + zA / zB : 1 - zC / zB, a = () => arm.body.getAngle();
    const B0 = PI - PI / zB, C0 = zB % 2 ? PI / zC : 0;                            // where B and C stand at the start for their teeth to fit
    m.script(arm, t => ({ x: 0, y: 0, a: t })); m.script(sun, t => ({ x: 0, y: 0, a: kA * t })); m.script(ring, t => ({ x: 0, y: 0, a: C0 + kC * t }));
    m.script(pl, t => ({ x: d * Math.cos(t), y: d * Math.sin(t), a: B0 + kB * t }));
    m.drawOver(R => { const t = a(), c = Math.cos(t), s = Math.sin(t), at = (l, r, o) => R.text(l, r * c - o * s, r * s + o * c, { size: 10 });
      at('A', 0, Math.max(4.6, sun.r * 0.62)); at('B', d, Math.max(3.4, pl.r * 0.5)); at('D', Rarm + 4, 0); R.text('C', 39.2 * Math.cos(-2), 39.2 * Math.sin(-2), { size: 10 });
      R.arrowArc(0, 0, Rarm - 3, t + 0.12, t + 0.42);
      R.text((sunHeld ? 'A held: C turns ' + kC.toFixed(3) : 'C held: A turns ' + kA.toFixed(3)) + ' times for each turn of the arm', 0, -Rarm - 9, { size: 9 }); });
    // ---- what must hold: the held wheel stands, the other turns with the arm, and B, dA + dB out, gears with both
    if (sunHeld) { m.still('A stands still', sun); m.rel('C turns with the arm, 1 + zA/zC times as fast', arm, ring, kC); }
    else { m.still('C stands still', ring); m.rel('A turns with the arm, 1 + zC/zA times as fast', arm, sun, kA); }
    m.rel(sunHeld ? 'B turns 1 + zA/zB times as fast as the arm' : 'B turns zC/zB − 1 times as fast as the arm, the other way', arm, pl, kB);
    m.touch('B at rA + rB = rC − rB from the centre', () => { const q = pl.body.getPosition(), e = Math.hypot(q.x, q.y); return Math.abs(e - (sun.r + pl.r)) + Math.abs(e - (ring.r - pl.r)); }, 1e-6);
    m.touch('teeth interleave with A', () => { const q = pl.body.getPosition(), g = Math.atan2(q.y, q.x); return wrap(pl.zt * (pl.body.getAngle() - g - PI) + PI - sun.zt * (g - sun.body.getAngle())); }, 1e-6);
    m.touch('teeth interleave with C', () => { const q = pl.body.getPosition(), g = Math.atan2(q.y, q.x); return wrap(pl.zt * (pl.body.getAngle() - g) + PI + ring.zt * (g - ring.body.getAngle())); }, 1e-6);
    m.measure('Turns for one of the arm', () => (sunHeld ? 'C ' + kC.toFixed(3) : 'A ' + kA.toFixed(3)) + ', B ' + kB.toFixed(3).replace('-', '−'));
    m.setView(-Rarm - 7, -Rarm - 13, Rarm + 7, Rarm + 7);
    // efficiency with one wheel held, driven by the arm: x = the held wheel's teeth over the driven one's, 0.98 a mesh with the arm held
    const x = sunHeld ? zA / zC : zC / zA, eff = (1 + x) / (1 + x / 0.96), deg = p => p.body.getAngle() * 180 / PI, out = sunHeld ? ring : sun, o0 = deg(out), b0 = deg(pl);
    m.analysis = {
      input: { label: 'Arm D', unit: '°', fn: () => deg(arm) },
      outputs: [{ label: sunHeld ? 'C (annular wheel)' : 'A (spur wheel)', unit: '°', eff, fn: () => deg(out) - o0 }, { label: 'B on its pin', unit: '°', force: false /* a planet: an intermediate wheel of the train */, fn: () => deg(pl) - b0 }],
      keys: ['ratio'],
      extra: [{ label: 'Teeth on C (A + twice B)', unit: '', reduce: 'value', fn: () => zC }],
      notes: ['Relative to the arm, A and C turn opposite ways as their numbers of teeth; hold one and the other goes the arm’s way and faster than it: C 1 + zA/zC turns with A held, A 1 + zC/zA turns with C held.', 'B only carries the motion across: its size settles C’s, but the turns depend on A and C alone.', 'Driven the other way, from A or C, the same train makes the arm go slower than its driver; with C held it is the usual reducing gear.', 'Friction allowed for: 98% a mesh, two meshes with the arm held; that gives ' + (100 * eff).toFixed(0) + '%.']
    };
  };
  S[505].params = [
    { key: 'zA', label: 'Teeth on A', min: 12, max: 30, step: 1, value: 14, unit: '' },
    { key: 'zB', label: 'Teeth on B', min: 10, max: 24, step: 1, value: 12, unit: '' },
    { key: 'held', label: 'Wheel held still (1: A, 2: C)', min: 1, max: 2, step: 1, value: 1, unit: '' }
  ];
})();
