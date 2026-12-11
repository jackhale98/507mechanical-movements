/* No. 189: disengaging the eccentric-rod, another modification of No. 186: the rod's end hangs from a link on a lever above, raised to lift the gab clear of the pin. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI } = K;
  /* Brown's figure: the rod's end, with its gab on the valve-arm's pin, carries at its tip a link going up to a short lever, which hangs
     from an upright above. Read here as: the lever turns on a pin at its left end, carried by the upright (a bracket from above), and is
     turned by hand at its right; raised, it lifts the rod's end by the link until the gab is clear of the pin all through the stroke, and
     the rod swings idly on the link. The link's lower eye is slotted so it hangs slack while the gab is on the pin. */
  const kind = {
    link: true, ext: 17,
    draw(m, c) {
      const { Lr, hr, rp, ext, rod, E, rodAng, L } = c;
      const lever = m.kin(L.Kp[0], L.Kp[1], 0, 4); lever.label = 'lever';
      m.draw(lever, R => { R.link(L.lk, 2.2, 'steel', [0, L.lk], null, []); R.rect(L.lk, -0.8, 5, 1.6, 'steel', 1); R.circle(L.lk + 5.6, 0, 1.2, 'steel', 1); });
      m.script(lever, th => ({ x: L.Kp[0], y: L.Kp[1], a: L.lam(th) }));
      // the upright bracket from above that carries the lever's pin
      m.drawUnder(R => { R.rect(L.Kp[0] - 0.9, L.Kp[1], 1.8, 14, 'iron', 1); R.hatchRect(L.Kp[0] - 4, L.Kp[1] + 14, 8, 2, 1.3); });
      // the link: from the lever's end down to the rod's end, its lower eye slotted (slack in gear)
      const link = m.kin(0, 0, 0, 5); link.label = 'link';
      m.draw(link, R => { R.link(L.Lk, 1.6, 'steel', [0], [L.Lk - L.slot, L.Lk], []); });
      const Xof = th => { const e = E(th), a = rodAng(th); return [e[0] + L.Lx * Math.cos(a), e[1] + L.Lx * Math.sin(a)]; };
      m.script(link, th => { const k = L.Kat(L.lam(th)), x = Xof(th); return { x: k[0], y: k[1], a: Math.atan2(x[1] - k[1], x[0] - k[0]) }; });
      m.drawOver(R => { const x = Xof(m.phase()); R.circle(x[0], x[1], 0.6, 'steel', 1); R.pinAt(L.Kp[0], L.Kp[1]); });
    },
    checks(m, c) {
      const { E, rodAng, L, engaged, P0, hr, rp, Hmax } = c;
      m.touch('the rod’s end is never farther from the lever than the link and its slot allow', mm => { const th = mm.phase(), e = E(th), a = rodAng(th), x = [e[0] + L.Lx * Math.cos(a), e[1] + L.Lx * Math.sin(a)], k = L.Kat(L.lam(th)), d = Math.hypot(x[0] - k[0], x[1] - k[1]); return Math.max(0, d - L.Lk - 1e-9, L.Lk - L.slot - d); }, 1e-6);
      m.touch('out of gear the gab is clear of the pin', mm => { const th = mm.phase(); if (engaged(th) || L.frac(th) < 1) return 0; const e = E(th), a = rodAng(th); return Math.max(0, hr + rp + 0.5 + (-(P0[0] - e[0]) * Math.sin(a) + (P0[1] - e[1]) * Math.cos(a))); }, 1e-6);
    },
    top: 12, right: 2
  };
  S[189] = m => S[186].make(kind)(m);
  S[189].params = S[186].params;
  S[189].feasible = S[186].feasible;
  S[189].note = 'Brown does not show how the lever is worked. Here it turns on a pin carried by the upright above and is raised by hand, lifting the rod’s end on the link until the gab clears the pin; the link’s lower eye is slotted so that it hangs slack while the rod is in gear.';
})();
