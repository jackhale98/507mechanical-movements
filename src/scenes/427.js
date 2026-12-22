/* No. 427: rotary engine with the shaft eccentric to the cylinder: the pistons slide through rolling packings in the hub but are kept radial to the cylinder by rings on the heads. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  /* Brown's figure: the cylinder; the shaft B in fixed bearings above its centre; the hub C on the shaft, touching the cylinder at
     the top, between the exhaust (left, arrow up) and steam (right, arrow down) passages; two pistons A, A passing through rolling
     packings a, a in the hub, kept radial to the cylinder by rings (dotted) on hubs on the cylinder-heads. So each piston always
     lies on a line through the cylinder's centre O and through its packing, its outer edge on the cylinder; it slides in and out
     of the hub as the hub turns, and the packing (a slotted roller) rolls to let it lean. The hub turns clockwise: the steam,
     between the line of contact at the top and the piston ahead, drives that piston round. The fixed hub on each head, on which
     the ring turns, is pierced for the shaft (which lies off its centre). */
  // the piston's length: from the least that stays in its packing at the bottom to the most that clears the shaft at the top
  const least = e => 2 * e + 2, most = (Rc, e) => Rc - e - 3.5, LV = (Rc, e, pl) => least(e) + (most(Rc, e) - least(e)) * pl / 100;
  S[427] = m => {
    const { Rc, e, pl } = m.params, rh = Rc - e, Lv = LV(Rc, e, pl), B = [0, e], tv = 2.2, rpk = 2.3, rs = 1.8, rho = Rc - Lv;
    const th = (t, k) => PI / 2 - 0.7 - t + k * PI;                     // the packings' places on the hub (clockwise)
    const pk = (t, k) => [B[0] + rh * Math.cos(th(t, k)), B[1] + rh * Math.sin(th(t, k))];
    const psi = (t, k) => { const p = pk(t, k); return Math.atan2(p[1], p[0]); };
    const rIn = ph => e * Math.sin(ph) + Math.sqrt(rh * rh - e * e * Math.cos(ph) ** 2);
    const region = (a0, a1) => { const n = Math.max(4, Math.ceil(Math.abs(a1 - a0) * 20)), out = [], inn = []; for (let i = 0; i <= n; i++) { const p = a0 + (a1 - a0) * i / n; out.push([Rc * Math.cos(p), Rc * Math.sin(p)]); inn.push([rIn(p) * Math.cos(p), rIn(p) * Math.sin(p)]); } return out.concat(inn.reverse()); };
    const area = pts => { let A = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) A += (pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]); return Math.abs(A) / 2; };
    const cw = (t, k) => K.mod(PI / 2 - psi(t, k), TAU);               // how far clockwise from the top each piston is
    const dp = 0.1;
    const spaces = t => { const c = [0, 1].map(k => cw(t, k)).sort((x, y) => x - y); return { st: c[0] > dp ? [PI / 2 - c[0], PI / 2 - dp] : null, ex: c[1] < TAU - dp ? [PI / 2 + dp - TAU, PI / 2 - c[1]] : null, mid: [PI / 2 - c[1], PI / 2 - c[0]] }; };
    const steamA = t => { const s = spaces(t).st; return s ? area(region(s[0], s[1])) : 0; };
    // the steam taken in since the start: what the space holds now, and the full space cut off each time a piston passes the top
    const full = area(region(-PI / 2, PI / 2 - dp)), taken = t => Math.floor((t + 0.7) / PI) * full + steamA(t);
    m.baseSpeed = 0.7;
    const hub = m.kin(B[0], B[1], 0, 2); hub.label = 'hub C';
    m.draw(hub, R => { R.circle(0, 0, rh - 0.1, 'iron', 1.2); R.circle(0, 0, rh - 3, null, 0.5); R.circle(0, 0, rs + 1, 'steel', 1); R.circle(0, 0, rs * 0.45, 'paper', 0.8); R.rect(-0.5, rs, 1, 1, 'ink', 0.3); });
    m.script(hub, t => ({ x: B[0], y: B[1], a: th(t, 0) }));
    m.addPin(hub, m.ground, B[0], B[1]);
    const vanes = [0, 1].map(k => { const v = m.kin(0, 0, 0, 3); v.label = 'piston A';
      m.draw(v, R => { R.rect(rho, -tv / 2, Lv - 0.1, tv, 'brass', 1.1); R.hatchRect(rho, -tv / 2, Lv - 0.1, tv, 1); R.rect(rho, -tv / 2, Lv - 0.1, tv, null, 1.1); R.circle(rho, 0, 1.1, 'brass', 0.9); });
      m.script(v, t => ({ x: 0, y: 0, a: psi(t, k) })); return v; });
    const packs = [0, 1].map(k => { const p = m.kin(0, 0, 0, 4); p.label = 'rolling packing a';
      m.draw(p, R => { R.circle(0, 0, rpk, 'steel', 1.1); R.g.save(); R.path(K.arcPts(0, 0, rpk, 0, TAU, 24)); R.g.clip(); R.rect(-rpk, -tv / 2, 2 * rpk, tv, 'brass', 0.8); R.g.restore(); R.circle(0, 0, rpk, null, 1.1); });
      m.script(p, t => { const q = pk(t, k); return { x: q[0], y: q[1], a: psi(t, k) }; }); return p; });
    m.drawUnder(R => { const t = m.phase(), sp = spaces(t);
      R.poly([[-Rc - 3, -Rc + 2], [-Rc - 7, -Rc - 6], [Rc + 7, -Rc - 6], [Rc + 3, -Rc + 2]], 'iron', 1.1); R.ground(-Rc - 11, -Rc - 6, Rc + 11, -Rc - 6);
      R.circle(0, 0, Rc + 3.5, 'iron', 1.2); R.hatchPoly(K.arcPts(0, 0, Rc + 3.5, 0, TAU, 64), 1.6);
      for (const s of [-1, 1]) { const a = PI / 2 - s * (dp + 0.06), x0 = Rc * Math.cos(a), y0 = Rc * Math.sin(a), xo = s * 7.5;
        const q = [[x0, y0 - 0.4], [x0 + s * 3.5, y0 - 0.4], [xo + s * 2.6, Rc + 9], [xo - s * 0.2, Rc + 9], [x0 + s * 0.2, y0 + 1.5]];
        R.poly([[xo - s * 2.2, Rc + 1], [xo + s * 4.8, Rc + 1], [xo + s * 4.8, Rc + 9], [xo - s * 2.2, Rc + 9]], 'iron', 1); R.poly(q, 'paper', 0.8); fillA(R, q, s > 0 ? 'accent' : 'faint', 0.45); }
      R.circle(0, 0, Rc, 'paper', 1.2);
      if (sp.st) fillA(R, region(sp.st[0], sp.st[1]), 'accent', 0.45);
      if (sp.ex) fillA(R, region(sp.ex[0], sp.ex[1]), 'faint', 0.4);
      fillA(R, region(sp.mid[0], sp.mid[1]), 'accent', 0.16);
      // the fixed hub on the cylinder-head (dotted), with the rings on it; the shaft passes through it off its centre
    });
    m.drawOver(R => { const t = m.phase();
      const g = R.g; g.save(); g.setLineDash([R.lw(2), R.lw(2)]); R.circle(0, 0, rho - 1.1, null, 0.8); R.circle(0, 0, rho + 1.1, null, 0.8); g.restore(); R.centre(0, 0, 3);
      R.text('C', rh * 0.55 * Math.cos(-2.4) + B[0], B[1] + rh * 0.55 * Math.sin(-2.4), { size: 11 }); R.text('B', B[0] + 4.4, B[1] + 1.5, { size: 10 });
      for (const k of [0, 1]) { const ps = psi(t, k), r = Rc - 4, q = pk(t, k); R.text('A', r * Math.cos(ps) + 3 * Math.cos(ps + PI / 2), r * Math.sin(ps) + 3 * Math.sin(ps + PI / 2), { size: 10 }); R.text('a', q[0] + 3.4 * Math.cos(ps - PI / 2), q[1] + 3.4 * Math.sin(ps - PI / 2), { size: 10 }); }
      R.arrowArc(B[0], B[1], 6.5, 0.2 * PI, -0.2 * PI);
      R.text('exhaust', -8, Rc + 11.5, { size: 8 }); R.text('steam', 8, Rc + 11.5, { size: 8 }); });
    // ---- what must hold
    m.touch('the hub touches the cylinder at the top (throw + hub radius = bore)', () => e + rh - Rc, 1e-9);
    m.touch('each piston’s outer edge is on the cylinder', mm => Math.max(...vanes.map(v => { const q = v.body.getWorldPoint({ x: rho + Lv, y: 0 }); return Math.abs(Math.hypot(q.x, q.y) - Rc); })), 1e-9);
    m.touch('each piston passes through its packing (the packing lies on the piston’s line, between its ends)', mm => Math.max(...[0, 1].map(k => { const q = pk(mm.phase(), k), ps = vanes[k].body.getAngle(), along = q[0] * Math.cos(ps) + q[1] * Math.sin(ps), off = -q[0] * Math.sin(ps) + q[1] * Math.cos(ps);
      return Math.abs(off) + Math.max(0, rho + 1.5 - along, along - Rc); })), 1e-9);
    m.touch('each piston’s inner end stays on its ring (radius ' + rho.toFixed(1) + ' about the cylinder’s centre)', mm => Math.max(...vanes.map(v => { const q = v.body.getWorldPoint({ x: rho, y: 0 }); return Math.abs(Math.hypot(q.x, q.y) - rho) + Math.hypot(v.body.getPosition().x, v.body.getPosition().y); })), 1e-9);
    m.touch('the pistons’ inner ends clear the shaft', mm => Math.max(...[0, 1].map(k => { const ps = psi(mm.phase(), k); return Math.max(0, rs + 1.2 + 0.5 - Math.hypot(rho * Math.cos(ps) - B[0], rho * Math.sin(ps) - B[1])); })), 1e-9);
    m.rel('the hub turns steadily clockwise', mm => -mm.phase(), hub, 1, 1e-6);
    m.touch('the steam space grows as the hub turns (it drives the piston ahead)', mm => { const t = mm.phase(), c = Math.min(cw(t, 0), cw(t, 1)); if (c < 0.3 || c > PI - 0.2) return 0; return steamA(t + 0.01) < steamA(t) ? 1 : 0; }, 0.5);
    m.measure('Piston’s length', () => Lv.toFixed(1) + ' mm');
    m.measure('Piston’s slide in its packing, each turn', () => (2 * e).toFixed(1) + ' mm');
    m.setView(-Rc - 13, -Rc - 8, Rc + 13, Rc + 13);
    m.analysis = {
      force: false, // no force block: the steam presses straight on pistons that turn with the shaft (no linkage between them to analyse), and the outputs here are the parts it does not drive; its turning effort is in the notes
      input: { label: 'Shaft (clockwise)', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Piston’s lean on the hub (piston angle − packing angle)', unit: '°', fn: mm => K.wrap(psi(mm.phase(), 0) - th(mm.phase(), 0)) * 180 / PI }, { label: 'Steam taken in', unit: 'mm²', fn: mm => taken(mm.phase()) }],
      keys: ['travel', 'ratio'],
      notes: ['The pistons turn with the shaft and the steam presses straight on them: the turning moment is p × the cylinder’s depth × the steam taken in per radian of the shaft (ideal; the slope of that curve), so there is no linkage between steam and shaft for a force block to work through.', 'Being kept radial to the cylinder, the pistons meet its wall square all round and need no spring to follow it; the rolling packings take up the lean between piston and hub, which is greatest at the sides.']
    };
  };
  S[427].params = [
    { key: 'Rc', label: 'Cylinder radius', min: 24, max: 34, step: 1, value: 26, unit: 'mm' },
    { key: 'e', label: 'Shaft above the cylinder’s centre', min: 3, max: 6.5, step: 0.5, value: 6, unit: 'mm' },
    { key: 'pl', label: 'Piston length (0: just long enough for its packing, 100: just clears the shaft)', min: 0, max: 100, step: 5, value: 80, unit: '%' }
  ];
  S[427].feasible = p => least(p.e) > most(p.Rc, p.e) ? 'The shaft is too far off the centre: pistons long enough to stay in their packings at the bottom would strike it at the top.' : null;
})();
