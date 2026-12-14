/* No. 501: mercurial (siphon) barometer: the column in the closed long leg is held up by the air's pressure on the open short leg; and the wheel barometer, a float in the short leg turning a pointer. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  /* Brown's figure: the bent tube, its long leg closed at the top with the scale of inches beside it, the short leg turned up at the
     bottom and open. The column in the long leg (vacuum above it) stands as high above the short leg's level as the air can hold up:
     about 30 in. When the pressure changes by dh inches, the long leg's level moves A_s/(A_l + A_s)·dh and the short leg's the rest
     the other way (the mercury only moves from one leg to the other). The long leg is drawn broken: its lower part at one scale, the
     top (27 to 33 in) three times larger, so the small movements of the column can be seen. Brown also describes the weather-glass:
     the same tube behind a dial, a float on the short leg's mercury hung from a cord over a pulley on the pointer's spindle, with a
     lighter counterweight on the other end; that is drawn on the right, worked by the same air. The pressure wanders slowly. */
  const U1 = 2, U2 = 6, H0 = 27, YB = 12;                                                     // lower scale; magnified top from 27 in at y = 12
  const Y = H => H < H0 - 0.5 ? H * U1 : YB + (H - H0) * U2;
  S[501] = m => {
    const { ratio, rp } = m.params, Al = 1, As = ratio, fL = As / (Al + As), fS = Al / (Al + As), p0 = 29.75;
    const p = t => p0 + 1.0 * Math.sin(t) + 0.25 * Math.sin(3 * t + 1), dp = t => Math.cos(t) + 0.75 * Math.cos(3 * t + 1);
    const HL = t => p0 + fL * (p(t) - p0), HS = t => -fS * (p(t) - p0);                         // the two levels in inches above the short leg's mean level
    const rl = 1.8, rs = rl * Math.sqrt(ratio), xl = 0, xs = 12, Hb = -7, Htop = 33, ub = Hb * U1;
    const xd = 54, yd = 26, Rd = 17, xf = xd + rp, off = -34;                                   // the weather-glass: short leg under the pulley's right side
    const yF = t => yd + off + HS(t) * U1, ptr = t => (HS(t) - HS(0)) * U1 / rp;               // float's height; the pointer (clockwise as the glass rises)
    const yW = t => yd - 10 + (yF(0) - yF(t)), cord = t => (yd - yF(t)) + PI * rp + (yd - yW(t));
    m.baseSpeed = 0.35;
    const oA = (xl - rl + xs + rs) / 2, oR = (xs + rs - xl + rl) / 2, iA = (xl + rl + xs - rs) / 2, iR = (xs - rs - xl - rl) / 2;
    const outer = K.arcPts(oA, ub, oR, PI, TAU, 28), inner = K.arcPts(iA, ub, iR, TAU, PI, 20);
    const yb0 = 7, yb1 = YB - 1.5;                                                            // the break in the long leg
    m.drawUnder(R => { const t = m.phase(), yL = Y(HL(t)), yS = HS(t) * U1, g = R.g;
      fillA(R, [[xl - rl, yb0]].concat(outer, [[xs + rs, yS], [xs - rs, yS]], inner, [[xl + rl, yb0]]), 'steel', 0.95);
      fillA(R, [[xl - rl, yb1], [xl + rl, yb1], [xl + rl, yL], [xl - rl, yL]], 'steel', 0.95);
      R.polyline([[xl - rl, yb0]].concat(outer, [[xs + rs, 6]]), 'ink', 1.2); R.polyline([[xl + rl, yb0]].concat(inner.slice().reverse(), [[xs - rs, 6]]), 'ink', 1.2);
      const yT = Y(Htop); R.line(xl - rl, yb1, xl - rl, yT, 1.2); R.line(xl + rl, yb1, xl + rl, yT, 1.2);
      g.beginPath(); g.arc(xl, yT, rl, 0, PI); g.strokeStyle = R.col('ink'); g.lineWidth = R.lw(1.2); g.stroke();
      for (const y of [yb0, yb1]) R.polyline([[xl - rl - 1.5, y - 0.5], [xl - 0.6, y + 0.6], [xl + 0.6, y - 0.6], [xl + rl + 1.5, y + 0.5]], 'ink', 0.9);
      R.text('broken: 0 to 27 in left out', xl - rl - 2, (yb0 + yb1) / 2, { size: 7, align: 'right' });
      // the scale of inches by the long leg: the mark k is where the column stands when the air holds up k inches
      const xsc = xl - rl - 10; R.rect(xsc, Y(p0 + fL * (27.5 - p0)) - 1, 8, Y(p0 + fL * (32 - p0)) - Y(p0 + fL * (27.5 - p0)) + 2, 'paper', 0.9);
      for (let k = 28; k <= 32; k++) { const y = Y(p0 + fL * (k - p0)); R.line(xsc + 8, y, xsc + 4.5, y, 0.9); R.text(String(k), xsc + 2.2, y, { size: 8, italic: false });
        for (let q = 1; q < 10 && k < 32; q++) { const y2 = Y(p0 + fL * (k + q / 10 - p0)); R.line(xsc + 8, y2, xsc + (q === 5 ? 5.5 : 6.6), y2, 0.5); } }
      R.text('vacuum', xl + rl + 1.5, yT - 2, { size: 8, align: 'left' }); R.text('open', xs, 8, { size: 8 });
      // the weather-glass: dial, the short leg under the pulley, the float, the cord and counterweight
      R.circle(xd, yd, Rd, 'paper', 1.2); R.circle(xd, yd, Rd - 3, null, 0.6);
      for (let k = -6; k <= 6; k++) { const a = PI / 2 - k * 0.2; R.line(xd + (Rd - 3) * Math.cos(a), yd + (Rd - 3) * Math.sin(a), xd + (Rd - 1) * Math.cos(a), yd + (Rd - 1) * Math.sin(a), 0.7); }
      R.text('Rain', xd - 9, yd + 7, { size: 7.5 }); R.text('Change', xd, yd + 10.5, { size: 7.5 }); R.text('Fair', xd + 9, yd + 7, { size: 7.5 });
      const yfl = yF(t), ylo = yd + off - 9;
      fillA(R, [[xf - rs, yfl], [xf + rs, yfl], [xf + rs, ylo], [xf - rs, ylo]], 'steel', 0.95); R.line(xf - rs, ylo, xf - rs, yd + off + 7, 1.1); R.line(xf + rs, ylo, xf + rs, yd + off + 7, 1.1);
      R.text('its short leg', xf + rs + 1.5, ylo + 2, { size: 7.5, align: 'left' });
    });
    m.drawOver(R => { const t = m.phase(), a = ptr(t), yfl = yF(t), g = R.g, yw = yW(t);
      R.line(xf, yfl + 1.2, xf, yd, 0.9); g.beginPath(); g.arc(xd, yd, rp, 0, PI); g.strokeStyle = R.col('ink'); g.lineWidth = R.lw(0.9); g.stroke(); R.line(xd - rp, yd, xd - rp, yw, 0.9);
      R.rect(xd - rp - 1.2, yw - 3, 2.4, 3, 'iron', 1);
      g.save(); g.translate(xd, yd); g.rotate(a); R.circle(0, 0, rp, 'brass', 1); R.line(0, 0, 0, rp, 0.8); g.restore();
      R.rect(xf - rs * 0.8, yfl, rs * 1.6, 1.2, 'paper', 0.9);
      g.save(); g.translate(xd, yd); g.rotate(a); R.line(0, -4, 0, Rd - 4, 1.4); R.poly([[0, Rd - 3], [-0.9, Rd - 5.4], [0.9, Rd - 5.4]], 'ink', 0.2); g.restore(); R.circle(xd, yd, 0.9, 'paper', 0.8);
      R.text('air: ' + p(t).toFixed(2) + ' in of mercury', 28, Y(Hb) - 4, { size: 9 });
      R.dash(xl - rl, HS(t) * U1, xs + rs + 2, HS(t) * U1); });
    // ---- what must hold
    m.touch('the column above the short leg’s level is the air’s pressure in inches of mercury', mm => HL(mm.phase()) - HS(mm.phase()) - p(mm.phase()), 1e-9);
    m.rel('the long leg rises as the short leg falls, by the ratio of their bores', mm => HS(mm.phase()), mm => HL(mm.phase()), -As / Al, 1e-6, mm => dp(mm.phase()) > 0.05);
    m.rel('the pointer turns one radian per pulley-radius of the float’s fall (clockwise as the glass rises)', mm => yF(mm.phase()), mm => ptr(mm.phase()), 1 / rp, 1e-6, mm => dp(mm.phase()) > 0.05);
    m.touch('the column stays in the drawn top part, the vacuum above it', mm => Math.max(0, HL(mm.phase()) - Htop + 0.5, H0 + 0.3 - HL(mm.phase())), 1e-9);
    m.touch('the cord over the pulley keeps its length', mm => cord(mm.phase()) - cord(0), 1e-9);
    m.measure('Long leg moves', () => (fL * 100).toFixed(0) + '% of each change of pressure');
    m.setView(-20, Y(Hb) - 8, xd + Rd + 14, Y(Htop) + 5);
    m.analysis = {
      input: { label: 'Cycle', unit: '', fn: mm => mm.phase() / TAU }, cycle: TAU,
      outputs: [{ label: 'Air pressure', unit: 'in Hg', fn: mm => p(mm.phase()) }, { label: 'Pointer of the weather-glass', unit: '°', fn: mm => -ptr(mm.phase()) * 180 / PI }],
      keys: ['travel'],
      extra: [{ label: 'Pointer travel per inch of mercury', unit: '°', reduce: 'value', fn: () => fS * U1 / rp * 180 / PI }],
      notes: ['The long leg’s scale must be graduated to suit the bores: with equal legs each moves half the change, so a fixed scale has its inches drawn half-size; a wide short leg (a cistern) puts nearly all the change into the long leg.', 'A smaller pulley on the pointer’s spindle spreads the dial; the float moves only the short leg’s share of each change.']
    };
  };
  S[501].params = [
    { key: 'ratio', label: 'Short leg’s bore ÷ long leg’s (by area)', min: 1, max: 4, step: 0.5, value: 1, unit: '' },
    { key: 'rp', label: 'Pulley on the pointer’s spindle, radius', min: 0.8, max: 3, step: 0.1, value: 1.2, unit: 'mm' }
  ];
  S[501].note = 'The long leg is drawn broken, its top part (27 to 33 in) at three times the scale of the rest, so the column’s small movements show. The weather-glass Brown describes in words is added beside the tube.';
})();
