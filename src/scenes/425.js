/* No. 425: rotary engine: an eccentric piston fast on the shaft rolls round the cylinder, touching it at one point; a sliding abutment between the steam and exhaust ports rides on it. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  /* Brown's figure: the cylinder A with the shaft B through its centre, the piston C an eccentric disc on B touching the cylinder
     at one point, the abutment D sliding in a guide at the top between the two ports; steam comes down the right-hand passage,
     the exhaust goes up the left (his arrows), and the piston turns clockwise (his arrow at C). The steam fills the space from the
     abutment, clockwise, to the piston's line of contact, and drives that line on round; the abutment is pressed down on the
     piston (by a spring or the steam behind it) and is pushed up into its guide as the piston passes under it. */
  S[425] = m => {
    const { Rc, e, wd } = m.params, rp = Rc - e, rt = wd / 2, H = 2 * e + 8, lab = H - rt - 1;
    const th = t => PI / 2 - 0.9 - t;                                   // direction of the eccentric's throw (= the line of contact); clockwise
    const cen = t => [e * Math.cos(th(t)), e * Math.sin(th(t))];
    const tipY = t => { const c = cen(t); return c[1] + Math.sqrt((rp + rt) * (rp + rt) - c[0] * c[0]); };   // the abutment's rounded end resting on the piston
    const rIn = (ph, t) => { const d = ph - th(t); return e * Math.cos(d) + Math.sqrt(rp * rp - e * e * Math.sin(d) * Math.sin(d)); };
    const dp = Math.asin((rt + 1.6) / Rc), pw = 0.16;                   // the ports open just either side of the abutment
    const region = (a0, a1, t) => { const n = 40, out = [], inn = []; for (let i = 0; i <= n; i++) { const ph = a0 + (a1 - a0) * i / n; out.push([Rc * Math.cos(ph), Rc * Math.sin(ph)]); inn.push([rIn(ph, t) * Math.cos(ph), rIn(ph, t) * Math.sin(ph)]); } return out.concat(inn.reverse()); };
    const area = pts => { let A = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) A += (pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]); return Math.abs(A) / 2; };
    // steam: from the right-hand side of the abutment clockwise to the line of contact; exhaust: from there on to the left-hand side
    const cut = t => { let c = K.mod(th(t) - PI / 2, TAU); return c; };   // the contact's angle anticlockwise from the top
    const steamPts = t => { const c = cut(t), a0 = PI / 2 + c - TAU, a1 = PI / 2 - dp; return a1 - a0 > 1e-3 ? region(a0, a1, t) : null; };
    const exhPts = t => { const c = cut(t), a0 = PI / 2 + dp - TAU, a1 = PI / 2 + c - TAU; return a1 - a0 > 1e-3 ? region(a0, a1, t) : null; };
    const through = t => cut(t) < dp;                                   // the line of contact between the exhaust port and the abutment: steam blows through
    const steamA = t => { const p = steamPts(t); return p ? area(p) : 0; };
    m.baseSpeed = 0.9;
    const disc = m.kin(0, 0, 0, 2); disc.label = 'piston C (eccentric)';
    m.draw(disc, R => { R.circle(e, 0, rp, 'iron', 1.2); R.circle(e, 0, rp - 1.4, null, 0.5); R.circle(0, 0, 4.6, 'steel', 1.1); R.rect(-0.8, 3, 1.6, 1.6, 'ink', 0.4); R.circle(0, 0, 1.4, 'paper', 0.8); });
    m.script(disc, t => ({ x: 0, y: 0, a: th(t) }));
    m.addPin(disc, m.ground, 0, 0);
    const ab = m.kin(0, 0, 0, 1); ab.label = 'abutment D';
    m.draw(ab, R => { R.poly([[-rt, 0]].concat(K.arcPts(0, 0, rt, PI, TAU, 12), [[rt, lab], [-rt, lab]]), 'brass', 1.1); R.line(-rt + 0.8, 3, -rt + 0.8, lab - 1, 0.5); });
    m.script(ab, t => ({ x: 0, y: tipY(t), a: 0 }));
    m.drawUnder(R => {
      // the cylinder, its guide for the abutment, the two passages, the feet
      R.circle(0, 0, Rc + 4, 'iron', 1.2); R.hatchPoly(K.arcPts(0, 0, Rc + 4, 0, TAU, 64), 1.6);
      R.rect(-rt - 4, Rc - 1, 2 * rt + 8, H + 4, 'iron', 1.1); R.hatchRect(-rt - 4, Rc - 1, 2 * rt + 8, H + 4, 1.4); R.rect(-rt, Rc - 1, 2 * rt, H + 4.2, 'paper', 0.9);
      R.rect(-rt - 1.4, Rc + H + 2.6, 2 * rt + 2.8, 1.6, 'iron', 1);
      for (const s of [-1, 1]) { const a0 = PI / 2 + s * dp, x0 = Rc * Math.cos(a0), xp = s * (rt + 4 + 2.2);
        R.poly([[x0, Rc * Math.sin(a0) - 0.5], [x0 + s * 3.2, Rc * Math.sin(a0) - 0.5], [xp + s * 2.4, Rc + 2], [xp + s * 2.4, Rc + H * 0.8], [xp - s * 0.0, Rc + H * 0.8], [xp, Rc + 3]], 'paper', 0.9); }
      R.poly([[-Rc - 4, -Rc + 2], [-Rc - 8, -Rc - 7], [Rc + 8, -Rc - 7], [Rc + 4, -Rc + 2]], 'iron', 1.1); R.ground(-Rc - 12, -Rc - 7, Rc + 12, -Rc - 7);
      R.circle(0, 0, Rc, 'paper', 1.2);
      const t = m.phase(), sp = steamPts(t), ep = exhPts(t);
      if (sp) fillA(R, sp, 'accent', through(t) ? 0.2 : 0.45); if (ep) fillA(R, ep, 'faint', 0.4);
      for (const s of [-1, 1]) { const a0 = PI / 2 + s * dp, x0 = Rc * Math.cos(a0), xp = s * (rt + 4 + 2.2);
        fillA(R, [[x0, Rc * Math.sin(a0) - 0.5], [x0 + s * 3.2, Rc * Math.sin(a0) - 0.5], [xp + s * 2.4, Rc + 2], [xp + s * 2.4, Rc + H * 0.8], [xp, Rc + H * 0.8], [xp, Rc + 3]], s > 0 ? 'accent' : 'faint', 0.45); }
    });
    m.drawOver(R => { const t = m.phase();
      R.line(rt + 7.4, Rc + H * 0.8 + 6, rt + 7.4, Rc + H * 0.8 + 1, 1.3, 'accent'); R.poly([[rt + 7.4, Rc + H * 0.8], [rt + 6.4, Rc + H * 0.8 + 2], [rt + 8.4, Rc + H * 0.8 + 2]], 'accent', 0.1);
      R.line(-rt - 7.4, Rc + H * 0.8 + 1, -rt - 7.4, Rc + H * 0.8 + 6, 1.3, 'faint'); R.poly([[-rt - 7.4, Rc + H * 0.8 + 7], [-rt - 8.4, Rc + H * 0.8 + 5], [-rt - 6.4, Rc + H * 0.8 + 5]], 'faint', 0.1);
      R.text('steam', rt + 9.5, Rc + H * 0.8 + 4, { size: 8, align: 'left' }); R.text('exhaust', -rt - 9.5, Rc + H * 0.8 + 4, { size: 8, align: 'right' });
      R.text('A', -Rc - 6.5, Rc * 0.55, { size: 12 }); R.text('B', 0, -7, { size: 11 }); R.text('D', rt + 2.5, Rc + H + 6, { size: 11 });
      const c = cen(t); R.text('C', c[0] * 2.1, c[1] * 2.1, { size: 11 });
      R.arrowArc(0, 0, 8, 0.15 * PI, -0.25 * PI); if (through(t) || cut(t) > TAU - dp) R.text('the line of contact passes the abutment', 0, -Rc - 3, { size: 8.5 }); });
    // ---- what must hold
    m.touch('the piston touches the cylinder at one line (its throw + radius = the bore)', mm => { const c = cen(mm.phase()); return Math.hypot(c[0], c[1]) + rp - Rc; }, 1e-9);
    m.touch('the abutment rests on the piston', mm => { const c = cen(mm.phase()), y = ab.body.getPosition().y; return Math.hypot(c[0], y - c[1]) - (rp + rt); }, 1e-9);
    m.touch('the abutment never leaves its guide', mm => Math.max(0, ab.body.getPosition().y + lab - (Rc + H + 2.6), Rc + 4 - (ab.body.getPosition().y + lab), ab.body.getPosition().y - rt - Rc - 1e-9), 1e-9);
    m.touch('the steam side (abutment to the line of contact) grows as the piston turns clockwise', mm => { const t = mm.phase(); return steamA(t + 0.01) + 1e-6 < steamA(t) && cut(t) < TAU - 2 * dp - 0.1 && cut(t) > 2 * dp ? 1 : 0; }, 0.5);
    m.rel('the piston turns with the shaft, clockwise', mm => -mm.phase(), disc, 1, 1e-6);
    m.measure('Abutment’s travel', () => (2 * e).toFixed(1) + ' mm');
    m.setView(-Rc - 18, -Rc - 9, Rc + 18, Rc + H + 11);
    // the space taking steam is let go to the exhaust once a turn; what has been taken in altogether only grows
    const full = steamA(-0.9 - 1e-6), taken = t => -Math.ceil((-0.9 - t) / TAU) * full + steamA(t);
    m.analysis = {
      force: false, // no force block: the steam presses straight on pistons that turn with the shaft (no linkage between them to analyse), and the outputs here are the parts it does not drive; its turning effort is in the notes
      input: { label: 'Shaft (clockwise)', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Abutment D (height)', unit: 'mm', fn: () => ab.body.getPosition().y }, { label: 'Steam taken in (area swept)', unit: 'mm²', fn: mm => taken(mm.phase()) }],
      keys: ['travel', 'accel'],
      notes: ['The steam presses on the face of the eccentric piston between the line of contact and the abutment, and that piston is the shaft’s own: the turning moment is p × the cylinder’s depth × the growth of the steam space per radian of the shaft (ideal), so there is no linkage between steam and shaft for a force block to work through.', 'The abutment rises and falls 2 × the throw each turn and must follow the piston closely, against its own inertia, at speed: the weak point of all engines of this kind.', 'While the line of contact passes under the abutment the steam side is closed (a dead point): a fly-wheel carries it through.']
    };
  };
  S[425].params = [
    { key: 'Rc', label: 'Cylinder radius', min: 20, max: 34, step: 1, value: 26, unit: 'mm' },
    { key: 'e', label: 'Throw of the eccentric piston', min: 4, max: 13, step: 0.5, value: 9, unit: 'mm' },
    { key: 'wd', label: 'Abutment, width', min: 3, max: 8, step: 0.5, value: 5, unit: 'mm' }
  ];
  S[425].feasible = p => p.Rc - p.e < 8 ? 'The piston is too small for the shaft.' : null;
})();
