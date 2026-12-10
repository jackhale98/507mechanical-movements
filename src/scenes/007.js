/* No. 7. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, band, bevelElev, drumSide, mod } = window.SceneKit;
  S[7] = m => { // shifting the belt engages, frees or reverses the upright shaft C through bevel gears A and B.
    // Left pulley: fast on the hollow shaft b with B. Middle: loose. Right: fast on the inner shaft a, which carries A at the far end.
    // A and B both mesh with C all the time, so whichever is driven, the other runs backwards.
    const y0 = -8, ap = [-24, y0], half = PI / 4, Li = 6, Lo = 14, z = 20, D = 3.2, w = 1;
    m.baseSpeed = 1.6;
    const mode = t => [1, 0, -1, 0][Math.floor(mod(t / D, 4))]; // 1: belt on the left pulley, 0: loose pulley, -1: right pulley
    const gam = t => { const c = Math.floor(t / D), f = t - c * D, k = mod(c, 4); // the upright shaft's angle (one cycle nets to zero)
      return k === 0 ? -w * f : k === 1 ? -w * D : k === 2 ? -w * D + w * f : 0; };
    const runOf = t => w * t; // the belt never stops; only the pulley it is on turns with it
    const loose = t => { const c = Math.floor(t / D), f = t - c * D, k = mod(c, 4); return w * D * (Math.floor(c / 2) + (k % 2 === 1 ? 0 : 0)) + (k % 2 === 1 ? w * f : 0); };
    m.drawUnder(R => { R.rect(-40, y0 - 0.9, 92, 1.8, 'steel', 0.9); R.rect(-18, y0 - 1.8, 38, 3.6, 'steel', 1); // inner shaft a, hollow shaft b
      R.rect(-38, y0 - 6, 3, 12, 'iron', 1); R.hatchRect(-38, y0 - 6, 3, 12, 1.2); R.rect(46, y0 - 6, 3, 12, 'iron', 1); R.hatchRect(46, y0 - 6, 3, 12, 1.2); });
    m.drawOver(R => {
      const t = m.phase(), k = mode(t), g = gam(t), rot = -g; // A and B: same parameter = opposite turning about the shaft
      // upright shaft C first, then the three bevels sharing their apex on the shaft line
      R.rect(ap[0] - 1.2, ap[1] + Lo * 0.7, 2.4, 40 - Lo * 0.7, 'steel', 1);
      const G = R.g; G.save(); G.translate(ap[0], ap[1]);
      bevelElev(R, [0, 1], half, Li, Lo, z, g, 'brass');
      bevelElev(R, [-1, 0], half, Li, Lo, z, rot + PI / z, 'brass');
      bevelElev(R, [1, 0], half, Li, Lo, z, rot + PI / z, 'brass');
      G.restore();
      // pulleys seen edge on; positive turning about the shaft line moves their near faces down
      const angB = rot, angA = -rot;
      drumSide(R, 12, y0, 10, 14, -angB, { r: 7, shaft: false }); drumSide(R, 24, y0, 10, 14, -loose(t), { r: 7, shaft: false, fill: 'steel' }); drumSide(R, 36, y0, 10, 14, -angA, { r: 7, shaft: false });
      // the driving drum above, wide enough for all three, and the belt on the chosen pulley
      drumSide(R, 24, 34, 36, 14, -runOf(t), { r: 7, shaft: false }); R.rect(4, 33, 2, 2, 'steel', 1); R.rect(42, 33, 4, 2, 'steel', 1); // same radius as the pulleys, so the belt drives them at the drum's speed
      const bx = k === 1 ? 12 : k === 0 ? 24 : 36; R.rect(bx - 3, y0 + 7, 6, 34 - 7 - (y0 + 7), 'band', 1);
      const gg = R.g; gg.save(); gg.setLineDash([R.lw(2), R.lw(7)]); gg.lineDashOffset = runOf(t) * 7; R.line(bx, y0 + 7, bx, 27, 0.8, 'paper'); gg.restore();
      R.text('A', -36, y0 + 9, { size: 11 }); R.text('B', -12, y0 + 9, { size: 11 }); R.text('C', -19, y0 + 18, { size: 11 }); R.text('a', 44, y0 - 5, { size: 10 }); R.text('b', 2, y0 - 6, { size: 10 });
      R.text(k === 0 ? 'belt on the loose pulley: C stands' : k === 1 ? 'belt on the left pulley: B drives, C turns one way' : 'belt on the right pulley: A drives, C turns back', 6, -30, { size: 10.5 });
    });
    // checks: with the belt on a fast pulley that pulley runs with the drum (equal radii, open belt); B drives C one way, A the other;
    // on the loose pulley C stands
    const ph = mm => mm.phase(), angB = t => -gam(t), angA = t => gam(t);
    m.rel('belt on the left pulley: b turns with the drum', mm => runOf(ph(mm)), mm => angB(ph(mm)), 1, 0.03, mm => mode(ph(mm)) === 1);
    m.rel('belt on the right pulley: a turns with the drum', mm => runOf(ph(mm)), mm => angA(ph(mm)), 1, 0.03, mm => mode(ph(mm)) === -1);
    m.rel('B driving: C turns one way', mm => runOf(ph(mm)), mm => gam(ph(mm)), -1, 0.03, mm => mode(ph(mm)) === 1);
    m.rel('A driving: C turns back', mm => runOf(ph(mm)), mm => gam(ph(mm)), 1, 0.03, mm => mode(ph(mm)) === -1);
    m.rel('belt on the loose pulley: C stands', mm => runOf(ph(mm)), mm => gam(ph(mm)), 0, 0.03, mm => mode(ph(mm)) === 0);
    m.rel('the loose pulley runs with the belt while it carries it', mm => runOf(ph(mm)), mm => loose(ph(mm)), 1, 0.03, mm => mode(ph(mm)) === 0);
    m.setView(-42, -36, 50, 42);
    m.measure('Upright shaft C', () => ['stands', 'turns one way', 'stands', 'turns back'][Math.floor(mod(m.phase() / D, 4))]);
  };
})();
