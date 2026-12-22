/* No. 439: reciprocating motion from a steady fall of water: a bucket fills and sinks against a counterweight; a valve in its bottom opens on striking the ground, it empties and the counterweight draws it up again. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const memo = new Map();
  /* Brown's figure: a pulley overhead; on one side of its rope the counterweight, on the other the bucket, which stands under a spout
     at the top; a stem below the bucket works a valve in its bottom. Worked as a real cycle, run until it repeats and then played
     back: the rope moves the bucket and counterweight equal and opposite; the water runs into the bucket all the time (it hangs
     under the stream); the bucket starts down only when it and its water outweigh the counterweight, and gathers speed (less a
     little friction); at the foot the stem strikes the ground and opens the valve; the water drains faster than the stream fills
     it, and when the bucket is light enough the counterweight draws it up; the valve shuts by its weight as the stem leaves the
     ground; at the top the bucket rests against its stop under the spout and fills again. */
  function run(P) {
    const { mb, mc, cap, q, kd, Z, ds, g, c, catches } = P, dt = 0.002; let z = 0, v = 0, mw = 0, t = 0, state = 'top';
    const rec = [], starts = [];
    for (let i = 0; i < 400000; i++) {
      const o = K.clamp((z - (Z - ds)) / ds, 0, 1), out = kd * o * Math.sqrt(Math.max(0, mw));
      mw = Math.min(cap * 1.2, Math.max(0, mw + ((catches(z) ? q : 0) - out) * dt));
      const F = g * (mb + mw - mc) - c * v, M = mb + mw + mc;
      if (z <= 0 && F <= 0) { z = 0; v = 0; if (state !== 'top') { state = 'top'; } }
      else if (z >= Z && F >= 0) { z = Z; v = 0; state = 'bottom'; }
      else { if (state === 'top' && z <= 0) starts.push(t); state = 'moving'; v += F / M * dt; z += v * dt; if (z < 0) { z = 0; v = 0; } if (z > Z) { z = Z; v = 0; } }
      rec.push([t, z, mw, o]); t += dt;
      if (starts.length >= 6) break;
    }
    const n = starts.length; if (n < 4) return { ok: false };
    const T = starts[n - 1] - starts[n - 2], T0 = starts[n - 2], i0 = Math.round(T0 / dt), N = Math.round(T / dt);
    const tab = rec.slice(i0, i0 + N + 1), prev = Math.round(starts[n - 3] / dt);
    let closure = 0; for (let k = 0; k <= N; k += 10) { const a = rec[prev + k], b = tab[k]; if (a && b) closure = Math.max(closure, Math.abs(a[1] - b[1])); }
    return { ok: true, T, tab, dt, N, closure, maxW: Math.max(...tab.map(r => r[2])) };
  }
  S[439] = m => {
    const { mc, cap, q } = m.params, mb = 1, Z = 34, ds = 2.4, wb = 11, hb = 12, uj = 30, gj = 40, h0 = 1;
    // the stream leaves the spout's lip (over the bucket's right-hand rim) going left; it lands inside the bucket only while the rim is
    // close under the lip: lower down it is thrown clear past the far rim
    const throwAt = h => uj * Math.sqrt(2 * h / gj), catches = z => throwAt(z + h0) < wb - 0.6;
    const P = { mb, mc, cap, q, kd: 3.2, Z, ds, g: 40, c: 0.35, catches }, key = [mc, cap, q].join();
    if (!memo.has(key)) { memo.set(key, run(P)); if (memo.size > 8) memo.delete(memo.keys().next().value); }
    const C = memo.get(key);
    const at = t => { if (!C.ok) return [0, 0, 0, 0]; const f = K.mod(t, C.T) / C.dt, i = Math.min(C.N - 1, Math.floor(f)), u = f - i, a = C.tab[i], b = C.tab[i + 1]; return [0, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u]; };
    const rp = 6, Pc = [0, 40], xb = rp, xc = -rp, yTop = 20, Lr = 6, Lc = 8;    // bucket's bail top at yTop - z when z = 0
    const yG = yTop - Z - Lr - hb;                                      // the ground: the stem strikes it as z reaches Z - ds... then the feet at Z
    const bucketY = z => yTop - z, cwY = z => Pc[1] - rp - 3 - Z + z;                  // the bail's top; the counterweight's hook
    m.baseSpeed = 1;
    const pul = m.kin(Pc[0], Pc[1], 0, 2); pul.label = 'pulley';
    m.draw(pul, R => R.pulley(rp, 'iron', 4));
    m.script(pul, t => ({ x: Pc[0], y: Pc[1], a: -at(t)[1] / rp }));
    m.addPin(pul, m.ground, Pc[0], Pc[1]);
    const bucket = m.kin(xb, yTop, 0, 3); bucket.label = 'bucket';
    m.draw(bucket, R => { const g = R.g; g.beginPath(); g.arc(0, -Lr - 1, wb / 2 + 0.6, 0.15, PI - 0.15); g.strokeStyle = R.col('ink'); g.lineWidth = R.lw(1.4); g.stroke(); R.line(0, 0, 0, -Lr + 4.2, 1.2);
      const top = -Lr, bot = -Lr - hb; R.poly([[-wb / 2 - 0.6, top], [wb / 2 + 0.6, top], [wb / 2, bot], [-wb / 2, bot]], 'wood', 1.2);
      for (const y of [top - 2, bot + 2]) R.rect(-wb / 2 - 0.5, y - 0.6, wb + 1, 1.2, 'iron', 0.8); for (const x of [-wb / 4, 0, wb / 4]) R.line(x, top - 0.3, x * 0.95, bot + 0.3, 0.5); });
    m.script(bucket, t => ({ x: xb, y: bucketY(at(t)[1]), a: 0 }));
    const cw = m.kin(xc, 0, 0, 3); cw.label = 'counterweight';
    m.draw(cw, R => { R.circle(0, 0, 0.9, 'paper', 1); R.line(0, -0.9, 0, -2.4, 1.2); R.poly([[-2.2, -2.4], [2.2, -2.4], [2.8, -2.4 - Lc], [-2.8, -2.4 - Lc]], 'iron', 1.2); R.hatchPoly([[-2.2, -2.4], [2.2, -2.4], [2.8, -2.4 - Lc], [-2.8, -2.4 - Lc]], 1.3); });
    m.script(cw, t => ({ x: xc, y: cwY(at(t)[1]), a: 0 }));
    const sx = xb + wb / 2 + 0.2, sy = yTop - Lr + h0;                    // the spout's lip, just over the bucket's right-hand rim at the top
    const wy = sy - 4.2, wx0 = -2.5, wx1 = xb - wb / 2 - 1.0;                    // the waste-trough's floor and ends
    m.drawUnder(R => { R.rect(-3, Pc[1] + rp + 1, 6, 6, 'wood', 1); R.line(0, Pc[1] + rp + 1, 0, Pc[1], 1.4); R.ground(-16, yG, 22, yG);
      // the spout, coming down from the right
      R.poly([[sx, sy - 1], [sx + 20, sy + 8], [sx + 20, sy + 11.5], [sx, sy + 2.5]], 'wood', 1.1); R.poly([[sx + 0.4, sy - 0.2], [sx + 20, sy + 9], [sx + 20, sy + 10.5], [sx + 0.4, sy + 1.4]], 'water', 0.5);
      R.rect(xb + wb / 2 - 0.2, yTop - Lr, 2.2, 0.9, 'iron', 0.9);                // the stop under the spout that the bucket's rim comes up against
      // the waste-trough beside the bucket: it takes the stream whenever the bucket is not under it
      R.poly([[wx0, wy + 2.4], [wx0, wy - 0.3], [wx1, wy - 0.3], [wx1, wy + 2.4], [wx1 - 0.4, wy + 2.4], [wx1 - 0.4, wy + 0.2], [wx0 + 0.4, wy + 0.2], [wx0 + 0.4, wy + 2.4]], 'wood', 0.9);
      R.line(-9.4, wy + 0.8, wx0 - 0.2, wy + 0.8, 0.6); R.text('waste', -9.9, wy + 0.8, { size: 8, align: 'right' }); });
    m.drawOver(R => { const t = m.phase(), [, z, mw, o] = at(t), y = bucketY(z), g = R.g, top = y - Lr, bot = y - Lr - hb;
      // the rope: from the counterweight up over the pulley and down to the bail
      R.rope([[xc, cwY(z) - 0.1], [xc, Pc[1]]].concat(K.arcPts(Pc[0], Pc[1], rp, PI, 0, 16), [[xb, y]]), 0.6);
      // the water in the bucket and the stream into it
      const lv = Math.min(1, mw / cap) * (hb - 1.2); if (lv > 0.05) { g.save(); g.fillStyle = R.col('water'); g.fillRect(xb - wb / 2 + 0.3, bot + 0.6, wb - 0.6, lv); g.restore(); }
      { const inside = catches(z), yEnd = inside ? bot + 0.6 + lv : wy + 1; g.save(); g.strokeStyle = R.col('water'); g.lineWidth = R.lw(2.2); g.beginPath(); g.moveTo(sx, sy);
        for (let i = 1; i <= 30; i++) { const tau = i / 30 * Math.sqrt(2 * (sy - yEnd) / gj), x = sx - uj * tau, yy = sy - gj * tau * tau / 2; if (inside && x < xb - wb / 2 + 0.4) break; if (!inside && yy < top && x > xb - wb / 2 - 0.8 && x < xb + wb / 2 + 0.8) { g.lineTo(x, yy); break; } g.lineTo(x, yy); if (!inside && yy < wy + 1.2) break; }
        g.stroke(); g.restore(); }
      // the valve: a flap in the bottom, pushed up by its stem when the stem strikes the ground
      const fa = o * 1.0; g.save(); g.translate(xb - 2.2, bot); g.rotate(fa); R.rect(0, -0.5, 4.4, 1, 'iron', 0.9); g.restore();
      const sb = bot - ds + o * ds; R.rect(xb - 0.35, sb, 0.7, bot - sb + o * 1.2 + 0.4, 'steel', 0.6); R.rect(xb - 1.4, sb - 0.6, 2.8, 0.6, 'iron', 0.6);
      if (o > 0.02) { g.save(); g.fillStyle = R.col('water'); const fl = Math.min(1, mw / cap) * o; for (let i = 0; i < 12; i++) { const f = K.mod(i * 0.29 + t * 2.3, 1); g.globalAlpha = fl; g.beginPath(); g.arc(xb + 2.5 + 5 * f * K.mod(i * 0.7, 1), bot - f * (bot - yG) * 0.9, 0.45, 0, TAU); g.fill(); } g.restore();
        g.save(); g.fillStyle = R.col('water'); g.globalAlpha = 0.5; g.fillRect(xb - 4, yG, 16, 0.8); g.restore(); }
      const st = z < 0.05 ? 'filling at the top' : o > 0.02 ? 'valve open on the ground: emptying' : at(t + 0.02)[1] > z ? 'heavier than the counterweight: going down' : 'emptied: the counterweight draws it up';
      R.text(st, 3, yG - 4.5, { size: 9 }); });
    // ---- what must hold
    m.touch('the cycle settles and repeats', () => C.ok ? C.closure : 1, 0.05).why = 'With these weights the bucket doesn’t settle into a steady up and down.';
    m.touch('the rope keeps its length (bucket down = counterweight up)', mm => { const b = bucket.body.getPosition().y, c = cw.body.getPosition().y; return b + c - (bucketY(0) + cwY(0)); }, 1e-9);
    m.touch('the valve is open only while its stem is on the ground', mm => { const [, z, , o] = at(mm.phase()); return o > 0.02 && z < Z - ds - 0.02 ? 1 : 0; }, 0.5);
    m.touch('the bucket never runs over', () => C.ok ? Math.max(0, C.maxW - cap) : 1, 1e-9).why = 'The bucket runs over: before it has sunk clear of the stream it has taken more than it can hold.';
    m.touch('the stream falls into the bucket only while it is near the top', mm => { const z = at(mm.phase())[1]; return catches(z) && z > 3 ? 1 : 0; }, 0.5);
    const leave = (() => { if (!C.ok) return 1; let bad = 0; for (let k = 1; k < C.N; k++) { const [, z0] = C.tab[k - 1], [, z1, w1] = C.tab[k];
      if (z0 === 0 && z1 > 0 && mb + w1 <= mc) bad = 1; if (z0 === Z && z1 < Z && mb + w1 >= mc) bad = 1; } return bad; })();
    m.touch('the bucket leaves the top only when it outweighs the counterweight, and the ground only when it is lighter', () => leave, 0.5);
    m.measure('Strokes a minute (if a drawing second is a second)', () => C.ok ? (60 / C.T).toFixed(1) : '—');
    m.setView(-16, yG - 7, 30, Pc[1] + rp + 8);
    m.analysis = {
      input: { label: 'Time', unit: 's', fn: mm => K.mod(mm.phase(), C.T || 1) }, cycle: C.T || 1,
      outputs: [{ label: 'Bucket (down from the top)', unit: 'mm', fn: mm => at(mm.phase())[1] }, { label: 'Water in the bucket (÷ the bucket’s own weight)', unit: '', fn: mm => at(mm.phase())[2] }],
      keys: ['travel', 'dwell'],
      notes: ['The bucket waits at the top until enough water has run in to outweigh the counterweight, so the stroke is slow to start and quick to finish; the work to be had is the counterweight lifted, a little less each stroke than the water’s fall.']
    };
  };
  S[439].params = [
    { key: 'mc', label: 'Counterweight (× the empty bucket)', min: 1.2, max: 2.2, step: 0.05, value: 1.6, unit: '' },
    { key: 'cap', label: 'Bucket holds (× its own weight)', min: 1.4, max: 3, step: 0.1, value: 2, unit: '' },
    { key: 'q', label: 'Stream (bucket-weights a second)', min: 0.3, max: 1.2, step: 0.05, value: 0.6, unit: '' }
  ];
  S[439].note = 'If the stream ran into the bucket all the way down, the bucket could never rise: it would refill as soon as the valve shut. So the spout is taken to throw the water across the bucket’s mouth at the top only; lower down the stream clears the far rim and falls into a waste-trough.';
  S[439].feasible = p => p.mc <= 1.05 ? 'The counterweight must be heavier than the empty bucket, or it could never draw it up.' : p.cap < p.mc - 1 + 0.15 ? 'The bucket cannot hold enough water to outweigh the counterweight.' : null;
})();
