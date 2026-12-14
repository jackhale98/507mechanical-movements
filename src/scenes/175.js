/* No. 175: one turn of the crank to each stroke of the piston: a crank and rod whose length lets the rod pass across the crank shaft at mid-stroke. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  /* Brown's figure: a standard with the crank shaft in a boss at its upper left (the crank circle dotted), and a long upright slot to
     the right in which runs the pin at the end of the piston rod; a connecting rod joins that pin to the crank pin.
     As drawn the rod (about 2.1 crank radii) is too short: with the slot 2 crank radii from the shaft it cannot reach the crank pin
     on the far side of the circle, so the crank could not go round. The one rod length that makes Brown's statement good is the
     slot's offset plus the crank radius, L = d + r: then once a turn, with the crank pointing straight away from the slot, rod, crank
     and shaft lie in one line and the rod lies across the shaft (a change point). There the piston, passing mid-stroke, carries on
     instead of returning, so it goes up during one turn of the crank and down during the next: one turn per stroke.
     Exact positions: crank pin C = r(cos q, sin q), pin S = (d, y), y = r sin q + s sqrt(L^2 - (d - r cos q)^2), where the sign s
     changes at each change point (q = 180 deg + k 360 deg), so the slide goes smoothly through it (the root has a simple zero there). */
  S[175] = m => {
    const { r, d } = m.params, L = d + r, h = 2 * Math.sqrt(r * (d + r));   // h: the pin's highest point above the shaft (and lowest below)
    const yS = q => { const D = Math.max(0, L * L - (d - r * Math.cos(q)) ** 2), k = Math.floor((q - PI) / TAU), s = mod(k, 2) === 0 ? -1 : 1; return r * Math.sin(q) + s * Math.sqrt(D); };
    m.baseSpeed = 1;
    // the standard: shaft boss up left, the slot at x = d
    const top = h + 0.9 * r, bot = -h - 0.9 * r, gy = bot - 1.2 * r;
    m.drawUnder(R => {
      const fr = [[-1.6 * r, gy + 0.5 * r], [-1.6 * r, 0.25 * r], [-1.15 * r, 0.95 * r], [-0.2 * r, 1.05 * r], [0.6 * r, 0.62 * r], [d - 1.4 * r, 0.75 * r], [d - 0.8 * r, top + 0.3 * r], [d + 0.8 * r, top + 0.3 * r], [d + 1.6 * r, gy + 0.5 * r]];
      R.poly(fr, 'iron', 1.2); R.rect(-2 * r, gy, d + 4 * r, 0.5 * r, 'iron', 1.2); R.ground(-2.4 * r, gy, d + 2.4 * r, gy);
      R.rect(d - 0.32 * r, bot, 0.64 * r, top - bot, 'paper', 1.1);
      R.rect(0.25 * r, bot + 0.6 * r, 0.85 * r, 1.9 * r, 'paper', 1);   // Brown's opening in the standard
      const g = R.g; g.save(); g.setLineDash([R.lw(4), R.lw(3)]); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.strokeStyle = R.col('ink'); g.lineWidth = R.lw(0.9); g.stroke(); g.restore();
      R.circle(0, 0, 0.42 * r, 'iron', 1.1);
    });
    // the piston rod's end, sliding in the slot, with the piston rod going down out of the standard
    const pin = m.kin(d, 0, 0, 2); pin.label = 'piston-rod pin';
    m.draw(pin, R => { R.rect(-0.3 * r, -0.5 * r, 0.6 * r, 1.0 * r, 'steel', 1); });
    m.script(pin, q => ({ x: d, y: yS(q), a: 0 }));
    const crank = m.body(0, 0, 0); crank.label = 'crank'; m.hitCircle(crank, 0.3 * r); m.pivot(crank, 0, 0, m.ground, { noMount: true });
    m.draw(crank, R => { R.circle(0, 0, 0.36 * r, 'steel', 1.1); R.link(r, 0.42 * r, 'steel', [], null, []); R.circle(0, 0, 0.16 * r, 'paper', 1); });
    m.drive(crank, 1.0);
    const rod = m.kin(0, 0, 0, 3); rod.label = 'connecting rod';
    m.draw(rod, R => R.link(L, 0.26 * r, 'brass', [0, L], null, []));
    m.script(rod, q => { const C = [r * Math.cos(q), r * Math.sin(q)]; return { x: C[0], y: C[1], a: Math.atan2(yS(q) - C[1], d - C[0]) }; });
    m.drawOver(R => { const q = m.phase(); R.circle(r * Math.cos(q), r * Math.sin(q), R.lw(3.4), 'paper', 1); R.circle(d, yS(q), R.lw(3.4), 'paper', 1); R.centre(0, 0, 0.7 * r);
      R.arrowArc(0, 0, 1.25 * r, PI * 0.35, PI * 0.75); });
    // ---- what must hold
    const pinC = () => { const q = m.angleOf(crank); return [r * Math.cos(q), r * Math.sin(q)]; };
    m.touch('the rod keeps its length (crank pin to piston-rod pin)', () => { const C = pinC(), P = pin.body.getPosition(); return Math.hypot(P.x - C[0], P.y - C[1]) - L; }, 1e-6);
    m.touch('the piston-rod pin keeps to its slot', () => Math.abs(pin.body.getPosition().x - d) + Math.max(0, Math.abs(pin.body.getPosition().y) - h - 1e-6), 1e-6);
    // one stroke per turn: from the lowest point (crank in line with the rod, pointing down to the slot) the pin reaches the top one turn later, give or take the offset's lead
    const qBot = 2 * PI + Math.atan2(-h, d), qTop = 4 * PI + Math.atan2(h, d);
    m.touch('the pin reaches the top and the bottom of its stroke, once each in two turns', () => Math.abs(yS(qBot) + h) + Math.abs(yS(qTop) - h), 1e-6);
    m.touch('on the up stroke the pin only rises, on the down stroke it only falls', () => { const q = m.angleOf(crank), u = mod(q - qBot, 2 * TAU) < qTop - qBot ? 1 : -1, dy = yS(q + 1e-4) - yS(q - 1e-4); return Math.max(0, -u * dy); }, 1e-7);
    m.measure('Piston', () => { const q = mod(m.angleOf(crank) - qBot, 2 * TAU); return (q < qTop - qBot ? 'up stroke' : 'down stroke') + ', ' + yS(m.angleOf(crank)).toFixed(1) + ' mm'; });
    m.setView(-2.6 * r, gy - 0.6 * r, d + 2.6 * r, top + 0.9 * r);
    const up = (qTop - qBot) / TAU;
    m.analysis = {
      input: { label: 'Crank angle', unit: '°', fn: () => m.angleOf(crank) * 180 / PI },
      outputs: [{ label: 'Piston-rod pin', unit: 'mm', fn: () => pin.body.getPosition().y, reverse: true, effort: { value: 1000, label: 'Thrust on the piston rod' } }],
      keys: ['travel', 'accel'], cycle: 2 * TAU,
      extra: [{ label: 'Stroke', unit: 'mm', reduce: 'value', fn: () => 2 * h }, { label: 'Rod length (slot offset + crank radius)', unit: 'mm', reduce: 'value', fn: () => L },
        { label: 'Turns of the crank, up stroke', unit: '', reduce: 'value', fn: () => up, digits: 2 }, { label: 'Turns of the crank, down stroke', unit: '', reduce: 'value', fn: () => 2 - up, digits: 2 }],
      notes: ['In the engine the piston drives the crank: the force block takes the thrust on the piston rod and gives the torque on the crank, the steam taken as pushing on both strokes (double-acting). Near mid-stroke the rod lies almost square to the slot, so the force in the rod and the side load on the slot grow without limit as the change point is reached; the torque shown there is the limiting value, which the momentum of the parts must carry through.', 'Two strokes in two turns. Because the slot is off the shaft the strokes are not equal in time: the up stroke takes ' + up.toFixed(2) + ' of a turn and the down stroke ' + (2 - up).toFixed(2) + '.'],
      warns: ['At mid-stroke the rod lies across the shaft (a change point): there the piston could go either way, and only its momentum and the flywheel’s carry it on in the same direction.']
    };
  };
  S[175].note = 'As drawn the rod is too short for the crank to go round. Here it is lengthened to the slot’s distance from the shaft plus the crank radius, the one length at which the rod passes across the shaft at mid-stroke and the piston carries on, so the crank makes one turn to each stroke (alternate strokes take a little more and a little less than a turn, the slot being off to one side).';
  S[175].params = [
    { key: 'r', label: 'Crank radius', min: 4, max: 12, step: 0.5, value: 8, unit: 'mm' },
    { key: 'd', label: 'Slot’s distance from the shaft', min: 8, max: 40, step: 0.5, value: 16, unit: 'mm' }
  ];
  S[175].feasible = p => p.d < 1.2 * p.r ? 'The slot must stand clear of the crank circle.' : null;
})();
