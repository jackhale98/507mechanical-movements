/* No. 247: sounding-weight release. When the foot strikes the sea bottom it is pushed up in the rod, tips the catch, and the weight drops off. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth, clamp } = K;
  const rotP = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  /* Brown's section: the rod, hollowed into a chamber near its foot; the ball-shaped weight slides on the rod and rests, by a lip
     at its lower right, on the toe of a catch pivoted in the chamber. A leaf spring at the top of the chamber keeps the catch's
     upper arm to the left, so the toe stands out of the rod. A plunger runs up through the rod's foot; its top lies just under the
     catch's upper arm. When the foot strikes the bottom the rod goes on down a little, the plunger is pushed up relatively, lifts
     the upper arm and turns the catch clockwise, drawing the toe into the rod: the weight falls off the rod, which is hauled up
     without it. Everything is placed by contact: the catch's angle from the plunger's lift (the plunger's top on the arm's edge),
     the weight on the toe until the toe passes its lip, then falling freely to the bottom.
     The cycle: down, strike, release, haul up; a fresh weight is hung on the catch for the next sounding (the old one is left). */
  const fn = (o = {}) => m => {
    const Pm = Object.assign({}, m.params, o), rodW = 2.3, Pv = [0.92, 0], Rb = Pm.R, T = o.period ?? 10, g = 30;
    const cen = [0.5, 3.6], lipY = -6.3, lipX0 = rodW + 0.1, chamber = [-1.3, -7.6, rodW, 8.9];
    // the catch, about its pivot (P = origin), at rest: upper arm up and to the left, toe out through the rod's side
    // the upper arm carries a lug at its left whose flat underside lies on the plunger's top
    const lever = [[-2.12, 6.3], [-1.42, 6.55], [0.45, 0.3], [1.35, -5.5], [1.38 + Pm.toe, -6.3], [1.38 + Pm.toe, -7.0], [0.75, -7.0], [0.5, -5.6], [-0.45, -0.2], [-0.73, 0.9], [-2.1, 0.9], [-2.1, 1.7], [-0.93, 1.7]];
    const edge = [lever[9], lever[10]];                      // the lug's underside, on which the plunger pushes
    const xp = -0.5 - Pv[0];                                  // the plunger top's right-hand corner (where it bears as the lug tilts), relative to P
    const yEdge = (a, x = xp) => { const A = rotP(edge[0], -a), B = rotP(edge[1], -a); return A[1] + (B[1] - A[1]) * (x - A[0]) / (B[0] - A[0]); };
    const gap = 0.15, yp0 = yEdge(0) - gap, sMax = Pm.lift;
    const alphaOf = s => { const want = yp0 + s; if (want <= yEdge(0)) return 0; let lo = 0, hi = 0.5; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (yEdge(mid) < want) lo = mid; else hi = mid; } return (lo + hi) / 2; };
    const toeTip = a => { const q = rotP([1.38 + Pm.toe, -6.3], -a); return [Pv[0] + q[0], Pv[1] + q[1]]; };
    const footTop0 = -11.2, footH = 2.4, bed = -16, Pw0 = bed - (footTop0 - footH);   // P's height when the foot just touches the bottom
    const H = o.high ?? 14;
    // the rod's height above touching: down 0-3 s, on down by sMax 3-3.8, wait, hauled up 5.2-8.4, a fresh weight hung on by 10
    const yr = t => { const u = mod(t, T); return H * (1 - smooth(u / 3)) - sMax * smooth((u - 3) / 0.8) + (H + sMax) * smooth((u - 5.2) / 3.2); };
    const sOf = t => clamp(-yr(t), 0, sMax);                 // plunger pushed up in the rod while the foot is on the bottom
    const aOf = t => alphaOf(sOf(t));
    // the weight rests on the toe while the toe is under its lip; find when it gets off (first time in the cycle)
    let tRel = 0; for (let i = 0; i <= 2000; i++) { const t = 3 + i / 2000 * 1.5; if (toeTip(aOf(t))[0] < lipX0) { tRel = t; break; } }
    const restY = t => Pw0 + yr(t) + (toeTip(aOf(t))[1] - toeTip(0)[1]);   // the weight's own drop: P's height + the toe's sinking
    const wRel = restY(tRel), wLow = lipY + Pv[1];          // weight offset at release; its lip is its lowest point
    const wY = t => { const u = mod(t, T); if (u < tRel) return restY(t); const f = wRel - g / 2 * (u - tRel) ** 2; return Math.max(f, bed - wLow); };
    const fade = t => 1 - smooth((mod(t, T) - 7.6) / 0.8), fresh = t => smooth((mod(t, T) - 8.7) / 0.9);
    m.baseSpeed = 1;
    const rod = m.kin(0, 0, 0, 1); rod.label = 'rod';
    m.draw(rod, R => { const g2 = R.g, body = [[-rodW, -10], [rodW, -10], [rodW, 60], [-rodW, 60]];
      R.poly(body, 'iron', 1.2); R.hatchPoly(body, 1.3); R.poly(body, null, 1.2);
      R.rect(chamber[0], chamber[1], chamber[2] - chamber[0], chamber[3] - chamber[1], 'paper', 1.1);
      R.rect(-1.08, -10, 0.6, 2.4, 'paper', 0.8);
      // the leaf spring, from the chamber's top right corner down onto the catch's upper arm
      const a = aOf(m.phase()), tip = rotP([-1.42, 6.2], -a), c = [Pv[0] + tip[0], Pv[1] + tip[1]];
      g2.beginPath(); g2.moveTo(rodW - 0.3, chamber[3]); g2.quadraticCurveTo(c[0] + 1.6, c[1] + 2.4, c[0] + 0.05, c[1]); g2.strokeStyle = R.colors.ink; g2.lineWidth = R.lw(2.4); g2.stroke(); });
    m.script(rod, t => ({ x: 0, y: Pw0 + yr(t), a: 0 }));
    const cat = m.kin(0, 0, 0, 2); cat.label = 'catch';
    m.draw(cat, R => { R.poly(lever, 'steel', 1); R.circle(0, 0, 0.42, 'paper', 0.9); });
    m.script(cat, t => ({ x: Pv[0], y: Pw0 + yr(t) + Pv[1], a: -aOf(t) }));
    const plg = m.kin(0, 0, 0, 2); plg.label = 'plunger';
    m.draw(plg, R => { const top = yp0 + Pv[1]; R.rect(-1.0, footTop0, 0.5, top - footTop0, 'steel', 0.9); R.rect(-2.2, footTop0 - footH, 3.1, footH, 'iron', 1.1); R.rect(-0.75 - 0.6, footTop0 - 0.1, 1.2, 0.6, 'steel', 0.8); });
    m.script(plg, t => ({ x: 0, y: Pw0 + yr(t) + sOf(t), a: 0 }));
    // the weight, in section: two halves either side of the bore, the right one with its lip
    const halfL = (() => { const out = [], yTop = cen[1] + Math.sqrt(Rb * Rb - (-lipX0 - cen[0]) ** 2), yBot = cen[1] - Math.sqrt(Rb * Rb - (-lipX0 - cen[0]) ** 2);
      const a0 = Math.atan2(yTop - cen[1], -lipX0 - cen[0]), a1 = Math.atan2(yBot - cen[1], -lipX0 - cen[0]) + TAU; return K.arcPts(cen[0], cen[1], Rb, a0, a1, 40); })();
    const halfR = (() => { const s = Math.sqrt(Rb * Rb - (lipX0 - cen[0]) ** 2), a0 = Math.atan2(s, lipX0 - cen[0]), a1 = -PI / 3;
      return K.arcPts(cen[0], cen[1], Rb, a0, a1, 40).concat([[lipX0 + 1.0, lipY], [lipX0, lipY]]); })();
    m.drawOver(R => { const t = m.phase(), y = wY(t), g2 = R.g;
      R.ground(-18, bed, 18, bed); R.text('sea bottom', 11, bed - 3.4, { size: 9 });
      for (const [al, yy] of [[fade(t), y], [fresh(t), restY(t)]]) { if (al < 0.01) continue; g2.save(); g2.globalAlpha = al; g2.translate(0, yy);
        for (const h of [halfL, halfR]) { R.poly(h, 'iron', 1.2); R.hatchPoly(h, 1.3); R.poly(h, null, 1.2); }
        g2.restore(); }
      const u = mod(t, T); R.text(u < 3 ? 'lowered with the weight' : u < tRel ? 'the foot strikes: the catch is tipped' : u < 5.2 ? 'the weight drops off' : u < 8.4 ? 'hauled up without the weight' : 'a fresh weight is hung on the catch', 0, bed - 6.5, { size: 10 });
    });
    // checks
    const toeTopY = t => Pw0 + yr(t) + (toeTip(aOf(t))[1]);
    m.touch('the weight rests on the toe until the toe passes its lip', mm => { const t = mm.phase(), u = mod(t, T); return u < tRel - 0.01 ? (wY(t) + lipY) - toeTopY(t) : 0; }, 1e-6);
    m.touch('released, the toe is inside the rod, clear of the lip', mm => { const t = mm.phase(), u = mod(t, T); return u > tRel && u < 5.2 ? Math.max(0, toeTip(aOf(t))[0] - lipX0) : 0; }, 1e-6);
    m.touch('the plunger lifts the catch only by bearing on its arm', mm => { const s = sOf(mm.phase()), a = alphaOf(s); return a > 0 ? yEdge(a) - (yp0 + s) : 0; }, 1e-6);
    m.touch('the catch stays inside the chamber', mm => { const a = aOf(mm.phase()); let d = 0; for (const q0 of lever) { const q = rotP(q0, -a), x = Pv[0] + q[0], y = Pv[1] + q[1];
      if (y > chamber[1] - 0.01 && x > rodW - 0.01) continue; d = Math.max(d, chamber[0] - x, chamber[1] - y, y - chamber[3]); } return Math.max(0, d); }, 1e-6);
    m.touch('the weight comes to rest on the bottom, not in it', mm => Math.max(0, bed - (wY(mm.phase()) + wLow)), 1e-6);
    m.touch('the plunger rising turns the catch clockwise (never back)', mm => { const s = sOf(mm.phase()); return s > gap + 0.01 ? Math.max(0, alphaOf(s - 0.01) - alphaOf(s)) + (alphaOf(s) > 0 ? 0 : 1) : 0; }, 1e-9);
    m.touch('in every sounding the weight is freed', () => (tRel > 0 ? 0 : 1), 1e-9);
    m.measure('Catch', () => (aOf(m.phase()) * 180 / PI).toFixed(1) + '° from rest');
    m.analysis = { cycle: T, input: { label: 'Time in the cycle', unit: 's', fn: mm => mod(mm.phase(), T) },
      outputs: [{ label: 'Plunger lift in the rod', unit: 'mm', fn: mm => sOf(mm.phase()) }, { label: 'Catch (clockwise)', unit: '°', fn: mm => aOf(mm.phase()) * 180 / PI }, { label: 'Weight height', unit: 'mm', fn: mm => wY(mm.phase()) }],
      keys: ['travel'], extra: [{ label: 'Plunger lift that frees the weight', unit: 'mm', reduce: 'value', fn: () => sOf(tRel) }] };
    m.setView(...(o.view || [-17, bed - 8, 17, Pw0 + H + cen[1] + Rb + 3]));
  };
  S[247] = fn();
  S[247].note = "Brown's figure does not make plain how the plunger works the catch: here its top bears under a lug on the catch's upper arm, and the weight hangs by a lip on the catch's toe. A fresh weight comes down with the rod at each sounding.";
  S[247].params = [
    { key: 'R', label: 'Radius of the weight', min: 5, max: 9, step: 0.1, value: 7.8, unit: 'mm' },
    { key: 'toe', label: 'Toe stands out of the rod by', min: 0.3, max: 1.2, step: 0.05, value: 0.65, unit: 'mm' },
    { key: 'lift', label: 'Plunger travel', min: 0.3, max: 0.8, step: 0.02, value: 0.6, unit: 'mm' }
  ];
})();
