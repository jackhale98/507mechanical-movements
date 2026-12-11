/* No. 146: a crank-pin on a disk works in a shaped groove in the yoke behind it, so the yoke-bar moves up and down at uniform speed. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod } = K;

  /* Brown's figure: the disk in front, the yoke behind it with its bar above and below, and the groove (dotted, being hidden by the disk)
     in the face of the yoke. With a straight groove this is the plain slotted yoke (simple harmonic motion). Brown notes the groove may
     be shaped to give uniform motion: the yoke then rises at a steady rate for half a turn and falls at the same rate for the other half.
     The groove that does this is the path of the pin seen from the yoke, (e cos q, e sin q - Y(q)): two shallow loops meeting in the
     middle, where the pin crosses over as the yoke reverses. Parameters: crank radius e, uniform (1 = Brown's shaped groove, 0 = straight). */
  const shapedYoke = (o = {}) => m => {
    const e = o.e ?? 22, u = o.uniform ?? 1, Rd = e + 9;
    const tri = q => { const v = mod(q + PI / 2, TAU); return v < PI ? -e + 2 * e * v / PI : 3 * e - 2 * e * v / PI; }; // -e at q = -PI/2, +e at q = PI/2
    const Y = q => (1 - u) * e * Math.sin(q) + u * tri(q);
    const groove = []; for (let i = 0; i <= 360; i++) { const q = i / 360 * TAU; groove.push([e * Math.cos(q), e * Math.sin(q) - Y(q)]); }
    // the groove's two edges: the centre line offset either side by the pin's radius (along the normal)
    const edge = off => groove.map((p, i) => { const a = groove[(i + 359) % 360], b = groove[(i + 1) % 360], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [p[0] - off * dy / L, p[1] + off * dx / L]; });
    const segD = (Q, A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], w = Math.max(0, Math.min(1, ((Q[0] - A[0]) * dx + (Q[1] - A[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(Q[0] - A[0] - w * dx, Q[1] - A[1] - w * dy); };
    m.baseSpeed = 0.7;
    const yoke = m.kin(0, 0, 0, 1); yoke.label = 'yoke';
    const yw = Rd + 9, yh = 11;
    m.draw(yoke, R => { const g = R.g; g.beginPath(); g.moveTo(-yw, -yh); g.lineTo(yw, -yh); g.arcTo(yw + 8, -yh, yw + 8, 0, 8); g.arcTo(yw + 8, yh, yw, yh, 8); g.lineTo(-yw, yh); g.arcTo(-yw - 8, yh, -yw - 8, 0, 8); g.arcTo(-yw - 8, -yh, -yw, -yh, 8); g.closePath(); R.fillStroke('steel', 1.3);
      for (const s of [-1, 1]) R.rect(-3, s > 0 ? yh : -yh - 2 * e - 20, 6, 2 * e + 20, 'steel', 1.2); });
    m.script(yoke, t => ({ x: 0, y: Y(t), a: 0 }));
    const disk = m.kin(0, 0, 0, 2); disk.label = 'disk';
    m.draw(disk, R => { R.circle(0, 0, Rd, 'iron', 1.3); R.circle(0, 0, 7, 'iron', 1.1); R.circle(0, 0, 3.4, 'paper', 1); R.circle(e, 0, 3, 'steel', 1.1); });
    m.script(disk, t => ({ x: 0, y: 0, a: t }));
    m.addPin(disk, m.ground, 0, 0);
    m.drawUnder(R => { for (const s of [-1, 1]) for (const sx of [-1, 1]) R.guide(sx * 3.6, s * (yh + e + 10) - 5, sx * 3.6, s * (yh + e + 10) + 5, sx); });
    m.drawOver(R => { const g = R.g, y = Y(m.phase()); g.save(); g.setLineDash([R.lw(2), R.lw(2.5)]); g.translate(0, y);
      for (const off of [-3.3, 3.3]) { R.path(edge(off), true); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(0.9); g.stroke(); }
      g.restore(); R.text(Math.cos(m.phase()) > 0 ? 'rising steadily' : 'falling steadily', -yw - 12, -Rd - 14, { size: 10, align: 'left' }); });
    const up = mm => { const v = mod(mm.phase() + PI / 2, TAU); return v > 0.03 && v < PI - 0.03; }, down = mm => { const v = mod(mm.phase() + PI / 2, TAU); return v > PI + 0.03 && v < TAU - 0.03; };
    const k = u * 2 * e / PI;
    if (u === 1) { m.rel('the yoke rises 2e/PI per radian, steadily', disk, mm => yoke.body.getPosition().y, k, 0.01, up); m.rel('and falls as steadily', disk, mm => yoke.body.getPosition().y, -k, 0.01, down); }
    m.touch('the crank-pin stays on the groove\'s centre line', mm => { const q = disk.body.getWorldPoint({ x: e, y: 0 }), p = yoke.body.getPosition(), Q = [q.x - p.x, q.y - p.y]; let d = 1e9; for (let i = 0; i < 360; i++) d = Math.min(d, segD(Q, groove[i], groove[i + 1])); return d; }, 0.02);
    m.measure('Stroke', () => (2 * e).toFixed(0) + (u === 1 ? ', at uniform speed' : ''));
    m.setView(-yw - 14, -yh - 2 * e - 16, yw + 14, yh + 2 * e + 16);
  };
  S[146] = shapedYoke();
})();
