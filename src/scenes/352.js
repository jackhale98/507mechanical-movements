/* No. 352: the Chinese (differential) windlass, another arrangement: the rope winds on the larger part of the barrel as it unwinds from the smaller, and the weight hangs in the bight between two pulleys. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure (front view): an A-frame; across it the windlass barrel, larger on the left, smaller on the right, turned by a
     handspike through its end; from each part a rope rises to a pulley hung under the frame's head, and between the pulleys the
     rope sags in a bight in which the weight's hook rides. Turning the barrel winds the rope on the large part (it comes down to
     the front of it) and unwinds it from the small part (it goes up from the back), so the bight is shortened by (R − r) per
     radian: a very slow lift, a large purchase. Exact: the hook hangs where the rope over both pulleys and under the hook's
     sheave has the length left. */
  S[352] = m => {
    const { R, r, turns } = m.params, rp = 2.2, rh = 1.6, xl = -11, xr = 11, Phi = turns * TAU;
    const xA = xl - rp, xB = xr + rp, ph = t => Phi * (0.5 - 0.5 * Math.cos(t));
    m.baseSpeed = 0.35;
    let yP = 50;   // the pulleys' height under the frame's head: Brown's, or higher where the winding needs the room
    const nodes = yH => [{ c: [xA, 0], r: 0 }, { c: [xl, yP], r: rp, s: -1 }, { c: [0, yH], r: rh, s: 1 }, { c: [xr, yP], r: rp, s: -1 }, { c: [xB, r * 0.0 + 0], r: 0 }];
    const len = yH => K.loopPath(nodes(yH), false).len;
    // the rope's length against the hook's height, tabulated once; the hook's height for a length is read back from it
    { const lenAt = (P, y) => { yP = P; return len(y); }; let P = 50; while (P < 160 && lenAt(P, R + 16) - lenAt(P, P - rp - rh - 1.5) < (R - r) * Phi) P += 1; yP = P; }
    const yLo = R + 14, yHi = yP - rp - rh - 0.6, NT = 240, tl = []; for (let i = 0; i <= NT; i++) tl.push(len(yLo + (yHi - yLo) * i / NT));
    const yOfLen = L => { let lo = 0, hi = NT; if (L >= tl[0]) return yLo; if (L <= tl[NT]) return yHi; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (tl[mid] > L) lo = mid; else hi = mid; }
      const u = (tl[lo] - L) / (tl[lo] - tl[hi]), h = (yHi - yLo) / NT; let y = yLo + h * (lo + u); for (let k = 0; k < 2; k++) y += (len(y) - L) * h / (tl[lo] - tl[hi]); return y; };
    const y0 = R + 16, L0 = len(y0);
    let mt = NaN, my = 0; const yHook = t => { if (t !== mt) { mt = t; my = yOfLen(L0 - (R - r) * ph(t)); } return my; };
    const xL0 = -30, xL1 = -6, xS1 = 24, ySpan = 70;
    m.drawUnder(R2 => { const yb = -24; R2.ground(-44, yb, 44, yb);
      R2.poly([[-40, yb], [-34, yb], [-2, yP + 14], [-6, yP + 16]], 'wood', 1.1); R2.poly([[40, yb], [34, yb], [2, yP + 14], [6, yP + 16]], 'wood', 1.1);
      R2.poly(K.arcPts(0, yP + 12, 7, 0, PI, 12), 'wood', 1.1);
      R2.rect(-36, -0.8, 72, 1.6, 'steel', 0.9);
      for (const x of [xl, xr]) R2.line(x, yP, x * 0.45, yP + 10, 1.2); });
    m.drawOver(R2 => { const t = m.phase(), a = ph(t), yH = yHook(t), g = R2.g;
      // the barrel: large part and small part, seen side-on, their surfaces running with the turn (near face down as it winds)
      K.drumSide(R2, (xL0 + xL1) / 2, 0, xL1 - xL0, 2 * R, -a, { r: R, fill: 'wood', shaft: false, pitch: 2.2 });
      K.drumSide(R2, (xL1 + xS1) / 2, 0, xS1 - xL1, 2 * r, -a, { r, fill: 'wood', shaft: false, pitch: 2.2 });
      // rope coils: on the large part a band that grows as it winds, on the small part one that shrinks
      const coil = (x0, x1, rad) => { for (let x = x0; x < x1; x += 1.3) { R2.line(x, -rad, x + 1.1, rad, 1.6, 'band'); R2.line(x, -rad, x + 1.1, rad, 0.4); } };
      const wL = Math.min(xL1 - xL0 - 1, 4 + 1.3 * R * a / 6), wS = Math.max(1.3, 13 - 1.3 * r * a / 6);
      coil(Math.max(xL0 + 0.3, xA - wL / 2), Math.min(xL1 - 1.4, xA + wL / 2), R); coil(Math.max(xL1 + 0.3, xB - wS / 2), Math.min(xS1 - 1.4, xB + wS / 2), r);
      // the handspike through the barrel's end, turning with it (seen end-on it foreshortens)
      const Lh = 16, cz = Math.cos(a + 0.4), sz = Math.sin(a + 0.4);
      R2.rect(xL0 - 3.4, -Lh * Math.abs(cz) - 0.01, 2.2, 2 * Lh * Math.abs(cz) + 0.02, 'wood', 1);
      // the rope: down the front of the large part, over the left pulley, under the hook's sheave, over the right pulley, down behind the small part
      const rope = K.loopPath(nodes(yH), false);
      R2.rope(rope.pts.map(q => q[0] === xB && q[1] === 0 ? [xB, r] : q), 0.9);
      for (const x of [xl, xr]) { R2.circle(x, yP, rp, 'iron', 1); R2.circle(x, yP, 0.6, 'paper', 0.7); }
      R2.circle(0, yH, rh, 'iron', 0.9); R2.line(0, yH, 0, yH - 5, 1.2); R2.weight(0, yH - 5, 10, 10);
    });
    // ---- what must hold
    const t = () => m.phase();
    m.rel('the bight between the pulleys shortens by (R − r) for each radian the barrel turns', () => ph(t()), () => len(yHook(t())), -(R - r), 2e-3, () => Math.sin(t()) > 0.1);
    m.touch('the rope keeps its length: wound on, wound off and in the bight', () => Math.abs(len(yHook(t())) - (L0 - (R - r) * ph(t()))), 2e-3);
    m.touch('the weight never reaches the pulleys nor the barrel', () => Math.max(0, yHook(t()) - (yP - rp - rh - 1)) + Math.max(0, R + 15.5 - yHook(t())), 1e-9);
    m.measure('Weight raised per turn', () => '≈ ' + (TAU * (R - r) / 2).toFixed(1) + ' mm (rope shortened ' + (TAU * (R - r)).toFixed(1) + ')');
    m.setView(-44, -28, 44, yP + 22);
    m.analysis = {
      input: { label: 'Barrel', unit: '°', fn: () => ph(t()) * 180 / PI }, cycle: TAU,
      outputs: [{ label: 'Weight (height)', unit: 'mm', fn: () => yHook(t()) }],
      keys: ['travel', 'ratio'],
      notes: ['With the runs nearly upright the weight rises about π(R − r) per turn: half the shortening, the bight being doubled. The purchase grows as R and r are made nearer alike.']
    };
  };
  S[352].params = [
    { key: 'R', label: 'Large part of the barrel, radius', min: 4, max: 10, step: 0.25, value: 7, unit: 'mm' },
    { key: 'r', label: 'Small part, radius', min: 2, max: 8, step: 0.25, value: 3.5, unit: 'mm' },
    { key: 'turns', label: 'Turns wound each way', min: 0.5, max: 3, step: 0.1, value: 1.5, unit: '' }
  ];
  S[352].feasible = p => p.r >= p.R - 0.5 ? 'The small part must be smaller than the large part, or the weight does not rise.' : null;
})();
