// Draggable, falling pictures. Used by the tray scale and the footer.
const { Engine, Bodies, Body, Composite, Constraint, Sleeping } = window.Matter;
export class Toys {
  constructor(box) {
    this.box = box; this.items = []; this.walls = []; this.eng = Engine.create({ enableSleeping: true }); this.eng.gravity.y = 1.25;
    this.on = false; this.last = 0; this.acc = 0;
    new IntersectionObserver(e => { this.seen = e.at(-1).isIntersecting; this.wake(); }).observe(box);
    box.addEventListener("pointerdown", e => this.grab(e));
  }
  wall(...bodies) { this.walls.push(...bodies); Composite.add(this.eng.world, bodies); }
  static rect(x, y, w, h, angle = 0) { return Bodies.rectangle(x, y, w, h, { isStatic: true, angle, friction: .9 }); }
  add(src, x, y, w, h, o = {}) {
    const el = new Image(); el.src = src; el.alt = ""; el.draggable = false; el.className = "toy"; el.style.width = w + "px"; el.style.height = h + "px"; el.style.objectFit = "contain";
    const b = Bodies.rectangle(x, y, w * (o.fw ?? .84), h * (o.fh ?? .9), { chamfer: { radius: Math.min(w, h) * .2 }, friction: .8, frictionStatic: 1.2, restitution: .12, density: .002, angle: o.angle || 0 });
    this.box.append(el); Composite.add(this.eng.world, b);
    const it = { el, b, w, h, home: { x, y }, ...o }; this.items.push(it); this.paint(it); this.wake(); return it;
  }
  clear() { this.items.forEach(i => i.el.remove()); this.items = []; Composite.clear(this.eng.world, false); this.walls = []; }
  empty() { this.items.forEach(i => { i.el.remove(); Composite.remove(this.eng.world, i.b); }); this.items = []; }
  paint(i) { i.el.style.transform = `translate(${i.b.position.x - i.w / 2}px,${i.b.position.y - i.h / 2}px) rotate(${i.b.angle}rad)`; }
  wake() { if (this.seen !== false && !this.on) { this.on = true; this.last = performance.now(); requestAnimationFrame(t => this.tick(t)); } }
  tick(t) {
    if (this.seen === false) { this.on = false; return; }
    this.acc = Math.min(this.acc + t - this.last, 60); this.last = t;
    while (this.acc >= 16.666) { Engine.update(this.eng, 16.666); this.acc -= 16.666; }
    const H = this.box.clientHeight, W = this.box.clientWidth; let busy = Boolean(this.hold);
    for (const i of this.items) {
      const p = i.b.position;
      if (p.y > H + 160 || p.x < -260 || p.x > W + 260) { Body.setPosition(i.b, { x: i.home.x, y: -80 }); Body.setVelocity(i.b, { x: 0, y: 0 }); Body.setAngle(i.b, 0); }
      if (!i.b.isSleeping) { busy = true; this.paint(i); }
    }
    if (busy) requestAnimationFrame(n => this.tick(n)); else this.on = false;
  }
  grab(e) {
    const it = this.items.find(i => i.el === e.target); if (!it) return;
    e.preventDefault(); it.el.setPointerCapture(e.pointerId);
    const at = v => { const r = this.box.getBoundingClientRect(); return { x: v.clientX - r.left, y: v.clientY - r.top }; };
    const p = at(e); this.items.forEach(i => Sleeping.set(i.b, false));
    this.hold = Constraint.create({ pointA: p, bodyB: it.b, pointB: { x: p.x - it.b.position.x, y: p.y - it.b.position.y }, stiffness: .16, damping: .1, length: 0 });
    Composite.add(this.eng.world, this.hold); this.wake();
    const mv = v => { if (this.hold) this.hold.pointA = at(v); Sleeping.set(it.b, false); };
    const up = () => { if (this.hold) Composite.remove(this.eng.world, this.hold); this.hold = null; it.el.removeEventListener("pointermove", mv); };
    it.el.addEventListener("pointermove", mv); it.el.addEventListener("pointerup", up, { once: true }); it.el.addEventListener("pointercancel", up, { once: true });
  }
}
