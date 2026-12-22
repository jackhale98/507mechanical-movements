/* No. 278: Otis's safety stop: while the rope holds the platform, its pull keeps the pawls in; if the rope breaks, a spring drives the pin down and the elbow levers throw the pawls into the ratchets on the uprights. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sm = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  /* Brown's front view: the fixed uprights A with ratchet teeth up their inner faces; between them the head B of the platform;
     the rope a made fast to a pin b that slides up and down through B; a bow spring c under B pressing the pin down; from the
     pin two elbow levers (bell cranks pivoted on B) whose lower ends are the pawls d beside the uprights. The pin passes through
     a slot in the inner arm of each lever, so each lever's inner arm always points at the pin.
     The cycle: the platform is hoisted (the rope's pull holds the pin up against the spring, the pawls in, clear of the teeth);
     it hangs; the rope breaks: the spring drives the pin down, the levers throw the pawls out, and the platform, falling freely,
     lands with both pawls on the next ledge of the ratchets and stops. A new rope is made fast, takes the weight off the pawls,
     draws the pin up (pawls in), and the platform is let down to the start. The fall and the catch are worked out from contact. */
  // how far the teeth stand out: Brown's proportion, or less where the pawls are thrown less
  function toothDepth(p) { const Q = [26, 3], aa = s => Math.atan2(5 - s - 3, -26), b = (-PI / 2 - 0.13) - aa(0), x = s => Q[0] + p.lv * Math.cos(aa(s) + b); return Math.min(2.2, x(p.s1) - x(0) - 1.2); }
  S[278] = m => {
    const { p, s1, lv } = m.params, T = 12, g = 2.2e4;             // tooth pitch, pin travel, lever's pawl arm; g in drawing units per (phase)^2
    m.baseSpeed = 1 / T;
    const Q = [26, 3], yPin0 = 5, beamY0 = 8, beamY1 = 14;           // lever pivot (right; left mirrored), pin's cross-pin height when up (platform frame)
    const armAng = s => Math.atan2(yPin0 - s - Q[1], -Q[0]);         // right lever's inner arm: pointing at the pin's cross-pin
    const beta = (-PI / 2 - 0.13) - armAng(0);                      // the elbow: pawl arm this far round from the inner arm
    const tipL = s => { const a = armAng(s) + beta; return [Q[0] + lv * Math.cos(a), Q[1] + lv * Math.sin(a)]; };   // right pawl tip, platform frame
    const td = toothDepth(m.params);                                // the teeth stand out as far as the pawls can reach past, 2.2 at most
    const xu = tipL(s1)[0] + 0.5;                                   // upright's inner face: the thrown-out pawl reaches just short of it
    const xTeeth = xu - td;                                          // tooth tips
    const halfB = xTeeth - 0.8;                                      // the platform head clears the teeth
    // ---- the timetable (phase 0..1): hoist, hang, rope breaks, fall and catch, new rope, let down
    const y0 = tipL(0)[1], H = (Math.floor(4 + y0 / p) + 0.37) * p - y0;  // hoisted until the pawls' tips hang 0.37 of a tooth above a ledge
    const tA = 0.3, tB = 0.36, tau = 0.012, tR0 = 0.7, tR1 = 0.715, tR2 = 0.745, tL = 0.77;
    const free = t => t < tB ? 0 : t < tR1 ? s1 * sm((t - tB) / tau) : s1 * (1 - sm((t - tR1) / (tR2 - tR1)));   // pin pushed down by the spring
    // a pawl thrown against the sloping under-side of the tooth above goes no further out than the slope lets it (and the pin no further down)
    const into = (s, Yp) => { const q = tipL(s), y = Yp + q[1], k = Math.ceil(y / p - 1e-12); return q[0] - (xu - td * (1 - (k * p - y) / p)); };
    const held = (s, Yp) => { if (tipL(s)[0] <= xTeeth || into(s, Yp) <= 0) return s; let lo = 0, hi = s; for (let i = 0; i < 40; i++) { const md = (lo + hi) / 2; if (tipL(md)[0] <= xTeeth || into(md, Yp) <= 0) lo = md; else hi = md; } return lo; };
    const sAt = t => t <= tB || t >= tR2 ? 0 : t >= tC && t < tR0 ? s1 : held(free(t), Y(t));
    // fall: free fall from H at tB until a pawl tip comes down on a ledge (ledges at world y = k p)
    const tipW = (t, Yp) => { const q = tipL(held(free(t), Yp)); return [q[0], Yp + q[1]]; };
    const yTip0 = tipW(tB, H)[1], ledge = Math.floor(yTip0 / p - 1e-9) * p;
    let tC = Infinity;
    const fallY = t => H - 0.5 * g * (t - tB) ** 2;
    let lo = tB, hi = tB + 0.2; for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (tipW(mid, fallY(mid))[1] > ledge) lo = mid; else hi = mid; }
    tC = lo; const Yc = fallY(tC), outAtCatch = tipW(tC, Yc)[0] > xTeeth + 0.3;
    const eps = Math.min(1, 0.18 * p);
    const Y = t => t < tA ? H * sm(t / tA) : t < tB ? H : t < tC ? fallY(t) : t < tR0 ? Yc : t < tL ? Yc + eps * sm((t - tR0) / (tR1 - tR0)) : (Yc + eps) * (1 - sm((t - tL) / (1 - tL)));
    const ropeOn = t => t < tB || t >= tR0;
    const ph = mm => ((mm.phase() % 1) + 1) % 1;
    // ---- drawing
    const top = H + 31, bot = -22;
    m.drawUnder(R => { // the uprights with their ratchets
      for (const sg of [-1, 1]) { R.rect(sg > 0 ? xu : -xu - 7, bot - 4, 7, top - bot + 8, 'wood', 1.1);
        const pts = []; for (let k = Math.floor((bot - 4) / p); k * p < top + 4; k++) { const y = k * p; pts.push([sg * xu, y - p + 0.001], [sg * xTeeth, y], [sg * xu, y]); }
        R.poly(pts.filter(q => q[1] > bot - 4 && q[1] < top + 4).concat([[sg * xu, top + 4], [sg * xu, bot - 4]]).map(q => q), 'iron', 0.9); }
      R.text('A', -xu - 3.5, top - 4, { size: 12 }); R.text('A', xu + 3.5, top - 4, { size: 12 });
    });
    const plat = m.kin(0, 0, 0, 2); plat.label = 'platform';
    m.draw(plat, R => {
      R.rect(-halfB, beamY0, 2 * halfB, beamY1 - beamY0, 'wood', 1.1);                 // the head B
      R.rect(-halfB + 3, -20, 2 * halfB - 6, 28, null, 1.1); R.rect(-halfB + 6, -20, 2 * halfB - 12, 25, 'paper', 1);  // its frame
      for (const sg of [-1, 1]) { R.rect(sg * Q[0] - 1.6, Q[1] - 1.6, 3.2, 3.2, 'iron', 0.9); }
      R.text('B', -9, beamY1 + 3.5, { size: 12 });
    });
    m.script(plat, t => ({ x: 0, y: Y(((t % 1) + 1) % 1), a: 0 }));
    const pin = m.kin(0, 0, 0, 3); pin.label = 'pin b';
    m.draw(pin, R => { R.rect(-1.1, yPin0 - 1, 2.2, beamY1 + 6 - yPin0, 'steel', 1); R.circle(0, beamY1 + 7, 2, 'steel', 1); R.circle(0, beamY1 + 7, 1, 'paper', 0.8);
      R.rect(-2.6, yPin0 + 1.2, 5.2, 1.4, 'steel', 0.9); R.circle(0, yPin0, 0.8, 'paper', 0.8); });
    m.script(pin, t => { const u = ((t % 1) + 1) % 1; return { x: 0, y: Y(u) - sAt(u), a: 0 }; });
    m.addPin(pin, plat, 0, yPin0);
    const levers = [1, -1].map(sg => {
      const lev = m.kin(0, 0, 0, 4); lev.label = sg > 0 ? 'right elbow lever and pawl' : 'left elbow lever and pawl';
      m.draw(lev, R => { // drawn in the lever's own frame (x along the inner arm), mirrored for the left one
        const li = Math.hypot(Q[0], Q[1] - yPin0) + 3; R.link(li, 2.4, 'steel', [0], [li - 8, li], []);
        R.g.save(); R.g.rotate(beta); R.poly([[-1.3, 1.3], [lv - 3, 0.4], [lv, 0], [lv - 1.2, -2.4], [-1.3, -1.3]], 'steel', 1); R.circle(0, 0, 1.3, 'steel', 1); R.poly([[lv, 0], [lv - 1.2, -2.4], [lv - 3.6, -1.8], [lv - 3, 0.4]], 'iron', 0.9); R.circle(0, 0, 0.6, 'paper', 0.6); R.g.restore(); });
      m.script(lev, t => { const u = ((t % 1) + 1) % 1, a = armAng(sAt(u)), yy = Y(u); return sg > 0 ? { x: Q[0], y: yy + Q[1], a } : { x: -Q[0], y: yy + Q[1], a: PI - a }; });
      m.addPin(lev, plat, sg * Q[0], Q[1]);
      return lev;
    });
    // mirror: the left lever is the right one reflected; its frame is rotated, so flip its drawing about the arm
    levers[1].draws = levers[1].draws.map(fn => R => { R.g.scale(1, -1); fn(R); });
    m.drawOver(R => { const t = ph(m), yy = Y(t), s = sAt(t), yc = yy + yPin0 - s + 2.6;
      // the bow spring c: ends fixed under B, middle on the pin's collar
      const pts = []; for (let i = 0; i <= 20; i++) { const u = -1 + 2 * i / 20; pts.push([u * 15, yy + beamY0 - 0.4 + (yc - (yy + beamY0 - 0.4)) * (1 - u * u)]); } R.polyline(pts, 'ink', 2.2); R.polyline(pts, 'steel', 1);
      R.text('c', 8, (yy + beamY0 + yc) / 2 - 2.5, { size: 11 });
      // the rope a: whole, or broken (the stub hangs from the eye)
      const eye = yy - s + beamY1 + 9;
      if (ropeOn(t)) { R.rope([[0, eye], [0, top + 10]], 1.6); R.text('a', 3, top - 2, { size: 11 }); }
      else { R.rope([[0, eye], [0.6, eye + 5], [-0.4, eye + 8]], 1.6); const fly = top - 6 + (t - tB) * 300; if (fly < top + 10) R.rope([[0, fly], [0, top + 10]], 1.6); }
      for (const sg of [-1, 1]) { const q = tipL(s); R.text('d', sg * (q[0] - 5), yy + q[1] - 1, { size: 11 }); }
      R.text('b', 3.4, eye - 4, { size: 11 });
      const cap = t < tA ? 'hoisting: the rope holds the pin up, pawls in' : t < tB ? 'hanging on the rope' : t < tC ? 'rope broken: the spring throws the pawls out' : t < tR0 ? 'caught: the pawls rest on the ratchets' : t < tL ? 'new rope: it takes the weight, the pawls come in' : 'lowering';
      R.text(cap, 0, bot - 9, { size: 10 });
    });
    // ---- what must hold
    const pawlTips = mm => { const t = ph(mm), q = tipL(sAt(t)), yy = plat.body.getPosition().y; return [[q[0], yy + q[1]], [-q[0], yy + q[1]]]; };
    const inTooth = (x, y) => { const ax = Math.abs(x); if (ax <= xTeeth) return 0; const k = Math.ceil(y / p - 1e-12), yl = k * p, depthY = yl - y, wx = td * (1 - depthY / p); return ax > xu - wx ? Math.min(ax - (xu - wx), depthY) : 0; };
    m.touch('no pawl ever inside a ratchet tooth', mm => Math.max(...pawlTips(mm).map(q => inTooth(q[0], q[1]))), 1e-6).why = 'With these dimensions a pawl would be driven into a tooth of the ratchet.';
    m.touch('while the pin is held up, both pawls are clear inside the tooth tips', mm => sAt(ph(mm)) > 1e-9 ? 0 : Math.max(0, ...pawlTips(mm).map(q => Math.abs(q[0]) - (xTeeth - 0.3))), 1e-9);
    m.touch('the rope broken, the pawls come down on a ledge and the platform stops there', mm => { const t = ph(mm); if (t < tC || t >= tR0) return 0; return Math.max(...pawlTips(mm).map(q => Math.abs(q[1] - ledge))) + (outAtCatch ? 0 : 1); }, 1e-6).why = 'The pawls are not out in time to come down on the next ledge: give them more throw or the ratchet a longer pitch.';
    m.touch('each lever’s inner arm keeps the pin in its slot (the arm points at the pin)', mm => { const pp = pin.body.getPosition(), cy = pp.y + yPin0; let w = 0;
      for (const lv2 of levers) { const o = lv2.body.getPosition(), a = lv2.body.getAngle(); w = Math.max(w, Math.abs(-Math.sin(a) * (pp.x - o.x) + Math.cos(a) * (cy - o.y))); } return w; }, 1e-6);
    m.measure('Pin b', () => sAt(ph(m)) > 1e-6 ? 'down, pushed by the spring: the pawls d are thrown out into the ratchets' : 'up, held by the rope: the pawls d are drawn clear of the ratchets');
    m.setView(-xu - 14, bot - 14, xu + 14, top + 6);
    m.analysis = {
      input: { label: 'Time through the cycle', unit: '%', fn: mm => ph(mm) * 100 },
      outputs: [{ label: 'Platform height', unit: 'mm', fn: mm => plat.body.getPosition().y }, { label: 'Pawl throw', unit: 'mm', fn: mm => tipL(sAt(ph(mm)))[0] - tipL(0)[0] }],
      keys: ['travel'], cycle: 1,
      extra: [{ label: 'Drop before the catch', unit: 'mm', reduce: 'value', fn: () => H - Yc, warn: v => v > p ? 'The platform falls more than a tooth before it is caught: the pawls are thrown out too slowly or the teeth are too fine.' : null }],
      notes: ['The drop before the catch is at most one tooth: a finer pitch catches sooner. The pawls must be thrown out further than the teeth project, and fast enough to be out before the platform has fallen a tooth.']
    };
  };
  S[278].params = [
    { key: 'p', label: 'Ratchet pitch', min: 4.5, max: 10, step: 0.5, value: 6, unit: 'mm' },
    { key: 's1', label: 'Pin travel under the spring', min: 4, max: 9, step: 0.5, value: 6, unit: 'mm' },
    { key: 'lv', label: 'Pawl arm of the levers', min: 10, max: 20, step: 0.5, value: 15, unit: 'mm' }
  ];
  S[278].note = 'Brown’s small figure does not show how the elbow levers take hold of the pin; here the pin passes through a slot in the inner arm of each lever. The ratchet teeth are shown along the whole of the uprights, and the cycle includes making fast a new rope and letting the platform down so that it repeats.';
  S[278].feasible = p => {
    return toothDepth(p) < 0.6 ? 'The pawls are not thrown out far enough to reach past the ratchet teeth: lengthen the pawl arms or the pin’s travel.' : null; };
})();
