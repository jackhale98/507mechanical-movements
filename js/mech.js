/* Mechanism engine for the 507 reference.
   Physics and joint solving: Planck.js (MIT), a JavaScript port of Box2D.
   Gears, belts and racks are gear joints, pivots are revolute joints, slides are prismatic joints.
   Parts that Brown drives by contact (cams, escapements, ratchets) are kinematic bodies whose pose
   is a function of the driver's angle, so they stay inside the same solved world. */
(function () {
  'use strict';
  const pl = window.planck;
  const TAU = Math.PI * 2, PI = Math.PI;
  // tones of a material for successive parts (0: as it is; then a little darker, a little lighter), and the materials they apply to
  const TONES = [0, -0.11, 0.13], SOLID = new Set(['steel', 'iron', 'brass', 'wood']);
  function shade(c, t) {
    const m = /^#?([0-9a-f]{6})$/i.exec(c.trim()); if (!m) return c;
    const n = parseInt(m[1], 16), to = t > 0 ? 255 : 0, a = Math.abs(t);
    const ch = v => Math.round(v + (to - v) * a).toString(16).padStart(2, '0');
    return '#' + ch(n >> 16) + ch((n >> 8) & 255) + ch(n & 255);
  }
  const V = (x, y) => ({ x, y });
  const mod = (a, n) => ((a % n) + n) % n;
  const NOCOLLIDE = { filterGroupIndex: -1 };

  /* ---------- geometry helpers ---------- */
  function gearOutline(z, r, m, internal) {
    // a tooth: root land, flank, tip land, flank. Profile is a fair stand-in for an involute at drawing size.
    const ra = internal ? r - m : r + m, rf = internal ? r + 1.25 * m : r - 1.25 * m;
    const p = TAU / z, pts = [];
    const hw = p * 0.25;            // half tooth width at pitch
    const tipW = hw * 0.62, rootW = hw * 1.22;
    for (let i = 0; i < z; i++) {
      const c = i * p;
      const seq = [[c - p / 2, rf], [c - rootW, rf], [c - hw, r], [c - tipW, ra], [c + tipW, ra], [c + hw, r], [c + rootW, rf]];
      for (const [a, rr] of seq) pts.push([rr * Math.cos(a), rr * Math.sin(a)]);
    }
    return pts;
  }
  function circlePts(r, n = 64, x = 0, y = 0) { const o = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; o.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } return o; }
  function rot(p, a) { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; }

  /* ---------- the scene ---------- */
  class Mech {
    constructor(params) {
      this.params = params || {}; // a parametric scene's dimensions (see paramsOf); scenes without params ignore it
      this.world = new pl.World({ gravity: V(0, 0) });
      this.ground = this.world.createBody();
      this.parts = [];       // {body, draws:[fn], z}
      this.under = []; this.over = [];
      this.scripts = [];     // {body, fn}
      this.trails = [];
      this.measures = [];
      this.view = { x0: -60, y0: -40, x1: 60, y1: 40 };
      this.driver = null; this.driveJoint = null; this.baseSpeed = 1.2;
      this.speed = 1; this.dir = 1; this.playing = true;
      this.t = 0; this.phi0 = 0;
      this.notes = null;
    }
    setView(x0, y0, x1, y1) { this.view = { x0, y0, x1, y1 }; return this; }

    /* bodies */
    body(x, y, a = 0, type = 'dynamic', opt = {}) {
      const b = this.world.createBody({ type, position: V(x, y), angle: a, angularDamping: opt.damp ?? 0.6, linearDamping: opt.damp ?? 0.6 });
      const part = { body: b, draws: [], z: opt.z ?? 0, kind: type };
      b.part = part; this.parts.push(part);
      return part;
    }
    fixed(x = 0, y = 0, a = 0, z = -1) { return this.body(x, y, a, 'static', { z }); }
    hitCircle(part, r, x = 0, y = 0, density = 1) { part.body.createFixture(Object.assign({ shape: new pl.Circle(V(x, y), r), density }, NOCOLLIDE)); }
    hitBox(part, hx, hy, cx = 0, cy = 0, a = 0, density = 1) { part.body.createFixture(Object.assign({ shape: new pl.Box(hx, hy, V(cx, cy), a), density }, NOCOLLIDE)); }
    hitPoly(part, pts, density = 1) { part.body.createFixture(Object.assign({ shape: new pl.Polygon(pts.map(p => V(p[0], p[1]))), density }, NOCOLLIDE)); }

    pivot(part, x, y, on = this.ground, opt = {}) {
      const ob = on.body || on;
      const j = this.world.createJoint(new pl.RevoluteJoint({ enableMotor: !!opt.motor, motorSpeed: 0, maxMotorTorque: 1e9, enableLimit: !!opt.limit, lowerAngle: opt.lower ?? 0, upperAngle: opt.upper ?? 0 }, ob, part.body, V(x, y)));
      part.pivotJ = part.pivotJ || j; part.carrier = part.carrier || on;
      if (!opt.hidden) this.addPin(part, on, x, y);
      if (ob === this.ground && !opt.hidden && !opt.noMount) this.mount(x, y, opt.mount);
      return j;
    }
    slide(part, x, y, ax, ay, on = this.ground, opt = {}) {
      const ob = on.body || on, l = Math.hypot(ax, ay);
      const j = this.world.createJoint(new pl.PrismaticJoint({ enableMotor: !!opt.motor, maxMotorForce: 1e9, enableLimit: opt.lower != null, lowerTranslation: opt.lower ?? 0, upperTranslation: opt.upper ?? 0 }, ob, part.body, V(x, y), V(ax / l, ay / l)));
      part.slideJ = part.slideJ || j;
      return j;
    }
    addPin(part, on, x, y) {
      const ob = on.body || on;
      if (ob === this.ground || ob.getType() === 'static') { (this.groundPins = this.groundPins || []).push([x, y]); return; }
      const top = (on.z ?? 0) > part.z ? on : part, lp = top.body.getLocalPoint(V(x, y));
      (top.pinsLocal = top.pinsLocal || []).push([lp.x, lp.y]);
    }
    weld(a, b, x, y) { return this.world.createJoint(new pl.WeldJoint({}, a.body || a, b.body || b, V(x, y))); }
    gearJoint(pa, ja, pb, jb, ratio) { return this.world.createJoint(new pl.GearJoint({}, pa.body, pb.body, ja, jb, ratio)); }

    /* drive: motor on a revolute (or prismatic) joint */
    drive(part, speed = 1.2) {
      this.driver = part; this.driveJoint = part.pivotJ || part.slideJ; this.baseSpeed = speed;
      this.driveJoint.enableMotor(true); part.isDriver = true;
      this.phi0 = this.angleOf(part);
      return part;
    }
    angleOf(part) { const j = part.pivotJ; if (j && j.getJointAngle) return j.getJointAngle(); return part.body.getAngle(); }
    phase() { return this.driver ? this.angleOf(this.driver) - this.phi0 : this.t; }
    script(part, fn) { this.scripts.push({ part, fn }); const p = fn(0); part.body.setTransform(V(p.x ?? part.body.getPosition().x, p.y ?? part.body.getPosition().y), p.a ?? part.body.getAngle()); return part; }
    trail(part, lx, ly, opt = {}) { this.trails.push({ part, l: V(lx, ly), pts: [], max: opt.max ?? 700, color: opt.color }); }
    measure(label, fn) { this.measures.push([label, fn]); }
    /* declared behaviour, checked by test/check.html: every scene says what must hold, the harness measures it */
    // b must turn (or move) k times as much as a; a and b are parts (angle) or functions of the mech returning a number
    rel(label, a, b, k, tol = 0.03, when) { return this.expect({ kind: 'rel', label, a, b, k, tol, when }); }
    // fn(m) must stay within tol of zero: a gap between pitch circles, a pin off its slot, a rope off its tangent
    touch(label, fn, tol = 0.15) { return this.expect({ kind: 'touch', label, fn, tol }); }
    // the part must not move at all
    still(label, part) { return this.expect({ kind: 'still', label, part }); }
    // each returns its entry: m.touch(...).why = 'The rod is too short to reach the crank.' is what the Tune panel says when it fails
    expect(e) { (this.expects = this.expects || []).push(e); return e; }

    /* drawing registration */
    draw(part, fn) { part.draws.push(fn); return part; }
    drawUnder(fn) { this.under.push(fn); }
    drawOver(fn) { this.over.push(fn); }
    mount(x, y, side = 'down') { this.under.push(r => r.mount(x, y, side)); }

    /* ---------- part makers ---------- */
    gear(o) {
      const z = o.z, m = o.m ?? 2, r = m * z / 2;
      const part = o.on ? this.body(o.x, o.y, o.a ?? 0) : this.body(o.x, o.y, o.a ?? 0, o.kin ? 'kinematic' : o.fixed ? 'static' : 'dynamic', { z: o.layer ?? 0 });
      Object.assign(part, { r, m, zt: z, gear: true, internal: !!o.internal });
      const outline = gearOutline(z, r, m, !!o.internal);
      const fill = o.fill || 'steel';
      if (o.internal) {
        const ro = o.ro ?? r + 3 * m;
        this.hitCircle(part, ro, 0, 0, 0.3);
        this.draw(part, R => R.ring(outline, ro, fill));
      } else {
        this.hitCircle(part, r + m, 0, 0, 1);
        this.draw(part, R => R.gearBody(outline, r, m, fill, o.web ?? (r > 9 ? 'holes' : 'solid'), o.bore ?? Math.max(1.2, r * 0.12)));
      }
      if (o.sector) this.draw(part, R => R.sectorMask(r + 2 * m, o.sector));
      if (!o.fixed && !o.on && !o.kin) this.pivot(part, o.x, o.y, this.ground, { noMount: o.noMount, mount: o.mount });
      if (o.on) this.pivot(part, o.x, o.y, o.on);
      return part;
    }
    // place gear b meshing with gear a at direction ang (radians) and set tooth phase so teeth interleave
    meshGear(a, o, ang) {
      const zb = o.z, m = a.m, rb = m * zb / 2;
      let d, bx, by;
      if (o.internalOf) { /* b is a pinion inside ring a */ d = a.r - rb; }
      else d = a.internal ? a.r - rb : a.r + rb;
      bx = a.body.getPosition().x + d * Math.cos(ang); by = a.body.getPosition().y + d * Math.sin(ang);
      const b = this.gear(Object.assign({}, o, { x: bx, y: by, m }));
      this.mesh(a, b, ang);
      return b;
    }
    mesh(a, b, ang) {
      const pa = a.body.getPosition(), pb = b.body.getPosition();
      if (ang == null) ang = Math.atan2(pb.y - pa.y, pb.x - pa.x);
      const th1 = a.body.getAngle(), z1 = a.zt, z2 = b.zt;
      let th2, ratio;
      if (a.internal) { // b is a pinion inside ring a; ring tooth at contact <-> pinion gap
        th2 = ang - (PI + z1 * (ang - th1)) / z2; ratio = -z2 / z1;
      } else {
        th2 = ang + PI - (PI - z1 * (ang - th1)) / z2; ratio = z2 / z1;
      }
      const cur = b.body.getAngle(); const step = TAU / z2;
      const fix = th2 + Math.round((cur - th2) / step) * step;
      b.body.setTransform(pb, fix);
      const ja = this.relJoint(a, b), jb = b.pivotJ;
      if (ja && jb) this.gearJoint(a, ja, b, jb, ratio);
      return b;
    }
    // joint used for gear coupling of a: a's own pivot if same carrier, else a revolute from b's carrier to a
    relJoint(a, b) {
      if (!b.carrier || a.carrier === b.carrier || (!a.carrier && b.carrier === this.ground)) return a.pivotJ || a.fixJ || this.fixJoint(a);
      const p = a.body.getPosition();
      return this.world.createJoint(new pl.RevoluteJoint({}, b.carrier.body || b.carrier, a.body, V(p.x, p.y)));
    }
    fixJoint(a) { // static gear needs a revolute to something for the gear joint; use ground
      const p = a.body.getPosition();
      a.fixJ = this.world.createJoint(new pl.RevoluteJoint({}, this.ground, a.body, V(p.x, p.y)));
      return a.fixJ;
    }
    rack(o) { // horizontal rack, teeth up (or down), meshing with pinion
      const p = o.pinion, m = p.m, pitch = PI * m, len = o.len, n = Math.ceil(len / pitch) + 2;
      const pp = p.body.getPosition(), up = o.below !== false; // rack below pinion, teeth up
      const y = up ? pp.y - p.r : pp.y + p.r;
      const part = this.body(o.x ?? pp.x, y, 0);
      Object.assign(part, { rack: true, m });
      const th = o.thick ?? 5 * m;
      // phase: pinion tooth at contact <-> rack gap
      const ac = up ? -PI / 2 : PI / 2, frac = mod(p.zt * (ac - p.body.getAngle()) / TAU, 1);
      const x0 = pp.x - (up ? (0.5 + frac) : (0.5 - frac)) * pitch; // world x of a tooth centre
      const offs = mod(x0 - part.body.getPosition().x, pitch);
      const pts = [];
      const half = len / 2, s = up ? 1 : -1;
      const add = m, ded = 1.25 * m;
      pts.push([-half, -s * th]);
      for (let i = -n; i <= n; i++) {
        const c = offs + i * pitch; if (c < -half + pitch * 0.5 || c > half - pitch * 0.5) continue;
        const hw = pitch * 0.25, tw = hw * 0.62, rw = hw * 1.22;
        pts.push([c - rw, -s * ded + 0], [c - hw, 0], [c - tw, s * add], [c + tw, s * add], [c + hw, 0], [c + rw, -s * ded]);
      }
      pts.push([half, -s * th]);
      // fill root line between teeth
      const shape = [[-half, -s * th], [-half, -s * ded]].concat(pts.slice(1, -1)).concat([[half, -s * ded], [half, -s * th]]);
      this.hitBox(part, half, th / 2, 0, -s * th / 2);
      this.draw(part, R => R.poly(shape, o.fill || 'iron'));
      const sj = this.slide(part, part.body.getPosition().x, y, 1, 0, this.ground, { lower: o.lower, upper: o.upper });
      // pinion turning +dθ moves the contact point toward +x when rack is below
      this.gearJoint(p, p.pivotJ, part, sj, up ? -1 / p.r : 1 / p.r);
      if (o.guides !== false) { const x0 = part.body.getPosition().x, tr = o.travel ?? len; this.drawUnder(R => R.guide(x0 - tr, y - s * th, x0 + tr, y - s * th, s)); } // the bed stays where it is
      return part;
    }
    pulley(o) {
      const part = this.body(o.x, o.y, o.a ?? 0);
      Object.assign(part, { r: o.r, pulley: true });
      this.hitCircle(part, o.r, 0, 0, 1);
      this.draw(part, R => R.pulley(o.r, o.fill || 'iron', o.spokes ?? (o.r > 7 ? 5 : 0), o.flange));
      if (!o.free) this.pivot(part, o.x, o.y, o.on || this.ground, { noMount: o.noMount, mount: o.mount });
      return part;
    }
    belt(a, b, opt = {}) {
      const crossed = !!opt.crossed;
      if (opt.couple !== false) this.gearJoint(a, a.pivotJ, b, b.pivotJ, crossed ? b.r / a.r : -b.r / a.r);
      this.drawUnder(R => R.belt(a, b, crossed, opt));
    }
    bar(o) { // link between two world points, pins at both ends
      const x1 = o.x1, y1 = o.y1, x2 = o.x2, y2 = o.y2, L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1);
      const part = this.body(x1, y1, a, o.type || 'dynamic', { z: o.layer ?? 1 });
      Object.assign(part, { L, w: o.w ?? 3.2 });
      this.hitBox(part, L / 2, part.w / 2, L / 2, 0, 0, 0.5);
      const ext = o.ext || [];
      this.draw(part, R => R.link(L, part.w, o.fill || 'steel', o.holes ?? [0, L], o.slot, ext));
      return part;
    }
    // crank disc/arm on a fixed pivot with a pin at radius rr
    crank(o) {
      const part = this.body(o.x, o.y, o.a ?? 0, 'dynamic', { z: o.layer ?? 0 });
      Object.assign(part, { r: o.r });
      this.hitCircle(part, o.disc ? o.disc : o.r * 0.6 + 2, 0, 0, 1);
      this.hitBox(part, o.r / 2 + 1.5, 2, o.r / 2, 0, 0, 1);
      if (o.disc) this.draw(part, R => R.disc(o.disc, o.fill || 'iron', true));
      else this.draw(part, R => R.arm(o.r, o.w ?? 4, o.fill || 'iron'));
      this.pivot(part, o.x, o.y, this.ground, { mount: o.mount, noMount: o.noMount });
      return part;
    }
    pin(a, b, x, y, opt = {}) { // revolute between two moving parts (no ground mount)
      if (!opt.hidden) this.addPin(b, a, x, y);
      return this.world.createJoint(new pl.RevoluteJoint({}, a.body || a, b.body || b, V(x, y)));
    }
    // pin carried by `pinPart` at world (x,y) running in a straight slot of `slotPart` along (ax,ay)
    pinSlot(pinPart, slotPart, x, y, ax, ay, opt = {}) {
      const blk = this.body(x, y, Math.atan2(ay, ax), 'dynamic', { z: 5 });
      this.hitBox(blk, 1.6, 1.2, 0, 0, 0, 0.05);
      this.draw(blk, R => opt.block === false ? R.pinDot(1.3) : R.block(opt.bw ?? 4, opt.bh ?? 2.6));
      blk.mini = true;
      this.pin(pinPart, blk, x, y, { hidden: true });
      this.slide(blk, x, y, ax, ay, slotPart);
      return blk;
    }
    slider(o) { // a block moving along a straight guide
      const part = this.body(o.x, o.y, o.a ?? 0, 'dynamic', { z: o.layer ?? 2 });
      const w = o.w ?? 12, h = o.h ?? 7;
      this.hitBox(part, w / 2, h / 2, 0, 0, 0, 1);
      this.draw(part, R => o.drawFn ? o.drawFn(R) : R.rect(-w / 2, -h / 2, w, h, o.fill || 'brass'));
      const a = o.a ?? 0, ax = Math.cos(a), ay = Math.sin(a);
      this.slide(part, o.x, o.y, ax, ay, this.ground, { lower: o.lower, upper: o.upper });
      if (o.guides !== false) {
        const g = o.travel ?? 30, nx = -ay, ny = ax;
        this.drawUnder(R => { for (const s of [-1, 1]) R.guide(o.x - ax * g + nx * s * (h / 2 + 0.6), o.y - ay * g + ny * s * (h / 2 + 0.6), o.x + ax * g + nx * s * (h / 2 + 0.6), o.y + ay * g + ny * s * (h / 2 + 0.6), -s); }); // the solid lies outside the channel
      }
      return part;
    }
    kin(x = 0, y = 0, a = 0, z = 1) { return this.body(x, y, a, 'kinematic', { z }); }

    /* ---------- run ---------- */
    stepTo(dt) {
      if (this.swing) { const ph = this.phase(); if (ph > this.swing[1]) this.swingDir = -1; else if (ph < this.swing[0]) this.swingDir = 1; }
      const spd = this.playing ? this.baseSpeed * this.speed * this.dir * (this.swingDir || 1) : 0;
      if (this.driveJoint && !this.dragging) this.driveJoint.setMotorSpeed(spd);
      const H = 1 / 120; this.acc = (this.acc || 0) + Math.min(dt, 0.05);
      let n = 0;
      while (this.acc >= H && n < 8) {
        this.applyScripts(H);
        this.world.step(H, 24, 12);
        this.acc -= H; n++;
        if (this.playing && !this.driver) this.turn(H * this.speed * this.dir * this.baseSpeed);
      }
      this.snapScripts();
      for (const tr of this.trails) { const p = tr.part.body.getWorldPoint(tr.l); const last = tr.pts[tr.pts.length - 1]; if (!last || Math.hypot(p.x - last[0], p.y - last[1]) > 0.25) { tr.pts.push([p.x, p.y]); if (tr.pts.length > tr.max) tr.pts.shift(); } }
    }
    // move the phase on by d. A scene that a catch keeps from going back gives hold: the phase it can be turned back to from ph, no further
    // (held: it stands there). oneWay (set by the page, see ONEWAY in notes.js): it is not to be turned back at all
    turn(d) {
      const on = d * (this.baseSpeed < 0 ? -1 : 1) >= 0; if (this.oneWay && !on) return;
      if (on || !this.hold) { this.t += d; if (d) this.held = false; return; }
      const stop = this.hold(this.t); this.held = this.t + d <= stop; this.t = Math.max(stop, this.t + d);
    }
    applyScripts(h) {
      if (!this.scripts.length) return;
      const w = this.driver ? this.driver.body.getAngularVelocity() : (this.playing ? this.baseSpeed * this.speed * this.dir : 0);
      const phiN = this.phase() + w * h;
      for (const s of this.scripts) {
        const p = s.fn(phiN, this), b = s.part.body, c = b.getPosition();
        const vx = p.x != null ? (p.x - c.x) / h : 0, vy = p.y != null ? (p.y - c.y) / h : 0;
        let da = p.a != null ? p.a - b.getAngle() : 0; da = Math.atan2(Math.sin(da), Math.cos(da));
        b.setLinearVelocity(V(vx, vy)); b.setAngularVelocity(da / h);
      }
    }
    snapScripts() {
      const phi = this.phase();
      for (const s of this.scripts) { const p = s.fn(phi, this), b = s.part.body, c = b.getPosition(); b.setTransform(V(p.x ?? c.x, p.y ?? c.y), p.a ?? b.getAngle()); }
    }
    settle(n = 60) { const pl0 = this.playing; this.playing = false; for (let i = 0; i < n; i++) { this.applyScripts(1 / 120); this.world.step(1 / 120, 30, 20); } this.snapScripts(); this.playing = pl0; }
    // true when every moving part but the driver is scripted (kinematic), so a pose is an exact function of the phase
    exact() { return this.parts.every(p => p === this.driver || p.body.getType() !== 'dynamic'); }
    // put the mechanism at phase ph: exact (driver turned about its pivot, scripts snapped) when exact(), otherwise the driver is run there
    seek(ph) {
      if (!this.driver) { this.t = ph; this.snapScripts(); return true; }
      const j = this.driveJoint, b = this.driver.body;
      if (this.exact() && this.driver.pivotJ === j) {
        const d = ph - this.phase(), an = j.getAnchorA(), p = b.getPosition(), c = Math.cos(d), s = Math.sin(d), rx = p.x - an.x, ry = p.y - an.y, a = b.getAngle() + d;
        b.setTransform(V(an.x + rx * c - ry * s, an.y + rx * s + ry * c), a);
        if (b.m_sweep) b.m_sweep.a = b.m_sweep.a0 = a; // setTransform wraps the angle to (-PI, PI]; the phase must keep counting turns
        b.setLinearVelocity(V(0, 0)); b.setAngularVelocity(0); this.snapScripts(); return true;
      }
      const H = 1 / 120; let n = 0; j.enableMotor(true);
      while (Math.abs(ph - this.phase()) > 0.005 && n < 3000) { const e = ph - this.phase(); j.setMotorSpeed(Math.sign(e) * Math.min(6, Math.abs(e) / H)); this.applyScripts(H); this.world.step(H, 24, 12); n++; }
      j.setMotorSpeed(0); this.snapScripts(); return n < 3000;
    }
    // hit test: topmost dynamic part under point
    pick(x, y) {
      const p = V(x, y); let best = null;
      for (const part of this.parts) {
        if (part.kind !== 'dynamic' || part.mini) continue;
        for (let f = part.body.getFixtureList(); f; f = f.getNext()) if (f.testPoint(p)) { if (!best || part.z >= best.z) best = part; }
      }
      return best;
    }
  }

  /* ---------- renderer: drafting style on a 2D canvas ---------- */
  class Renderer {
    constructor(canvas) { this.cv = canvas; this.g = canvas.getContext('2d'); this.colors = {}; this.readColors(); }
    readColors() {
      this.toned = {};
      const s = getComputedStyle(this.cv);
      for (const k of ['ink', 'paper', 'faint', 'steel', 'brass', 'iron', 'wood', 'water', 'accent', 'hatch', 'band']) this.colors[k] = s.getPropertyValue('--m-' + k).trim() || '#888';
      this.colors.shadow = s.getPropertyValue('--m-shadow').trim() || 'rgba(20,30,36,.32)';
    }
    fit(view) {
      const cv = this.cv, dpr = Math.min(2.5, window.devicePixelRatio || 1);
      const w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      const vw = view.x1 - view.x0, vh = view.y1 - view.y0;
      const s = Math.min(w / vw, h / vh);
      this.scale = s; this.dpr = dpr;
      this.ox = (w - vw * s) / 2 - view.x0 * s; this.oy = (h - vh * s) / 2 + view.y1 * s;
      this.px = 1 / s; // one css pixel in world units
    }
    toWorld(cx, cy) { return { x: (cx - this.ox) / this.scale, y: (this.oy - cy) / this.scale }; }
    frame(mech) {
      const g = this.g, c = this.colors;
      this.fit(mech.view);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.cv.width, this.cv.height);
      g.setTransform(this.scale * this.dpr, 0, 0, -this.scale * this.dpr, this.ox * this.dpr, this.oy * this.dpr);
      g.lineJoin = 'round'; g.lineCap = 'round';
      this.mech = mech;
      for (const fn of mech.under) { g.save(); fn(this, mech); g.restore(); }
      for (const tr of mech.trails) this.polyline(tr.pts, tr.color || c.accent, 1.1, false, 0.85);
      const parts = mech.parts.slice().sort((a, b) => a.z - b.z);
      // telling layered parts apart: each moving part gets one of three tones of its material, in turn, and a part lying in front of
      // another (a higher layer) casts a soft shadow on what is behind it (a shadow, not a gap, so contacts still read as contacts)
      let tone = 0, zMin = Infinity;
      for (const part of parts) {
        const b = part.body, p = b.getPosition(), moving = b.getType() !== 'static';
        g.save(); g.translate(p.x, p.y); g.rotate(b.getAngle());
        this.cur = part; this.tone = moving ? TONES[tone++ % TONES.length] : 0; this.halo = moving && part.z > zMin; this.haloDone = false;
        if (moving) zMin = Math.min(zMin, part.z);
        for (const d of part.draws) { g.save(); d(this, mech, part); g.restore(); }
        g.restore();
      }
      this.cur = null; this.tone = 0; this.halo = false;
      // pins drawn last so joints read clearly
      for (const part of parts) if (part.pinsLocal) { const b = part.body, p = b.getPosition(); g.save(); g.translate(p.x, p.y); g.rotate(b.getAngle()); for (const [x, y] of part.pinsLocal) { g.save(); g.translate(x, y); this.pinDot(0); g.restore(); } g.restore(); }
      if (mech.groundPins) for (const [x, y] of mech.groundPins) this.pinAt(x, y);
      for (const fn of mech.over) { g.save(); fn(this, mech); g.restore(); }
    }
    col(k) {
      const c = this.colors[k] || k;
      if (!this.tone || !SOLID.has(k)) return c;
      const key = k + this.tone; return this.toned[key] || (this.toned[key] = shade(c, this.tone));
    }
    lw(px) { return px * this.px; }
    path(pts, close = true) { const g = this.g; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); if (close) g.closePath(); }
    fillStroke(fill, w = 1.25) { const g = this.g; if (fill && this.halo && !this.haloDone && fill !== 'paper') { this.haloDone = true; g.save(); g.shadowColor = this.colors.shadow; g.shadowBlur = 7 * this.dpr; g.shadowOffsetY = 1.5 * this.dpr; g.fillStyle = this.col(fill); g.fill('evenodd'); g.restore(); } if (fill) { g.fillStyle = this.col(fill); g.fill('evenodd'); } g.strokeStyle = this.colors.ink; g.lineWidth = this.lw(w); g.stroke(); }
    poly(pts, fill, w) { this.path(pts); this.fillStroke(fill, w); }
    polyline(pts, color, w = 1.2, close = false, alpha = 1) { if (pts.length < 2) return; const g = this.g; g.save(); g.globalAlpha = alpha; this.path(pts, close); g.strokeStyle = this.col(color); g.lineWidth = this.lw(w); g.stroke(); g.restore(); }
    circle(x, y, r, fill, w) { if (!(r > 0)) return; const g = this.g; g.beginPath(); g.arc(x, y, r, 0, TAU); this.fillStroke(fill, w); }
    rect(x, y, w, h, fill, lw) { const g = this.g; g.beginPath(); g.rect(x, y, w, h); this.fillStroke(fill, lw); }
    line(x1, y1, x2, y2, w = 1.2, color) { const g = this.g; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokeStyle = this.col(color || 'ink'); g.lineWidth = this.lw(w); g.stroke(); }
    dash(x1, y1, x2, y2, w = 0.8) { const g = this.g; g.save(); g.setLineDash([this.lw(6), this.lw(3), this.lw(1.5), this.lw(3)]); this.line(x1, y1, x2, y2, w, 'faint'); g.restore(); }
    centre(x, y, r) { this.dash(x - r, y, x + r, y, 0.7); this.dash(x, y - r, x, y + r, 0.7); }
    hatchRect(x, y, w, h, gap = 1.6) {
      const g = this.g; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      g.strokeStyle = this.colors.hatch; g.lineWidth = this.lw(0.8); g.beginPath();
      for (let t = -h; t < w + h; t += gap) { g.moveTo(x + t, y); g.lineTo(x + t + h, y + h); }
      g.stroke(); g.restore();
    }
    hatchPoly(pts, gap = 1.6) {
      const g = this.g; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      g.save(); this.path(pts); g.clip(); g.strokeStyle = this.colors.hatch; g.lineWidth = this.lw(0.8); g.beginPath();
      const h = y1 - y0; for (let t = -h; t < x1 - x0 + h; t += gap) { g.moveTo(x0 + t, y0); g.lineTo(x0 + t + h, y1); } g.stroke(); g.restore();
      this.path(pts); this.g.strokeStyle = this.colors.ink; this.g.lineWidth = this.lw(1.2); this.g.stroke();
    }
    ground(x1, y1, x2, y2) { // fixed surface line with hatching on the solid side (below/left)
      const g = this.g, L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1);
      g.save(); g.translate(x1, y1); g.rotate(a); this.hatchRect(0, -2.2, L, 2.2, 1.5); this.line(0, 0, L, 0, 1.3); g.restore();
    }
    mount(x, y, side = 'down') { // pivot bracket: triangle with hatched base
      const g = this.g; g.save(); g.translate(x, y);
      const ang = { down: 0, up: PI, left: -PI / 2, right: PI / 2 }[side] ?? 0; g.rotate(ang);
      const s = 1; this.path([[-3.2 * s, -5.5 * s], [3.2 * s, -5.5 * s], [0, 0]]); this.fillStroke('paper', 1.1);
      this.hatchRect(-5 * s, -7.4 * s, 10 * s, 1.9 * s, 1.3); this.line(-5 * s, -5.5 * s, 5 * s, -5.5 * s, 1.2);
      g.restore();
    }
    guide(x1, y1, x2, y2, side = 1) { const g = this.g; const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1); g.save(); g.translate(x1, y1); g.rotate(a); this.hatchRect(0, side > 0 ? -1.8 : 0, L, 1.8, 1.4); this.line(0, 0, L, 0, 1.1); g.restore(); }
    pinAt(x, y) { // fixed pivot
      this.circle(x, y, this.lw(4.6), 'paper', 1.2); this.circle(x, y, this.lw(1.6), 'ink', 0.6);
    }
    pinDot(r = 0) { this.circle(0, 0, Math.max(r, this.lw(3.4)), 'paper', 1.1); this.circle(0, 0, this.lw(1.3), 'ink', 0.5); }
    gearBody(outline, r, m, fill, web, bore) {
      const g = this.g;
      this.path(outline); this.fillStroke(fill, 1.15);
      if (web === 'holes' && r > 9) {
        const rr = (r - 1.25 * m) * 0.62, hr = Math.min(rr * 0.42, (r - 1.25 * m - bore * 2.4) * 0.38), n = r > 22 ? 6 : 5;
        for (let i = 0; i < n; i++) { const a = i / n * TAU + PI / n; this.circle(rr * Math.cos(a), rr * Math.sin(a), hr, 'paper', 1); }
        this.circle(0, 0, r - 1.25 * m - 0.1, null, 0.5);
      } else if (web === 'spokes' && r > 9) {
        const ri = r - 1.25 * m - 1.6, hub = bore * 2.4, n = 6;
        for (let i = 0; i < n; i++) {
          const a0 = i / n * TAU + 0.16, a1 = (i + 1) / n * TAU - 0.16; g.beginPath(); g.arc(0, 0, ri, a0, a1); g.arc(0, 0, hub + 0.8, a1 - 0.1, a0 + 0.1, true); g.closePath(); this.fillStroke('paper', 1);
        }
      }
      this.circle(0, 0, bore * 2.2, fill, 0.9);
      // a spoke mark so even a small pinion is plainly seen to turn
      this.line(bore * 2.2, 0, (r - 1.25 * m) * (web === 'holes' && r > 9 ? 0.36 : 0.86), 0, 1.8);
      this.circle(0, 0, bore, 'paper', 1);
      // keyway mark so rotation is legible
      this.rect(-bore * 0.3, bore * 0.6, bore * 0.6, bore * 0.6, 'ink', 0.4);
    }
    ring(outline, ro, fill) { const g = this.g; g.beginPath(); g.arc(0, 0, ro, 0, TAU); g.moveTo(outline[0][0], outline[0][1]); for (const p of outline) g.lineTo(p[0], p[1]); g.closePath(); this.fillStroke(fill, 1.15); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * PI / 2); this.rect(-0.9, ro - 2.6, 1.8, 2.6, 'ink', 0.4); g.restore(); }
      // the web that carries the ring on its shaft, seen behind the teeth
      const ri = Math.hypot(outline[0][0], outline[0][1]) - 0.6; g.save(); g.globalAlpha = 0.55; for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * TAU / 3 + 0.5); this.rect(0, -1.1, ri, 2.2, fill, 0.8); g.restore(); } this.circle(0, 0, 3.2, fill, 0.9); g.restore(); this.circle(0, 0, 1.2, 'paper', 1); }
    sectorMask(r, sec) {} // reserved
    disc(r, fill, mark) { this.circle(0, 0, r, fill, 1.2); if (mark) this.circle(0, 0, r * 0.18, 'paper', 1); }
    arm(r, w, fill) { const g = this.g; g.beginPath(); const h = w / 2; g.arc(0, 0, h + 1.4, PI / 2, 3 * PI / 2); g.lineTo(r, -h * 0.75); g.arc(r, 0, h * 0.75 + 0.4, -PI / 2, PI / 2); g.closePath(); this.fillStroke(fill, 1.2); this.circle(0, 0, 1.2, 'paper', 1); }
    pulley(r, fill, spokes, flange) {
      const g = this.g;
      this.circle(0, 0, r, fill, 1.2); this.circle(0, 0, r - 1.2, null, 0.6);
      if (spokes) { const hub = Math.max(2, r * 0.22); for (let i = 0; i < spokes; i++) { const a0 = i / spokes * TAU + 0.2, a1 = (i + 1) / spokes * TAU - 0.2; g.beginPath(); g.arc(0, 0, r - 2.2, a0, a1); g.arc(0, 0, hub + 1, a1 - 0.12, a0 + 0.12, true); g.closePath(); this.fillStroke('paper', 0.9); } this.circle(0, 0, hub, fill, 1); }
      this.circle(0, 0, Math.max(0.9, r * 0.09), 'paper', 1);
      this.rect(-0.35, r * 0.55, 0.7, r * 0.3, 'ink', 0.3);
    }
    link(L, w, fill, holes, slot, ext) {
      const g = this.g, h = w / 2;
      g.beginPath(); g.arc(0, 0, h, PI / 2, 3 * PI / 2); g.lineTo(L, -h); g.arc(L, 0, h, -PI / 2, PI / 2); g.closePath();
      this.fillStroke(fill, 1.15);
      if (slot) { const [s0, s1] = slot, sh = h * 0.45; g.beginPath(); g.arc(s0, 0, sh, PI / 2, 3 * PI / 2); g.lineTo(s1, -sh); g.arc(s1, 0, sh, -PI / 2, PI / 2); g.closePath(); this.fillStroke('paper', 1); }
      for (const x of holes) this.circle(x, 0, Math.min(h * 0.42, 1.1), 'paper', 0.9);
      for (const e of ext) e(this);
    }
    block(w, h) { this.rect(-w / 2, -h / 2, w, h, 'brass', 1.1); this.circle(0, 0, Math.min(w, h) * 0.28, 'paper', 0.9); }
    weight(x, y, w, h, label) { this.rect(x - w / 2, y - h, w, h, 'iron', 1.2); this.hatchRect(x - w / 2, y - h, w, h, 1.4); this.rect(x - w / 2, y - h, w, h, null, 1.2); }
    rope(pts, w = 1.4) { this.polyline(pts, 'band', w + 0.8); this.polyline(pts, 'ink', 0.5); }
    belt(a, b, crossed, opt) {
      const g = this.g, pa = a.body.getPosition(), pb = b.body.getPosition();
      const ra = a.r + (opt.thick ?? 0.9) / 2, rb = (crossed ? -1 : 1) * (b.r + (opt.thick ?? 0.9) / 2);
      const dx = pb.x - pa.x, dy = pb.y - pa.y, d = Math.hypot(dx, dy), base = Math.atan2(dy, dx);
      const ph = Math.acos((ra - rb) / d);
      const t1a = base + ph, t2a = base - ph;
      const P = (p, r, t) => [p.x + r * Math.cos(t), p.y + r * Math.sin(t)];
      const A1 = P(pa, ra, t1a), A2 = P(pa, ra, t2a), B1 = P(pb, rb, t1a), B2 = P(pb, rb, t2a);
      const pathBelt = () => {
        g.beginPath(); g.moveTo(A1[0], A1[1]); g.lineTo(B1[0], B1[1]);
        if (!crossed) g.arc(pb.x, pb.y, Math.abs(rb), t1a, t2a, true); else g.arc(pb.x, pb.y, Math.abs(rb), t1a + PI, t2a + PI, false);
        g.lineTo(A2[0], A2[1]); g.arc(pa.x, pa.y, ra, t2a, t1a, true);
      };
      const W = opt.thick ?? 0.9;
      if (opt.chain) { const travel = a.body.getAngle() * ra, P = 3.2;
        pathBelt(); g.strokeStyle = this.colors.ink; g.lineWidth = W; g.stroke();
        g.save(); pathBelt(); g.setLineDash([P * 0.62, P * 0.38]); g.lineDashOffset = travel; g.strokeStyle = this.colors.steel; g.lineWidth = W - this.lw(2); g.stroke(); g.restore();
        g.save(); pathBelt(); g.setLineDash([0.01, P]); g.lineDashOffset = travel - P * 0.81; g.strokeStyle = this.colors.ink; g.lineWidth = W * 0.45; g.stroke(); g.restore();
        return; }
      pathBelt(); g.strokeStyle = this.colors.ink; g.lineWidth = W + this.lw(2.2); g.stroke();
      pathBelt(); g.strokeStyle = this.colors.band; g.lineWidth = W; g.stroke();
      // moving lacing marks show belt travel
      const travel = a.body.getAngle() * ra;
      g.save(); pathBelt(); g.setLineDash([0.5, 7]); g.lineDashOffset = travel; g.strokeStyle = this.colors.ink; g.lineWidth = W * 0.9; g.stroke(); g.restore();
    }
    text(s, x, y, opt = {}) {
      const g = this.g; g.save(); g.translate(x, y); g.scale(1, -1);
      g.font = `${opt.italic === false ? '' : 'italic '}${(opt.size ?? 12) * this.px}px ${getComputedStyle(this.cv).getPropertyValue('--m-font') || 'serif'}`;
      g.fillStyle = this.col(opt.color || 'ink'); g.textAlign = opt.align || 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore();
    }
    arrowArc(x, y, r, a0, a1, color = 'accent') {
      const g = this.g; g.beginPath(); g.arc(x, y, r, a0, a1, a1 < a0); g.strokeStyle = this.col(color); g.lineWidth = this.lw(1.4); g.stroke();
      const s = a1 < a0 ? -1 : 1, ex = x + r * Math.cos(a1), ey = y + r * Math.sin(a1), t = a1 + s * PI / 2, al = this.lw(7);
      this.path([[ex, ey], [ex - al * Math.cos(t - 0.45), ey - al * Math.sin(t - 0.45)], [ex - al * Math.cos(t + 0.45), ey - al * Math.sin(t + 0.45)]]); g.fillStyle = this.col(color); g.fill();
    }
  }

  /* ---------- player: canvas + loop + touch ---------- */
  class Player {
    constructor(canvas, build, opts = {}) {
      this.cv = canvas; this.R = new Renderer(canvas); this.build = build; this.opts = opts; this.params = opts.params || null;
      this.reset();
      this.visible = true; this.raf = 0; this.last = 0;
      this.bind();
    }
    reset(params) {
      if (params) this.params = params;
      const m = new Mech(paramsOf(this.build, this.params)); this.m = m;
      this.build(m, window.MechKit); m.oneWay = !!this.opts.oneWay;
      if (this.opts.reduced) m.playing = false;
      m.settle(this.opts.settle ?? 90);
      if (this.state) { m.speed = this.state.speed; m.dir = this.state.dir; m.playing = this.state.playing; }
      this.R.readColors();
    }
    // rebuild with new dimensions, keeping the phase, the play state and the direction of a swing
    rebuild(params) {
      const o = this.m, ph = o.phase(), sw = o.swingDir; this._state = { speed: o.speed, dir: o.dir, playing: o.playing };
      this.reset(params); const m = this.m;
      m.seek(m.swing ? Math.max(m.swing[0], Math.min(m.swing[1], ph)) : ph); if (sw) m.swingDir = sw;
      if (!this.raf || this.opts.reduced) this.renderOnce();
    }
    get state() { return this._state; }
    remember() { this._state = { speed: this.m.speed, dir: this.m.dir, playing: this.m.playing }; }
    start() { if (this.raf) return; this.last = performance.now(); const loop = (t) => { this.raf = requestAnimationFrame(loop); const dt = (t - this.last) / 1000; this.last = t; if (!this.visible) return; try { this.m.stepTo(dt); this.R.frame(this.m); } catch (e) { console.error(e); this.stop(); } if (this.onframe) this.onframe(this.m); }; this.raf = requestAnimationFrame(loop); }
    stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
    renderOnce() { this.R.frame(this.m); }
    destroy() { this.stop(); this.unbind && this.unbind(); }
    bind() {
      const cv = this.cv; let mj = null, scrub = null;
      const pt = e => { const r = cv.getBoundingClientRect(); return this.R.toWorld(e.clientX - r.left, e.clientY - r.top); };
      const down = e => {
        if (e.button > 0) return; cv.setPointerCapture(e.pointerId);
        const p = pt(e), m = this.m, part = m.pick(p.x, p.y);
        m.dragging = true; if (m.driveJoint) m.driveJoint.enableMotor(false);
        if (part) { mj = m.world.createJoint(new pl.MouseJoint({ maxForce: 4000 * Math.max(1, part.body.getMass()), frequencyHz: 8, dampingRatio: 0.9 }, m.ground, part.body, p)); part.body.setAwake(true); }
        else scrub = { x: e.clientX, t: performance.now() };
        cv.classList.add('grabbing');
      };
      const move = e => {
        if (mj) mj.setTarget(pt(e));
        else if (scrub && !this.m.driver) { const dx = e.clientX - scrub.x; scrub.x = e.clientX; this.m.turn(dx * 0.012); }
        else if (scrub && this.m.driver) { const dx = e.clientX - scrub.x, now = performance.now(), dt = Math.max(8, now - scrub.t) / 1000; scrub.x = e.clientX; scrub.t = now; const j = this.m.driveJoint; j.enableMotor(true); j.setMotorSpeed(Math.max(-12, Math.min(12, dx / dt * 0.02))); }
      };
      const up = () => {
        const m = this.m; if (mj) { m.world.destroyJoint(mj); mj = null; } scrub = null; m.dragging = false; if (m.driveJoint) m.driveJoint.enableMotor(true); cv.classList.remove('grabbing');
      };
      cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      this.unbind = () => { cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); };
    }
  }

  // a parametric scene declares build.params = [{ key, label, min, max, step, value, unit }]; its values, overridden by any given
  function paramsOf(build, given) {
    const o = {}; for (const d of (build && build.params) || []) { const v = given && given[d.key]; o[d.key] = typeof v === 'number' && isFinite(v) ? v : d.value; }
    return o;
  }

  window.MechKit = { Mech, Renderer, Player, paramsOf, gearOutline, circlePts, rot, TAU, PI, mod, V };
})();
