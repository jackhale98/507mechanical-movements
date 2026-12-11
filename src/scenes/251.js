/* No. 251: pile-driver release hook. Hoisted into the slot B, the hooks' upper ends are pressed together, their jaws open and the weight W falls. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth, clamp } = K;
  const rotP = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  function bis(ok, lo, hi, n = 40) { if (ok(lo)) return lo; for (let i = 0; i < n; i++) { const mid = (lo + hi) / 2; if (ok(mid)) hi = mid; else lo = mid; } return hi; }
  /* Brown's front view: the weight W, guided between the uprights, hangs by the T-head of its stem from the jaws of the two hooks A,
     pivoted on a carrier hoisted by the rope; springs keep the hooks closed. The slot B in the top beam is wider below than above:
     hoisted into it, the hooks' horns meet its sloping sides and are pressed inward, the jaws (below the pivots) swing out, and W
     drops on the pile. Lowered again, the jaws ride over the bevelled top of the head, spring shut under it, and W is hoisted anew.
     Each hook's angle is the least that keeps its horn out of the slot's side and its jaw out of the head (both found by contact).
     The slot is drawn a little wider below than Brown's so that the horns enter it rather than strike the beam. */
  const fn = (o = {}) => m => {
    const P = Object.assign({}, m.params, o), dp = 3.8, horn = [-3.3, P.horn], jaw = [2.1, -4.7], fw = P.flange, T = o.period ?? 12, g = 60;
    const Wh = 24, Ww = 10.3, stem = 3.5, yLow = Wh + stem + 4.7, lift = P.lift, yB = yLow + lift + horn[1] - 3, bT = 6, sw0 = 7.8, sw1 = 2.4;
    const slotX = y => sw0 + (sw1 - sw0) * clamp((y - yB) / bT, 0, 1);     // half-width of the slot B at height y (inside the beam)
    // left hook, in world coordinates, for carrier height Yc and opening a (the right hook is its mirror)
    const pivot = Yc => [-dp, Yc], at = (q, Yc, a) => { const r = rotP(q, -a); return [-dp + r[0], Yc + r[1]]; };
    const hornOut = (Yc, a) => { const h = at(horn, Yc, a); return h[1] > yB - 0.01 && h[0] < -slotX(h[1]); };            // horn inside the beam's solid
    const head = yu => [[-1.0, yu + 2.0], [-fw, yu + 0.8], [-fw, yu], [-0.7, yu], [-0.7, yu - stem], [0.7, yu - stem], [0.7, yu], [fw, yu], [fw, yu + 0.8], [1.0, yu + 2.0]];
    const aSlot = Yc => bis(a => !hornOut(Yc, a), 0, 0.8);
    const aHead = (Yc, yu) => bis(a => { const j = at(jaw, Yc, a); return !K.pointIn(head(yu), j[0], j[1]); }, 0, 0.8);
    const clear = 0.25, freeAt = Yc => at(jaw, Yc, aSlot(Yc))[0] < -fw - clear;   // the jaws have let go of the head
    // the carrier's height through the cycle: hoist, pause, lower (a little past the grip, so the jaws snap under the head), back to the grip
    let yTop = yLow + lift; { let lo = yLow, hi = yB + bT; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (freeAt(mid)) hi = mid; else lo = mid; } yTop = hi + 0.35; }
    const Yc = t => { const u = mod(t, T); return yLow + (yTop - yLow) * (smooth((u - 0.5) / 4) - smooth((u - 5.5) / 4)) - 0.6 * (smooth((u - 8.6) / 0.6) - smooth((u - 9.4) / 0.8)); };
    let tr = 0; for (let i = 0; i <= 4000; i++) { const t = 0.5 + 5 * i / 4000; if (freeAt(Yc(t))) { tr = t; break; } }
    const jawY = y => at(jaw, y, aSlot(y))[1];                    // held, W hangs on the jaw tips
    const yuRel = jawY(Yc(tr)), tLand = tr + Math.sqrt(2 * (yuRel - (yLow - 4.7)) / g);
    const yu = t => { const u = mod(t, T); if (u < 0.5 || u >= 9.9) return yLow - 4.7; if (u < tr) return jawY(Yc(t)); return Math.max(yLow - 4.7, yuRel - g / 2 * (u - tr) ** 2); };  // underside of the head's flange
    const held = t => { const u = mod(t, T); return u > 0.5 && u < tr - 0.005; };
    const alpha = t => { const y = Yc(t); return Math.max(aSlot(y), held(t) ? 0 : aHead(y, yu(t))); };
    m.baseSpeed = 1;
    const carrier = m.kin(0, 0, 0, 2); carrier.label = 'carrier';
    m.draw(carrier, R => { R.rect(-6.4, 9.4, 12.8, 0.9, 'iron', 1); const blk = [[-3, 9.4], [3, 9.4], [3, 7.6], [1.8, 6.6], [1.6, 4.4], [0.6, 3.2], [0.6, 1.4], [2.6, 1.4], [dp + 1.1, -0.6], [dp + 0.6, -2.4], [-dp - 0.6, -2.4], [-dp - 1.1, -0.6], [-2.6, 1.4], [-0.6, 1.4], [-0.6, 3.2], [-1.6, 4.4], [-1.8, 6.6], [-3, 7.6]];
      R.poly(blk, 'iron', 1.1); R.hatchPoly(blk, 1.0); R.poly(blk, null, 1.1); R.circle(0, 11.6, 1.2, null, 1.6); R.line(0, 10.3, 0, 10.4, 1); });
    m.script(carrier, t => ({ x: 0, y: Yc(t), a: 0 }));
    // a hook: pivot, horn arching up and out to its tip, jaw below turned in under the head
    const hookPts = (() => { const out = [], inn = [], n = 22;
      for (let i = 0; i <= n; i++) { const u = i / n, c = [horn[0] * Math.pow(u, 0.9) - 4.3 * Math.sin(PI * u) * (1 - 0.3 * u), horn[1] * u], wd = 0.9 - 0.4 * u; out.push([c[0] - wd, c[1]]); inn.push([c[0] + wd, c[1]]); }
      const jawSide = [[1.1, -0.6], [1.0, -3.6], [jaw[0] - 0.1, jaw[1] + 0.9], [jaw[0], jaw[1]], [-0.1, jaw[1] - 0.2], [-1.0, -3.4]];
      return [[-1.0, -0.4]].concat(out, inn.reverse(), jawSide); })();
    const mkHook = side => { const h = m.kin(0, 0, 0, 3); h.label = side < 0 ? 'left hook' : 'right hook';
      m.draw(h, R => { R.poly(hookPts, 'steel', 1.05); R.circle(0, 0, 0.6, 'paper', 0.9); });
      m.script(h, t => side < 0 ? { x: -dp, y: Yc(t), a: -alpha(t) } : { x: dp, y: Yc(t), a: PI + alpha(t) }); return h; };
    // the right hook is the left one turned half round about the vertical: drawn mirrored
    const hl = mkHook(-1), hr = m.kin(0, 0, 0, 3); hr.label = 'right hook';
    m.draw(hr, R => { R.g.scale(-1, 1); R.poly(hookPts, 'steel', 1.05); R.circle(0, 0, 0.6, 'paper', 0.9); });
    m.script(hr, t => ({ x: dp, y: Yc(t), a: alpha(t) }));
    const wt = m.kin(0, 0, 0, 1); wt.label = 'W';
    m.draw(wt, R => { const yh = 0; R.poly(head(yh), 'iron', 1.05); R.rect(-Ww, yh - stem - Wh, 2 * Ww, Wh, 'wood', 1.2);
      for (const sy of [yh - stem - 3, yh - stem - Wh + 3]) { R.circle(-Ww, sy, 1, 'wood', 1); R.circle(Ww, sy, 1, 'wood', 1); }
      R.text('W', 0, yh - stem - Wh * 0.3, { size: 13 }); });
    m.script(wt, t => ({ x: 0, y: yu(t), a: 0 }));
    m.drawUnder(R => { const top = yB + bT;
      R.rect(-Ww - 2.6, -6, 1.6, top + 6, 'wood', 1); R.rect(Ww + 1, -6, 1.6, top + 6, 'wood', 1);
      R.rect(-4, -6, 8, 6, 'wood', 1); R.text('pile', 6.5, -3.5, { size: 9 });
      R.ground(-16, -6, 16, -6); });
    m.drawOver(R => { const top = yB + bT, t = m.phase(), y = Yc(t);
      const beamL = [[-15, yB], [-sw0, yB], [-sw1, top], [-15, top]], beamR = beamL.map(([x, yy]) => [-x, yy]); R.poly(beamL, 'wood', 1.1); R.poly(beamR, 'wood', 1.1);
      R.line(0, top + 6, 0, y + 12.8, 1.6); R.text('B', 4.6, top - 2.5, { size: 11 });
      R.text('A', -9.6, y + 12, { size: 10 }); R.text('A', 9.6, y + 12, { size: 10 });
      const u = mod(t, T); R.text(u <= 0.5 ? 'the jaws have closed under the head' : u < tr ? 'hoisting W' : u < tLand ? 'released: W falls' : u < 5.5 ? 'W has struck the pile' : u < 9.9 ? 'hooks lowered onto the head' : 'the jaws have closed under the head', 0, -9.5, { size: 10 });
    });
    // checks
    const hornGap = t => { const y = Yc(t), a = alpha(t), h = at(horn, y, a); return h[1] < yB ? 1e9 : h[0] + slotX(h[1]); };
    m.touch('the horns never enter the beam', mm => Math.max(0, -hornGap(mm.phase())), 1e-6);
    m.touch('opened by the slot, the horns bear on its sides', mm => { const t = mm.phase(), y = Yc(t); return aSlot(y) > 1e-6 && aSlot(y) >= alpha(t) - 1e-9 ? hornGap(t) : 0; }, 0.01);
    m.touch('while W is hoisted the jaws bear under its head', mm => { const t = mm.phase(); return held(t) ? at(jaw, Yc(t), alpha(t))[1] - yu(t) : 0; }, 1e-6);
    const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, u = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2, 0, 1); return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy); };
    m.touch('the jaws never cut into the head', mm => { const t = mm.phase(), j = at(jaw, Yc(t), alpha(t)), h = head(yu(t)); if (!K.pointIn(h, j[0], j[1])) return 0; let d = 1e9; for (let i = 0, k = h.length - 1; i < h.length; k = i++) d = Math.min(d, segD(j, h[k], h[i])); return d; }, 1e-3);
    m.touch('W is let go only when both jaws are clear of its head', () => Math.max(0, at(jaw, Yc(tr), aSlot(Yc(tr)))[0] + fw), 1e-6);
    m.rel('held (before the horns meet B), W rises with the carrier', mm => Yc(mm.phase()), mm => yu(mm.phase()), 1, 0.001, mm => held(mm.phase()) && aSlot(Yc(mm.phase())) === 0);
    m.measure('Hooks', () => (alpha(m.phase()) * 180 / PI).toFixed(1) + '° open');
    m.analysis = { cycle: T, input: { label: 'Time in the cycle', unit: 's', fn: mm => mod(mm.phase(), T) },
      outputs: [{ label: 'Weight W, height', unit: 'mm', fn: mm => yu(mm.phase()) - (yLow - 4.7) }, { label: 'Hooks opened', unit: '°', fn: mm => alpha(mm.phase()) * 180 / PI }], keys: ['travel'],
      extra: [{ label: 'Height of the drop', unit: 'mm', reduce: 'value', fn: () => yuRel - (yLow - 4.7) }] };
    m.setView(...(o.view || [-18, -12, 18, yB + bT + 4]));
  };
  S[251] = fn();
  S[251].note = "Brown's slot B is narrower at its mouth than the hooks' horns stand apart; it is widened there so the horns enter it. The springs that close the hooks are not drawn.";
  S[251].params = [
    { key: 'horn', label: 'Hooks: pivot to horn tip (height)', min: 12, max: 22, step: 0.5, value: 18.3, unit: 'mm' },
    { key: 'flange', label: 'Head of W, half-width', min: 1.6, max: 2.7, step: 0.05, value: 2.3, unit: 'mm' },
    { key: 'lift', label: 'Hoist before the horns meet B', min: 6, max: 20, step: 0.5, value: 14, unit: 'mm' }
  ];
})();
