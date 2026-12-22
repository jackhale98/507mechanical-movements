/* No. 186: disengaging the eccentric-rod from the valve gear: a spring handle on the rod, pulled up and caught in the notch a, lifts the rod's gab off the valve-arm's pin. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth } = K;
  /* Nos. 186-189 share one movement (built here; 187-189 call it with their own lifting gear). The eccentric (left) works the
     eccentric-rod to and fro; the rod's end is a gab, a notch open downward, which sits on the pin at the foot of the valve-arm, so the
     arm rocks its shaft and works the valve. To stop the valve (to work it by hand, or to reverse), the gab is lifted off the pin; the rod
     then rides idly over the pin and the arm stands; dropped again when the gab comes over the pin, it takes the pin up once more.
     186, 187, 188: Brown's handle is pivoted on the rod; how it lifts the gab is not clear from the figures. Here its finger, swung by the
     handle, enters the gab's mouth from the side and wedges the rod up off the pin; held there (186, 188: the handle caught in the notch
     a; 187: the lever thrown over past its centre), the finger closes the mouth, so the rod slides over the pin on its flat underside.
     189: the rod's end hangs from a link on a lever above, and raising the lever lifts the gab clear; the link's lower eye is slotted so
     it hangs slack while the rod is in gear (it would otherwise fight the valve-arm).
     The programme: in gear for two turns of the eccentric, lifted at the end of the rod's stroke (where it stands for a moment), out of
     gear for two turns, dropped at the same point of the stroke so the gab comes down on the pin. Exact poses: in gear the gab's centre
     is the pin's (the four-bar eccentric, rod, arm); lifted, the rod's centre line passes a height H over the pin. */
  const G = { Oa: [0, 24], La: 24, hr: 1.8, rp: 1.2, ext: 11, w: 0.32 };
  function make(kind) {
    const build = m => {
      const p = m.params, re = p.re, Lr = p.Lr, { Oa, La, hr, rp, w } = G, Oc = [-2 - Lr, 0], // the arm hangs plumb at the middle of its swing, whatever the rod's length
        ext = kind.ext || G.ext, Hmax = hr + rp;
      const E = th => [Oc[0] + re * Math.cos(th), Oc[1] + re * Math.sin(th)];
      const Peng = th => K.cc(E(th), Lr, Oa, La, 1)[1] < Oa[1] ? K.cc(E(th), Lr, Oa, La, 1) : K.cc(E(th), Lr, Oa, La, -1);   // the pin, in gear (below the arm's shaft)
      const P0 = Peng(0), C = 8 * PI;
      // the programme: tau in [0, 4pi) in gear; lift around 4pi (finished just after the dead point); out of gear; drop ending at 0
      const H = th => { const t = mod(th, C); if (t < 4 * PI - w) return 0; if (t < 4 * PI + w / 3) return Hmax * smooth((t - (4 * PI - w)) / (4 * w / 3)); if (t < C - w) return Hmax; return Hmax * (1 - smooth((t - (C - w)) / w)); };
      const engaged = th => mod(th, C) < 4 * PI;
      const P = th => engaged(th) ? Peng(th) : P0;
      const lifted = th => H(th) >= Hmax - 1e-9;
      // the rod: from the strap's centre, its centre line H above the pin's centre
      let rodAng = th => { const e = E(th), q = P(th), d = Math.hypot(q[0] - e[0], q[1] - e[1]); return Math.atan2(q[1] - e[1], q[0] - e[0]) + Math.asin(H(th) / d); };
      let L = null;
      if (kind.link) {
        // 189: the rod's end X (at Lx along it) hangs from a link of length Lk on the lever's end K; the rod lies on the pin (gab on it) or
        // hangs from the link, whichever holds it higher. The lever's two positions: low, the link slack at every point of the stroke;
        // high, the gab clear of the pin's top by 0.6 mm at every point.
        const Lx = Lr + ext - 1.5, Lk = 16, lk = 9, Kp = [Oc[0] + Lx - lk, 16.5];
        const Kat = l => [Kp[0] + lk * Math.cos(l), Kp[1] + lk * Math.sin(l)];
        const aPin = th => { const e = E(th), q = P(th); return Math.atan2(q[1] - e[1], q[0] - e[0]); };
        const aLink = (th, l) => { const e = E(th), k = Kat(l), X = K.cc(e, Lx, k, Lk, 1), X2 = K.cc(e, Lx, k, Lk, -1), x = X[1] < X2[1] ? X : X2; return Math.atan2(x[1] - e[1], x[0] - e[0]); };
        const clearAt = (th, l) => { const e = E(th), a = aLink(th, l), q = P0; return -(-(q[0] - e[0]) * Math.sin(a) + (q[1] - e[1]) * Math.cos(a)) - hr - rp; };
        const scan = f2 => { let w2 = 1e9; for (let i = 0; i < 72; i++) w2 = Math.min(w2, f2(i / 72 * TAU)); return w2; };
        let lo = -0.9, hi = 1.1; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (scan(th => clearAt(th, mid)) > 0.6) hi = mid; else lo = mid; } const lHigh = hi;
        lo = -1.4; hi = lHigh; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (scan(th => aPin(th) - aLink(th, mid)) > 0.015) lo = mid; else hi = mid; } const lLow = lo;
        // raised a little earlier than the handles of 186-188, so the gab is clear before the arm is left standing
        const frac = th => { const t = mod(th, C); if (t < 4 * PI - 1.5 * w) return 0; if (t < 4 * PI) return smooth((t - (4 * PI - 1.5 * w)) / (1.5 * w)); if (t < C - w) return 1; return 1 - smooth((t - (C - w)) / w); };
        const lam = th => lLow + (lHigh - lLow) * frac(th);
        rodAng = th => Math.max(aPin(th), aLink(th, lam(th)));
        // the slot in the link's lower eye: long enough for the rod's end to come nearest the lever, in gear, with the lever down
        let dMin = 1e9; for (let i = 0; i < 72; i++) { const th = i / 72 * TAU, e = E(th), a = aPin(th), x = [e[0] + Lx * Math.cos(a), e[1] + Lx * Math.sin(a)], k = Kat(lLow); dMin = Math.min(dMin, Math.hypot(x[0] - k[0], x[1] - k[1])); }
        L = { Lx, Lk, Kp, lk, Kat, lam, aPin, aLink, lLow, lHigh, slot: Lk - dMin + 0.3, frac };
      }
      const psi = th => { const q = P(th); return Math.atan2(q[0] - Oa[0], Oa[1] - q[1]); };
      const lev = th => H(th) / Hmax;                       // the lifting gear's travel (0 down, 1 up)
      m.baseSpeed = 1.3;
      // ---- the valve-arm, its rocking shaft above
      const arm = m.kin(Oa[0], Oa[1], 0, 1); arm.label = 'valve-arm';
      m.draw(arm, R => { R.poly([[-3.6, 0], [3.6, 0], [2.4, -La], [-2.4, -La]], 'iron', 1.1); R.circle(0, 0, 6.5, 'iron', 1.2); R.circle(0, 0, 3.6, 'steel', 1); R.hatchPoly(K.arcPts(0, 0, 3.6, 0, TAU, 20), 1);
        R.circle(0, -La, 3.6, 'iron', 1.1); R.circle(0, -La, rp, 'steel', 1.1); R.circle(0, -La, 0.4, 'paper', 0.8); });
      m.script(arm, th => ({ x: Oa[0], y: Oa[1], a: psi(th) }));
      // ---- the eccentric and its strap
      const ecc = m.kin(Oc[0], Oc[1], 0, 2); ecc.label = 'eccentric';
      m.draw(ecc, R => { R.circle(re, 0, 6.4, 'iron', 1.1); R.circle(0, 0, 2, 'steel', 1); R.hatchPoly(K.arcPts(0, 0, 2, 0, TAU, 16), 1); });
      m.script(ecc, th => ({ x: Oc[0], y: Oc[1], a: th }));
      // ---- the rod with its gab (rod frame: origin at the strap's centre, x toward the gab)
      const rod = m.kin(0, 0, 0, 3); rod.label = 'eccentric-rod';
      const rc = rp + 0.1, x0 = Lr, gab = [[7.2, -hr], [x0 - rc, -hr], [x0 - rc, 0]];   // the bar, with the gab: a slot up from the underside, round-topped, the pin's centre at its top's centre
      for (let i = 1; i < 16; i++) { const a = PI - i / 16 * PI; gab.push([x0 + rc * Math.cos(a), rc * Math.sin(a)]); }
      gab.push([x0 + rc, 0], [x0 + rc, -hr], [x0 + ext, -hr], [x0 + ext + 1.6, 0], [x0 + ext, hr], [7.2, hr]);
      m.draw(rod, R => { const g = R.g; g.beginPath(); g.arc(0, 0, 7.6, 0, TAU); g.moveTo(6.5, 0); g.arc(0, 0, 6.5, 0, TAU, true); R.fillStroke('steel', 1.1); R.poly(gab, 'steel', 1.1); R.rect(6.8, -2.6, 3, 5.2, 'steel', 1);
        for (let i = 0; i < 2; i++) R.line(14 + i * 2.2, -0.9, 24 - i * 2, -0.9, 0.6); });
      m.script(rod, th => { const e = E(th); return { x: e[0], y: e[1], a: rodAng(th) }; });
      // ---- the lifting gear
      kind.draw(m, { Lr, hr, rp, ext, lev, rod, E, rodAng, H, Hmax, P, lifted, L });
      // ---- what must hold
      const gabAt = th => { const e = E(th), a = rodAng(th); return [e[0] + Lr * Math.cos(a), e[1] + Lr * Math.sin(a)]; };
      const pinW = () => { const a = arm.body.getAngle(); return [Oa[0] + La * Math.sin(a), Oa[1] - La * Math.cos(a)]; };
      m.touch('in gear, the pin sits in the gab (gab centre on the pin, within the gab’s 0.1 mm play)', mm => { const th = mm.phase(); if (L ? rodAng(th) > L.aPin(th) + 1e-12 : H(th) > 0) return 0; const q = pinW(), g = gabAt(th); return Math.hypot(q[0] - g[0], q[1] - g[1]); }, 0.1);
      m.touch('out of gear, the rod rides on the pin (underside on the pin)', mm => { const th = mm.phase(); if (!lifted(th) || kind.link) return 0; const e = E(th), a = rodAng(th), q = pinW(); return Math.abs((-(q[0] - e[0]) * Math.sin(a) + (q[1] - e[1]) * Math.cos(a)) + Hmax); }, 1e-6);
      m.touch('the rod keeps its length (strap to gab)', mm => { const th = mm.phase(), e = E(th), b = rod.body.getPosition(); return Math.hypot(b.x - e[0], b.y - e[1]); }, 1e-9);
      m.rel('out of gear the valve-arm stands', () => m.phase(), arm, 0, 1e-9, mm => !engaged(mm.phase()));
      m.touch('in gear the valve-arm swings with the rod (rod length kept, eccentric to pin)', mm => { const th = mm.phase(); if (!engaged(th)) return 0; const q = pinW(), e = E(th); return Math.abs(Math.hypot(q[0] - e[0], q[1] - e[1]) - Lr); }, 1e-6);
      if (kind.checks) kind.checks(m, { Lr, hr, rp, E, rodAng, H, Hmax, P0, lifted, engaged, pinW, gabAt, L });
      m.measure('Valve gear', mm => engaged(mm.phase()) ? (H(mm.phase()) > 0 ? 'the gab is being lifted' : 'in gear: the arm works the valve') : H(mm.phase()) < Hmax ? 'the gab drops onto the pin' : L ? 'out of gear: the rod hangs clear of the pin, the arm stands' : 'out of gear: the rod rides over the pin, the arm stands');
      m.setView(Oc[0] - 14, -24 - (kind.bottom || 0), Oc[0] + Lr + ext + 14 + (kind.right || 0), Oa[1] + 9 + (kind.top || 0));
      const swing = (() => { let lo = 1e9, hi = -1e9; for (let i = 0; i < 90; i++) { const v = psi(i / 90 * TAU); lo = Math.min(lo, v); hi = Math.max(hi, v); } return (hi - lo) * 180 / PI; })();
      m.analysis = {
        input: { label: 'Eccentric', unit: '°', fn: mm => mm.phase() * 180 / PI }, cycle: C,
        outputs: [{ label: 'Valve-arm', unit: '°', fn: mm => psi(mm.phase()) * 180 / PI }, { force: false /* no force block: the gab is lifted by hand, not by the eccentric */, label: 'Gab lifted', unit: 'mm', fn: mm => H(mm.phase()) }],
        keys: ['travel', 'dwell'],
        extra: [{ label: 'Valve-arm swing in gear', unit: '°', reduce: 'value', fn: () => swing, digits: 1 }],
        notes: ['Lifted and dropped at the end of the rod’s stroke, where it stands for a moment, so the gab comes down squarely on the pin.']
      };
    };
    return build;
  }
  // 186: a lever on the rod beside the gab; its finger closes the gab's mouth; its handle hangs below, caught up in the notch a of a spring
  const kind186 = {
    draw(m, c) {
      const { Lr, hr, rp, ext, lev, rod, E, rodAng } = c, Fp = [Lr - 4.4, -hr + 0.7], k0 = -0.9, k1 = 0;
      const lever = m.kin(0, 0, 0, 4); lever.label = 'spring handle';
      // in the lever's frame (pivot at the origin): the finger, a blade reaching forward to close the gab's mouth (its underside flush with
      // the rod's when the handle is up); the handle loop goes down and to the right, and is pulled up to swing the finger in
      const finger = [[-0.9, 0.9], [4.4 + rp + 0.5, 0.9], [4.4 + rp + 0.9, -0.2], [4.4 + rp + 0.5, -0.7], [-0.9, -0.7]];
      m.draw(lever, R => { R.poly(finger, 'steel', 1.1); const g = R.g; g.save(); g.rotate(0.62); g.beginPath(); g.moveTo(0.6, -0.8); g.quadraticCurveTo(4, -10, 2.5, -15); g.quadraticCurveTo(1.6, -19, 4.4, -19); g.quadraticCurveTo(7.4, -18, 6, -9); g.quadraticCurveTo(5, -4, 1.6, -0.2);
        g.strokeStyle = R.col('ink'); g.lineWidth = 1.5 + R.lw(2.2); g.stroke(); g.strokeStyle = R.col('steel'); g.lineWidth = 1.5; g.stroke(); g.restore(); R.circle(0, 0, 0.9, 'steel', 1); R.circle(0, 0, 0.35, 'paper', 0.8); });
      const pose = th => { const e = E(th), a = rodAng(th), kk = k0 + (k1 - k0) * lev(th), x = e[0] + Fp[0] * Math.cos(a) - Fp[1] * Math.sin(a), y = e[1] + Fp[0] * Math.sin(a) + Fp[1] * Math.cos(a); return { x, y, a: a + kk }; };
      m.script(lever, pose);
      // the spring, fixed on the rod's end, curving down to the notch a that the raised handle catches in
      const tipUp = (() => { const a = 0.62 + k1, r = [5.5 * Math.cos(a) + 17.5 * Math.sin(a), 5.5 * Math.sin(a) - 17.5 * Math.cos(a)]; return [Fp[0] + r[0], Fp[1] + r[1]]; })();
      m.draw(rod, R => { const g = R.g, x0 = Lr + ext - 1; g.beginPath(); g.moveTo(x0, hr); g.quadraticCurveTo(x0 + 9, hr + 2, tipUp[0] + 3.2, tipUp[1] + 5); g.quadraticCurveTo(tipUp[0] + 2.4, tipUp[1] + 0.6, tipUp[0] + 1.4, tipUp[1] - 0.6);
        g.strokeStyle = R.col('ink'); g.lineWidth = 1.3 + R.lw(2.2); g.stroke(); g.strokeStyle = R.col('steel'); g.lineWidth = 1.3; g.stroke(); R.text('a', tipUp[0] + 5.6, tipUp[1] + 1.5, { size: 10 }); });
    },
    top: 0, right: 6
  };
  S[186] = make(kind186);
  S[186].make = make;
  S[186].note = 'Brown’s figure does not make clear what the handle’s finger bears on. Here the finger, swung by pulling the handle up into the notch a, enters the gab’s mouth from the side, wedges the rod up off the pin and closes the mouth, so the rod then slides over the pin and the valve-arm stands until the handle is let down.';
  S[186].params = [
    { key: 're', label: 'Eccentricity', min: 2, max: 5, step: 0.1, value: 3.5, unit: 'mm' },
    { key: 'Lr', label: 'Eccentric-rod, strap to gab', min: 36, max: 50, step: 0.5, value: 42, unit: 'mm' }
  ];
  S[186].feasible = p => p.re > 0.22 * 24 ? 'The eccentric throws the valve-arm too far.' : null;
})();
