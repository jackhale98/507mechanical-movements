/* No. 162: a water-wheel governor: as the speed rises or falls, the balls lift or drop a pin that catches a stud on one of two loose bevels, which then turns the gate shaft one way or the other. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, bevelElev, bevelTrio } = K;

  /* Brown's view, an elevation: the spindle, driven from the top horizontal shaft by a pair of bevels; the arms hang from its head, links from
     their knees go down to a collar; the balls ride on the arms. Lower down, two bevels face each other loose on the spindle, both in gear with
     the bevel on the lower horizontal shaft (the gate shaft), and between them a pin on a loose sleeve moved by the collar (through a rod inside
     the hollow spindle, shown dashed). Each loose bevel carries a stud on its inner face.
     The engine's speed is made to wander slowly. At the right speed the pin is between the studs and the loose bevels stand. Faster: the balls
     fly out, the pin is drawn up into the path of the upper bevel's stud and, when it comes round to it, carries that bevel round with the
     spindle; the gate shaft turns one way (Brown: to raise the shuttle and cut down the water). Slower: the pin falls to the lower bevel's stud and the gate shaft turns the
     other way. The balls stand where ω²·r = g·tanθ (as in No. 161); each catch is found by following the pin and studs round, once at build time,
     over a cycle of the speed in which the spindle makes a whole number of turns. Equal mitre bevels: 1 : 1. */
  const bevelGovernor = (o = {}) => m => {
    const yTop = o.yTop ?? 113, e = 1.5, a = o.a ?? 28, Lb = o.Lb ?? 44, l = o.l ?? 24, e2 = 1.6, rb = 7;
    const w0 = o.w0 ?? 3.4, eps = o.eps ?? 0.06, Nrev = o.Nrev ?? 16, nu = w0 / Nrev, Tsp = TAU / nu, th0 = 32 * PI / 180;
    const Li = 7, Lo = 13, z = 18, c45 = Math.cos(PI / 4), apT = [0, 50], apL = [0, 22];
    const om = t => w0 * (1 + eps * Math.sin(nu * t)), phi = t => w0 * (t - eps / nu * (Math.cos(nu * t) - 1));
    const g = w0 * w0 * (e + Lb * Math.sin(th0)) / Math.tan(th0);
    const theta = t => { const w2 = om(t) ** 2; let lo = 0.01, hi = 1.45; for (let i = 0; i < 32; i++) { const mid = (lo + hi) / 2; if (g * Math.tan(mid) - w2 * (e + Lb * Math.sin(mid)) > 0) hi = mid; else lo = mid; } return (lo + hi) / 2; };
    const collar = th => { const xk = e + a * Math.sin(th), yk = yTop - a * Math.cos(th); return { xk, yk, yc: yk - Math.sqrt(l * l - (xk - e2) ** 2) }; };
    const D = collar(th0).yc - apL[1]; // collar to pin: at the right speed the pin is level with the apex of the lower bevels
    const pinY = t => collar(theta(t)).yc - D;
    const pr = 0.9, rP = 4.2, yU = apL[1] + 2.6, yL = apL[1] - 2.6; // the studs reach down to yU and up to yL
    const upIn = t => pinY(t) + pr > yU, dnIn = t => pinY(t) - pr < yL;
    // the gate shaft's angle gam (the side bevel of bevelTrio): upper bevel at -gam + π/z, lower at gam - π/z about the spindle's +y.
    // a stud is at angle kU on the upper bevel, kL on the lower; the pin (on the spindle) pushes a stud when it comes round to it.
    const kU = 0.4, kL = 5.3, N = 3000, tab = new Float64Array(N + 1), tabE = new Int8Array(N + 1);
    let gam = 0, net = 0; const dStep = 1.6 * w0 * (1 + eps) * Tsp / N; // the most the spindle turns in one step of the sweep
    for (let rep = 0; rep < 3; rep++) { const g0 = gam; for (let i = 0; i <= N; i++) { const t = i / N * Tsp, f = phi(t); let en = 0;
        if (upIn(t)) { const stud = -gam + PI / z + kU; let d = f - stud; d = d - TAU * Math.floor(d / TAU + 1e-9); if (d < dStep && d >= 0) { gam -= d; en = 1; } } // carried round
        else if (dnIn(t)) { const stud = gam - PI / z + kL; let d = f - stud; d = d - TAU * Math.floor(d / TAU + 1e-9); if (d < dStep && d >= 0) { gam += d; en = -1; } }
        if (rep === 2) { tab[i] = gam; tabE[i] = en; } } net = gam - g0; }
    let raise = 0, lower = 0; for (let i = 0; i < N; i++) { const d = tab[i + 1] - tab[i]; if (d < 0) raise -= d; else lower += d; }
    const look = t => { const f = mod(t, Tsp) / Tsp * N, i = Math.min(N - 1, Math.floor(f)), u = f - i; return tab[i] * (1 - u) + tab[i + 1] * u + net * Math.floor(t / Tsp); };
    const eng = t => tabE[Math.round(mod(t, Tsp) / Tsp * N)];
    m.baseSpeed = 1;

    const arm = (R, th, cph) => { const xk = (e + a * Math.sin(th)) * cph, yk = yTop - a * Math.cos(th), xb = (e + Lb * Math.sin(th)) * cph, yb = yTop - Lb * Math.cos(th), yc = collar(th).yc;
      R.line(xk, yk, e2 * cph, yc, 2.4); R.line(xk, yk, e2 * cph, yc, 1.1, 'steel');
      R.line(e * cph, yTop, xb, yb, 3); R.line(e * cph, yTop, xb, yb, 1.5, 'steel');
      R.circle(xb, yb, rb, 'brass', 1.2); R.circle(xk, yk, R.lw(2.8), 'paper', 1); };
    m.drawOver(R => { const t = m.phase(), f = phi(t), th = theta(t), q = collar(th), gm = look(t), yp = pinY(t);
      // horizontal shafts from the left
      R.rect(-42, apT[1] - 1.5, 42 - Lo * c45, 3, 'steel', 1);
      const ks = [0, PI].map(k => ({ c: Math.cos(f + k), s: Math.sin(f + k) })).sort((A, B) => A.s - B.s);
      arm(R, th, ks[0].c);
      R.rect(-1.3, 0, 2.6, yTop + 1, 'steel', 1); // the spindle
      { const gg = R.g; gg.save(); gg.setLineDash([R.lw(3), R.lw(2)]); R.line(0, yp, 0, q.yc, 0.8); gg.restore(); } // the rod inside it
      R.circle(0, yTop + 2.2, 1.6, 'steel', 1); R.rect(-4, yTop - 1.5, 8, 3, 'iron', 1);
      R.rect(-3.4, q.yc - 1.5, 6.8, 3, 'iron', 1); // the collar
      // top drive: the spindle's bevel above the apex, the driving bevel on the top shaft at the left
      { const gg = R.g; gg.save(); gg.translate(apT[0], apT[1]); bevelElev(R, [0, 1], PI / 4, Li, Lo, z, f, 'brass'); bevelElev(R, [-1, 0], PI / 4, Li, Lo, z, -f + PI / z, 'brass'); gg.restore(); }
      // lower trio, turned a quarter: the side bevel on the gate shaft at the left, the loose bevels above and below
      { const gg = R.g; gg.save(); gg.translate(apL[0], apL[1]); gg.rotate(PI / 2); bevelTrio(R, [0, 0], Li, Lo, z, gm, ['brass', 'brass', 'brass']); gg.restore(); }
      // studs on the loose bevels' inner faces and the pin on the sleeve, seen as they go round (x = r·sin, in front while cos > 0)
      const aU = -gm + PI / z + kU, aL = gm - PI / z + kL;
      const stud = (ang, y0, y1, fill) => { const x = rP * Math.sin(ang), front = Math.cos(ang) > 0; if (!front) return; R.rect(x - 0.9, Math.min(y0, y1), 1.8, Math.abs(y1 - y0), fill, 0.9); };
      stud(aU, apL[1] + Li * c45 - 0.5, yU, 'iron'); stud(aL, apL[1] - Li * c45 + 0.5, yL, 'iron');
      R.rect(-2.2, yp - 1.6, 4.4, 3.2, 'iron', 1); // the sleeve
      { const x = rP * Math.sin(f), front = Math.cos(f) > 0; R.line(0, yp, x, yp, 1.6); R.circle(x, yp, pr, front ? 'steel' : 'paper', 1); }
      arm(R, th, ks[1].c);
      const en = eng(t);
      R.text(en > 0 ? 'too fast: pin on the upper bevel’s stud, gate shaft turns' : en < 0 ? 'too slow: pin on the lower bevel’s stud, gate shaft turns back' : upIn(t) ? 'too fast: the pin waits for the upper stud' : dnIn(t) ? 'too slow: the pin waits for the lower stud' : 'right speed: the loose bevels stand', -6, -6, { size: 10 });
    });
    // checks
    const gamNum = t => look(t);
    m.rel('carried by the upper bevel, the gate shaft turns as the spindle, backwards (equal mitres)', mm => phi(mm.phase()), mm => gamNum(mm.phase()), -1, 0.02, mm => eng(mm.phase()) > 0 && eng(mm.phase() - 0.05) > 0);
    m.rel('carried by the lower bevel, the gate shaft turns with the spindle', mm => phi(mm.phase()), mm => gamNum(mm.phase()), 1, 0.02, mm => eng(mm.phase()) < 0 && eng(mm.phase() - 0.05) < 0);
    m.rel('at the right speed the gate shaft stands', mm => phi(mm.phase()), mm => gamNum(mm.phase()), 0, 0.02, mm => { const t = mm.phase(); return !upIn(t) && !dnIn(t) && !upIn(t - 0.1) && !dnIn(t - 0.1); });
    m.touch('the balls ride where the speed puts them: ω²·r = g·tanθ', mm => { const t = mm.phase(), th = theta(t); return om(t) ** 2 * (e + Lb * Math.sin(th)) / (g * Math.tan(th)) - 1; }, 0.005);
    m.touch('when the pin carries a stud it is level with it and at its face', mm => { const t = mm.phase(), en = eng(t); if (!en || eng(t - 0.05) !== en || eng(t + 0.05) !== en) return 0; return (en > 0 ? !upIn(t) : !dnIn(t)) ? 1 : 0; }, 0.5);
    m.measure('Speed', () => (om(m.phase()) / w0 * 100).toFixed(0) + '% of the right speed');
    m.touch('the gate is lowered as far as it was raised, to within a turn of the shaft', () => net / TAU, 1.01);
    m.analysis = { input: { label: 'Spindle', unit: '°', fn: mm => phi(mm.phase()) * 180 / PI }, outputs: [{ label: 'Gate shaft', unit: '°', fn: mm => look(mm.phase()) * 180 / PI }, { label: 'Speed', unit: '%', fn: mm => om(mm.phase()) / w0 * 100 }], keys: ['dwell', 'travel'], cycle: Tsp,
      extra: [{ label: 'Gate shaft turns, raising the gate', unit: '', reduce: 'value', fn: () => raise / TAU, digits: 2 }, { label: 'Gate shaft turns, lowering it', unit: '', reduce: 'value', fn: () => lower / TAU, digits: 2 }],
      notes: ['One slow wander of the speed, over which the spindle makes ' + Nrev + ' turns. The gate shaft turns only while the pin has hold of a stud: it raises the gate while the speed is too high and lowers it while it is too low.'].concat(Math.abs(net) > 0.1 ? ['The pin can only take hold when it comes round to a stud, so up to a turn may be lost at either end: here one more turn is made one way than the other.'] : []) };
    m.setView(-44, -12, 40, yTop + 6);
  };
  S[162] = m => bevelGovernor(m.params)(m);
  S[162].params = [
    { key: 'eps', label: 'Speed wander, either way', min: 0.03, max: 0.1, step: 0.005, value: 0.06, unit: '' },
    { key: 'Lb', label: 'Ball arm', min: 36, max: 52, step: 1, value: 44, unit: 'mm' },
    { key: 'a', label: 'Arm to the knee', min: 22, max: 34, step: 1, value: 28, unit: 'mm' }
  ];
})();
