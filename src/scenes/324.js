/* No. 324: compound parallel ruler: two rulers joined by crossed arms, each pivoted to one ruler and sliding in a slot of the other. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  /* Brown 324: "two simple rulers, A, A, connected by two crossed arms pivoted together at the middle of their length, each pivoted at
     one end to one of the rulers, and connected with the other one by a slot and sliding-pin, as shown at B. In this the ends as well as
     the edges are kept parallel." His figure: each ruler has its slot at the left and a pivot at the right; the arms cross between.
     Here the upper ruler is held and the lower one opened and closed. Both fixed pivots are at the rulers' right ends, one above the
     other, and the arms are equal and cross at their middles, so the two sliding pins keep level with each other and the lower ruler
     moves straight down without shifting sideways: ends and edges both stay parallel. */
  S[324] = m => {
    const { L, Lr, d0, d1 } = m.params, H = 6, xR = Lr / 2 - 4;
    m.baseSpeed = 0.7;
    const gap = t => (d0 + d1) / 2 + (d1 - d0) / 2 * Math.sin(t);           // distance between the pivot lines
    const pose = t => { const d = gap(t), xL = xR - Math.sqrt(L * L - d * d); return { d, xL, yT: 0, yB: -d }; };
    const top = m.kin(0, 0, 0, 1); top.label = 'upper ruler (held)';
    const slotX0 = xR - Math.sqrt(L * L - d0 * d0), slotX1 = xR - Math.sqrt(L * L - d1 * d1);
    const ruler = (R, sgn) => { R.g.beginPath(); R.g.rect(-Lr / 2, -H / 2, Lr, H);
      const a = slotX0 - 1.4, b = slotX1 + 1.4; R.g.moveTo(b, -1); R.g.arc(b, 0, 1, -PI / 2, PI / 2); R.g.lineTo(a, 1); R.g.arc(a, 0, 1, PI / 2, 3 * PI / 2); R.g.closePath(); R.fillStroke('wood', 1.2); };
    m.draw(top, R => { ruler(R, 1); R.text('A', Lr / 4, 0, { size: 11 }); R.text('B', (slotX0 + slotX1) / 2 + 6, 1.6, { size: 10 }); });
    const bot = m.kin(0, -d0, 0, 1); bot.label = 'lower ruler';
    m.draw(bot, R => { ruler(R, -1); R.text('A', Lr / 4, 0, { size: 11 }); });
    m.script(bot, t => ({ x: 0, y: -gap(t), a: 0 }));
    const arm = z => { const b = m.kin(0, 0, 0, z); m.draw(b, R => R.link(L, 1.6, 'steel', [0, L / 2, L], null, [])); return b; };
    const a1 = arm(3), a2 = arm(4); a1.label = 'arm (pivoted to the upper ruler)'; a2.label = 'arm (pivoted to the lower ruler)';
    m.script(a1, t => { const q = pose(t); return { x: xR, y: q.yT, a: Math.atan2(q.yB - q.yT, q.xL - xR) }; });
    m.script(a2, t => { const q = pose(t); return { x: xR, y: q.yB, a: Math.atan2(q.yT - q.yB, q.xL - xR) }; });
    const end = (b, l) => { const p = b.body.getWorldPoint({ x: l, y: 0 }); return [p.x, p.y]; };
    m.drawOver(R => { const q = pose(m.phase()); for (const [x, y] of [[xR, 0], [xR, -q.d], [q.xL, 0], [q.xL, -q.d], [(q.xL + xR) / 2, -q.d / 2]]) R.circle(x, y, 0.75, 'paper', 1); });
    m.touch('the arms cross at their middles', () => { const p = end(a1, L / 2), q = end(a2, L / 2); return Math.hypot(p[0] - q[0], p[1] - q[1]); }, 1e-9);
    m.touch('each sliding pin stays on its ruler’s centre line (in the slot)', mm => Math.abs(end(a1, L)[1] - bot.body.getPosition().y) + Math.abs(end(a2, L)[1]), 1e-9);
    m.touch('the lower ruler neither turns nor shifts endways (ends kept parallel)', () => Math.abs(bot.body.getAngle()) + Math.abs(bot.body.getPosition().x), 1e-9);
    m.touch('the pins stay within their slots', mm => { const x = pose(mm.phase()).xL; return Math.max(0, slotX0 - x, x - slotX1); }, 1e-9);
    m.analysis = { force: false /* no force block: a parallel ruler, moved by hand, carries no load */,
      input: { label: 'Arm angle from the ruler', unit: '°', fn: mm => { const q = pose(mm.phase()); return Math.atan2(q.d, xR - q.xL) * 180 / PI; } },
      outputs: [{ label: 'Opening between the rulers', unit: 'mm', fn: mm => gap(mm.phase()) }, { label: 'Pin travel in the slot', unit: 'mm', fn: mm => pose(mm.phase()).xL - slotX0 }],
      keys: ['travel', 'ratio']
    };
    m.setView(-Lr / 2 - 4, -d1 - H / 2 - 4, Lr / 2 + 4, H / 2 + 4);
  };
  S[324].params = [
    { key: 'Lr', label: 'Length of the rulers', min: 40, max: 120, step: 1, value: 80, unit: 'mm' },
    { key: 'L', label: 'Length of an arm (pivot to pin)', min: 20, max: 100, step: 1, value: 58, unit: 'mm' },
    { key: 'd0', label: 'Least opening (pivot lines)', min: 6, max: 40, step: 0.5, value: 10, unit: 'mm' },
    { key: 'd1', label: 'Greatest opening', min: 8, max: 60, step: 0.5, value: 26, unit: 'mm' }
  ];
  S[324].feasible = p => p.d1 <= p.d0 ? 'The greatest opening must exceed the least.' : p.d1 >= p.L * 0.95 ? 'The arms are too short for that opening.' :
    (p.Lr / 2 - 4) - Math.sqrt(p.L * p.L - p.d0 * p.d0) < -p.Lr / 2 + 2 ? 'The arms are too long: at the least opening the pins run off the left ends of the rulers.' : p.d0 < 7 ? 'The rulers would overlap: the opening must exceed their width.' : null;
})();
