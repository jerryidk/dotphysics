/** A coloured surface that runs one simulation and shows its numbers. */
export class Stage {
  constructor(host, { readouts = true, interactive = true } = {}) {
    this.host = host; this.ticks = []; host.classList.add('stage');
    host.innerHTML = `<canvas role="img"></canvas>${readouts ? '<dl class="readout"></dl>' : ''}`;
    this.canvas = host.firstChild; this.ctx = this.canvas.getContext('2d'); this.out = host.querySelector('.readout');
    this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(host);
    this.loop = t => {
      if (!host.isConnected) return this.stop();
      const dt = Math.min(.05, (t - (this.last ?? t)) / 1000); this.last = t;
      if (this.sim && this.w) { this.sim.step(dt); this.paint(); if (this.ticks.length) { const m = this.sim.metrics(); for (const f of this.ticks) f(m, dt); } }
      this.raf = requestAnimationFrame(this.loop);
    };
    this.raf = requestAnimationFrame(this.loop);
    if (interactive) {
      const at = (e, start) => { const b = host.getBoundingClientRect(); this.sim?.drag?.(e.clientX - b.left, e.clientY - b.top, b.width, b.height, start); };
      this.canvas.addEventListener('pointerdown', e => { if (!this.canDrag()) return; this.canvas.setPointerCapture(e.pointerId); this.dragging = true; at(e, true); });
      this.canvas.addEventListener('pointermove', e => this.dragging && at(e, false));
      for (const n of ['pointerup', 'pointercancel']) this.canvas.addEventListener(n, () => { this.dragging = false; });
    }
  }
  canDrag() { return !!this.sim?.drag && !!this.sim.enabled?.some(k => this.sim.constructor.controls[k].type === 'range'); }
  /** Which controls the learner may use right now. */
  enable(keys) { if (this.sim) this.sim.enabled = keys; this.canvas.classList.toggle('drag', this.canDrag()); }
  load(Sim, params, color, show, fresh = false) {
    if (fresh || !(this.sim instanceof Sim)) this.sim = new Sim(params); else if (params) this.sim.set(params);
    this.sim.show = show;
    this.host.style.background = color;
  }
  fit() {
    const { clientWidth: w, clientHeight: h } = this.host, r = Math.min(2, devicePixelRatio || 1);
    this.w = w; this.h = h; this.canvas.width = w * r; this.canvas.height = h * r; this.ctx.setTransform(r, 0, 0, r, 0, 0);
    if (this.sim && w) this.paint();
  }
  paint() {
    this.ctx.clearRect(0, 0, this.w, this.h); this.sim.draw(this.ctx, this.w, this.h);
    if (!this.out) return;
    const rows = this.sim.readout(), key = rows.join('|');
    if (key === this.key) return;
    if (this.labels !== rows.map(r => r[0]).join()) { this.labels = rows.map(r => r[0]).join(); this.out.innerHTML = rows.map(() => '<div><dt></dt><dd></dd></div>').join(''); }
    rows.forEach(([k, v], i) => { const d = this.out.children[i]; d.firstChild.textContent = k; d.lastChild.textContent = v; });
    this.canvas.setAttribute('aria-label', 'Simulation. ' + rows.map(r => r.join(': ')).join(', ')); this.key = key;
  }
  stop() { cancelAnimationFrame(this.raf); this.ro.disconnect(); }
}

/** Builds the sliders and buttons for a sim, and keeps them in step with dragging. */
export function controls(host, stage, keys, onUse) {
  const defs = stage.sim.constructor.controls;
  host.innerHTML = keys.map(k => {
    const d = defs[k];
    if (d.type === 'range') return `<label class="range"><span>${d.label}</span><output></output><input type="range" id="c-${k}" data-k="${k}" min="${d.min}" max="${d.max}" step="${d.step}"></label>`;
    if (d.type === 'toggle') return `<label class="toggle"><input type="checkbox" role="switch" id="c-${k}" data-k="${k}"><span>${d.label}</span></label>`;
    return `<button type="button" class="btn soft" data-k="${k}">${d.label}</button>`;
  }).join('');
  const inputs = [...host.querySelectorAll('input')];
  const sync = () => inputs.forEach(i => {
    const k = i.dataset.k, v = stage.sim.p[k];
    if (i.type === 'checkbox') { i.checked = v; return; }
    if (i._v === v) return;
    i._v = v; i.value = v; i.style.setProperty('--at', `${(v - i.min) / (i.max - i.min) * 100}%`);
    const t = defs[k].fmt(v); i.previousElementSibling.textContent = t; i.setAttribute('aria-valuetext', t);
  });
  host.oninput = e => { const i = e.target; stage.sim.set({ [i.dataset.k]: i.type === 'checkbox' ? i.checked : +i.value }); sync(); onUse?.(); };
  host.onclick = e => { const b = e.target.closest('button[data-k]'); if (b) { stage.sim.act(b.dataset.k); onUse?.(); } };
  stage.enable(keys); sync();
  return sync;
}
