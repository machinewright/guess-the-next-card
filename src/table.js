// The deck as it lies on the cloth: 52 card elements, moved by transforms. Layouts are pure functions of the size and the
// deck, so a test can read where a card was put. The caller owns all state; this file only draws it.
import { cardName, cardLong, isRed, risingSequences } from './cards.js';

export function face(c) {
  const e = document.createElement('div'); e.className = 'pc' + (isRed(c) ? ' red' : ''); e.dataset.c = c;
  const nm = cardName(c); e.innerHTML = `<b>${nm.slice(0, -1)}<br>${nm.slice(-1)}</b><i>${nm.slice(-1)}</i>`;
  return e;
}

// Runs of the deck with one card left out (skip = -1: none). lane[c] is the run's number; skip itself gets no lane.
export function lanesWithout(deck, skip) {
  const rest = deck.filter(c => c !== skip), rank = c => (skip >= 0 && c > skip ? c - 1 : c);
  const { seq, count } = risingSequences(rest.map(rank)), lane = new Map();
  for (const c of rest) lane.set(c, seq[rank(c)]);
  return { lane, count };
}

export class Table {
  constructor(el, n = 52) {
    this.el = el; this.n = n; this.els = []; this.timer = 0;
    for (let c = 0; c < n; c++) { const e = face(c); el.append(e); this.els.push(e); }
    this.threads = []; this.calm = matchMedia('(prefers-reduced-motion: reduce)');
    this.last = null; this.measure();
    new ResizeObserver(() => { const w = this.W, h = this.H; this.measure(); if ((w !== this.W || h !== this.H) && this.last) this.show(this.last.deck, { ...this.last.opt, from: null }); }).observe(el);
  }
  measure() {
    this.W = this.el.clientWidth || 600; this.H = this.el.clientHeight || 300;
    const big = this.W >= 620;
    this.cw = big ? Math.min(104, 40 + this.W / 20) : 46; this.ch = this.cw * 1.4; this.pad = big ? 26 : 8; this.rows = big ? 1 : 2;
    this.el.style.setProperty('--cw', this.cw + 'px');
  }
  // place i of m in the ribbon
  ribbon(i, m, slot = -1) {
    const per = Math.ceil(this.n / this.rows), r = Math.min(this.rows - 1, Math.floor(i / per)), col = i - r * per;
    const step = (this.W - 2 * this.pad - this.cw) / (per - 1), u = col / (per - 1) * 2 - 1, sag = this.rows === 1 ? 30 : 0;
    let x = this.pad + col * step; const y = (this.H - this.rows * this.ch - (this.rows - 1) * 16) * 0.62 + r * (this.ch + 16) - sag / 2 + sag * u * u;
    if (slot >= 0 && Math.min(this.rows - 1, Math.floor(Math.min(slot, m - 1) / per)) === r) x += i >= slot ? 13 : -13;
    return { x, y, rot: this.rows === 1 ? u * 5 : 0, s: 1 };
  }
  // position and scale in the run picture: x = place in the deck, y = run
  laneAt(i, lane, count, m) {
    const s = Math.max(0.36, Math.min(1, (this.H - 20) / (this.ch * (0.5 * count + 0.62)))), k = Math.min(s, 0.72);
    const w = this.cw * k, h = this.ch * k, dy = count > 1 ? Math.min(h * 1.06, (this.H - h - 8) / (count - 1)) : 0;
    const top = (this.H - h - dy * (count - 1)) / 2;
    return { x: this.pad + i / (m - 1) * (this.W - 2 * this.pad - w), y: top + lane * dy, rot: 0, s: k };
  }
  put(c, p, z, delay = 0) {
    const e = this.els[c]; e.style.transitionDelay = delay ? delay + 'ms' : '';
    e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${p.rot.toFixed(2)}deg) scale(${p.s.toFixed(3)})`; e.style.zIndex = z;
  }
  // opt: view 'ribbon' | 'runs', down (backs), lift (index raised), slot (gap there), held (card in hand), skip (card shown on
  // its own in the runs view), from {deck, cut}: first show that deck cut in two, then let the cards fall.
  show(deck, opt = {}) {
    clearTimeout(this.timer); const first = opt.from && !this.calm.matches; this.last = { deck, opt };
    if (first) {
      const { deck: old, cut } = opt.from;
      old.forEach((c, i) => { const p = this.ribbon(i, old.length), left = i < cut; p.y += this.rows === 1 ? (left ? -46 : 46) : left ? -20 : 20; p.x += this.rows === 1 ? (left ? -14 : 14) : 0; this.put(c, p, i); });
      this.el.classList.toggle('down', !!opt.down);
      this.thread(); this.timer = setTimeout(() => this.draw(deck, opt, 14), 420);
    } else this.draw(deck, opt, 0);
  }
  draw(deck, opt, stagger) {
    const E = this.el, held = opt.held ?? -1; E.classList.toggle('down', !!opt.down);
    E.classList.toggle('runs', opt.view === 'runs');
    const m = deck.length, skip = opt.skip ?? -1;
    if (opt.view === 'runs') {
      const { lane, count } = lanesWithout(deck, skip), all = count + (skip >= 0 ? 1.35 : 0);
      deck.forEach((c, i) => {
        const p = c === skip ? this.laneAt(i, 0, all, m) : this.laneAt(i, lane.get(c) + (skip >= 0 ? 1.35 : 0), all, m);
        this.put(c, p, i, (m - 1 - i) * stagger);
      });
      this.thread(deck, lane, count, skip, all);
    } else { this.thread(); deck.forEach((c, i) => { const p = this.ribbon(i, m, opt.slot); if (i === opt.lift) p.y -= this.ch * 0.34; this.put(c, p, i, (m - 1 - i) * stagger); }); }
    if (held >= 0) this.put(held, { x: this.W / 2 - this.cw / 2, y: 8, rot: -3, s: this.rows === 1 ? 1.15 : 1 }, 99);
    this.els.forEach((e, c) => { e.classList.toggle('held', c === held); e.classList.toggle('found', c === skip); });
  }
  // a thread along each run, from its first card to its last
  thread(deck, lane, count = 0, skip, all) {
    while (this.threads.length < count) { const e = document.createElement('span'); e.className = 'thread'; this.el.prepend(e); this.threads.push(e); }
    const ends = []; if (count) deck.forEach((c, i) => { if (c !== skip) { const l = lane.get(c); ends[l] ||= [i, i]; ends[l][1] = i; } });
    this.threads.forEach((e, l) => {
      e.hidden = l >= count; if (e.hidden) return;
      const row = l + (skip >= 0 ? 1.35 : 0), p = this.laneAt(ends[l][0], row, all, deck.length), q = this.laneAt(ends[l][1], row, all, deck.length), w = this.cw * p.s;
      e.style.left = p.x + w / 2 + 'px'; e.style.width = Math.max(0, q.x - p.x) + 'px'; e.style.top = p.y + w * 0.7 - 1 + 'px';
    });
  }
  // which card (or, slots = true, which gap) is under a point of the cloth
  hit(clientX, clientY, m, slots) {
    const b = this.el.getBoundingClientRect(), x = clientX - b.left, y = clientY - b.top, per = Math.ceil(this.n / this.rows);
    const step = (this.W - 2 * this.pad - this.cw) / (per - 1), mid = this.ribbon(0, m).y + this.ch + 8;
    const r = this.rows === 2 && y > mid ? 1 : 0, len = Math.min(per, m - r * per), edge = x - this.pad;
    const col = slots ? Math.round(edge / step) : Math.floor(edge / step);
    return r * per + Math.max(0, Math.min(slots ? len : len - 1, col));
  }
}
export { cardLong };
