/* No. 230. */
(function () {
  'use strict';
  const { S } = window.SceneKit;
  S[230] = m => { // two shafts coupled by two pairs of rods set at right angles, so one pair is always past its dead point
    const A = [-26, 0], B = [26, 0], r = 9;
    const mk = (X, fill) => { const d = m.body(X[0], X[1], 0); m.hitCircle(d, 13); m.pivot(d, X[0], X[1]); m.draw(d, R => { R.circle(0, 0, 13, fill, 1.2); R.circle(0, 0, 3, 'steel', 1); R.line(0, 0, r, 0, 2.2); R.line(0, 0, 0, r, 2.2); }); return d; };
    const da = mk(A, 'iron'), db = mk(B, 'iron');
    const r1 = m.bar({ x1: A[0] + r, y1: A[1], x2: B[0] + r, y2: B[1], w: 2.8, fill: 'steel' });
    const r2 = m.bar({ x1: A[0], y1: A[1] + r, x2: B[0], y2: B[1] + r, w: 2.8, fill: 'brass' });
    m.pin(da, r1, A[0] + r, A[1]); m.pin(db, r1, B[0] + r, B[1]); m.pin(da, r2, A[0], A[1] + r); m.pin(db, r2, B[0], B[1] + r);
    r1.z = r2.z = 3;
    m.drive(da, 1.2);
    m.setView(-44, -24, 44, 24);
  };
})();
