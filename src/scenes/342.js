/* No. 342: Newcomen's atmospheric pumping engine: the piston hangs by a chain from the arch head of the beam; steam under it lets the pump rods' weight raise it, and condensing the steam lets the atmosphere drive it down. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure shows the cylinder end: the arch head on the beam (trussed by its stays), the chain from the head down to the
     piston rod, the open-topped cylinder below. The beam's centre and the pump end are beyond his figure; here the whole beam is
     shown, with equal arch heads, and the pump rod hanging from the far head.
     One stroke: steam at very low pressure is let in under the piston; the weight of the pump rods at the far end, being the
     greater, pulls that end down and the piston rises (slowly). Then cold water is injected, the steam condenses, the vacuum
     under the piston lets the air above force it down (the working stroke), and the pump rods are drawn up. Each chain unwinds
     from its arch head on a vertical line, so piston and pump rod move exactly the head's radius times the beam's turn. */
  S[342] = m => {
    const { Ra, amp } = m.params, A0 = amp * PI / 180, Hc = 2 * Ra * Math.sin(A0) + 10, yTopCyl = -Ra * Math.sin(A0 + 0.42) - 4, yBot = yTopCyl - Hc, yP0 = yTopCyl - 4 - Ra * Math.sin(A0);
    m.baseSpeed = 0.55;
    // the cycle: 0..0.55 steam in, piston rises; 0.55..0.62 injection; 0.62..0.9 atmospheric stroke down; 0.9..1 at rest
    const bAt = t => { const f = K.mod(t / TAU, 1); return f < 0.55 ? A0 * (1 - 2 * K.smooth(f / 0.55)) : f < 0.62 ? -A0 : f < 0.9 ? -A0 + 2 * A0 * K.smooth((f - 0.62) / 0.28) : A0; };
    const stage = t => { const f = K.mod(t / TAU, 1); return f < 0.55 ? 0 : f < 0.62 ? 1 : f < 0.9 ? 2 : 3; };
    const yPiston = t => yP0 - Ra * (bAt(t) - 0);
    const beam = m.kin(0, 0, 0, 2); beam.label = 'beam with its arch heads';
    const head = s => { const c = s > 0 ? 0 : PI, pts = K.arcPts(0, 0, Ra, c - 0.42, c + 0.42, 20).concat(K.arcPts(0, 0, Ra - 3.2, c + 0.42, c - 0.42, 20)); return pts; };
    m.draw(beam, R => {
      R.poly([[-Ra + 2, 3], [0, 6], [Ra - 2, 3], [Ra - 2, -3], [0, -5.5], [-Ra + 2, -3]], 'wood', 1.2);
      for (const s of [-1, 1]) { R.poly(head(s), 'wood', 1.1); const c = s > 0 ? 0 : PI;
        for (const e of [-0.36, 0.36]) R.line((Ra - 3) * Math.cos(c + e), (Ra - 3) * Math.sin(c + e), s * 6, 9, 1); }
      R.line(-6, 9, 6, 9, 1); R.rect(-1.2, 0, 2.4, 9, 'iron', 0.9);
      R.circle(0, 0, 3.2, 'iron', 1.1); R.circle(0, 0, 1.2, 'paper', 1); });
    m.script(beam, t => ({ x: 0, y: 0, a: bAt(t) }));
    m.addPin(beam, m.ground, 0, 0);
    // the cylinder (open at the top), with its injection pipe; the pump-rod's pit
    m.drawUnder(R => { R.poly([[-5, -3.5], [5, -3.5], [7, yBot - 6], [-7, yBot - 6]], 'wood', 1.1);
      const xc = -Ra, wc = 14; R.rect(xc - wc / 2 - 1.6, yBot, 1.6, Hc, 'iron', 1.1); R.rect(xc + wc / 2, yBot, 1.6, Hc, 'iron', 1.1); R.rect(xc - wc / 2 - 1.6, yBot - 1.6, wc + 3.2, 1.6, 'iron', 1.1);
      R.rect(xc + wc / 2 + 1.6, yBot + 1.5, 7, 1.4, 'iron', 0.9); R.rect(xc - wc / 2 - 8.6, yBot + 1.5, 7, 1.4, 'iron', 0.9);
      R.ground(-Ra - 16, yBot - 6, Ra + 16, yBot - 6); R.rect(Ra - 4, yBot - 6, 8, 6, 'paper', 0.9); });
    m.drawOver(R => { const t = m.phase(), b = bAt(t), st = stage(t), xc = -Ra, wc = 14, yp = yPiston(t), f = K.mod(t / TAU, 1);
      // what is under the piston: steam, or the spray and the vacuum
      if (st === 0 || st === 3) { R.g.save(); R.g.globalAlpha = 0.3; R.rect(xc - wc / 2, yBot, wc, yp - 2 - yBot, 'steel', 0.1); R.g.restore(); }
      if (st === 1 || st === 2) { R.g.fillStyle = R.col('water'); for (let i = 0; i < 9; i++) { const u = K.mod(i * 0.37 + f * 7, 1), x = xc - wc / 2 + 2 + (wc - 4) * K.mod(i * 0.61, 1); R.g.beginPath(); R.g.arc(x, yBot + 1 + (yp - 3 - yBot) * u, 0.5, 0, TAU); R.g.fill(); } }
      R.rect(xc - wc / 2, yp - 2, wc, 2.4, 'iron', 1.1);
      // the chains: each from the top of its head, round the arc to the vertical line at the head's radius, then straight down
      const chain = (s, yEnd) => { const c = s > 0 ? 0 : PI, ang = c + b, from = s > 0 ? ang + 0.42 : ang - 0.42; const pts = K.arcPts(0, 0, Ra + 0.6, from, c, 18); pts.push([s * (Ra + 0.6), yEnd]);
        R.polyline(pts, 'ink', 1.8); const g = R.g; g.save(); g.setLineDash([R.lw(2.2), R.lw(1.2)]); R.polyline(pts, 'steel', 1.0); g.restore(); };
      const ypr = -yp + 2 * yP0 - 0;   // the pump rod's top rises as the piston falls
      chain(-1, yp + 8); R.rect(xc + 0.6 - 0.9, yp, 1.8, 8, 'steel', 1);
      chain(1, ypr + 8); R.rect(Ra + 0.6 - 1.1, yBot - 4, 2.2, ypr + 8 - yBot + 4, 'wood', 1);
      R.text(st === 0 ? 'steam in: the pump rods’ weight raises the piston' : st === 1 ? 'injection: the steam condenses' : st === 2 ? 'vacuum: the air drives the piston down' : 'at rest', 0, yBot - 12, { size: 10 }); });
    // ---- what must hold
    m.rel('the piston rises the arch head’s radius per radian of the beam (chain unwinding on a vertical line)', beam, () => yPiston(m.phase()), -Ra, 1e-6, () => stage(m.phase()) === 0);
    m.rel('… and falls as much on the working stroke', beam, () => yPiston(m.phase()), -Ra, 1e-6, () => stage(m.phase()) === 2);
    m.touch('the piston stays inside the cylinder', () => Math.max(0, yPiston(m.phase()) - yTopCyl + 1) + Math.max(0, yBot + 2 - (yPiston(m.phase()) - 2)), 1e-9);
    m.touch('the arch head’s lower tip stays above the cylinder', () => Math.max(0, yTopCyl + 1 + Ra * Math.sin(bAt(m.phase()) + 0.42)), 1e-9);
    m.rel('the pump rod rises exactly as the piston falls (equal arch heads)', () => yPiston(m.phase()), () => 2 * yP0 - yPiston(m.phase()), -1, 1e-6, () => stage(m.phase()) === 2);
    m.setView(-Ra - 20, yBot - 18, Ra + 16, Ra * 0.5 + 8);
    m.analysis = {
      input: { label: 'Cycle', unit: '', fn: () => m.phase() / TAU }, cycle: TAU,
      outputs: [{ label: 'Piston (height)', unit: 'mm', fn: () => yPiston(m.phase()) }, { label: 'Beam', unit: '°', fn: () => bAt(m.phase()) * 180 / PI }],
      keys: ['travel', 'quickReturn'],
      notes: ['Stroke = arch-head radius × the whole swing in radians: the chain unwinds along the arc. The steam does no work but fill the cylinder; the work is done by the air on the down stroke, about 15 lb on each square inch of the piston less what vacuum is wanting.']
    };
  };
  S[342].params = [
    { key: 'Ra', label: 'Arch heads, radius', min: 25, max: 60, step: 1, value: 40, unit: 'mm' },
    { key: 'amp', label: 'Swing of the beam each way', min: 6, max: 20, step: 1, value: 14, unit: '°' }
  ];
  S[342].note = 'Brown shows only the cylinder end of the beam; the beam’s centre and the pump end, with an equal arch head, are added so the whole cycle can be followed.';
})();
