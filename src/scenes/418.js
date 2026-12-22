/* No. 418: Buchanan and Righter's slide-valve: the valve A hangs on the rod B, whose top slides in vertical slots and whose roller C runs in suspended arcs D, which carry the valve so the steam cannot press it hard on its seat. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the bell-shaped valve-chest on the cylinder's face, the D-valve A on the seat, the rod B from it up to a pin in
     vertical slots in the chest's top, the roller C on B running under the two arcs D, which hang from the top and are set up or
     down by the screw over them. The valve is moved to and fro along its seat (by its stem, from the eccentric); the rod's top
     slides in the slots, and the roller, pressed up against the arcs by the steam's thrust on the valve, takes that thrust, so the
     valve bears only lightly on its seat. With the rod's top on a vertical line and its foot on the seat line, a point of the rod
     moves on an ellipse (a trammel): for the valve to keep exactly to its seat the arcs must be that ellipse (semi-axes L - c
     across, c up), which is what is drawn; a circular arc would be near it over a short travel. The ports: the steam port uncovered
     by the valve's outside edge takes steam from the chest, the other is opened to the exhaust through the valve's cavity. */
  S[418] = m => {
    const { L, cr, e } = m.params, c = cr * L, hv = 4, pd = 7, pw = 3, lap = 1, ci = pd - pw / 2, Lv = 2 * (pd + pw / 2 + lap), rr = 1.6;
    const s = t => e * Math.sin(t), yv = hv;                                           // the valve's place; the rod's foot is on top of it
    const top = t => [0, yv + Math.sqrt(L * L - s(t) ** 2)], Cr = t => [s(t) * (1 - c / L), yv + c * Math.sqrt(1 - (s(t) / L) ** 2)];
    // the track under which the roller runs: the ellipse, offset up by the roller's radius
    const ell = u => [(L - c) * Math.sin(u), yv + c * Math.cos(u)], track = [];
    const uM = Math.asin(Math.min(0.95, (e + 7) / L)); for (let i = 0; i <= 60; i++) { const u = -uM + 2 * uM * i / 60, p = ell(u), dx = (L - c) * Math.cos(u), dy = -c * Math.sin(u), n = Math.hypot(dx, dy); track.push([p[0] - dy / n * rr, p[1] + dx / n * rr]); }
    const ports = { L: [-pd - pw / 2, -pd + pw / 2], R: [pd - pw / 2, pd + pw / 2] };
    const steamOpen = (t, k) => { const x0 = s(t) - Lv / 2, x1 = s(t) + Lv / 2, [a, b] = ports[k]; return k === 'L' ? Math.max(0, Math.min(b, x0) - a) : Math.max(0, b - Math.max(a, x1)); };
    const exhOpen = (t, k) => { const [a, b] = ports[k]; return Math.max(0, Math.min(b, s(t) + ci) - Math.max(a, s(t) - ci)); };
    m.baseSpeed = 1.0;
    const valve = m.kin(0, 0, 0, 3); valve.label = 'valve A';
    m.draw(valve, R => { R.poly([[-Lv / 2, 0], [-ci, 0], [-ci, hv * 0.55], [ci, hv * 0.55], [ci, 0], [Lv / 2, 0], [Lv / 2 - 1, hv], [-Lv / 2 + 1, hv]], 'brass', 1.1); R.rect(Lv / 2 - 1, hv * 0.4, 30, 1.4, 'steel', 0.9); });
    m.script(valve, t => ({ x: s(t), y: 0, a: 0 }));
    const rod = m.kin(0, 0, 0, 4); rod.label = 'rod B';
    m.draw(rod, R => { R.link(L, 2, 'steel', [0, L], null, []); R.circle(c, 0, rr, 'iron', 1); R.circle(c, 0, 0.5, 'paper', 0.6); });
    m.script(rod, t => { const p = top(t); return { x: s(t), y: yv, a: Math.atan2(p[1] - yv, p[0] - s(t)) }; });
    const H = yv + L + 5, Wb = 26;
    m.drawUnder(R => { const t = m.phase();
      // the seat and ports, the cylinder face below
      R.rect(-Wb - 6, -8, 2 * Wb + 12, 8, 'iron', 1.1); R.hatchRect(-Wb - 6, -8, 2 * Wb + 12, 8, 1.5);
      const fillOf = k => steamOpen(t, k) > 0 ? 'accent' : exhOpen(t, k) > 0 ? 'faint' : 'paper';
      for (const k of ['L', 'R']) { const [a, b] = ports[k]; R.poly([[a, 0], [b, 0], [b + (k === 'L' ? -6 : 6), -8], [a + (k === 'L' ? -6 : 6), -8]], fillOf(k), 0.9); }
      R.rect(-2, -8, 4, 8, exhOpen(t, 'L') + exhOpen(t, 'R') > 0 ? 'faint' : 'paper', 0.9);
      // the chest: a bell, its top with the slots and the arcs' screw
      R.poly([[-Wb, 0], [-Wb, 3], [-Wb + 4, 3], [-9, H], [9, H], [Wb - 4, 3], [Wb, 3], [Wb, 0], [Wb - 2, 0], [Wb - 6, 3 - 0.5], [7, H - 2], [-7, H - 2], [-Wb + 6, 3 - 0.5], [-Wb + 2, 0]], 'iron', 1.1);
      R.g.save(); R.g.globalAlpha = 0.12; R.poly([[-Wb + 2, 0], [-Wb + 6, 2.5], [-7, H - 2], [7, H - 2], [Wb - 6, 2.5], [Wb - 2, 0]], 'accent', 0.1); R.g.restore();
      R.rect(-2.2, yv + L - 6, 1.2, 9, 'paper', 0.8); R.rect(1, yv + L - 6, 1.2, 9, 'paper', 0.8);   // the slots (in the cheeks either side of the rod)
      R.rect(-0.8, H, 1.6, 6, 'steel', 0.9); R.rect(-2.5, H + 5, 5, 1.5, 'iron', 0.9);
      // the arcs D, hung from the top
      R.polyline(track, 'ink', 3); R.polyline(track, 'steel', 1.6); for (const q of [track[0], track[track.length - 1]]) R.line(q[0], q[1], q[0] * 0.5, H - 2, 1.2); R.line(0, H, 0, track[30][1] + 0.6, 1.2);
      R.text('to the eccentric', Wb + 4, hv + 2.6, { size: 8.5, align: 'left' }); });
    m.drawOver(R => { const t = m.phase(), p = top(t); R.circle(p[0], p[1], 1.2, 'steel', 1);
      R.text('A', s(t) - (ci + Lv / 2) / 2 + 0.2, 1.8, { size: 10 }); R.text('B', 3.5, yv + L * 0.72, { size: 11 }); const q = Cr(t); R.text('C', q[0] - 3.2, q[1] - 0.8, { size: 10 }); R.text('D', track[52][0] + 3, track[52][1] + 1, { size: 11 });
      const k = steamOpen(t, 'L') > 0 ? 'left port open to steam, right port to exhaust' : steamOpen(t, 'R') > 0 ? 'right port open to steam, left port to exhaust' : 'both ports covered (lap)';
      R.text(k, 0, -15, { size: 9 }); });
    // ---- what must hold
    const dTrack = p => { let d = 1e9; for (let i = 0; i < track.length - 1; i++) { const a = track[i], b = track[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); d = Math.min(d, Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy)); } return d; };
    m.touch('the roller C bears on the arcs D all the way', mm => dTrack(Cr(mm.phase())) - rr, 0.01);
    m.touch('the rod’s top keeps to its vertical slots', mm => top(mm.phase())[0], 1e-9);
    m.touch('so the valve keeps exactly to its seat (rod’s foot on the seat line)', mm => { const t = mm.phase(), p = top(t), q = Cr(t), foot = [p[0] + (q[0] - p[0]) * L / (L - c), p[1] + (q[1] - p[1]) * L / (L - c)]; return foot[1] - yv; }, 1e-9);
    m.touch('no port is ever open to steam and exhaust at once, nor both ports to steam', mm => { const t = mm.phase(); return Math.min(steamOpen(t, 'L'), exhOpen(t, 'L')) + Math.min(steamOpen(t, 'R'), exhOpen(t, 'R')) + Math.min(steamOpen(t, 'L'), steamOpen(t, 'R')); }, 1e-9);
    m.measure('Port opening', () => Math.max(steamOpen(m.phase(), 'L'), steamOpen(m.phase(), 'R')).toFixed(2) + ' mm');
    m.setView(-Wb - 8, -18, Wb + 26, H + 8);
    m.analysis = {
      input: { label: 'Eccentric', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Valve', unit: 'mm', fn: mm => s(mm.phase()) }, { label: 'Roller C', kind: 'path', unit: 'mm', x: mm => Cr(mm.phase())[0], y: mm => Cr(mm.phase())[1], origin: [0, yv], originLabel: 'x, y in mm from the rod’s foot at mid-travel' }],
      keys: ['travel'],
      extra: [{ label: 'Greatest port opening', unit: 'mm', reduce: 'max', fn: mm => Math.max(steamOpen(mm.phase(), 'L'), steamOpen(mm.phase(), 'R')) }],
      notes: ['The roller’s path is an ellipse with semi-axes ' + (L - c).toFixed(1) + ' (across) and ' + c.toFixed(1) + ' (up) mm; the arcs must follow it for the valve to stay on its seat. Setting the arcs up or down by the screw sets how much of the steam’s thrust they take.']
    };
  };
  S[418].params = [
    { key: 'L', label: 'Rod B, valve to the slotted top', min: 22, max: 40, step: 1, value: 32, unit: 'mm' },
    { key: 'cr', label: 'Roller C’s place up the rod (share of its length)', min: 0.3, max: 0.8, step: 0.05, value: 0.55, unit: '' },
    { key: 'e', label: 'Valve travel each way', min: 2.5, max: 5, step: 0.25, value: 3.75, unit: 'mm' }
  ];
  S[418].note = 'For the valve to keep exactly to its seat while the rod’s top slides in vertical slots, the "arcs" must be elliptic (the roller moves on an ellipse, as a point on a trammel bar); they are drawn so. The valve stem to the eccentric is added.';
})();
