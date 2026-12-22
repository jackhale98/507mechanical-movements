/* No. 476: Lansdell's steam siphon pump: two suction legs B, B join in a fork into the discharge C; the steam jet A, entering at the fork, drives the water up C in an unbroken current. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: an inverted fork: the two legs B, B come up and join into the discharge pipe C; the steam pipe A comes in from the
     side, curls round and enters at the crotch of the fork, its nozzle pointing up C, so it stands out of the water's way. Working as
     No. 475: the jet's momentum, given to the water as the steam condenses, carries it up C, and the water follows up both legs. By
     weight, what goes up C is the water from both legs and the steam. */
  S[476] = m => {
    const { ratio, wC, wB } = m.params, xL = 16, yF = 0, yC1 = 40, yBot = -42, wl = -36, wN = 2;
    const leg = sg => { const p = [[sg * xL, yBot]]; for (let i = 0; i <= 16; i++) { const a = (sg > 0 ? 0 : PI) + sg * (PI / 2) * i / 16; p.push([xL * Math.cos(a), yF - xL + xL * Math.sin(a)]); } return p; };
    const ms = 5, mw = ratio * ms, vB = mw / 2 / (wB * wB), vC = (mw + ms) / (wC * wC);   // round pipes: speeds as the flow (as water) ÷ the bore squared
   
    const L1 = leg(-1), L2 = leg(1), noz = [0, yF + 1];
    const along = (P, s) => { for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= l) return [a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l]; s -= l; } return P[P.length - 1]; };
    const plen = P => { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; };
    const C = [[0, yF], [0, yC1]];
    m.baseSpeed = 1;
    m.drawUnder(R => { const g = R.g;
      g.fillStyle = R.colors.water; g.fillRect(-36, yBot - 8, 72, wl - yBot + 8); R.line(-36, wl, 36, wl, 0.7);
      // the steam pipe A: in from the side, behind the right-hand leg, turned up into the fork's crotch, its nozzle pointing up C
      const sp = [[36, -16], [4, -16]].concat(K.arcPts(4, -12, 4, -PI / 2, -PI, 8)).concat([noz]);
      const sp1 = [[36, -16], [xL + wB / 2 + 1.5, -16]], sp2 = [[xL - wB / 2 - 1.5, -16]].concat(sp.slice(1));
      for (const q of [sp1, sp2]) { R.polyline(q, 'ink', (wN + 1.2) / R.px); R.polyline(q, 'accent', wN / R.px); }
      for (const P of [L1, L2, C]) { const w = P === C ? wC : wB; R.polyline(P, 'ink', (w + 3) / R.px); R.polyline(P, 'iron', (w + 2.4) / R.px); } for (const P of [L1, L2, C]) R.polyline(P, 'water', (P === C ? wC : wB) / R.px);
      R.polyline([[0, -6], noz], 'ink', (wN + 1.2) / R.px); R.polyline([[0, -6.2], noz], 'accent', wN / R.px);
      R.text('A', 30, -12, { size: 11 }); R.text('B', -xL - 6, -24, { size: 11 }); R.text('B', xL + 6, -24, { size: 11 }); g.fillStyle = R.colors.paper; g.fillRect(-wC, yC1, 2 * wC, wC); R.line(-wC / 2 - 1.4, yC1, wC / 2 + 1.4, yC1, 1);   // C’s end, cut square
       R.text('C', wC / 2 + 6, yC1 - 4, { size: 11 }); });
    m.drawOver(R => { const t = m.phase(), g = R.g;
      g.save(); g.globalAlpha = 0.5; R.poly([[noz[0] - 0.8, noz[1]], [noz[0] + 0.8, noz[1]], [wC / 2 * 0.6, noz[1] + 14], [-wC / 2 * 0.6, noz[1] + 14]], 'faint', 0.1); g.restore();
      g.strokeStyle = R.colors.paper; g.lineWidth = R.lw(1.2);
      for (const [P, v] of [[L1, vB], [L2, vB], [C, vC]]) { const Lp = plen(P); for (let j = 0; j < 12; j++) { const s = K.mod(v * t * 2 + j * Lp / 12, Lp), a = along(P, s), b = along(P, Math.min(Lp, s + 2)); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); } }
      R.text('water up both legs B and on up C', 0, yBot - 12, { size: 9.5 }); });
    // ---- what must hold
    m.touch('what goes up C is the water from both legs and the steam, by weight', () => vC * wC * wC - (2 * vB * wB * wB + ms), 1e-9);
    m.touch('the nozzle stands in the crotch, in line with C, leaving the water its way round it', () => Math.abs(noz[0]) + Math.max(0, wN + 2 - wC), 1e-9);
    m.touch('both legs dip below the water', () => Math.max(0, yBot + 2 - wl), 1e-9);
    m.setView(-38, yBot - 18, 40, yC1 + 7);
    m.analysis = {
      input: { label: 'Time', unit: 's', fn: mm => mm.phase() }, cycle: 10,
      outputs: [{ label: 'Water drawn up both legs so far', unit: 'mm³', fn: mm => PI / 4 * mw * 2 * mm.phase() }],
      keys: ['ratio'],
      extra: [{ label: 'Speed up C ÷ speed up each leg', unit: '×', reduce: 'value', fn: () => vC / vB }, { label: 'Bore area of C ÷ of both legs', unit: '×', reduce: 'value', fn: () => wC * wC / (2 * wB * wB) }, { label: 'Steam in what goes up C, by weight', unit: '%', reduce: 'value', fn: () => 100 / (ratio + 1) }],
      notes: ['Entering at the fork, the jet pipe stands outside the water’s path, so the current up C is unbroken, as Brown says; the two legs draw from both sides.']
    };
  };
  S[476].params = [
    { key: 'ratio', label: 'Water drawn per weight of steam', min: 4, max: 20, step: 1, value: 10, unit: '' },
    { key: 'wC', label: 'Discharge C, bore', min: 5, max: 10, step: 0.5, value: 7, unit: 'mm' },
    { key: 'wB', label: 'Each leg, bore', min: 3, max: 8, step: 0.5, value: 5, unit: 'mm' }
  ];
})();
