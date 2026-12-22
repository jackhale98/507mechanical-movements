/* No. 140. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): toggle links, lever arm to the link, handle. */
(function () {
  'use strict';
  const { S, PI, cc } = window.SceneKit;
  S[140] = m => { // toggle-joint punch: the hand lever on the right pulls the joint straight through a horizontal link
    // Exact: the hand lever is swung to and fro (between -0.32 and 0.1 rad, as Brown's swing); the toggle joint is where the link from the
    // lever and the upper toggle link meet, and the punch hangs below it on the lower link.
    const { L, dl, he } = m.params, J0 = [4, 30 - L], Lt = Math.hypot(J0[0], L), Q = [36, J0[1] - dl], hl = dl + he, Lk = 32, dz = -2 * (L - 22);
    const lam0 = -0.11, lamA = 0.21, lamPh = Math.asin(0.11 / 0.21);
    const lam = t => lam0 + lamA * Math.sin(t + lamPh); // 0 at the start, swinging between -0.32 and 0.1
    m.baseSpeed = 3;
    const Pl = l => [Q[0] - dl * Math.sin(l), Q[1] + dl * Math.cos(l)]; // the link's pin on the lever
    const side = (() => { const a = cc(Pl(0), Lk, [0, 30], Lt, 1), b = cc(Pl(0), Lk, [0, 30], Lt, -1); return Math.hypot(a[0] - J0[0], a[1] - J0[1]) < Math.hypot(b[0] - J0[0], b[1] - J0[1]) ? 1 : -1; })();
    const Jof = t => cc(Pl(lam(t)), Lk, [0, 30], Lt, side);
    const Bof = J => [0, J[1] - Math.sqrt(Math.max(0, Lt * Lt - J[0] * J[0]))];
    const ang = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]);
    const top = m.bar({ x1: 0, y1: 30, x2: J0[0], y2: J0[1], w: 4, fill: 'steel', type: 'kinematic' }); m.addPin(top, m.ground, 0, 30); m.mount(0, 30, 'up');
    m.script(top, t => ({ x: 0, y: 30, a: ang([0, 30], Jof(t)) }));
    const low = m.bar({ x1: J0[0], y1: J0[1], x2: 0, y2: 30 - 2 * L, w: 4, fill: 'steel', type: 'kinematic' }); m.addPin(low, top, J0[0], J0[1]);
    m.script(low, t => { const J = Jof(t); return { x: J[0], y: J[1], a: ang(J, Bof(J)) }; });
    const punch = m.kin(0, 30 - 2 * L - 6, PI / 2, 2); m.draw(punch, R => R.rect(-6, -5, 12, 10, 'iron')); m.addPin(punch, low, 0, 30 - 2 * L);
    m.script(punch, t => ({ x: 0, y: Bof(Jof(t))[1] - 6, a: PI / 2 }));
    m.drawUnder(R => { for (const s of [-1, 1]) R.guide(s * 5.6, 30 - 2 * L - 6 - 8, s * 5.6, 30 - 2 * L - 6 + 8, s); });
    const lever = m.bar({ x1: Q[0], y1: Q[1], x2: Q[0], y2: Q[1] + hl, w: 3.4, fill: 'wood', type: 'kinematic' }); m.addPin(lever, m.ground, Q[0], Q[1]); m.mount(Q[0], Q[1]);
    m.script(lever, t => ({ x: Q[0], y: Q[1], a: PI / 2 + lam(t) }));
    const link = m.bar({ x1: J0[0], y1: J0[1], x2: Q[0], y2: J0[1], w: 2.4, type: 'kinematic' }); m.addPin(link, low, J0[0], J0[1]); m.addPin(link, lever, Q[0], J0[1]);
    m.script(link, t => { const J = Jof(t); return { x: J[0], y: J[1], a: ang(J, Pl(lam(t))) }; });
    link.z = 3;
    m.drawUnder(R => { R.rect(-12, -33 + dz, 24, 4, 'iron', 1); R.hatchRect(-12, -33 + dz, 24, 4); R.rect(-8, -29 + dz, 16, 1.8, 'brass', 1); }); // the die: the punch just reaches it as the toggle straightens
    top.label = 'upper toggle link'; low.label = 'lower toggle link'; punch.label = 'punch'; lever.label = 'hand lever';
    // checks: the punch hangs from the toggle exactly (punch pin = joint - sqrt(L^2 - joint x^2) below it, on the centre line), so as the
    // lever pulls the joint toward the straight line the punch goes down, ever more slowly; the link stays horizontal-ish and full length
    const Ll = Lt, joint = () => { const a = top.body.getAngle(); return [Lt * Math.cos(a), 30 + Lt * Math.sin(a)]; };
    m.touch('punch hangs from the toggle joint', () => { const [jx, jy] = joint(), q = punch.body.getPosition(); return (q.y + 6) - (jy - Math.sqrt(Ll * Ll - jx * jx)); }, 0.05);
    m.touch('punch stays on its centre line', () => punch.body.getPosition().x, 0.02);
    m.touch('punch reaches the die but not into it', () => Math.max(0, -27.2 + dz - (punch.body.getPosition().y - 6)), 0.01);
    let prev = null;
    m.touch('joint moving toward straight drives the punch down (and back up)', () => { const j = Math.abs(joint()[0]), y = punch.body.getPosition().y, pv = prev; prev = [j, y];
      return pv ? Math.max(0, -(j - pv[0]) * (y - pv[1])) * 100 : 0; }, 0.01);
    m.touch('the link keeps its length between the joint and the lever', mm => { const J = joint(), P = Pl(lam(mm.phase())); return Math.hypot(P[0] - J[0], P[1] - J[1]) - Lk; }, 0.02);
    m.setView(-30, Math.min(-44, -44 + dz), 52, Math.max(41, Q[1] + hl + 4));
    m.analysis = {
      input: { label: 'Hand lever', unit: '°', fn: mm => lam(mm.phase()) * 180 / PI, effort: { force: 200, radius: hl, label: 'Hand at the lever’s end' } },
      outputs: [{ label: 'Punch', unit: 'mm', fn: () => punch.body.getPosition().y }, { label: 'Toggle joint, off the straight line', unit: 'mm', fn: () => joint()[0], force: false /* no force block: where the knee stands; it carries no load of its own */ }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Punch travel per degree of the lever, at the bottom', unit: 'mm', reduce: 'min', fn: mm => { const t = mm.phase(), e = 1e-3, y = u => Bof(Jof(u))[1], dl2 = lam(t + e) - lam(t);
        return Math.abs(dl2) < 1e-9 ? Infinity : Math.abs((y(t + e) - y(t)) / (dl2 * 180 / PI)); }, digits: 3 }],
      notes: ['The nearer the toggle comes to straight, the less the punch moves for each degree of the lever, and the greater its force: in the limit, at dead straight, the force would be unbounded.']
    };
  };
  S[140].params = [
    { key: 'L', label: 'Toggle links, height of each', min: 12, max: 30, step: 0.5, value: 22, unit: 'mm' },
    { key: 'dl', label: 'Lever, pivot to the link', min: 10, max: 34, step: 0.5, value: 20, unit: 'mm' },
    { key: 'he', label: 'Lever, from the link to the hand', min: 8, max: 40, step: 1, value: 20, unit: 'mm' }
  ];
})();
