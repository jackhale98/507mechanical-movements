/* No. 199: lantern mangle rack: a lantern pinion with pins round less than half its circumference drives a frame one way by its upper rack and back by its lower. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp } = K;

  /* Brown's figure: a frame guided by rollers above and below, with an opening whose upper edge is toothed downward and lower edge
     upward; a lantern pinion turning on a fixed axis in the opening has five pins on a part (less than half) of its circumference; its
     plain half faces the other rack. Turning steadily (clockwise here), its pins pass over the top and drive the frame to the right, then
     pass under the bottom and drive it back; between, the frame stands.
     Exact: while pins are in mesh the frame moves rp per radian (pitch circle on pitch line); the rack teeth are not drawn by eye but
     carved: each tooth is cut back wherever any pin passes in the whole cycle (the envelope of the pins' cycloidal paths relative to the
     frame), so the pins can never cut into a tooth and bear on the flanks as they drive. The first tooth of each rack (Brown's "large
     tooth") is left longer, as far as the pins allow. */
  const lanternRack = (o = {}) => m => {
    const rp = o.rp ?? 7, zf = o.zf ?? 12, nPin = o.pins ?? 5, D = TAU / zf, p = rp * D, rpin = o.rpin ?? 0.85, E = nPin * D;
    const ha = 1.2, hb = rpin + 1.2, haBig = 3.2; // tooth addendum (toward the pinion), gap depth past the pitch line, the large tooth
    m.baseSpeed = o.speed ?? 1.2;
    const xF = ph => { const f = mod(ph, TAU); return f < PI ? rp * clamp(f, 0, E) : rp * (E - clamp(f - PI, 0, E)); };
    const beta = j => PI / 2 + (j + 0.5) * D;                       // pin j's angle at phase 0 (j = 0 leads)
    const pinW = (ph, j) => { const a = beta(j) - ph; return [rp * Math.cos(a), rp * Math.sin(a)]; };
    // carve the racks: for x along the frame, the tooth surface (distance from the pitch line toward the pinion) for top (+1) and bottom (-1)
    const x0 = -nPin * p - 2.5 * p, x1 = 2.5 * p, NX = 700, dx = (x1 - x0) / NX;
    const carve = sg => { const lim = new Float64Array(NX + 1).fill(ha);
      // the large tooth: the one met first (top rack: on the right of the first space; bottom rack: on the left of its first space)
      for (let i = 0; i <= NX; i++) { const x = x0 + i * dx; if (sg > 0 ? (x > -0.5 * p && x < 0.6 * p) : (x < -(nPin - 0.5) * p && x > -(nPin + 0.6) * p)) lim[i] = haBig; }
      for (let k = 0; k < 2400; k++) { const ph = k / 2400 * TAU, f = xF(ph);
        for (let j = 0; j < nPin; j++) { const P = pinW(ph, j), cx = P[0] - f, d = rp - sg * P[1]; // d: the pin centre's distance from this rack's pitch line, positive toward the pinion
          if (d > haBig + rpin + 0.1) continue; const i0 = Math.max(0, Math.floor((cx - rpin - x0) / dx)), i1 = Math.min(NX, Math.ceil((cx + rpin - x0) / dx));
          for (let i = i0; i <= i1; i++) { const ddx = x0 + i * dx - cx; if (Math.abs(ddx) >= rpin) continue; const reach = d - Math.sqrt(rpin * rpin - ddx * ddx); lim[i] = Math.min(lim[i], reach - 0.05); } } }
      return lim; };
    const limT = carve(1), limB = carve(-1);
    const rackPoly = (lim, sg) => { const pts = [[x0, sg * (rp + hb + 2.5)]]; for (let i = 0; i <= NX; i++) { const v = Math.max(-hb, lim[i]); pts.push([x0 + i * dx, sg * (rp - v)]); } pts.push([x1, sg * (rp + hb + 2.5)]); return pts; };
    const topT = rackPoly(limT, 1), botT = rackPoly(limB, -1);
    // the frame, in its own coordinates: an H-shaped plate, the opening (ends clear the pinion), the two racks
    const Rf = rp + rpin + 0.9, FW = (x1 - x0) + 10, FH = 2 * (rp + hb + 7), xc = (x0 + x1) / 2;
    const frame = m.kin(0, 0, 0, 1); frame.label = 'frame';
    m.draw(frame, R => { const g = R.g, l = xc - FW / 2, r = xc + FW / 2, t = FH / 2;
      const c = ((t - 3) ** 2 - 25) / 10, Ra = c + 5, ea = Math.atan2(t - 3, -c); // Brown's hollowed ends
      g.beginPath(); g.moveTo(l, t); g.lineTo(r, t); g.lineTo(r, t - 3); g.arc(r + c, 0, Ra, PI - Math.atan2(t - 3, c), PI + Math.atan2(t - 3, c), false); g.lineTo(r, -t); g.lineTo(l, -t); g.lineTo(l, -(t - 3));
      g.arc(l - c, 0, Ra, -Math.atan2(t - 3, c), Math.atan2(t - 3, c), false); g.closePath(); R.fillStroke('iron', 1.2); void ea;
      // opening: the racks' tooth lines with half-round ends clearing the pinion's disc at both ends of the stroke
      const yb = rp + hb + 2.5; g.beginPath(); g.moveTo(x0, yb); g.lineTo(x1, yb); g.arc(Math.min(x1, 0), 0, Rf + 0.4, PI / 2, -PI / 2, true); g.lineTo(x0, -yb); g.arc(Math.max(x0, -nPin * p), 0, Rf + 0.4, -PI / 2, PI / 2, true); g.closePath(); g.fillStyle = R.colors.paper; g.fill(); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(1.1); g.stroke();
      R.poly(topT, 'iron', 1.1); R.poly(botT, 'iron', 1.1); });
    m.script(frame, ph => ({ x: xF(ph), y: 0, a: 0 }));
    // the lantern pinion: a half-disc carrying the pins round its curved edge, the plain half opposite
    const pin = m.kin(0, 0, 0, 3); pin.label = 'lantern pinion'; // its disc is in front of the racks' plane: drawn see-through
    const mid = beta((nPin - 1) / 2);
    m.draw(pin, R => { const g = R.g; g.save(); g.globalAlpha = 0.5; g.beginPath(); g.arc(0, 0, Rf, mid - PI / 2, mid + PI / 2); g.closePath(); R.fillStroke('steel', 1.2); g.restore();
      for (let j = 0; j < nPin; j++) R.circle(rp * Math.cos(beta(j)), rp * Math.sin(beta(j)), rpin, 'brass', 1); R.circle(0, 0, 1.6, 'paper', 1); });
    m.script(pin, ph => ({ x: 0, y: 0, a: -ph }));
    m.addPin(pin, m.ground, 0, 0);
    const rr = 3.2; m.drawUnder(R => { for (const x of [xc - FW / 2 + rp * E + 3 + rr, xc + FW / 2 - 3 - rr]) for (const s of [1, -1]) { R.circle(x, s * (FH / 2 + rr), rr, 'steel', 1.1); R.pinAt(x, s * (FH / 2 + rr)); } });
    m.drawOver(R => { const f = mod(m.phase(), TAU); R.text(f < E ? 'pins on the upper rack: the frame moves right' : f < PI ? 'out of gear: the frame stands' : f < PI + E ? 'pins on the lower rack: back to the left' : 'out of gear: the frame stands', -nPin * p / 2, -FH / 2 - 2 * rr - 3.5, { size: 11 }); });

    // checks
    const inT = mm => { const f = mod(mm.phase(), TAU); return f > 0.02 && f < E - 0.02; }, inB = mm => { const f = mod(mm.phase(), TAU); return f > PI + 0.02 && f < PI + E - 0.02; };
    const fx = mm => frame.body.getPosition().x;
    m.rel('pins on the upper rack: the frame moves right, rp per radian of the pinion (turning clockwise)', mm => -mm.phase(), fx, -rp, 1e-6, inT);
    m.rel('pins on the lower rack: the frame moves back at the same speed', mm => -mm.phase(), fx, rp, 1e-6, inB);
    m.rel('between, the frame stands', mm => -mm.phase(), fx, 0, 1e-6, mm => !inT(mm) && !inB(mm) && Math.abs(mod(mm.phase(), PI) - E) > 0.02 && mod(mm.phase(), PI) > 0.02);
    // contact, measured on the carved outline: no pin inside a tooth; while in gear some pin bears on a flank
    const gap = mm => { const ph = mm.phase(), f = xF(ph); let worst = 1e9; for (let j = 0; j < nPin; j++) { const P = pinW(ph, j), cx = P[0] - f;
        for (const [lim, sg] of [[limT, 1], [limB, -1]]) { const i0 = Math.max(0, Math.floor((cx - 2 - x0) / dx)), i1 = Math.min(NX, Math.ceil((cx + 2 - x0) / dx));
          for (let i = i0; i <= i1; i++) { const yy = sg * (rp - Math.max(-hb, lim[i])); worst = Math.min(worst, Math.hypot(x0 + i * dx - cx, yy - P[1]) - rpin); } } } return worst; };
    m.touch('no pin ever cuts into a tooth', mm => Math.min(0, gap(mm)), 1e-9);
    m.touch('while in gear a pin bears on a tooth', mm => inT(mm) || inB(mm) ? Math.max(0, gap(mm)) : 0, 0.25);
    m.measure('Stroke', () => (rp * E).toFixed(2) + ' = ' + nPin + ' pitches of the rack, each way');
    m.setView(xc - FW / 2 - 9, -FH / 2 - 2 * rr - 7, xc + FW / 2 + 9 + rp * E, FH / 2 + 2 * rr + 1);
    const deg = 180 / PI;
    m.analysis = {
      input: { label: 'Lantern pinion', unit: '°', fn: mm => mm.phase() * deg },
      outputs: [{ label: 'Frame', unit: 'mm', fn: mm => xF(mm.phase()) }],
      keys: ['travel', 'ratio', 'dwell']
    };
  };
  S[199] = m => lanternRack(m.params)(m);
  S[199].params = [
    { key: 'rp', label: 'Pitch radius of the pins', min: 4, max: 12, step: 0.1, value: 7, unit: 'mm' },
    { key: 'zf', label: 'Pin spaces in a full circle', min: 8, max: 20, step: 1, value: 12, unit: '' },
    { key: 'pins', label: 'Pins', min: 2, max: 9, step: 1, value: 5, unit: '' }
  ];
  S[199].feasible = p => p.pins >= p.zf / 2 ? 'The pins must cover less than half the pinion, or it would drive both racks at once.' : 2 * Math.PI * p.rp / p.zf < 2.4 ? 'The pins would be too close together.' : null;
})();
