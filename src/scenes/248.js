/* No. 248: union coupling. The nut B, screwed on C's threaded end, draws A's flange down against C. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth } = K;
  /* Brown's section: the pipe A (not cut) enters the socket in C's enlarged end, its small flange abutting C's end; the nut B, cut
     through, is screwed on C's outer thread and its lip comes down on the flange. In a section through the axis a nut's thread does
     not move as it is screwed: turning it carries its helix round by exactly what it advances, so its thread stays meshed with C's
     and only its ends move along. The nut's turning is shown in the plan beside (looking down on it: screwing on is clockwise).
     The cycle: the nut stands loose (its lip clear of the flange), is screwed down until the lip bears on the flange, rests, and is
     screwed back. A and C stay put. */
  const fn = (o = {}) => m => {
    const P = Object.assign({}, m.params, o), p = P.pitch, turns = P.turns, T = o.period ?? 8;
    const rA = 12.25, rB = 8.5, yAb = -8.5, rFl = 18.2, fl = 3, rMaj = 18.6, rMin = rMaj - 0.78 * p, yCs = -12.5, rClo = 12.7, yCb = -34;
    const lipIn = 12.8, rN = 22.2, rCol = 25, lipT = 5, hN = 15.5, colH = 2.5;       // nut: lip bore, outside, collar; lip thickness; height from lip underside down
    const travel = turns * p;
    const turn = t => { const u = mod(t, T); return turns * TAU * (smooth((u - 0.6) / 2.4) - smooth((u - 4.8) / 2.4)); };   // clockwise from above, screwing on
    const nutY = t => fl + travel - p * turn(t) / TAU;                                                                   // height of the lip's underside
    const thr = (y, side) => { const f = mod((y + (side < 0 ? p / 2 : 0)) / p, 1); return rMin + (rMaj - rMin) * (1 - 2 * Math.abs(f - 0.5)); };
    const profile = (side, y0, y1) => { const pts = [], n = Math.max(2, Math.ceil((y1 - y0) / p * 8)); for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; pts.push([side * thr(y, side), y]); } return pts; };
    const xmir = (pts, side) => pts.map(([x, y]) => [side * x, y]);
    m.baseSpeed = 1;
    m.drawUnder(R => { const g = R.g;
      // A, whole: its bore dashed, its flange resting on C's end
      R.rect(-rA, yAb, 2 * rA, 34 - yAb, 'steel', 1.1);
      g.save(); g.setLineDash([R.lw(4), R.lw(3)]); R.line(-rB, yAb, -rB, 34, 0.8); R.line(rB, yAb, rB, 34, 0.8); g.restore();
      R.rect(-rFl, 0, 2 * rFl, fl, 'steel', 1.1); R.circle(-rFl, fl / 2, fl / 2, 'steel', 1); R.circle(rFl, fl / 2, fl / 2, 'steel', 1); R.rect(-rFl, 0.02, 2 * rFl, fl - 0.04, 'steel', 0); R.line(-rFl, 0.5, rFl, 0.5, 0.6);
      // C, cut through: the socket, the thread on its enlarged end, the pipe below
      for (const s of [-1, 1]) { const wall = xmir([[rA, 0], [rA, yAb], [rB, yAb], [rB, yCb], [rClo, yCb], [rClo, yCs], [rMin, yCs]], s).concat(profile(s, yCs + 0.5, 0)); R.poly(wall, 'iron', 1.1); R.hatchPoly(wall, 1.3); }
      R.text('A', 0, 18, { size: 13 }); R.text('C', 0, -18, { size: 13 });
    });
    m.drawOver(R => { const t = m.phase(), yl = nutY(t), yb = yl - hN, g = R.g;
      for (const s of [-1, 1]) { const yT = Math.min(0, yl), inner = profile(s, yb, yT);
        const half = xmir([[lipIn, yl], [lipIn, yl + lipT], [rN, yl + lipT], [rN, yb + colH], [rCol, yb + colH], [rCol, yb]], s).concat(inner, yT < yl ? xmir([[rFl + 0.6, yT], [rFl + 0.6, yl]], s) : []);
        R.poly(half, 'iron', 1.1); R.hatchPoly(half, 1.0); }
      R.text('B', rN + 5, yl - 4, { size: 13 });
      // plan of the nut, looking down: a hexagon round A, turning clockwise as it is screwed on
      const cx = 46, cy = 6, a = -turn(t), hex = []; for (let i = 0; i < 6; i++) { const q = a + i * PI / 3; hex.push([cx + 11 * Math.cos(q), cy + 11 * Math.sin(q)]); }
      R.poly(hex, 'iron', 1.1); R.circle(cx, cy, 6.2, 'steel', 1); R.circle(cx, cy, 4.3, 'paper', 1); R.line(cx + 6.6 * Math.cos(a), cy + 6.6 * Math.sin(a), cx + 9.4 * Math.cos(a), cy + 9.4 * Math.sin(a), 2);
      R.text('B from above', cx, cy - 15, { size: 9 });
      const u = mod(t, T); R.text(u > 3.05 && u < 4.75 ? 'screwed home: the lip holds the flange on C' : u > 0.6 && u < 3.0 ? 'screwing B on' : u > 4.8 && u < 7.2 ? 'unscrewing B' : 'B loose', 10, yCb - 3, { size: 10 });
      if (Math.abs(turn(t + 0.02) - turn(t)) > 1e-4) R.arrowArc(cx, cy, 13.5, turn(t + 0.02) > turn(t) ? 1.6 : 0.6, turn(t + 0.02) > turn(t) ? 0.6 : 1.6);
    });
    m.rel('the nut goes down one pitch per turn (clockwise from above)', mm => turn(mm.phase()), mm => nutY(mm.phase()), -p / TAU, 0.001, mm => { const u = mod(mm.phase(), T); return u > 0.6 && u < 3; });
    m.touch('the lip never passes the flange, and bears on it when screwed home', mm => { const t = mm.phase(), u = mod(t, T), gp = nutY(t) - fl; return gp < -1e-9 ? gp : u > 3.05 && u < 4.75 ? gp : 0; }, 1e-9);
    m.touch('the nut keeps at least two threads on C', mm => Math.max(0, 2 * p - (0 - (nutY(mm.phase()) - hN))), 1e-9);
    m.touch('the nut stays above the shoulder of C', mm => Math.max(0, yCs - (nutY(mm.phase()) - hN)), 1e-9);
    m.measure('Nut', () => (turn(m.phase()) / TAU).toFixed(2) + ' turns on');
    // tightening efficiency: the thread at its mean radius, and the nut's lip rubbing on A's flange (mean radius of the ring they share), μ ≈ 0.1
    const mu = 0.1, rT = (rMaj + rMin) / 2, rL = (lipIn + rFl) / 2, lamT = Math.atan(p / (TAU * rT)), eff = (p / TAU) / (rT * Math.tan(lamT + Math.atan(mu)) + mu * rL);
    m.analysis = { cycle: T, input: { label: 'Nut turned', unit: '°', fn: mm => turn(mm.phase()) * 180 / PI }, outputs: [{ label: 'Lip above the flange', unit: 'mm', fn: mm => nutY(mm.phase()) - fl }], keys: ['travel', 'ratio'], eff,
      notes: ['Efficiency allowed for: the thread (lead angle ' + (lamT * 180 / PI).toFixed(1) + '° at radius ' + rT.toFixed(1) + ') and the lip rubbing on the flange (radius ' + rL.toFixed(1) + '), μ ≈ 0.1 on both: ' + (100 * eff).toFixed(0) + '%. Most of the torque on the nut goes in friction, as in any screwed joint, and the thread is self-locking, so the pull cannot turn the nut back; the force is the pull drawing the flange down once the lip bears on it.'] };
    m.setView(...(o.view || [-30, yCb - 6, 60, 30]));
  };
  S[248] = fn();
  S[248].note = "A nut's turning cannot be seen in a section through it, so a plan of the nut is added beside Brown's section.";
  S[248].params = [
    { key: 'pitch', label: 'Thread pitch', min: 1, max: 3, step: 0.1, value: 1.8, unit: 'mm' },
    { key: 'turns', label: 'Turns from loose to home', min: 0.5, max: 2, step: 0.25, value: 1.5, unit: '' }
  ];
  S[248].feasible = p => p.turns * p.pitch > 12.5 - 2 * p.pitch ? 'The nut would come off C’s thread when loosened that far.' : null;
})();
