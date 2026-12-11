/* No. 127: air-pump motion: a spur-gear rocked by a double handle drives a rack on each side, one rising while the other falls. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, deg } = K;
  // a vertical rack: pitch line at x = 0 in its own frame, teeth toward +x (s = 1) or -x (s = -1), tooth centres at y = c0 + jP
  const vRack = (mm, s, y0, y1, c0, back) => { const P = PI * mm, ad = mm, ded = 1.25 * mm, pts = [[-s * back, y0], [-s * ded, y0]];
    for (let j = Math.ceil((y0 - c0) / P) + 1; c0 + j * P < y1 - P / 2; j++) { const c = c0 + j * P, hw = P * 0.25, tw = hw * 0.62, rw = hw * 1.22;
      pts.push([-s * ded, c - rw], [0, c - hw], [s * ad, c - tw], [s * ad, c + tw], [0, c + hw], [-s * ded, c + rw]); }
    pts.push([-s * ded, y1], [-s * back, y1]); return pts; };

  /* Brown's figure: the gear between two upright racks, the left one standing higher, the right one lower, and a handle with a ball
     at each end fixed across the gear (it passes behind the racks). Rocking the handle rocks the gear, and the racks, each carrying a
     pump piston, move equal distances in opposite directions. Parameters: teeth z, module mm, handle swing amp (degrees). */
  const pumpRacks = (o = {}) => m => {
    const z = o.z ?? 16, mm = o.mm ?? 2, r = mm * z / 2, amp = deg(o.amp ?? 32), hl = o.hl ?? 62, h0 = deg(o.h0 ?? -25);
    const th = t => amp * Math.sin(t), P = PI * mm;
    m.baseSpeed = 1.1;
    const handle = m.kin(0, 0, 0, 1); handle.label = 'handle';
    m.draw(handle, R => { R.g.rotate(h0); R.rect(-hl, -1.4, 2 * hl, 2.8, 'iron', 1.1); for (const s of [-1, 1]) R.circle(s * hl, 0, 3.6, 'iron', 1.2); });
    m.script(handle, t => ({ x: 0, y: 0, a: th(t) }));
    const gear = m.gear({ x: 0, y: 0, z, m: mm, fill: 'brass', kin: true, web: 'spokes', layer: 2 }); gear.label = 'spur-gear';
    m.script(gear, t => ({ x: 0, y: 0, a: th(t) }));
    m.addPin(gear, m.ground, 0, 0);
    // racks: gaps at local y = jP on both (the tooth phase that meets the gear, worked out from the gear's tooth at local angle 0)
    const L = m.kin(-r, 0, 0, 3), Rk = m.kin(r, 0, 0, 3); L.label = 'left rack'; Rk.label = 'right rack';
    const lPts = vRack(mm, 1, -46, 56, P / 2, 9), rPts = vRack(mm, -1, -64, 38, P / 2, 9);
    m.draw(L, R => R.poly(lPts, 'iron', 1.1)); m.draw(Rk, R => R.poly(rPts, 'iron', 1.1));
    const yL = t => -r * th(t), yR = t => r * th(t);
    m.script(L, t => ({ x: -r, y: yL(t), a: 0 })); m.script(Rk, t => ({ x: r, y: yR(t), a: 0 }));
    m.drawUnder(R => { R.guide(-r - 9.4, 70, -r - 9.4, 50, 1); R.guide(r + 9.4, -72, r + 9.4, -52, 1); });
    m.rel('the left rack moves r per radian of the gear, downward for anticlockwise', gear, mm2 => yL(mm2.phase()), -r, 0.01);
    m.rel('the right rack moves the other way, as far', mm2 => yL(mm2.phase()), mm2 => yR(mm2.phase()), -1, 0.01);
    m.measure('Rack travel per degree of handle', () => (r * PI / 180).toFixed(3));
    m.setView(-72, -76, 72, 74);
  };
  S[127] = pumpRacks();
})();
