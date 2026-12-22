/* No. 483: dry gas meter: two bellows-chambers filled and emptied in turn through a slide-valve worked by their own movement; the fillings are counted by dial-work. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  /* Brown's figure shows the outside: the two bellows A, A' side by side, the valve B on top, the dials. Drawn here in section: the two
     chambers share one moving plate between them, each closed by its pleated leather, so as one fills the other empties. The valve B is
     a D slide-valve over three ports: to A, to the outlet (middle), to A'. The plate's movement turns a crank-shaft (below) and the
     shaft works the valve a quarter-turn ahead, both by slotted yokes, so the plate is x = s·sin(theta) and the valve u = e·cos(theta):
     the valve is in mid-place (both ports shut, no lap) exactly when the plate stops and turns back. Moved right, the valve opens A's
     port to the gas in the valve-chest while A' empties through the cavity to the outlet; and the reverse. The gas pressure on the plate
     is what drives it. Each turn passes the volume of both chambers' strokes, 2 × 2s × area, which the dial-work counts. */
  S[483] = m => {
    const { s, e, H } = m.params, xL = -28, xR = 28, yB = -H / 2 - 6, yT = H / 2 - 6, tw = 4, pL = [-12, -9], pR = [9, 12], O = [16, yB - 16];
    const th = t => t, xp = t => s * Math.sin(th(t)), vp = t => s * Math.cos(th(t)), u = t => e * Math.cos(th(t));
    const open = t => { const uu = u(t), inL = Math.max(0, Math.min(pL[1], pL[0] + uu) - pL[0]), inR = Math.max(0, pR[1] - Math.max(pR[0], pR[1] + uu)),
      cav = [pL[1] + uu, pR[0] + uu], exL = Math.max(0, Math.min(pL[1], cav[1]) - Math.max(pL[0], cav[0])), exR = Math.max(0, Math.min(pR[1], cav[1]) - Math.max(pR[0], cav[0])); return { inL, inR, exL, exR }; };
    const Hc = yT - yB, vol = t => 2 * 2 * s * Hc * (th(t) / TAU);                                        // passed so far (both chambers, a full stroke each a turn)
    m.baseSpeed = 0.8;
    const shaft = m.kin(O[0], O[1], 0, 2); shaft.label = 'crank-shaft';
    m.draw(shaft, R => { R.circle(0, 0, s + 1.6, 'iron', 1.1); R.circle(0, 0, 1.5, 'steel', 1); });
    m.script(shaft, t => ({ x: O[0], y: O[1], a: -th(t) }));
    const bellows = (R, x0, x1, yy, sg) => { const n = 7, pts = []; for (let i = 0; i <= 2 * n; i++) pts.push([x0 + (x1 - x0) * i / (2 * n), yy + (i % 2 ? sg * 1.6 : 0)]); R.polyline(pts, 'ink', 1.1); R.polyline(pts, 'wood', 0.6); };
    m.drawUnder(R => { const t = m.phase(), x = xp(t), o = open(t), g = R.g;
      // the gas: in A or A', tinted strongly while it fills from the inlet, faintly while it empties to the outlet
      const tintA = o.inL > 0 ? 0.35 : o.exL > 0 ? 0.12 : 0.05, tintB = o.inR > 0 ? 0.35 : o.exR > 0 ? 0.12 : 0.05;
      fillA(R, [[xL, yB], [x - 1, yB], [x - 1, yT], [xL, yT]], 'accent', tintA); fillA(R, [[x + 1, yB], [xR, yB], [xR, yT], [x + 1, yT]], 'accent', tintB);
      // the case: walls, the top with the ports, the valve-chest over them (full of gas from the inlet)
      R.rect(xL - 2, yB - 2, xR - xL + 4, 2, 'iron', 1); R.rect(xL - 2, yB, 2, yT - yB, 'iron', 1); R.rect(xR, yB, 2, yT - yB, 'iron', 1);
      R.poly([[xL - 2, yT], [pL[0], yT], [pL[0], yT + tw], [xL - 2, yT + tw]], 'iron', 1); R.poly([[pL[1], yT], [pR[0], yT], [pR[0], yT + tw], [pL[1], yT + tw]], 'iron', 1); R.poly([[pR[1], yT], [xR + 2, yT], [xR + 2, yT + tw], [pR[1], yT + tw]], 'iron', 1);
      fillA(R, [[pL[0], yT], [pL[1], yT], [pL[1], yT + tw], [pL[0], yT + tw]], 'accent', tintA); fillA(R, [[pR[0], yT], [pR[1], yT], [pR[1], yT + tw], [pR[0], yT + tw]], 'accent', tintB);
      const yc = yT + tw, hc = 9; fillA(R, [[-20, yc], [24, yc], [24, yc + hc], [-20, yc + hc]], 'accent', 0.3); R.poly([[-21, yc], [-21, yc + hc + 1], [25, yc + hc + 1], [25, yc]], null, 1.2);
      R.rect(-4, yc + hc + 1, 3, 6, 'iron', 1); fillA(R, [[-3.4, yc + hc + 1], [-1.6, yc + hc + 1], [-1.6, yc + hc + 7], [-3.4, yc + hc + 7]], 'accent', 0.3); R.text('gas in', -6, yc + hc + 5, { size: 8.5, align: 'right' });
      // the middle (exhaust) port: down into the top, and away behind to the outlet (dotted)
      R.rect(-1.5, yT + 1, 3, tw - 1, 'paper', 0.8); g.save(); g.setLineDash([R.lw(3), R.lw(2)]); R.line(1.5, yT + 1, xR + 10, yT + 1, 0.8); R.line(1.5, yT + 2.6, xR + 10, yT + 2.6, 0.8); g.restore();
      R.text('to the', xR + 11, yT + 4.2, { size: 8, align: 'left' }); R.text('burners', xR + 11, yT - 0.6, { size: 8, align: 'left' });
      R.text('A', xL + 4, yB + 3, { size: 11 }); R.text('A′', xR - 4, yB + 3, { size: 11 });
    });
    m.drawOver(R => { const t = m.phase(), x = xp(t), uu = u(t), o = open(t), g = R.g, yc = yT + tw;
      // the plate and its leather, the bar to the stem and the stem down through the bottom to its yoke
      R.rect(x - 1, yB + 1.8, 2, Hc - 3.6, 'iron', 1.1);
      bellows(R, xL, x - 1, yT - 0.2, -1); bellows(R, xL, x - 1, yB + 0.2, 1); bellows(R, x + 1, xR, yT - 0.2, -1); bellows(R, x + 1, xR, yB + 0.2, 1);
      R.rect(x + 1, yB + 4, 15, 1.6, 'steel', 0.9); R.rect(x + 15, O[1] - s - 2, 1.6, yB + 5.6 - (O[1] - s - 2), 'steel', 0.9);
      R.rect(x + 15 - 1, O[1] - s - 2, 3.6, 2 * s + 4, 'paper', 0.9); R.rect(x + 15.2, O[1] - s - 1.2, 1.2, 2 * s + 2.4, 'iron', 0.5);
      // the valve B, its rod round the case to its yoke
      R.poly([[pL[0] + uu, yc], [pL[0] + uu, yc + 4], [pR[1] + uu, yc + 4], [pR[1] + uu, yc], [pR[0] + uu, yc], [pR[0] + uu, yc + 2], [pL[1] + uu, yc + 2], [pL[1] + uu, yc]], 'brass', 1.1);
      R.text('B', uu, yc + 6, { size: 10 });
      const xv = xR + 6 + uu; R.polyline([[pR[1] + uu, yc + 3], [xv, yc + 3], [xv, O[1] + e + 6], [O[0] + uu + 1, O[1] + e + 6], [O[0] + uu + 1, O[1] - e - 2]], 'ink', 2.4); R.polyline([[pR[1] + uu, yc + 3], [xv, yc + 3], [xv, O[1] + e + 6], [O[0] + uu + 1, O[1] + e + 6], [O[0] + uu + 1, O[1] - e - 2]], 'steel', 1.4);
      // the crank pins: the plate's (s) and the valve's, a quarter-turn ahead (e)
      const P1 = [O[0] + s * Math.sin(th(t)), O[1] + s * Math.cos(th(t))], P2 = [O[0] + e * Math.cos(th(t)), O[1] - e * Math.sin(th(t))];
      R.line(O[0], O[1], P1[0], P1[1], 2, 'ink'); R.circle(P1[0], P1[1], 0.9, 'steel', 0.8); R.line(O[0], O[1], P2[0], P2[1], 1.4, 'ink'); R.circle(P2[0], P2[1], 0.8, 'brass', 0.8);
      // the dial-work
      const dx = -14, dy = O[1], r = 6, a = PI / 2 - vol(t) / 400 * TAU; R.circle(dx, dy, r, 'paper', 1.1); for (let k = 0; k < 10; k++) R.line(dx + (r - 1) * Math.cos(k * TAU / 10), dy + (r - 1) * Math.sin(k * TAU / 10), dx + r * Math.cos(k * TAU / 10), dy + r * Math.sin(k * TAU / 10), 0.6);
      R.line(dx, dy, dx + (r - 1.5) * Math.cos(a), dy + (r - 1.5) * Math.sin(a), 1.2); R.text('dial: ' + Math.floor(vol(t)) + ' mm² (section)', dx, dy - r - 3, { size: 8 });
      R.text(o.inL > 0 ? 'A filling from the chest, A′ emptying to the outlet' : o.inR > 0 ? 'A′ filling, A emptying' : 'valve in mid-place: both ports shut', 0, yc + 18, { size: 9 }); });
    // ---- what must hold
    m.touch('the chamber that grows is open to the gas coming in, the one that shrinks to the outlet (never the wrong way)', mm => { const t = mm.phase(), v = vp(t), o = open(t);
      if (Math.abs(v) < 1e-9) return 0; return v > 0 ? (o.inR + o.exL) + (o.inL > 0 ? 0 : 1) * (Math.abs(v) > 0.05 * s ? 1 : 0) : (o.inL + o.exR) + (o.inR > 0 ? 0 : 1) * (Math.abs(v) > 0.05 * s ? 1 : 0); }, 1e-9);
    m.touch('the valve never lets the incoming gas through to the outlet: the cavity never reaches the chest', mm => { const uu = u(mm.phase()); return Math.max(0, Math.abs(uu) - (pL[1] - pL[0]) - 1e-9 + 0); }, 1e-9);
    m.rel('the dial counts both chambers’ volume, 4·s·area, each turn of the shaft', shaft, mm => vol(mm.phase()), -4 * s * Hc / TAU, 1e-6);
    m.measure('Per turn of the shaft', () => (4 * s * Hc).toFixed(0) + ' mm² of gas (section)');
    m.setView(xL - 4, O[1] - s - 6, xR + 22, yT + tw + 21);
    m.analysis = {
      force: false, // no force block: the gas drives the bellows and they the crank-shaft; the valve, worked by the crank, carries only its own friction
      input: { label: 'Crank-shaft', unit: '°', fn: mm => th(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Plate', unit: 'mm', fn: mm => xp(mm.phase()) }, { label: 'Valve', unit: 'mm', fn: mm => u(mm.phase()) }],
      keys: ['travel'],
      extra: [{ label: 'Gas per turn (section: two chambers, each filled twice)', unit: 'mm²', reduce: 'value', fn: () => 4 * s * Hc }],
      notes: ['The valve must be a quarter-turn ahead of the plate, as a steam engine’s slide-valve is of its piston (with no lap): it opens each port just as its chamber begins to grow.', 'With one pair of chambers the plate stops dead at each end; practical meters have two pairs working a quarter-turn apart, so the shaft is always being driven and never sticks on a dead point.']
    };
  };
  S[483].params = [
    { key: 's', label: 'Plate’s half-stroke', min: 4, max: 8, step: 0.5, value: 7, unit: 'mm' },
    { key: 'e', label: 'Valve’s half-travel', min: 2, max: 3, step: 0.25, value: 3, unit: 'mm' },
    { key: 'H', label: 'Height of the chambers', min: 14, max: 24, step: 1, value: 20, unit: 'mm' }
  ];
  S[483].note = 'Brown draws the meter’s outside; this is a section with the two chambers sharing one moving plate, and the plate’s crank and the valve’s eccentric drawn as slotted yokes, so the valve is exactly a quarter-turn ahead of the plate.';
})();
