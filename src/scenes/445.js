/* No. 445: d'Ectol's oscillating column: water falling from a small tube on to a plate in a larger one builds a cone that chokes the orifice; the checked column rises above the head and part of it overflows higher, then the cone gives way and all begins again. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  /* Brown's two figures (445, 446) show one machine, with no moving parts, at two moments: the head-water in a channel at the top,
     turning down into the upper, smaller tube; under its orifice, inside the larger lower tube, a round plate on a stem; the lower
     tube runs out at the bottom. In 445 the water falls freely and spreads over the plate in a bell; in 446 it has piled into a cone
     on the plate whose point stands up into the orifice and checks the flow; the water coming on from the channel, stopped, rises
     at the head of the tube above the level of the head-water (his foam at the top), until the cone gives way and the fall begins
     again. Shown as one cycle of four stages: free fall; the cone growing; the orifice choked, the column risen and spilling its top
     into a raised cistern beside the head; the cone giving way. The height the column can rise is bounded by the speed of the water
     coming on along the channel: h <= v^2/2g (all its motion turned to height), and the height drawn keeps within that. */
  S[445] = m => {
    const { Hf, rA, hO } = m.params, g = 40, yR = 22, yO = yR - hO, yP = yO - Hf, wu = 2.4, dc = wu / rA, wl = 7, xT = 6, pr = 4.2;
    // the water leaves the orifice with the speed of the head over it; by continuity it comes on along the channel (dc deep) in the ratio of the two
    const v0 = Math.sqrt(2 * g * hO), vch = v0 * rA, hMax = vch * vch / (2 * g), lip = yR + 0.55 * hMax;   // the raised cistern's lip
    const T = 6, tA = 2.2, tB = 3.6, tC = 5.2;                         // free fall, cone growing, choked, cone giving way
    const stg = t => { const f = K.mod(t + 0, T); return f < tA ? 0 : f < tB ? 1 : f < tC ? 2 : 3; };
    const fr = t => K.mod(t + 0, T);
    const cone = t => { const f = fr(t); return f < tA ? 0 : f < tB ? K.smooth((f - tA) / (tB - tA)) : f < tC ? 1 : 1 - K.smooth(Math.min(1, (f - tC) / (T - tC) * 1.6)); };   // 1: its point up in the orifice
    const rise = t => { const f = fr(t); if (f < tA) return 0; if (f < tB) return hMax * 0.35 * K.smooth((f - tA) / (tB - tA)); if (f < tC) { const u = (f - tB) / (tC - tB); return hMax * (0.35 + 0.65 * Math.sin(PI / 2 * Math.min(1, u * 1.6)) - 0.25 * Math.max(0, u - 0.62) / 0.38); } return hMax * 0.75 * (1 - K.smooth(Math.min(1, (f - tC) / (T - tC) * 1.6))); };
    const spill = t => Math.max(0, yR + rise(t) - lip);
    m.baseSpeed = 1;
    const plate = m.kin(xT, yP, 0, 1); plate.label = 'plate (fixed)';
    m.draw(plate, R => { R.rect(-pr, -0.8, 2 * pr, 0.8, 'iron', 1); R.rect(-0.5, -(yP - (yP - 9)), 1, 9 - 0.8, 'iron', 0.8); });
    m.script(plate, t => ({ x: xT, y: yP, a: 0 }));
    m.drawUnder(R => { const t = m.phase(), s = stg(t), h = rise(t), gr = R.g;
      // the head channel (open), the elbow down into the upper tube, the raised cistern beside the head
      fillA(R, [[-30, yR - dc], [xT + wu / 2, yR - dc], [xT + wu / 2, yR], [-30, yR]], 'water', 0.6);
      fillA(R, [[xT - wu / 2, yO], [xT + wu / 2, yO], [xT + wu / 2, yR - dc], [xT - wu / 2, yR - dc]], 'water', 0.6);
      if (h > 0.05) { const mound = [[xT - 12, yR]]; for (let i = 0; i <= 12; i++) { const u = i / 12; mound.push([xT - 12 + (12 + wu / 2) * u, yR + h * u * u]); } mound.push([xT + wu / 2, yR]); fillA(R, mound, 'water', 0.6); }
      R.poly([[-30, yR - dc], [xT - wu / 2, yR - dc], [xT - wu / 2, yO], [xT - wu / 2 - 0.8, yO], [xT - wu / 2 - 0.8, yR - dc - 0.8], [-30, yR - dc - 0.8]], 'iron', 0.9);
      R.poly([[xT + wu / 2, yO], [xT + wu / 2 + 0.8, yO], [xT + wu / 2 + 0.8, lip], [xT + wu / 2, lip]], 'iron', 0.9);
      R.poly([[xT + wu / 2 + 0.8, lip], [xT + wu / 2 + 0.8, lip - 4], [xT + 14, lip - 4], [xT + 14, lip + 2], [xT + 13.2, lip + 2], [xT + 13.2, lip - 3.2], [xT + wu / 2 + 1.6, lip - 3.2], [xT + wu / 2 + 1.6, lip]], 'iron', 0.9);
      const sp = spill(t); if (sp > 0.05) { gr.save(); gr.strokeStyle = R.col('water'); gr.lineWidth = R.lw(2); gr.beginPath(); gr.moveTo(xT + wu / 2 + 0.4, lip + Math.min(sp, 1)); gr.quadraticCurveTo(xT + wu / 2 + 2.2, lip + 1.2, xT + wu / 2 + 3, lip - 3); gr.stroke(); gr.restore(); }
      fillA(R, [[xT + wu / 2 + 1.6, lip - 3.2], [xT + 13.2, lip - 3.2], [xT + 13.2, lip - 3.2 + 1.5], [xT + wu / 2 + 1.6, lip - 3.2 + 1.5]], 'water', 0.6);
      R.text('raised cistern', xT + 16, lip - 1, { size: 8, align: 'left' }); R.line(-30, yR, xT - 2, yR, 0.6, 'faint'); R.text('head-water level', -29, yR + 1.6, { size: 7.5, align: 'left' });
      // the lower tube, the plate's stem foot, the outlet
      const yb = yP - 11; R.poly([[xT - wl - 0.8, yO - 2], [xT - wl, yO - 2], [xT - wl, yb], [xT + wl, yb], [xT + wl, yb + 3], [xT + 22, yb + 3], [xT + 22, yb + 3.8], [xT + wl - 0.8, yb + 3.8], [xT + wl - 0.8, yb + 0.8], [xT - wl - 0.8, yb + 0.8]].map(p => p), 'iron', 0.9);
      R.poly([[xT - wl - 0.8, yb - 0.8], [xT + 22, yb - 0.8], [xT + 22, yb], [xT - wl - 0.8, yb]], 'iron', 0.9);
      R.poly([[xT - wl - 0.8, yO - 2], [xT - wu / 2 - 0.8, yO - 2], [xT - wu / 2 - 0.8, yO - 1.2], [xT - wl - 0.8, yO - 1.2]], 'iron', 0.9); R.poly([[xT + wu / 2 + 0.8, yO - 2], [xT + wl + 0.8, yO - 2], [xT + wl + 0.8, yb + 3.8], [xT + wl, yb + 3.8], [xT + wl, yO - 1.2], [xT + wu / 2 + 0.8, yO - 1.2]], 'iron', 0.9);
      fillA(R, [[xT - wl, yb], [xT + 22, yb], [xT + 22, yb + 1.6], [xT - wl, yb + 1.6]], 'water', 0.6);
    });
    m.drawOver(R => { const t = m.phase(), s = stg(t), c = cone(t), gr = R.g;
      // the falling water: a bell spreading from the orifice over the plate; or the cone built up on it
      const flow = s === 2 ? 0.08 : s === 1 ? 1 - 0.85 * c : s === 3 ? 0.3 + 0.7 * (1 - c) : 1;
      if (c < 0.98) { const top = yO, d = 1.5 * (1 - c), side = sg => { gr.moveTo(xT, top); gr.lineTo(xT + sg * wu / 2, top); gr.quadraticCurveTo(xT + sg * wu / 2, yP + (top - yP) * 0.35, xT + sg * (pr + 0.4), yP + 1.3); gr.quadraticCurveTo(xT + sg * (pr + 1 + d), yP + 0.6, xT + sg * (pr + 1.4 + d), yP - 9.4);
          gr.lineTo(xT + sg * (pr + 0.5 + d), yP - 9.4); gr.quadraticCurveTo(xT + sg * (pr + 0.5 + d * 0.6), yP - 1, xT + sg * pr, yP); gr.lineTo(xT, yP); gr.closePath(); };
        gr.save(); gr.globalAlpha = 0.85 * flow; gr.fillStyle = R.col('water'); gr.beginPath(); side(-1); side(1); gr.fill(); gr.restore(); }
      if (c > 0.02) { const apex = yP + c * (yO - yP + 1.2); fillA(R, [[xT - pr, yP], [xT + pr, yP], [xT + wu / 2 * 0.7, apex - 0.6], [xT, apex], [xT - wu / 2 * 0.7, apex - 0.6]], 'water', 0.9); }
      // foam at the head when the column is risen
      const h = rise(t); if (h > 0.2) { gr.save(); gr.fillStyle = R.col('water'); for (let i = 0; i < 10; i++) { const f = K.mod(i * 0.31 + t * 2.1, 1); gr.globalAlpha = 0.6; gr.beginPath(); gr.arc(xT + (K.mod(i * 0.57, 1) - 0.5) * wu * 1.6, yR + h + 0.5 + 1.4 * Math.sin(PI * f), 0.4, 0, TAU); gr.fill(); } gr.restore(); }
      R.text(['falling freely: a bell over the plate', 'the cone growing on the plate', 'the orifice checked: the column rises above the head', 'the cone giving way'][s], 0, yP - 16, { size: 9 });
    });
    // ---- what must hold
    m.touch('the column stands above the head-water only while the cone checks the flow', mm => rise(mm.phase()) > 0.75 * hMax * 0.02 + 1e-9 && cone(mm.phase()) < 0.02 ? 1 : 0, 0.5);
    m.touch('it never rises higher than the motion of the water coming on can lift it (h <= v²/2g)', mm => Math.max(0, rise(mm.phase()) - hMax), 1e-9);
    m.touch('water passes into the raised cistern only when the column stands above its lip', mm => spill(mm.phase()) > 0 && yR + rise(mm.phase()) <= lip ? 1 : 0, 0.5);
    m.touch('the plate and both tubes stand still (the machine has no moving part)', () => Math.hypot(plate.body.getPosition().x - xT, plate.body.getPosition().y - yP), 1e-9);
    m.measure('Greatest rise above the head-water', () => hMax.toFixed(2) + ' mm (v²/2g)');
    m.touch('the rise is the head on the orifice × (orifice ÷ channel)², whatever the fall to the plate', () => hMax - hO * rA * rA, 1e-9);
    m.setView(-31, yP - 19, xT + 30, Math.max(lip + 5, yR + hMax + 4));
    m.analysis = {
      input: { label: 'Time', unit: 's', fn: mm => fr(mm.phase()) }, cycle: T,
      outputs: [{ label: 'Column at the head, above the head-water', unit: 'mm', fn: mm => rise(mm.phase()) }],
      keys: ['travel', 'dwell'],
      extra: [{ label: 'Speed of the fall at the plate ÷ at the orifice', unit: '×', reduce: 'value', fn: () => Math.sqrt((hO + Hf) / hO) }],
      notes: ['Like the hydraulic ram, but with the water itself as the valve: the motion of the water coming on is turned into height when its outlet is choked. Only a little of the water is raised, and not high: at most v²/2g above the head for the speed v it had in the channel. That speed is the orifice’s share of the channel times the speed the head gives at the orifice, so the fall below, to the plate, makes no difference to the rise; it only decides how hard the water strikes the plate.']
    };
  };
  S[445].params = [
    { key: 'Hf', label: 'Fall from the orifice to the plate', min: 6, max: 14, step: 0.5, value: 9, unit: 'mm' },
    { key: 'hO', label: 'Head-water above the orifice', min: 7.5, max: 12, step: 0.5, value: 8, unit: 'mm' },
    { key: 'rA', label: 'Orifice ÷ channel (so the channel’s speed ÷ the jet’s)', min: 0.36, max: 0.7, step: 0.02, value: 0.48, unit: '' }
  ];
  S[445].note = 'Brown gives no dimensions or timing; the cycle is drawn in four stages from his description, with the column’s rise kept within what the motion of the oncoming water can give (v²/2g). The raised cistern beside the head, which takes the water lifted above the head-water, is added to show where that water goes. Shown starting with the free fall (his 445); No. 446 is the same machine with the cone formed.';
})();
