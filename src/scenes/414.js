/* No. 414: scroll gear and sliding pinion: a pinion sliding on a feather along its shaft gears with a spiral of teeth on the face of the plate A, which turns faster and faster as the pinion is led inward, slower as it goes back out. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure (a plan): the plate A with a broad spiral of teeth on its face, the shaft lying across it along a radius, the
     pinion B on the shaft near the plate's edge. The pinion is driven at a steady speed; its teeth work in the spiral, so as the
     plate turns the spiral leads the pinion along its feather toward the centre (or out again). The plate's speed is the
     pinion's pitch speed over the radius it works at: omega_A = r_B omega_B / rho, rising as rho falls. Rolling without slip
     with rho = rho_s - b theta gives rho_s theta - b theta^2 / 2 = r_B psi exactly. The pinion is turned one way (the plate
     speeding up) and back (slowing down). The pinion is seen from above: the marks on its top face move opposite to its teeth
     at the plate. */
  S[414] = m => {
    const { rho1, rho2, turnsN } = m.params, mod = 1.2, rB = mod * 5, p = PI * mod, wb = 4.2;
    const turns = turnsN, b = (rho1 - rho2) / (turns * TAU);                        // spiral: rho falls by b per radian of the plate
    const thE = (rho1 - rho2) / b, psiMax = (rho1 * thE - b * thE * thE / 2) / rB;     // plate's whole turn and the pinion's
    const psi = t => psiMax * (0.5 - 0.5 * Math.cos(t * 0.5));                         // in, then back out (cycle 4 pi)
    const th = t => { const ps = psi(t); return (rho1 - Math.sqrt(Math.max(0, rho1 * rho1 - 2 * b * rB * ps))) / b; };
    const rho = t => rho1 - b * th(t);
    m.baseSpeed = 1.0;
    // the spiral in the plate's frame: at plate angle 0 the pinion (world angle -pi/2) is at rho1; local angle phi = -pi/2 - theta
    const sp = phi => rho1 + b * (phi + PI / 2);                                        // rho at local angle phi (phi from -pi/2 down to -pi/2 - thE)
    const sOf = phi => -(rho1 * (phi + PI / 2) + b * (phi + PI / 2) ** 2 / 2);          // arc (rolling measure, rho dphi) from the start, growing inward
    const phEnd = -PI / 2 - thE - 0.6, phSt = -PI / 2 + 0.6, band = [], teeth = [];
    for (let i = 0; i <= 400; i++) { const ph = phSt + (phEnd - phSt) * i / 400; band.push([(sp(ph) + wb / 2) * Math.cos(ph), (sp(ph) + wb / 2) * Math.sin(ph)]); }
    for (let i = 400; i >= 0; i--) { const ph = phSt + (phEnd - phSt) * i / 400; band.push([(sp(ph) - wb / 2) * Math.cos(ph), (sp(ph) - wb / 2) * Math.sin(ph)]); }
    { let ph = phSt; const s0 = sOf(phSt); let k = Math.ceil(s0 / p); while (ph > phEnd) { // teeth every p of arc
        let lo = phEnd, hi = phSt; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (sOf(mid) > k * p) lo = mid; else hi = mid; } ph = (lo + hi) / 2; if (ph <= phEnd + 0.01) break;
        teeth.push([[(sp(ph) - wb / 2) * Math.cos(ph), (sp(ph) - wb / 2) * Math.sin(ph)], [(sp(ph) + wb / 2) * Math.cos(ph), (sp(ph) + wb / 2) * Math.sin(ph)]]); k++; } }
    const Rp = rho1 + wb / 2 + 4;
    const plate = m.kin(0, 0, 0, 1); plate.label = 'scroll-plate A';
    m.draw(plate, R => { R.circle(0, 0, Rp, 'iron', 1.2); R.poly(band, 'brass', 0.9); for (const [a, c] of teeth) R.line(a[0], a[1], c[0], c[1], 1.3); R.circle(0, 0, Math.max(3, rho2 - wb), 'iron', 1); R.circle(0, 0, 1.6, 'paper', 1); });
    m.script(plate, t => ({ x: 0, y: 0, a: th(t) }));
    m.addPin(plate, m.ground, 0, 0);
    m.drawOver(R => { const t = m.phase(), y = -rho(t);
      R.rect(-1.4, -Rp - 8, 2.8, 2 * Rp + 4, 'steel', 1); R.rect(-0.5, -Rp - 8, 1, 2 * Rp + 4, 'paper', 0.4);   // the shaft with its feather (groove)
      K.drumSide(R, 0, y, wb + 1, 2 * rB, -psi(t), { vertical: true, r: rB, pitch: p, fill: 'iron', teeth: true, shaft: false });
      R.rect(-rB - 0.4, y + (wb + 1) / 2, 2 * rB + 0.8, 2.2, 'iron', 1);                  // the pinion's boss
      R.text('A', Rp * 0.78, Rp * 0.7, { size: 12 }); R.text('B', rB + 4, y - 3, { size: 12 });
      if (Math.sin(t * 0.5) >= 0) R.arrowArc(0, 0, Rp + 2.5, -PI * 0.35, -PI * 0.15); else R.arrowArc(0, 0, Rp + 2.5, -PI * 0.15, -PI * 0.35);
      R.text(Math.sin(t * 0.5) >= 0 ? 'pinion led inward: A speeds up' : 'reversed: A slows down', 0, Rp + 4, { size: 9.5 }); });
    // ---- what must hold
    const fwd = mm => Math.sin(mm.phase() * 0.5) > 0.02;
    m.rel('rolling: rho × (A’s turn) = r_B × (pinion’s turn), pinion driven forward', mm => rB * psi(mm.phase()), mm => rho1 * th(mm.phase()) - b * th(mm.phase()) ** 2 / 2, 1, 1e-6, fwd);
    m.touch('the pinion stays on the spiral (its place on the shaft = the spiral’s radius under it)', mm => { const t = mm.phase(), ph = -PI / 2 - th(t); return rho(t) - sp(ph); }, 1e-9);
    m.touch('teeth keep step: arc of spiral passed = pitch line of the pinion passed', mm => { const t = mm.phase(), ph = -PI / 2 - th(t); return sOf(ph) - rB * psi(t); }, 1e-6);
    m.measure('A’s speed ÷ pinion’s', () => (rB / rho(m.phase())).toFixed(3));
    m.setView(-Rp - 6, -Rp - 9, Rp + 6, Rp + 8);
    m.analysis = {
      input: { label: 'Pinion B', unit: '°', fn: mm => psi(mm.phase()) * 180 / PI }, cycle: 4 * PI,
      outputs: [{ label: 'Plate A', unit: '°', fn: mm => th(mm.phase()) * 180 / PI }, { label: 'Pinion’s radius on A', force: false /* a dimension, not a load */, unit: 'mm', fn: mm => rho(mm.phase()) }],
      keys: ['ratio', 'travel'],
      notes: ['A’s speed goes from ' + (rB / rho1).toFixed(3) + ' to ' + (rB / rho2).toFixed(3) + ' of the pinion’s (' + (rho1 / rho2).toFixed(1) + ' times) as the pinion works from the outer end of the spiral to the inner.']
    };
  };
  S[414].params = [
    { key: 'rho1', label: 'Spiral, outer radius', min: 20, max: 34, step: 1, value: 28, unit: 'mm' },
    { key: 'rho2', label: 'Spiral, inner radius', min: 8, max: 18, step: 1, value: 12, unit: 'mm' },
    { key: 'turnsN', label: 'Turns of the spiral', min: 1, max: 3, step: 0.25, value: 1.5, unit: '' }
  ];
  S[414].feasible = p => (p.rho1 - p.rho2) / p.turnsN < 5.5 ? 'The spiral’s coils would overlap.' : null;
})();
