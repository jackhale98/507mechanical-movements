/* No. 505. */
(function () {
  'use strict';
  const { S, PI, wrap } = window.SceneKit;
  S[505] = m => { // planet pinion between a spur wheel and an annulus; the sun is held, the arm drives the ring
    const sun = m.gear({ x: 0, y: 0, z: 20, m: 1.3, fill: 'steel', fixed: true });
    const ring = m.gear({ x: 0, y: 0, z: 56, m: 1.3, internal: true, ro: 41, fill: 'iron', noMount: true });
    const arm = m.crank({ x: 0, y: 0, r: 24.7, w: 3.4, fill: 'iron', noMount: true }); arm.z = 4;
    const pl = m.gear({ x: 24.7, y: 0, z: 18, m: 1.3, fill: 'brass', on: arm });
    m.mesh(sun, pl, 0); m.mesh(ring, pl, 0);
    m.drive(arm, 0.6);
    sun.label = 'A (held)'; pl.label = 'B'; ring.label = 'C'; arm.label = 'arm D';
    // checks: with A held, C turns with the arm at 1 + zA/zC, and B turns on its pin at 1 + zA/zB (absolute); B sits rA + rB out, which
    // is also rC - rB; teeth interleave at both meshes
    m.rel('C turns with the arm, 1 + 20/56 as fast', arm, ring, 1 + 20 / 56);
    m.rel('B turns 1 + 20/18 as fast as the arm', arm, pl, 1 + 20 / 18);
    m.touch('B at rA + rB = rC - rB from the centre', () => { const q = pl.body.getPosition(), d = Math.hypot(q.x, q.y); return Math.abs(d - (sun.r + pl.r)) + Math.abs(d - (ring.r - pl.r)); }, 0.03);
    m.touch('teeth interleave with A', () => { const q = pl.body.getPosition(), ang = Math.atan2(q.y, q.x); return wrap(pl.zt * (pl.body.getAngle() - ang - PI) + PI - sun.zt * (ang - sun.body.getAngle())); }, 0.05);
    m.touch('teeth interleave with C', () => { const q = pl.body.getPosition(), ang = Math.atan2(q.y, q.x); return wrap(pl.zt * (pl.body.getAngle() - ang) + PI + ring.zt * (ang - ring.body.getAngle())); }, 0.05);
    m.setView(-44, -44, 44, 44);
    m.measure('Ring turns per arm turn (sun held)', () => (1 + 20 / 56).toFixed(2));
  };
})();
