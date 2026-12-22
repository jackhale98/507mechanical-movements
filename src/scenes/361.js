/* No. 361: pin clutch for a pulley: the loose pulley on the lower shaft is slid along until a pin on its side meets a pin on the shaft's collar. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth, clamp } = K;
  /* Brown's elevation: the upper shaft's pulley drives, by an open belt, a pulley that is loose on the lower shaft. A pin stands out
     of the loose pulley's right side; a collar fast on the shaft carries another pin at the same radius, pointing back at it. A forked
     lever slides the pulley along the shaft: slid right, its pin comes into the path of the collar's pin and, coming round, drives it;
     slid back, the pins clear and the shaft stops. An end view (seen from the right) is added to show the two pins meeting.
     Timing, in turns of the loose pulley (6 a cycle): put in gear in the half-turn 2.3-2.7, while the pins are well apart; the pulley's
     pin reaches the collar's pin at 3 and drives it two whole turns; the pins slide apart axially exactly at 5, so the shaft stops
     where it started. A load on the shaft is assumed (it stops when let go). */
  S[361] = m => {
    const { rU, rL, rho } = m.params;
    const yU = 22, yL = -14, xb = -4.5, xL0 = -6, wP = 7, lp = 3, rp = 1.1, sh = 3, xPf0 = xL0 + wP / 2, xc = xPf0 + 2 * lp + 0.6, wc = 3;
    const dl = 2 * Math.asin(rp / rho);                                        // pins touching: their centres this angle apart
    const rate = 0.4, NC = 6, T = NC / rate;
    // put in at u 2.3-2.7; out so that the overlap ends exactly at u = 5
    const thr = 0.6 / sh;                                                      // fraction of the slide at which the pins begin to overlap
    let lo = 0, hi = 1; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (smooth(mid) < 1 - thr) lo = mid; else hi = mid; }
    const wS = 0.4, uOut = 5 - wS * lo;
    const shift = u => { const v = mod(u, NC); return sh * (smooth((v - 2.3) / wS) - smooth((v - uOut) / wS)); };
    const ov = u => xPf0 + shift(u) + lp - (xc - lp);                          // axial overlap of the two pins
    const U = t => t * rate;
    const aP = t => TAU * U(t) + PI / 2 - dl;                                  // loose pulley (anticlockwise seen from the right)
    const aU = t => aP(t) * rL / rU;
    const aS = t => { const u = U(t), k = Math.floor(u / NC); return PI / 2 + 2 * TAU * k + TAU * clamp(mod(u, NC) - 3, 0, 2); };
    const driving = t => { const v = mod(U(t), NC); return v > 3.01 && v < 4.99; };
    const out = t => ov(U(t)) < -0.05;
    m.baseSpeed = 1;
    const ex = 54, ey = 4;                                                     // end view centre
    m.drawUnder(R => {
      R.ground(-46, -34, 36, -34);
      for (const x of [-36, 24]) { R.rect(x, -34, 5, 66, 'wood', 1.1); }
      R.text('end view,', ex, ey + rL + 3.6 + 10 * R.px, { size: 8.5 }); R.text('from the right', ex, ey + rL + 3.6, { size: 8.5 });
    });
    m.drawOver(R => {
      const t = m.phase(), u = U(t), ap = aP(t), au = aU(t), as = aS(t), s = shift(u), xL = xL0 + s, o = ov(u);
      // shafts
      R.rect(-44, yU - 1.2, 80, 2.4, 'steel', 1); R.rect(-44, yL - 1.2, 80, 2.4, 'steel', 1);
      K.drumSide(R, -20, yL, 14, 2.4, -as, { r: 1.2, fill: 'steel', shaft: false, pitch: 1.2 });
      K.drumSide(R, -20, yU, 14, 2.4, -au, { r: 1.2, fill: 'steel', shaft: false, pitch: 1.2 });
      // upper pulley (fast) and the belt's near run, moving down
      K.drumSide(R, xb, yU, 6, 2 * rU, -au, { r: rU, fill: 'iron', shaft: false, pitch: 2.4 });
      const yt = yU - rU * 0.2, yb = yL + rL * 0.2, g = R.g;
      // lower pulley with its hub and groove (for the fork), loose on the shaft
      K.drumSide(R, xL, yL, wP, 2 * rL, -ap, { r: rL, fill: 'brass', shaft: false, pitch: 2.4 });
      R.rect(xL - wP / 2 - 5, yL - 3, 5, 6, 'brass', 1); R.rect(xL - wP / 2 - 3.6, yL - 3.6, 1.4, 7.2, null, 0.8);
      R.rect(xb - 1.5, yb, 3, yt - yb, 'band', 1);
      g.save(); g.beginPath(); g.rect(xb - 1.5, yb, 3, yt - yb); g.clip(); const tr = au * rU;
      for (let k = -2; k < 20; k++) { const y = yt - mod(tr, 3) - k * 3 + 3; R.line(xb - 1.5, y, xb + 1.5, y, 0.5); } g.restore();
      // the pulley's pin (on its right side) and the collar with its pin
      const yp = yL + rho * Math.sin(ap), ys = yL + rho * Math.sin(as);
      R.rect(xL + wP / 2, yp - rp, lp, 2 * rp, 'steel', 1);
      K.drumSide(R, xc + wc / 2, yL, wc, 2 * (rho + 2), -as, { r: rho + 2, fill: 'iron', shaft: false, pitch: 2 });
      R.rect(xc - lp, ys - rp, lp, 2 * rp, 'steel', 1);
      // the forked lever: pivot below; its fork rides in the hub's groove
      const P = [xL0 - wP / 2 - 2.9 + 1.4, yL - 20], gx = xL - wP / 2 - 2.9, Ll = 20 - 4.2, la = Math.asin((gx - P[0]) / Ll), F = [P[0] + Ll * Math.sin(la), P[1] + Ll * Math.cos(la)];
      R.line(P[0], P[1], F[0], F[1], 2.2); R.line(F[0] - 0.9 * Math.cos(la), F[1] + 0.9 * Math.sin(la), F[0] + 1.6 * Math.sin(la), F[1] + 1.6 * Math.cos(la), 1.6);
      R.line(P[0], P[1], P[0] - 7, P[1] - 4, 2.2); R.pinAt(P[0], P[1]);
      // end view: the pulley (pin on its face) and the collar's arm and pin
      R.circle(ex, ey, rL, 'brass', 1.1); R.circle(ex, ey, 1.3, 'steel', 1);
      R.g.save(); R.g.translate(ex, ey); R.g.rotate(as); R.rect(0, -1.3, rho, 2.6, 'iron', 1); R.g.restore();
      R.circle(ex + rho * Math.cos(as), ey + rho * Math.sin(as), rp, 'steel', 1);
      const px = ex + rho * Math.cos(ap), py = ey + rho * Math.sin(ap);
      if (o > 0) R.circle(px, py, rp, 'brass', 1); else { g.save(); g.setLineDash([R.lw(2), R.lw(2)]); R.circle(px, py, rp, null, 1); g.restore(); }
      R.arrowArc(ex, ey, rL + 2.5, PI * 1.1, PI * 1.45);
      R.text(o > 0 ? (driving(t) ? 'in gear: the pulley’s pin drives the shaft' : 'in gear') : 'out of gear: the shaft stands', -4, 36, { size: 10 });
    });
    // what must hold
    m.rel('the loose pulley turns the same way as the upper one, rU/rL as fast (open belt)', mm => aU(mm.phase()), mm => aP(mm.phase()), rU / rL, 1e-6);
    m.rel('in gear, the shaft turns with the pulley', mm => aP(mm.phase()), mm => aS(mm.phase()), 1, 1e-6, mm => driving(mm.phase()));
    m.rel('out of gear, the shaft stands', mm => aP(mm.phase()), mm => aS(mm.phase()), 0, 1e-6, mm => out(mm.phase()));
    const gap = t => mod(aS(t) - aP(t), TAU);                                 // how far the pulley's pin is behind the collar's pin
    m.touch('pins never pass through each other while they overlap along the shaft', mm => { const t = mm.phase(); return ov(U(t)) > 0 ? Math.max(0, dl - gap(t) - 1e-9) : 0; }, 1e-6);
    m.touch('while driving, the pins bear on each other', mm => { const t = mm.phase(); return driving(t) ? Math.abs(gap(t) - dl) * rho : 0; }, 1e-6);
    m.touch('the pins overlap along the shaft whenever the shaft turns', mm => { const t = mm.phase(); return driving(t) ? Math.max(0, -ov(U(t))) : 0; }, 1e-9);
    m.measure('Shaft', () => '2 turns in each 6 of the pulley (as timed here)');
    m.analysis = { cycle: T, input: { label: 'Upper shaft', unit: '°', fn: mm => aU(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Lower shaft', unit: '°', fn: mm => aS(mm.phase()) * 180 / PI }, { label: 'Loose pulley along the shaft', unit: 'mm', force: false /* shifted by its lever, not by the shaft */, fn: mm => shift(U(mm.phase())) }],
      keys: ['ratio', 'dwell'],
      notes: ['In gear the shaft turns at the pulley’s speed, rU/rL times the upper shaft’s. The pins meet with a knock: put in gear slowly or with the drive stopped.'] };
    m.setView(-46, -36, 70, 41);
  };
  S[361].params = [
    { key: 'rU', label: 'Upper pulley radius', min: 5, max: 12, step: 0.5, value: 8, unit: 'mm' },
    { key: 'rL', label: 'Loose pulley radius', min: 5, max: 12, step: 0.5, value: 8, unit: 'mm' },
    { key: 'rho', label: 'Radius of the pins', min: 3, max: 7, step: 0.5, value: 5.5, unit: 'mm' }
  ];
  S[361].feasible = p => p.rho > p.rL - 1.2 ? 'The pins would stand beyond the pulley’s rim.' : null;
  S[361].note = 'Brown’s figure shows the lever but not where the pins are; here the pin is on the pulley’s right side and the collar, fast on the shaft, carries the other. A load on the shaft is assumed, so it stops when the pins part.';
})();
