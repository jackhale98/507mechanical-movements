/* No. 448. Merged from scenes-fixes-b.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, deg, clamp, smooth, cc, arcPts, band } = K;
  const V = (x, y) => ({ x, y });
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const wp = (part, x = 0, y = 0) => { const p = part.body.getWorldPoint(V(x, y)); return [p.x, p.y]; };
  // a kinematic bar drawn from its origin along +x, scripted to run between two moving points
  const kbar = (m, L, w, fill, holes, z = 2) => { const b = m.kin(0, 0, 0, z); m.draw(b, R => R.link(L, w, fill, holes ?? [0, L], null, [])); return b; };
  const between = (p, q) => ({ x: p[0], y: p[1], a: Math.atan2(q[1] - p[1], q[0] - p[0]) });
  /* ---------------- 448: lift pump ----------------
     Brown: the handle on a bracket at the top right works the pump rod; the bucket (piston) has a valve opening upward, and there is a
     second valve at the foot of the barrel. Up-stroke: foot valve opens, bucket valve shuts; water follows the bucket up and the water above
     it runs out of the spout. Down-stroke: foot valve shuts, bucket valve opens and the bucket goes down through the water. */
  S[448] = m => {
    const { a, sw, wb } = m.params, H = [a, 28], b = 30, dl = deg(-32), Lam = deg(sw), Lr = 46, sill = 7;
    const lam = t => -Lam * Math.sin(t);
    const pin = l => [H[0] - a * Math.cos(l), H[1] - a * Math.sin(l)];
    const yp = t => { const q = pin(lam(t)); return q[1] - Math.sqrt(Lr * Lr - q[0] * q[0]); }; // top of the bucket's bail
    const vel = t => (yp(t + 1e-3) - yp(t - 1e-3)) / 2e-3;
    const v0 = 1.2, upOpen = t => smooth(clamp(vel(t) / v0, 0, 1)), dnOpen = t => smooth(clamp(-vel(t) / v0, 0, 1));
    const vmax = a * Lam * 1.02, knobY = t => H[1] + b * Math.sin(lam(t) + dl);
    // the foot valve's seat, low enough for the valve to open without touching the bucket
    const seat = (() => { let s = 0; for (let i = 0; i < 180; i++) { const t = i / 180 * TAU; s = Math.min(s, yp(t) - 9.2 - (4.4 + 3 * upOpen(t)) - 0.6); } return s; })(), stroke = (() => { let lo = 1e9, hi = -1e9; for (let i = 0; i < 180; i++) { const y = yp(i / 180 * TAU); lo = Math.min(lo, y); hi = Math.max(hi, y); } return hi - lo; })();
    m.baseSpeed = 1.6;
    const handle = m.kin(H[0], H[1], 0, 4); handle.label = 'handle';
    m.draw(handle, R => { const gg = R.g; gg.save(); gg.rotate(PI); R.link(a, 3, 'iron', [0, a], null, []); gg.restore(); gg.save(); gg.rotate(dl); R.link(b, 3, 'iron', [0], null, []); R.circle(b, 0, 2.4, 'iron', 1.1); gg.restore(); });
    m.script(handle, t => ({ x: H[0], y: H[1], a: lam(t) }));
    const buck = m.kin(0, yp(0) + 1.8, 0, 3); buck.label = 'bucket';
    m.draw(buck, R => { R.g.beginPath(); R.g.arc(0, -5, 3.2, 0, PI); R.g.strokeStyle = R.colors.ink; R.g.lineWidth = R.lw(1.6); R.g.stroke();
      R.rect(-wb + 0.2, -11, 2 * wb - 0.4, 5, 'brass', 1.1); R.rect(-2.6, -11, 5.2, 5, 'water', 0.8); R.hatchRect(-wb + 0.2, -9.5, 2 * wb - 0.4, 1.2, 0.8); });
    m.script(buck, t => ({ x: 0, y: yp(t) + 1.8, a: 0 })); // body origin 1.8 above the bail's top
    const rod = m.kin(0, 0, 0, 5); m.draw(rod, R => R.rect(0, -0.6, Lr, 1.2, 'steel', 0.8));
    m.script(rod, t => { const q = pin(lam(t)); return between([0, yp(t)], q); });
    const waterFill = (R, x, y, w, h) => { R.g.fillStyle = R.colors.water; R.g.fillRect(x, y, w, h); };
    const wall = (R, x, y, w, h) => { R.rect(x, y, w, h, 'iron', 1); R.hatchRect(x, y, w, h, 1.2); };
    const spEnd = [-23, 3.4];
    m.drawUnder(R => { const t = m.phase(), v = vel(t), flow = Math.max(0, v) / vmax, gg = R.g;
      // the well below ground, and the suction pipe dipping into it
      waterFill(R, -26, -68, 52, 6); R.ground(-42, -50, -3, -50); R.ground(3, -50, 48, -50); R.line(-26, -62, 26, -62, 0.6);
      waterFill(R, -2.4, -66, 4.8, 66 + seat); R.line(-2.6, -66, -2.6, seat - 1, 1.4); R.line(2.6, -66, 2.6, seat - 1, 1.4);
      // barrel and head, full of water up to the spout's sill
      waterFill(R, -wb, seat - 1, 2 * wb, 3 - seat); waterFill(R, -10, 2, 20, sill - 2);
      for (const sg of [-1, 1]) wall(R, sg > 0 ? wb : -wb - 2.2, seat - 1, 2.2, 3 - seat);
      for (const sg of [-1, 1]) { wall(R, sg > 0 ? 10 : -12.2, 0.6, 2.2, 18); wall(R, sg > 0 ? wb : -12.2, 0.6, 12.2 - wb, 1.6); R.rect(sg > 0 ? 9 : -13.2, 18.6, 4.2, 1.4, 'iron', 1); }
      // the spout, cut through: a short pipe out of the head's left side, sloping down
      R.poly([[-12.2, sill - 1.8], [spEnd[0], spEnd[1] - 1.8], [spEnd[0], spEnd[1] + 4.6], [-12.2, sill + 4.6]], 'iron', 1);
      R.poly([[-12.2, sill], [spEnd[0], spEnd[1]], [spEnd[0], spEnd[1] + 2.8], [-12.2, sill + 2.8]], 'paper', 0.6);
      if (flow > 0.01) { gg.fillStyle = R.colors.water; gg.beginPath(); gg.moveTo(-12.2, sill); gg.lineTo(spEnd[0], spEnd[1]); gg.lineTo(spEnd[0], spEnd[1] + 2.4 * flow); gg.lineTo(-12.2, sill + 2.4 * flow); gg.fill(); }
      // the bracket for the handle
      R.poly([[9, 20], [12.2, 20], [H[0] + 1.6, H[1] - 2], [H[0] - 1.6, H[1] - 2]], 'iron', 1);
      // the stream from the spout into a pail
      R.rect(-32, -50, 13, 9, 'wood', 1); waterFill(R, -31.4, -49.4, 11.8, 5);
      if (flow > 0.01) { const pts = []; for (let i = 0; i <= 12; i++) { const s2 = i / 12; pts.push([spEnd[0] - 0.2 - 2.4 * Math.sqrt(s2), spEnd[1] + 0.8 - (spEnd[1] + 44) * s2]); }
        gg.save(); R.path(pts, false); gg.strokeStyle = R.colors.water; gg.lineWidth = 0.5 + 2 * flow; gg.stroke(); gg.setLineDash([0.6, 2.4]); gg.lineDashOffset = -t * 30; gg.strokeStyle = R.colors.paper; gg.lineWidth = 0.35; gg.stroke(); gg.restore(); }
    });
    m.drawOver(R => { const t = m.phase(), y = yp(t) + 1.8, po = dnOpen(t), fo = upOpen(t), gg = R.g;
      // bucket valve: a clack over the port in the bucket, lifting when the bucket goes down through the water
      gg.save(); gg.translate(0, y - 6 + 2.2 * po); R.rect(-3.4, 0, 6.8, 1.1, 'iron', 1); gg.restore();
      // foot valve: a clack on the seat at the barrel's foot
      R.rect(-wb, seat - 1, wb - 2.6, 1.6, 'iron', 1); R.rect(2.6, seat - 1, wb - 2.6, 1.6, 'iron', 1);
      gg.save(); gg.translate(0, seat + 0.6 + 3 * fo); R.rect(-3.6, 0, 7.2, 1.2, 'iron', 1); R.line(0, 1.2, 0, 3.4, 1); gg.restore();
      const arrow = (x, y0, len) => { R.line(x, y0, x, y0 + len, 1.3, 'accent'); R.path([[x, y0 + len + 1.4], [x - 1, y0 + len - 0.4], [x + 1, y0 + len - 0.4]]); gg.fillStyle = R.colors.accent; gg.fill(); };
      if (fo > 0.3) { arrow(-1.2, seat - 6, 4); arrow(1.2, seat - 6, 4); }
      if (po > 0.3) { arrow(-1.2, y - 15, 4); arrow(1.2, y - 15, 4); }
      const q = pin(lam(t)); R.circle(q[0], q[1], R.lw(3), 'paper', 1); R.pinAt(H[0], H[1]);
      const v = vel(t); const cap = v > 0.3 ? ['up-stroke: foot valve opens, bucket valve shuts,', 'water runs out of the spout'] : v < -0.3 ? ['down-stroke: foot valve shuts, bucket valve opens,', 'water passes up through the bucket'] : [];
      cap.forEach((c, i) => R.text(c, 3, -74 - 5.5 * i, { size: 9.5 }));
    });
    m.touch('bucket valve shut on the up-stroke, foot valve shut on the down-stroke', mm2 => { const t = mm2.phase(); return vel(t) > 0 ? dnOpen(t) : upOpen(t); }, 0.0001);
    m.touch('pump rod keeps its length (handle pin to bucket)', mm2 => { const q = wp(handle, -a, 0), bk = wp(buck); return dist(q, [bk[0], bk[1] - 1.8]) - Lr; }, 0.01);
    m.touch('pushing the handle down lifts the bucket', mm2 => { const t = mm2.phase(), dk = knobY(t + 1e-3) - knobY(t - 1e-3); return Math.max(0, dk * vel(t)); }, 0.0001);
    m.touch('bucket stays inside the barrel, above the foot valve', mm2 => { const yb = wp(buck)[1] - 11; return Math.max(0, seat + 4.4 + 3 * upOpen(mm2.phase()) - yb); }, 0.001);
    m.measure('Water lifted each stroke', () => (PI * wb * wb * stroke).toFixed(0) + ' mm³');
    m.setView(-42, -84, 48, 38);
    m.analysis = {
      input: { label: 'Handle', unit: '°', fn: mm2 => -lam(mm2.phase()) * 180 / PI, effort: { value: 200 * b / 1000, label: 'Hand on the knob, 200 N at ' + b + ' mm' } }, cycle: TAU,
      outputs: [{ label: 'Bucket', unit: 'mm', fn: mm2 => yp(mm2.phase()) }],
      keys: ['travel', 'ma'], ma: { label: 'Pull on the pump-rod ÷ force at the knob, least', scale: b },
      extra: [{ label: 'Water lifted each stroke', unit: 'mm³', reduce: 'value', fn: () => PI * wb * wb * stroke }],
      notes: ['The bucket lifts the water above it and draws up the column below it, so the pull on the rod is the weight of a column as wide as the barrel and as high as from the well to the spout.', 'The air’s pressure drives the water up behind the bucket: it can follow no higher than about 10 m (33 ft) above the well, in practice 7 or 8 m.', 'It gives water only on the up-stroke of the bucket.']
    };
  };
  S[448].params = [
    { key: 'a', label: 'Handle’s short arm, pivot to pump-rod', min: 9, max: 15, step: 0.5, value: 12, unit: 'mm' },
    { key: 'sw', label: 'Handle’s swing each way', min: 16, max: 32, step: 1, value: 28, unit: '°' },
    { key: 'wb', label: 'Barrel radius', min: 5, max: 7.5, step: 0.5, value: 6, unit: 'mm' }
  ];
})();
