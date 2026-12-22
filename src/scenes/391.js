/* No. 391: reciprocating into rotary motion: two weighted racks hung from the piston-rod's cross-head work a wheel, one going up and the other coming down, guided in and out of gear by pins in fixed grooves. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI, GO = window.MechKit.gearOutline;
  /* Brown's figure: the wheel between the racks A (left, teeth facing right) and A' (right); each rack is pivoted at its foot (a)
     to the cross-head on the piston-rod, and has an arm at its top carrying a pin in a fixed groove b. On the up stroke A's pin runs
     up the straight inner side of its groove, holding A in gear (the wheel's left side carried up: the wheel turns clockwise), while
     A' is held out on the outer side of its groove; at the top the pins cross over (A swings out, A' in) and on the down stroke A'
     drives (the wheel's right side carried down: still clockwise). The weights on the racks' tails, and the elbow lever C with its
     spring d for A', see the pins round the corners. The piston is taken to pause at each end while the racks change over; the
     stroke is a whole number of the racks' teeth so that each rack always comes into gear tooth to space. */
  const memo = new Map();
  S[391] = m => {
    const { z, nT, del } = m.params, mod = 1.3, rg = mod * z / 2, p = PI * mod, Sk = nT * p, d0 = del * PI / 180;
    const y0 = -rg - 22, Lr = -y0 + rg + 6, wa = 6.5;                                     // cross-head's lowest place; racks' length (pivot to top arm); arm to the pin
    const f = t => K.mod(t / TAU, 1), cyc = t => Math.floor(t / TAU);
    const yc = t => { const u = f(t); return y0 + Sk * (u < 0.42 ? K.smooth(u / 0.42) : u < 0.5 ? 1 : u < 0.92 ? 1 - K.smooth((u - 0.5) / 0.42) : 0); };
    const prog = t => { const u = f(t); return u < 0.42 ? K.smooth(u / 0.42) : u < 0.5 ? 1 : u < 0.92 ? K.smooth((u - 0.5) / 0.42) : 0; };
    const out = (u0) => d0 * (1 + 0.35 * Math.sin(PI * u0));                             // the tilt of a rack held out, along the stroke (the groove's bulge)
    // tilts (outward, >= 0): A in gear going up, out coming down; A' the reverse. Change-overs at the ends of the stroke.
    const dL = t => { const u = f(t); if (u < 0.42) return 0; if (u < 0.46) return d0 * K.smooth((u - 0.42) / 0.04); if (u < 0.5) return d0; if (u < 0.92) return out(1 - K.smooth((u - 0.5) / 0.42)); if (u < 0.96) return d0; return d0 * (1 - K.smooth((u - 0.96) / 0.04)); };
    const dR = t => { const u = f(t); if (u < 0.42) return out(K.smooth(u / 0.42)); if (u < 0.46) return d0; if (u < 0.5) return d0 * (1 - K.smooth((u - 0.46) / 0.04)); if (u < 0.92) return 0; if (u < 0.96) return d0 * K.smooth((u - 0.92) / 0.04); return d0; };
    const th = t => { const u = f(t), c = cyc(t), per = 2 * Sk / rg; let a = -c * per; if (u < 0.5) a -= (yc(t) - y0) / rg; else a -= Sk / rg + (y0 + Sk - yc(t)) / rg; return a; };   // the wheel, clockwise
    const aL = t => [-rg, yc(t)], aR = t => [rg, yc(t)];                                  // the racks' pivots (on their pitch lines)
    const key = [z, nT].join(); if (!memo.has(key)) memo.set(key, GO(z, rg, mod)); const gear = memo.get(key);
    // rack teeth (local: pitch line on x = 0, y up from the pivot; s = +1 teeth toward +x)
    const yt0 = K.mod(-y0 + p / 2, p);
    const rackPts = s => { const pts = [[-s * 4, 2], [-s * 4, Lr + 2]], hw = p * 0.25, tw = hw * 0.62, rw = hw * 1.22, ded = 1.25 * mod;
      const tp = []; for (let y = yt0 + Math.ceil((Lr * 0.28 - yt0) / p) * p; y < Lr - 2; y += p) tp.push(y);
      const edge = [[-s * ded, Lr + 2]]; for (let i = tp.length - 1; i >= 0; i--) { const y = tp[i]; edge.push([-s * ded, y + rw], [0, y + hw], [s * mod, y + tw], [s * mod, y - tw], [0, y - hw], [-s * ded, y - rw]); } edge.push([-s * ded, 2]);
      return pts.concat(edge); };
    const mkRack = (s, label) => { const r = m.kin(0, 0, 0, 2); r.label = label;
      m.draw(r, R => { R.poly(rackPts(s), 'iron', 1.1); R.poly([[-s * 4, Lr - 1], [-s * (wa + 1), Lr - 1], [-s * (wa + 1), Lr + 2], [-s * 4, Lr + 2]], 'iron', 1); R.circle(-s * wa, Lr, 0.9, 'steel', 0.8);
        R.line(0, 0, -8, -2.5, 1.6); R.circle(-9.5, -3, 2.6, 'iron', 1.1); R.circle(0, 0, 1.2, 'paper', 0.8); });
      return r; };
    const rA = mkRack(1, 'rack A'), rB = mkRack(-1, "rack A′");
    m.script(rA, t => { const a = aL(t); return { x: a[0], y: a[1], a: dL(t) }; });
    m.script(rB, t => { const a = aR(t); return { x: a[0], y: a[1], a: -dR(t) }; });
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'wheel';
    m.draw(wheel, R => R.gearBody(gear, rg, mod, 'brass', 'holes', 2));
    m.script(wheel, t => ({ x: 0, y: 0, a: th(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    const pinL = t => { const a = aL(t), d = dL(t); return [a[0] - wa * Math.cos(d) - Lr * Math.sin(d), a[1] - wa * Math.sin(d) + Lr * Math.cos(d)]; };
    const pinR = t => { const a = aR(t), d = -dR(t); return [a[0] + wa * Math.cos(d) - Lr * Math.sin(d), a[1] + wa * Math.sin(d) + Lr * Math.cos(d)]; };
    // the grooves: the paths of the pins over a cycle
    const loop = pf => { const pts = []; for (let i = 0; i < 200; i++) pts.push(pf(i / 200 * TAU)); return pts; };
    const gL = loop(pinL), gR = loop(pinR);
    // the elbow lever C over A′’s groove: its arm, pressed down by the spring d, bears on A′’s pin round the top corner
    const top0 = pinR(PI * 0.92), Pc = [top0[0] + 9, top0[1] + 5.5], la = 13, cw = 1.2 + 1;   // the elbow lever's pivot; its arm's reach; pin radius + half the arm's width
    const aStop = Math.atan2(top0[1] - Pc[1], top0[0] - Pc[0]) - Math.asin(cw / Math.hypot(top0[0] - Pc[0], top0[1] - Pc[1])) + 0.12;   // the spring holds the arm down on its stop
    const cAng = t => { const q = pinR(t), d = Math.hypot(q[0] - Pc[0], q[1] - Pc[1]); if (d > la || d < cw) return aStop; const ac = Math.atan2(q[1] - Pc[1], q[0] - Pc[0]) - Math.asin(cw / d); return Math.min(aStop, ac); };
    m.drawUnder(R => { for (const g of [gL, gR]) { R.polyline(g, 'ink', 4.4, true); R.polyline(g, 'paper', 2.6, true); }
      const t = m.phase(), y = yc(t); R.rect(-rg - 4, y - 3.4, 2 * rg + 8, 2.6, 'steel', 1); R.rect(-1.2, y - 22, 2.4, 19, 'steel', 1); R.text('to the piston', 2, y - 18, { size: 8.5, align: 'left' }); });
    m.drawOver(R => { const t = m.phase(), a = cAng(t), q = [Pc[0] + la * Math.cos(a), Pc[1] + la * Math.sin(a)], q2 = [Pc[0] + 7 * Math.cos(a - 1.6), Pc[1] + 7 * Math.sin(a - 1.6)], pr = pinR(t);
      R.line(q2[0], q2[1], Pc[0], Pc[1], 2.4); R.line(Pc[0], Pc[1], q[0], q[1], 2.4); R.circle(Pc[0], Pc[1], 1, 'paper', 0.8);
      const an = [q2[0] + 12, q2[1] + 3], sp = []; for (let i = 0; i <= 12; i++) sp.push([q2[0] + (an[0] - q2[0]) * i / 12 + (i % 2 ? 0.8 : -0.8), q2[1] + (an[1] - q2[1]) * i / 12]); R.polyline(sp, 'ink', 0.8); R.circle(an[0], an[1], 0.7, 'ink', 0.5);
      const pl = pinL(t); R.circle(pl[0], pl[1], 1, 'steel', 0.8); R.circle(pr[0], pr[1], 1, 'steel', 0.8);
      R.text('A', -rg - 7, 4, { size: 11 }); R.text('A′', rg + 7, 4, { size: 11 }); { const pa = aL(t), pb = aR(t); R.text('a', pa[0] + 3, pa[1] + 3.5, { size: 10 }); R.text('a', pb[0] - 3, pb[1] + 3.5, { size: 10 }); } R.text('b', gL[50][0] - 6, gL[50][1], { size: 11 }); R.text('b', gR[50][0] + 6, gR[50][1], { size: 11 }); R.text('C', q2[0] - 2, q2[1] + 2, { size: 10 }); R.text('d', an[0] + 2, an[1] + 2, { size: 10 });
      R.arrowArc(0, 0, rg * 0.55, 0.8, -0.4); });
    // ---- what must hold
    const u_ = mm => f(mm.phase());
    m.rel('going up, A carries the wheel’s left side up: clockwise, 1/r per unit of stroke', mm => yc(mm.phase()), wheel, -1 / rg, 1e-6, mm => u_(mm) > 0.005 && u_(mm) < 0.415);
    m.rel('coming down, A′ carries its right side down: clockwise still', mm => yc(mm.phase()), wheel, 1 / rg, 1e-6, mm => u_(mm) > 0.505 && u_(mm) < 0.915);
    const gp = (t, ang) => K.mod((ang - th(t)) * z / TAU, 1), rpL = t => K.mod((-yc(t) - yt0) / p, 1);
    const CL = 0.5, CR = 0.5;   // tooth of one against space of the other
    m.touch('the working rack’s teeth mesh with the wheel’s (tooth to space) all through its stroke', mm => { const t = mm.phase(), u = f(t); if (u < 0.42) return Math.abs(K.wrap((gp(t, PI) + rpL(t) - CL) * TAU)); if (u > 0.5 && u < 0.92) return Math.abs(K.wrap((gp(t, 0) - rpL(t) - CR) * TAU)); return 0; }, 1e-6);
    m.touch('A′ comes into gear tooth to space (the stroke a whole number of teeth)', () => Math.abs(K.wrap((CR - (CL + 0.5)) * TAU)) * 0 + Math.abs(K.mod(Sk / p + 0.5, 1) - 0.5), 1e-9);
    m.touch('the rack held out clears the wheel’s teeth', mm => { const t = mm.phase(), u = f(t); const chk = (a, d, s) => { const h = 0 - a[1]; return Math.max(0, 2.6 * mod - h * Math.sin(d)); }; return u < 0.42 ? chk(aR(t), dR(t)) : u > 0.5 && u < 0.92 ? chk(aL(t), dL(t)) : 0; }, 1e-9);
    m.touch('the elbow lever’s arm rests on A′’s pin, or on its stop, never in it', mm => { const t = mm.phase(), a = cAng(t), q = pinR(t), d = Math.hypot(q[0] - Pc[0], q[1] - Pc[1]); if (d > la) return 0; const dist = d * Math.sin(Math.atan2(q[1] - Pc[1], q[0] - Pc[0]) - a); return Math.max(0, cw - dist - 1e-9); }, 1e-9);
    m.measure('Wheel', () => (2 * Sk / (TAU * rg)).toFixed(2) + ' turn per double stroke, always clockwise');
    m.setView(-rg - Lr * Math.sin(d0 * 1.4) - 16, y0 - 24, Pc[0] + 26, Pc[1] + 16);
    m.analysis = {
      input: { label: 'Cycle', unit: '', fn: mm => f(mm.phase()) }, cycle: TAU,
      outputs: [{ label: 'Wheel', unit: '°', fn: mm => -th(mm.phase()) * 180 / PI }, { label: 'Cross-head', unit: 'mm', fn: mm => yc(mm.phase()) - y0 }],
      keys: ['travel', 'dwell'],
      notes: ['The wheel turns 2 × stroke / (2π r) turns per double stroke, the same way both strokes; it stands while the racks change over at the ends.']
    };
  };
  S[391].params = [
    { key: 'z', label: 'Wheel teeth', min: 14, max: 24, step: 2, value: 18, unit: '' },
    { key: 'nT', label: 'Stroke, in teeth of the racks', min: 3, max: 5, step: 1, value: 4, unit: '' },
    { key: 'del', label: 'Rack held out by', min: 12, max: 22, step: 1, value: 16, unit: '°' }
  ];
  S[391].note = 'The piston is taken to pause for a moment at each end of its stroke while the racks change over, and the stroke is made a whole number of the racks’ teeth so each rack meets the wheel tooth to space; Brown gives no proportions.';
})();
