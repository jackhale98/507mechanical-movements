/* No. 452: double-acting pump: four valves, so each stroke draws in at one end of the cylinder and delivers from the other. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const W = (R, x, y, w, h) => { if (w > 0 && h > 0) { R.g.fillStyle = R.colors.water; R.g.fillRect(x, y, w, h); } };
  const wall = (R, x, y, w, h) => { R.rect(x, y, w, h, 'iron', 1); R.hatchRect(x, y, w, h, 1.2); };
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  /* Brown's figure: the cylinder closed at both ends, the rod through a stuffing-box at the top; the suction passage A on the right with
     the suction valves 1 (upper end) and 2 (lower end), the delivery passage B on the left with the delivery valves 4 (upper) and 3
     (lower). Piston going down: 1 and 3 open, 2 and 4 shut; going up: 4 and 2 open, 1 and 3 shut. Each valve is a flap hinged at the
     top of its port and opens only towards the low-pressure side. On the up-stroke the rod takes up part of the upper end, so that
     stroke delivers the piston's area less the rod's. */
  S[452] = m => {
    const { D, dr, s } = m.params, rc = D / 2, wt = 2, yE = s / 2 + 2.5 + 6, pw = 4, xo = rc + wt, pass = 7, pis = 5;
    const yP = t => s / 2 * Math.cos(t), vP = t => -s / 2 * Math.sin(t);
    const tri = t => { const c = Math.floor(t / TAU), u = t - c * TAU; return { c, u }; };
    // cumulative travel down and up since phase 0 (closed form)
    const down = t => { const { c, u } = tri(t); return c * s + (u < PI ? s / 2 * (1 - Math.cos(u)) : s); };
    const up = t => { const { c, u } = tri(t); return c * s + (u < PI ? 0 : s / 2 * (1 + Math.cos(u))); };
    const delivered = t => D * D * down(t) + (D * D - dr * dr) * up(t);      // through B, in units of (diameter² × length)
    const v0 = s * 0.04, opn = (t, dir) => K.smooth(K.clamp(dir * vP(t) / v0, 0, 1));
    const valves = { 1: { x: rc, y: yE - pw - 1, dir: -1, side: 'in' }, 2: { x: rc, y: -yE + 1, dir: 1, side: 'in' }, 4: { x: -xo, y: yE - pw - 1, dir: 1, side: 'out' }, 3: { x: -xo, y: -yE + 1, dir: -1, side: 'out' } };
    // valve k opens when the piston moves with sign dir (1: piston up; -1: down)
    const state = t => ({ 1: opn(t, -1), 3: opn(t, -1), 2: opn(t, 1), 4: opn(t, 1) });
    m.baseSpeed = 1.3;
    const piston = m.kin(0, 0, 0, 3); piston.label = 'piston';
    m.draw(piston, R => { R.rect(-rc, -pis / 2, 2 * rc, pis, 'brass', 1.1); R.hatchRect(-rc, -pis / 2, 2 * rc, 1.2, 1); R.rect(-dr / 2, pis / 2, dr, yE + 20, 'steel', 1); });
    m.script(piston, t => ({ x: 0, y: yP(t), a: 0 }));
    m.drawUnder(R => { const t = m.phase(), y = yP(t);
      // water fills the cylinder each side of the piston, the ports, both passages and the pipes
      W(R, -xo - pass, -yE, 2 * (xo + pass), 2 * yE); W(R, -xo - pass, yE + wt, pass - 2, 20); W(R, xo + 1.5, -yE - 30, pass - 3, 30);
      // cylinder walls with their ports, the end covers, the outer walls, the stuffing box
      for (const x0 of [-xo, rc]) { wall(R, x0, -yE + 1 + pw, wt, 2 * yE - 2 - 2 * pw); wall(R, x0, yE - 1, wt, 1); wall(R, x0, -yE, wt, 1); }
      wall(R, -xo - pass - wt, yE, 2 * (xo + pass + wt) - pass - wt, wt); wall(R, xo + pass, -yE - wt, wt, 2 * yE + 2 * wt);
      wall(R, -xo - pass - wt, -yE - wt, 2 * xo + pass + wt + 1.5, wt); wall(R, xo + pass - 1.5, -yE - wt, 1.5 + wt, wt);
      wall(R, -xo - pass - wt, -yE - wt, wt, 2 * yE + wt);
      wall(R, -xo - pass - wt, yE + wt, wt, 20); wall(R, -xo - 2, yE + wt, wt, 20);
      wall(R, xo - 0.5, -yE - 30, 2, 30 - wt); wall(R, xo + pass - 1.5, -yE - 30, 2, 30 - wt);
      R.rect(-dr / 2 - 3, yE + wt, 6 + dr, 5, 'iron', 1); R.rect(-dr / 2 - 4.5, yE + wt + 5, 9 + dr, 1.6, 'iron', 1);
      R.text('B', -xo - pass - 7, yE + 12, { size: 12 }); R.text('A', xo + pass + 7, -yE - 18, { size: 12 }); R.text('to the engine', 3, yE + 26, { size: 8.5, align: 'left' }); });
    m.drawOver(R => { const t = m.phase(), st = state(t), v = vP(t), gg = R.g;
      for (const k of [1, 2, 3, 4]) { const q = valves[k], o = st[k], hx = q.side === 'in' ? q.x : q.x, hy = q.y + pw, ang = -PI / 2 - 0.9 * o;
        gg.save(); gg.translate(hx, hy); gg.rotate(ang); R.rect(0, -0.6, pw + 0.8, 1.2, 'iron', 0.9); gg.restore(); R.circle(hx, hy, 0.6, 'iron', 0.6);
        R.text(String(k), q.x + (q.x > 0 ? wt + 3 : -3), q.y + pw / 2 + (k === 1 || k === 4 ? -9.5 : 9.5), { size: 10 }); }
      if (Math.abs(v) > 0.3) { const dn = v < 0; arrow(R, 0, dn ? 8 : -8, 0, dn ? 1 : -1, 'accent');
        // where the water goes
        if (dn) { arrow(R, xo + 3.5, yE - 9, xo + 3.5, yE - 4); arrow(R, rc - 1, yE - 3, rc - 5, yE - 3); arrow(R, -rc + 1, -yE + 3, -xo - 2, -yE + 3); arrow(R, -xo - 3.5, -yE + 4, -xo - 3.5, -yE + 10); }
        else { arrow(R, xo + 3.5, -yE + 9, xo + 3.5, -yE + 4); arrow(R, rc - 1, -yE + 3, rc - 5, -yE + 3); arrow(R, -rc + 1, yE - 3, -xo - 2, yE - 3); arrow(R, -xo - 3.5, yE - 4, -xo - 3.5, yE + 3); }
        arrow(R, xo + 3.5, -yE - 26, xo + 3.5, -yE - 19); arrow(R, -xo - 3.5, yE + 12, -xo - 3.5, yE + 19); }
      R.text(v < -0.3 ? 'down: 1 and 3 open, 2 and 4 shut' : v > 0.3 ? 'up: 4 and 2 open, 1 and 3 shut' : '', 0, -yE - 40, { size: 10 }); });
    // ---- what must hold
    m.touch('a valve is open only when the water on its far side is the lower in pressure (suction valves inward, delivery outward)', mm => { const t = mm.phase(), st = state(t), v = vP(t);
      return v < 0 ? st[2] + st[4] : st[1] + st[3]; }, 1e-4);
    m.touch('one suction valve and one delivery valve open on every stroke', mm => { const t = mm.phase(), st = state(t), v = vP(t); if (Math.abs(v) < 2 * v0) return 0; return v < 0 ? 2 - st[1] - st[3] : 2 - st[2] - st[4]; }, 1e-4);
    m.rel('down-stroke: B delivers the piston’s area × travel', mm => yP(mm.phase()), mm => delivered(mm.phase()), -D * D, 0.01, mm => vP(mm.phase()) < -0.05);
    m.rel('up-stroke: B delivers (piston’s area − rod’s) × travel', mm => yP(mm.phase()), mm => delivered(mm.phase()), D * D - dr * dr, 0.01, mm => vP(mm.phase()) > 0.05);
    m.touch('the piston never covers a port', mm => Math.max(0, Math.abs(yP(mm.phase())) + pis / 2 - (yE - pw - 1)), 1e-9);
    m.measure('Up-stroke delivers', () => (100 * (1 - (dr / D) ** 2)).toFixed(0) + '% of the down-stroke');
    m.setView(-xo - pass - 22, -yE - 46, xo + pass + 22, yE + 30);
    m.analysis = {
      input: { label: 'Rod’s double stroke, down and up', unit: '%', fn: mm => 100 * K.mod(mm.phase() / TAU, 1) },
      outputs: [{ label: 'Piston', unit: 'mm', fn: mm => yP(mm.phase()) }, { label: 'Water delivered so far', unit: 'mm³', force: false, fn: mm => PI / 4 * (delivered(mm.phase()) - delivered(0)) }],
      keys: ['travel'],
      extra: [{ label: 'Up-stroke delivery ÷ down-stroke', unit: '%', reduce: 'value', fn: () => 100 * (1 - (dr / D) ** 2) }],
      notes: ['The force on the piston ÷ its area is the pressure it works against: on a 75 mm (3 in) barrel each kN is 2.3 bar, a head of about 23 m of water.', 'Both strokes deliver, so the flow is twice a single-acting pump’s of the same size and far steadier; the up-stroke gives a little less, by the rod’s area.']
    };
  };
  S[452].params = [
    { key: 'D', label: 'Cylinder bore', min: 12, max: 26, step: 1, value: 20, unit: 'mm' },
    { key: 'dr', label: 'Rod diameter', min: 2, max: 8, step: 0.5, value: 4, unit: 'mm' },
    { key: 's', label: 'Stroke', min: 16, max: 36, step: 1, value: 30, unit: 'mm' }
  ];
  S[452].feasible = p => p.dr >= p.D * 0.6 ? 'The rod is nearly as thick as the piston: the up-stroke would deliver almost nothing.' : null;
})();
