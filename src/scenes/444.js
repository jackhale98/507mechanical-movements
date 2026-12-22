/* No. 444: Montgolfier's hydraulic ram: the stream in the drive-pipe, suddenly stopped by its own closing of the waste-valve, forces part of the water through a second valve into an air-chamber, which keeps up a steady jet. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  /* Brown's figure: the supply cistern at the top left, the drive-pipe down and along the bottom (arrow) to the ram; the waste-valve
     (right) held open by a weighted lever, the delivery-valve (left) under the globular air-chamber, and the jet-pipe coming down
     into the chamber from the top, through which the fountain plays. The cycle, worked with the water in the drive-pipe as one
     column (length L, falling head H, friction): (1) the waste-valve open, the column gathers speed and water escapes at the valve;
     (2) when the rush is strong enough it shuts the valve; the column, suddenly stopped, can only go on into the air-chamber: the
     delivery-valve opens and the column is brought to rest by the chamber's pressure (head Hd), delivering water as it slows;
     (3) at rest, it recoils a little: the delivery-valve shuts, the waste-valve's weight opens it, and all begins again.
     The chamber's air, compressed, drives the jet steadily all the time. */
  S[444] = m => {
    const { H, Hd, vc } = m.params, g = 40, Lp = 70, kf = 1.6, vt = Math.sqrt(g * H / kf), A = 1;
    const t1 = (Lp * vt / (g * H)) * Math.atanh(Math.min(0.999, vc / vt)), t2 = vc * Lp / (g * (Hd - H)), t3 = 0.28, T = t1 + t2 + t3, vr = 0.12 * vc;
    const vel = t => { const f = K.mod(t, T); if (f < t1) return vt * Math.tanh(g * H * f / (Lp * vt)); if (f < t1 + t2) return vc * (1 - (f - t1) / t2); return -vr * Math.sin(PI * (f - t1 - t2) / t3); };
    const stage = t => { const f = K.mod(t, T); return f < t1 ? 0 : f < t1 + t2 ? 1 : 2; };
    const wOpenF = t => { const st = stage(t), f = K.mod(t, T); return st === 0 ? 1 - K.smooth((f - t1 + 0.04) / 0.04) : st === 1 ? 0 : K.smooth((f - t1 - t2) / t3); };
    const dOpenF = t => stage(t) === 1 ? 1 : 0;
    const Vw = A * (Lp * vt * vt / (g * H)) * Math.log(Math.cosh(g * H * t1 / (Lp * vt))), Vd = A * vc * t2 / 2, Vr = A * vr * t3 * 2 / PI, Q = Vd / T;
    const eta = Vd * (Hd - H) / ((Vw + Vr) * H);
    // the delivered water so far this cycle, less the jet's steady draw: the chamber's level wanders about its mean
    const inChamber = t => { const f = K.mod(t, T); let v = 0; if (f > t1) { const u = Math.min(f - t1, t2); v = A * vc * (u - u * u / (2 * t2)); } return v - Q * f; };
    m.baseSpeed = 0.5;
    // layout: the ram's body at the bottom, the valves at yV; the cistern up to the left; the chamber over the delivery-valve
    const yV = 0, xD = 10, xW = 26, yS = yV + H, xC = xD, rC = 9, yC = yV + 6 + rC, sc = 1;
    m.drawUnder(R => { const t = m.phase(), st = stage(t);
      // the cistern and the drive-pipe
      R.rect(-34, yS - 6, 12, 12, 'paper', 1.2); fillA(R, [[-33.4, yS - 5.4], [-22.6, yS - 5.4], [-22.6, yS], [-33.4, yS]], 'water', 0.6); R.line(-34, yS, -22, yS, 0.6, 'water');
      R.poly([[-30, yS - 6], [-26, yS - 6], [-26, yV - 2], [xD - 2, yV - 2], [xD - 2, yV - 6], [-30, yV - 6]], 'water', 1.1);
      R.poly([[-30.8, yS - 6], [-30, yS - 6], [-30, yV - 6], [xW + 4, yV - 6], [xW + 4, yV - 6.8], [-30.8, yV - 6.8]], 'iron', 0.8); R.poly([[-26, yS - 6], [-25.2, yS - 6], [-25.2, yV - 1.2], [xD - 2, yV - 1.2], [xD - 2, yV - 2], [-26, yV - 2]], 'iron', 0.8);
      // the ram's body: from the delivery-valve on to the waste-valve
      R.rect(xD - 2, yV - 6.8, xW - xD + 6, 0.8, 'iron', 0.8); fillA(R, [[xD - 2, yV - 6], [xW + 4, yV - 6], [xW + 4, yV - 2], [xD - 2, yV - 2]], 'water', 0.6);
      R.rect(xD + 3, yV - 2, xW - xD - 7, 0.8, 'iron', 0.8);
      for (const x of [xD, xW]) { R.rect(x - 3, yV - 2, 0.8, 2, 'iron', 0.8); R.rect(x + 2.2, yV - 2, 0.8, 2, 'iron', 0.8); fillA(R, [[x - 2.2, yV - 2], [x + 2.2, yV - 2], [x + 2.2, yV], [x - 2.2, yV]], 'water', 0.6); }
      // the waste box round the waste-valve, with what has run out
      R.poly([[xW - 6, yV + 7], [xW - 6, yV - 8], [xW + 14, yV - 8], [xW + 14, yV + 7]], null, 1.1); fillA(R, [[xW - 5.6, yV - 7.6], [xW + 13.6, yV - 7.6], [xW + 13.6, yV - 7.6 + 2], [xW - 5.6, yV - 7.6 + 2]], 'water', 0.5);
      R.ground(-36, yV - 8, xW + 16, yV - 8);
      // the air-chamber: a globe on its neck over the delivery-valve, its water and air
      const lev = yC - 2 + inChamber(t) / 14;
      R.poly([[xC - 1.6, yV], [xC - 1.6, yV + 6.4]].concat(K.arcPts(xC, yC, rC, -PI / 2 - 0.18, -PI / 2 - TAU + 0.18, 60), [[xC + 1.6, yV + 6.4], [xC + 1.6, yV]]), 'paper', 1.2);
      const g2 = R.g; g2.save(); R.path(K.arcPts(xC, yC, rC - 0.2, 0, TAU, 60)); g2.clip(); g2.fillStyle = R.col('water'); g2.globalAlpha = 0.6; g2.fillRect(xC - rC, yC - rC - 1, 2 * rC, lev - (yC - rC - 1)); g2.restore();
      fillA(R, [[xC - 1.4, yV], [xC + 1.4, yV], [xC + 1.4, yC - rC + 0.5], [xC - 1.4, yC - rC + 0.5]], 'water', 0.6);
      R.text('air', xC - 4.5, yC + 4.5, { size: 8 });
      // the jet-pipe, down into the chamber below its water
      R.rect(xC - 0.9, yC - 4, 1.8, rC + 9, 'paper', 1); fillA(R, [[xC - 0.6, yC - 4], [xC + 0.6, yC - 4], [xC + 0.6, yC + rC + 5], [xC - 0.6, yC + rC + 5]], 'water', 0.8);
    });
    m.drawOver(R => { const t = m.phase(), st = stage(t), v = vel(t), g2 = R.g;
      // the flow in the drive-pipe: marks moving at the column's speed
      const travel = (() => { const n = 400, f = K.mod(t, T); let s = 0; for (let i = 0; i < n; i++) s += vel(t - f + (i + 0.5) / n * f) * f / n; return s + Math.floor(t / T) * (Vw + Vd - Vr) / A; })();
      g2.save(); g2.setLineDash([R.lw(2), R.lw(9)]); g2.lineDashOffset = -travel * 0.6; g2.strokeStyle = R.col('paper'); g2.lineWidth = R.lw(1.4); g2.beginPath(); g2.moveTo(-28, yS - 7); g2.lineTo(-28, yV - 4); g2.lineTo(xW, yV - 4); g2.stroke(); g2.restore();
      if (Math.abs(v) > 0.3) { const s = Math.sign(v), x0 = -12; R.line(x0 - 4 * s, yV - 4, x0 + 4 * s, yV - 4, 1.3, 'accent'); R.poly([[x0 + 5.6 * s, yV - 4], [x0 + 3.4 * s, yV - 3], [x0 + 3.4 * s, yV - 5]], 'accent', 0.1); }
      // the waste-valve: a disc under its seat, held down (open) by the weighted lever, shut when the rush drives it up
      const wOpen = wOpenF(t);
      const dy = -1.6 * wOpen; R.rect(xW - 2.6, yV - 0.8 + dy, 5.2, 0.8, 'brass', 0.9); R.line(xW, yV + dy, xW, yV + 4, 1);
      const la = 0.22 * wOpen - 0.08; R.line(xW, yV + 4, xW + 11 * Math.cos(la), yV + 4 - 11 * Math.sin(la), 1.6); R.circle(xW - 2, yV + 4 + 2 * Math.sin(la), 0.6, 'iron', 0.6); R.line(xW - 2, yV + 4, xW - 2, yV + 1, 1);
      R.circle(xW + 11 * Math.cos(la), yV + 4 - 11 * Math.sin(la), 1.4, 'iron', 1);
      if (wOpen > 0.3 && v > 0.5) { g2.save(); g2.fillStyle = R.col('water'); for (let i = 0; i < 10; i++) { const f = K.mod(i * 0.23 + t * 3, 1); g2.globalAlpha = 0.8; g2.beginPath(); g2.arc(xW + (i % 2 ? 1 : -1) * (2.6 + 4 * f), yV + 1 + 3 * Math.sin(PI * f) - 7 * f * f, 0.45, 0, TAU); g2.fill(); } g2.restore(); }
      // the delivery-valve: a clack over the neck, lifted while the column drives into the chamber
      const dOpen = dOpenF(t); g2.save(); g2.translate(xD - 2.2, yV); g2.rotate(dOpen * 0.7); R.rect(0, 0, 4.4, 0.8, 'brass', 0.9); g2.restore();
      // the jet: steady, as high as the chamber's head
      const yN = yC + rC + 5, top = yV + Hd * sc; g2.save(); g2.strokeStyle = R.col('water'); g2.lineWidth = R.lw(1.6); g2.beginPath(); g2.moveTo(xC, yN); g2.lineTo(xC, top); g2.stroke();
      g2.fillStyle = R.col('water'); for (let i = 0; i < 14; i++) { const f = K.mod(i * 0.17 + t * 1.3, 1), s = i % 2 ? 1 : -1; g2.beginPath(); g2.arc(xC + s * 5 * f, top - 8 * f * f + 2 * f, 0.4, 0, TAU); g2.fill(); } g2.restore();
      R.text(st === 0 ? 'waste-valve open: the column gathers speed' : st === 1 ? 'waste-valve shut: the column drives into the chamber' : 'recoil: delivery-valve shut, waste-valve falls open', 0, yV - 12, { size: 9 });
      R.text('H', -24, (yS + yV) / 2, { size: 10 });
      const xh = xC - rC - 5; R.line(xh, yV, xh, top, 0.7, 'faint'); for (const y of [yV, top]) R.line(xh - 1, y, xh + 1, y, 0.9); R.line(xh + 1.5, top, xC - 1, top, 0.5, 'faint'); R.text('Hd', xh - 2, yV + Hd * 0.6, { size: 10, align: 'right' }); });
    // ---- what must hold
    m.touch('never both valves open at once', mm => wOpenF(mm.phase()) * dOpenF(mm.phase()), 1e-9);
    m.touch('the delivery-valve opens only while the column is moving on (forced by its momentum)', mm => stage(mm.phase()) === 1 && vel(mm.phase()) < -1e-9 ? 1 : 0, 0.5);
    m.touch('the waste-valve shuts only when the rush has reached its closing speed', () => Math.abs(vel(t1 - 1e-9) - vc) / vc, 1e-3);
    m.rel('while delivering, the column slows at g(Hd − H)/L (the chamber’s pressure against the supply’s)', mm => K.mod(mm.phase(), T), mm => vel(mm.phase()), -g * (Hd - H) / Lp, 1e-6, mm => stage(mm.phase()) === 1 && K.mod(mm.phase(), T) > t1 + 0.01 && K.mod(mm.phase(), T) < t1 + t2 - 0.01);
    m.touch('no free power: the water raised × its lift is less than the water run to waste × its fall', () => Math.max(0, eta - 1), 1e-9);
    m.touch('the chamber neither fills nor empties over a cycle (the jet draws what is delivered)', () => Math.abs(inChamber(T - 1e-9)), 1e-6);
    m.measure('Raised ÷ wasted', () => (Vd / (Vw + Vr)).toFixed(2) + '; efficiency ' + Math.round(100 * eta) + '%');
    m.setView(-36, yV - 14, xW + 16, Math.max(yC + rC + 8, yV + Hd + 3));
    m.analysis = {
      input: { label: 'Time', unit: 's', fn: mm => K.mod(mm.phase(), T) }, cycle: T,
      outputs: [{ label: 'Speed of the water in the drive-pipe', unit: 'mm/s', fn: mm => vel(mm.phase()) }],
      keys: ['travel'],
      extra: [{ label: 'Water raised ÷ water wasted', unit: '', reduce: 'value', fn: () => Vd / (Vw + Vr) }, { label: 'Efficiency (water raised × lift above the supply ÷ water wasted × fall)', unit: '%', reduce: 'value', fn: () => 100 * eta }],
      notes: ['The higher the delivery head Hd compared with the fall H, the smaller the share of the water that can be raised: the energy of the water run to waste (falling H) is what lifts the rest (Hd − H above the supply).', 'A real ram also works by the pressure wave of the sudden stop (water-hammer); the column-as-a-whole picture here gives its times and quantities.']
    };
  };
  S[444].params = [
    { key: 'H', label: 'Fall from the cistern to the ram (H)', min: 8, max: 20, step: 1, value: 14, unit: 'mm' },
    { key: 'Hd', label: 'Head in the air-chamber (Hd): the jet’s height', min: 24, max: 60, step: 1, value: 40, unit: 'mm' },
    { key: 'vc', label: 'Speed at which the waste-valve shuts', min: 4, max: 14, step: 0.5, value: 8, unit: 'mm/s' }
  ];
  S[444].feasible = p => p.Hd <= p.H + 2 ? 'The delivery head must be well above the fall, or the water simply runs through.' : p.vc >= Math.sqrt(40 * p.H / 1.6) * 0.98 ? 'The rush never reaches the speed that shuts the waste-valve: set its weight lighter.' : null;
})();
