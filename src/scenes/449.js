/* No. 449: lifting pump with the rod through a stuffing-box and the outlet closed by a flap-valve opening upward, so it can lift to any height above the pump. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  /* Brown's figure: the barrel, closed at the top by a cover with a stuffing-box for the piston-rod; the bucket (piston) with its
     valves opening upward; a foot-valve at the bottom on the suction-pipe; and from the top of the barrel a side-pipe rising to a
     flap-valve opening upward, beyond which the rising main goes on up. Worked with everything full of water (it can't be
     compressed): on the up-stroke the bucket's valves shut, the foot-valve opens and water follows the bucket up, while the water
     above it, (A − a) per unit of stroke (A the barrel, a the rod), is driven out through the flap-valve. On the down-stroke the
     foot-valve shuts and the bucket goes down through the water, its valves open; but the rod coming in through the stuffing-box
     takes up room, so a further a per unit of stroke goes out through the flap-valve then too. Each valve opens as far as its flow
     needs and shuts as the flow stops. */
  S[449] = m => {
    const { Rb, rr, s } = m.params, A = PI * Rb * Rb, a = PI * rr * rr, yMid = 0, tb = 3.4, yTop = s / 2 + tb / 2 + 3, yBot = -s / 2 - tb / 2 - 4, Lrod = s + 16;
    const yp = t => yMid + s / 2 * Math.sin(t), vp = t => s / 2 * Math.cos(t);
    const up = t => vp(t) > 1e-9, dn = t => vp(t) < -1e-9;
    const qOut = t => up(t) ? (A - a) * vp(t) : -a * vp(t);              // through the flap-valve
    const qFoot = t => up(t) ? A * vp(t) : 0, qBucket = t => dn(t) ? -A * vp(t) + 0 : 0;   // through the foot-valve; through the bucket (relative to it)
    const vmax = s / 2, open = (q, qm) => K.clamp(q / qm, 0, 1);
    const delivered = t => { const n = Math.floor((t + PI / 2) / TAU), f = t + PI / 2 - n * TAU, y = yp(t); return n * A * s + (f < PI ? (A - a) * (y - (yMid - s / 2)) : (A - a) * s + a * (yMid + s / 2 - y)); };
    m.baseSpeed = 1.3;
    const piston = m.kin(0, yp(0), 0, 3); piston.label = 'bucket (piston)';
    m.draw(piston, R => { R.rect(-Rb + 0.2, -tb / 2, 2 * Rb - 0.4, tb, 'brass', 1.1); R.rect(-Rb + 0.2, -tb / 2, 2 * Rb - 0.4, 0.9, 'iron', 0.6); R.rect(-Rb * 0.55, -tb / 2, Rb * 1.1, tb, 'paper', 0.8);
      const g = R.g; g.beginPath(); g.arc(0, tb / 2, Rb * 0.62, 0, PI); g.strokeStyle = R.col('ink'); g.lineWidth = R.lw(1.4); g.stroke();
      R.rect(-rr, tb / 2 + Rb * 0.62 - 0.3, 2 * rr, Lrod, 'steel', 0.9); });
    m.script(piston, t => ({ x: 0, y: yp(t), a: 0 }));
    const xO = Rb + 5, yO = yTop - 1.2, pw = 2.6;                         // the side-pipe and the flap-valve's seat
    m.drawUnder(R => { const t = m.phase();
      // the barrel, cover, stuffing-box, foot-valve seat, suction pipe; the side-pipe and rising main; all full of water
      fillA(R, [[-Rb, yBot - 2], [Rb, yBot - 2], [Rb, yTop], [-Rb, yTop]], 'water', 0.45); fillA(R, [[-1.6, yBot - 22], [1.6, yBot - 22], [1.6, yBot], [-1.6, yBot]], 'water', 0.45);
      fillA(R, [[Rb, yO - pw], [xO + pw / 2, yO - pw], [xO + pw / 2, yTop + 20], [xO - pw / 2, yTop + 20], [xO - pw / 2, yO], [Rb, yO]], 'water', 0.45);
      for (const sg of [-1, 1]) { R.rect(sg > 0 ? Rb : -Rb - 1.6, yBot - 2, 1.6, yTop - yBot + 2, 'iron', 1); R.hatchRect(sg > 0 ? Rb : -Rb - 1.6, yBot - 2, 1.6, yTop - yBot + 2, 1.2); }
      R.rect(-Rb - 3, yTop, 2 * Rb + 6, 1.6, 'iron', 1); R.rect(-rr - 2, yTop + 1.6, 1.6, 3, 'iron', 0.9); R.rect(rr + 0.4, yTop + 1.6, 1.6, 3, 'iron', 0.9); R.rect(-rr - 2.6, yTop + 4.6, 2 * rr + 5.2, 1, 'iron', 0.9); R.rect(-rr - 0.4, yTop + 1.6, 0.4, 3, 'brass', 0.4); R.rect(rr, yTop + 1.6, 0.4, 3, 'brass', 0.4);
      R.rect(-Rb - 3, yBot - 3.6, 2 * Rb + 6, 1.6, 'iron', 1); R.rect(-Rb, yBot - 2, Rb - 1.6, 1.2, 'iron', 0.8); R.rect(1.6, yBot - 2, Rb - 1.6, 1.2, 'iron', 0.8);
      R.rect(-2.4, yBot - 22, 0.8, 18.4, 'iron', 0.8); R.rect(1.6, yBot - 22, 0.8, 18.4, 'iron', 0.8);
      R.poly([[Rb + 1.6, yO], [xO - pw / 2, yO], [xO - pw / 2, yTop + 20], [xO - pw / 2 - 0.8, yTop + 20], [xO - pw / 2 - 0.8, yO + 0.8], [Rb + 1.6, yO + 0.8]], 'iron', 0.8);
      R.poly([[Rb + 1.6, yO - pw], [xO + pw / 2, yO - pw], [xO + pw / 2, yTop + 20], [xO + pw / 2 + 0.8, yTop + 20], [xO + pw / 2 + 0.8, yO - pw - 0.8], [Rb + 1.6, yO - pw - 0.8]], 'iron', 0.8);
      R.rect(xO - pw / 2 - 0.8, yTop + 8 - 0.6, 0.8 + pw * 0.2, 0.6, 'iron', 0.6); R.rect(xO + pw / 2 - pw * 0.2, yTop + 8 - 0.6, 0.8 + pw * 0.2, 0.6, 'iron', 0.6);   // the flap-valve's seat
      R.text('to the rising main', xO + 3, yTop + 19, { size: 8, align: 'left' }); R.text('suction', 3, yBot - 19, { size: 8, align: 'left' });
    });
    m.drawOver(R => { const t = m.phase(), g = R.g, y = yp(t), qm = (A - a) * vmax;
      // the bucket's valves (two flaps on its top), the foot-valve, the flap-valve in the side-pipe
      const ob = open(qBucket(t), A * vmax * 0.6), of = open(qFoot(t), A * vmax * 0.6), oo = open(qOut(t), qm * 0.6);
      for (const sg of [-1, 1]) { g.save(); g.translate(sg * Rb * 0.55, y + tb / 2); g.rotate(sg * ob * 1.0); R.rect(sg > 0 ? -Rb * 0.55 : 0, 0, Rb * 0.55, 0.7, 'iron', 0.8); g.restore(); }
      g.save(); g.translate(-1.6, yBot - 0.8); g.rotate(of * 0.9); R.rect(0, 0, 4, 0.8, 'iron', 0.8); g.restore();
      g.save(); g.translate(xO - pw / 2 + pw * 0.2, yTop + 8); g.rotate(oo * 1.0); R.rect(0, 0, pw * 0.75, 0.6, 'brass', 0.8); g.restore();
      const arrow = (x, y0, d, c) => { if (Math.abs(d) < 0.3) return; R.line(x, y0, x, y0 + d, 1.3, c); const s2 = Math.sign(d); R.poly([[x, y0 + d + s2 * 1.2], [x - 0.8, y0 + d - s2 * 0.2], [x + 0.8, y0 + d - s2 * 0.2]], c, 0.1); };
      arrow(xO, yTop + 12, 5 * qOut(t) / qm, 'accent'); arrow(0, yBot - 14, 5 * qFoot(t) / (A * vmax), 'accent');
      R.text(up(t) ? 'up-stroke: foot-valve open, bucket-valves shut; the water above goes out' : 'down-stroke: bucket-valves open; the rod’s room drives a little out', 0, yBot - 25, { size: 8.5 }); });
    // ---- what must hold
    m.touch('the bucket stays in the barrel and its rod in the stuffing-box', mm => { const y = yp(mm.phase()); return Math.max(0, y + tb / 2 - (yTop - 0.4), yBot - 0.8 - (y - tb / 2), yTop + 6 - (y + tb / 2 + Rb * 0.62 + Lrod)); }, 1e-9);
    m.touch('the foot-valve and the bucket’s valves are never open together', mm => qFoot(mm.phase()) * qBucket(mm.phase()), 1e-12);
    m.touch('each valve opens only for flow in its own direction (upward)', mm => Math.max(0, -qOut(mm.phase()), -qFoot(mm.phase()), -qBucket(mm.phase())), 1e-12);
    m.rel('up-stroke: (A − a) goes out per unit of rise', mm => yp(mm.phase()), mm => delivered(mm.phase()), A - a, 1e-6, mm => vp(mm.phase()) > 0.05);
    m.rel('down-stroke: the rod’s room, a, goes out per unit of fall', mm => yp(mm.phase()), mm => delivered(mm.phase()), -a, 1e-6, mm => vp(mm.phase()) < -0.05);
    m.measure('Delivered per double stroke', () => (A * s).toFixed(0) + ' mm³: ' + Math.round(100 * (A - a) / A) + '% on the up-stroke');
    m.setView(-Rb - 16, yBot - 28, xO + 20, yTop + 22);
    m.analysis = {
      input: { label: 'Rod’s double stroke, up and down', unit: '%', fn: mm => 100 * K.mod(mm.phase() / TAU, 1) },
      outputs: [{ label: 'Bucket', unit: 'mm', fn: mm => yp(mm.phase()) }, { label: 'Water sent up the main so far', unit: 'mm³', force: false, fn: mm => delivered(mm.phase()) - delivered(0) }],
      keys: ['travel'],
      notes: ['The force on the piston ÷ its area is the pressure it works against: on a 75 mm (3 in) barrel each kN is 2.3 bar, a head of about 23 m of water.', 'Unlike the common lift pump (No. 448), whose water runs off over the top, this one is closed: the stuffing-box and the flap-valve let it push the water on up a rising main to any height, the flap-valve holding the column when the bucket goes down.', 'The suction still can’t raise water more than about 30 ft (the air’s pressure) up to the barrel.']
    };
  };
  S[449].params = [
    { key: 'Rb', label: 'Barrel radius', min: 5, max: 9, step: 0.5, value: 7, unit: 'mm' },
    { key: 'rr', label: 'Rod radius', min: 0.5, max: 2.5, step: 0.1, value: 1, unit: 'mm' },
    { key: 's', label: 'Stroke', min: 8, max: 22, step: 1, value: 16, unit: 'mm' }
  ];
})();
