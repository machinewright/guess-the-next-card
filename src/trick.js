// The trick that opens the page. Take a card out of a new deck, put it back elsewhere, riffle; the page names it.
// The finder (movedOdds) gets the riffled deck and the number of riffles, nothing else.
import { fresh, riffle, riffleDetail, movedOdds, risingSequences, cardLong, cardName, rng } from './cards.js';
import { Table, lanesWithout } from './table.js';

const WORDS = ['no', 'one', 'two', 'three', 'four'], RATE = [0, 94, 86, 62, 12];
const cap = s => s[0].toUpperCase() + s.slice(1), rifs = k => `${WORDS[k]} riffle${k === 1 ? '' : 's'}`;
export function mount(el) {
  const $ = s => el.querySelector(s), say = $('.say'), sub = $('.sub'), cloth = $('.cloth'), tools = $('.tools'), how = $('.how');
  const t = new Table(cloth); let deck, phase, hover, held, moved, origin, k, guess, pressed = false;
  const btn = (a, label, cls = '') => `<button type="button" data-a="${a}" class="${cls}">${label}</button>`;
  function reset() { deck = fresh(52); phase = 'pick'; hover = -1; held = moved = origin = -1; k = 0; guess = null; render(); }
  function speak(a, b) { if (say.textContent !== a) say.textContent = a; sub.textContent = b; }
  function render(from) {
    el.dataset.phase = phase; how.textContent = ''; cloth.style.setProperty('--on', phase === 'pick' || phase === 'place' ? 'ew-resize' : 'default');
    if (phase === 'pick') {
      speak('Take a card.', hover >= 0 ? cap(cardLong(deck[hover])) + '?' : 'A new deck, in order: spades, hearts, clubs, diamonds. Slide along it and let go on any card.');
      t.show(deck, { view: 'ribbon', lift: hover });
    } else if (phase === 'place') {
      const a = deck[hover - 1], b = deck[hover], N = cardLong(held);
      speak('Put it back somewhere else.', hover < 0 ? `You have the ${N}. Slide to a gap and let go.` : hover === origin ? 'That is where it came from. Try another gap.'
        : a === undefined ? 'On top of the deck?' : b === undefined ? 'At the bottom of the deck?' : `Between the ${cardName(a)} and the ${cardName(b)}?`);
      t.show(deck, { view: 'ribbon', slot: hover, held });
    } else if (phase === 'riffle') {
      speak(k === 0 ? 'Now riffle.' : k < 4 ? `${cap(rifs(k))}. Again?` : 'Four riffles. Enough.',
        k === 0 ? 'Once, or twice, or three times. The cards are face down, and I get only the deck as you leave it and the number of riffles.'
          : k < 4 ? `After ${rifs(k)} I find the card about ${RATE[k]} times in 100.` : 'After four I find it only about one time in eight.');
      t.show(deck, { view: 'ribbon', down: true, from });
    } else {
      const g = guess.card, { count } = lanesWithout(deck, g), whole = risingSequences(deck).count;
      const right = g === moved, sure = guess.p > 0.995 ? 'more than 99%' : `${Math.round(100 * guess.p)}%`;
      const lost = guess.p < 0.1, name = cardLong(g);
      speak(right ? `You moved the ${name}.` : lost ? 'You mixed it too well.' : `Was it the ${name}?`,
        `${lost && !right ? `My best guess was the ${name}, and I was only ${sure} sure.` : `I was ${sure} sure.`} ${right ? 'That was it.' : `It was the ${cardLong(moved)}. After ${rifs(k)} I am wrong about ${k === 4 ? 'seven times in eight' : `${100 - RATE[k]} times in 100`}.`}`);
      how.innerHTML = `Each row is a run: cards still in their old order, left to right. Leave out the ${cardName(g)} and the deck is <b>${count}</b> run${count === 1 ? '' : 's'}; with it, <b>${whole}</b>. ` +
        `${cap(rifs(k))} can make at most ${2 ** k}. Added up over every place it could have gone back to, moving this card explains the deck best.`;
      t.show(deck, { view: 'runs', skip: g });
    }
    cloth.tabIndex = phase === 'pick' || phase === 'place' ? 0 : -1;
    if (cloth.tabIndex === 0) {
      const max = 51, v = Math.max(0, hover); cloth.setAttribute('role', 'slider'); cloth.setAttribute('aria-valuemin', 0); cloth.setAttribute('aria-valuemax', max);
      cloth.setAttribute('aria-valuenow', v); cloth.setAttribute('aria-valuetext', hover < 0 ? 'nothing chosen yet' : sub.textContent);
      cloth.setAttribute('aria-label', phase === 'pick' ? 'The deck. Arrow keys choose a card, Enter takes it.' : 'The deck. Arrow keys choose a gap, Enter puts the card there.');
    } else { for (const a of [...cloth.attributes]) if (/^aria-value/.test(a.name)) cloth.removeAttribute(a.name); cloth.setAttribute('role', 'img');
      cloth.setAttribute('aria-label', phase === 'done' ? `The deck face up, spread into its runs. ${how.textContent}` : `The deck face down after ${rifs(k)}.`); }
    const html = phase === 'riffle' ? btn('riffle', k ? 'Riffle again' : 'Riffle', k === 0 ? 'primary' : '') + (k ? btn('find', 'Find my card', 'primary') : '') + btn('reset', 'Start over')
      : phase === 'done' ? btn('reset', 'Do it again', 'primary') : phase === 'place' ? btn('reset', 'Start over') : btn('any', 'Pick for me');
    const focus = tools.contains(document.activeElement) ? document.activeElement.dataset.a : cloth === document.activeElement && cloth.tabIndex < 0 ? 'riffle' : '';
    if (tools.innerHTML !== html) tools.innerHTML = html;
    const r = $('[data-a=riffle]'); if (r) r.disabled = k >= 4;
    if (focus) (tools.querySelector(`[data-a=${focus}]:enabled`) || tools.querySelector('.primary') || tools.querySelector('button'))?.focus({ preventScroll: true });
  }
  function take(i) { held = deck[i]; origin = i; deck = deck.filter(c => c !== held); phase = 'place'; hover = -1; render(); }
  function drop(i) { if (i === origin) { hover = i; render(); return; } deck.splice(i, 0, held); moved = held; held = -1; phase = 'riffle'; hover = -1; render(); }
  function doRiffle() { if (k >= 4) return; const d = riffleDetail(deck), from = { deck, cut: d.cut }; deck = d.deck; k++; render(from); }
  function find() { const o = movedOdds(deck, k); let b = 0; o.forEach((v, i) => { if (v > o[b]) b = i; }); guess = { card: b, p: o[b] }; phase = 'done'; render(); }
  const at = e => t.hit(e.clientX, e.clientY, deck.length, phase === 'place');
  const over = e => { if (phase === 'pick' || phase === 'place') { const h = at(e); if (h !== hover) { hover = h; render(); } } };
  cloth.addEventListener('pointermove', over);
  cloth.addEventListener('pointerdown', e => { if (e.button) return; pressed = true; over(e); });
  addEventListener('pointerup', () => { if (pressed) setTimeout(() => { pressed = false; }); });
  cloth.addEventListener('pointerup', e => { if (!pressed) return; pressed = false; if (phase === 'pick') take(at(e)); else if (phase === 'place') drop(at(e)); else if (phase === 'riffle') doRiffle(); });
  cloth.addEventListener('pointercancel', () => { pressed = false; hover = -1; render(); });
  cloth.addEventListener('pointerleave', () => { if (hover >= 0 && document.activeElement !== cloth) { hover = -1; render(); } });
  cloth.addEventListener('keydown', e => {
    if (phase !== 'pick' && phase !== 'place') return;
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 13, PageDown: -13 }[e.key];
    if (d) hover = Math.max(0, Math.min(51, hover < 0 ? 0 : hover + d)); else if (e.key === 'Home') hover = 0; else if (e.key === 'End') hover = 51;
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (hover >= 0) phase === 'pick' ? take(hover) : drop(hover); return; } else return;
    e.preventDefault(); render();
  });
  tools.addEventListener('click', e => {
    const a = e.target.closest('button')?.dataset.a;
    if (a === 'riffle') doRiffle(); if (a === 'find') find(); if (a === 'reset') reset();
    if (a === 'any') take(Math.floor(Math.random() * 52));
  });
  reset();
}

// "How often does it work?": random moves, played out in front of the reader.
export function mountRates(el) {
  el.innerHTML = `<button type="button" class="primary">Let it try 200 random moves after each number of riffles</button><p class="readout" aria-live="polite"></p>`;
  const b = el.querySelector('button'), out = el.querySelector('.readout');
  b.addEventListener('click', () => {
    b.disabled = true; const r = rng(Date.now() & 0xffffffff), hits = []; let k = 1;
    const step = () => {
      let hit = 0;
      for (let q = 0; q < 200; q++) {
        const d = fresh(52), from = Math.floor(r() * 52), [m] = d.splice(from, 1); let to; do { to = Math.floor(r() * 52); } while (to === from); d.splice(to, 0, m);
        let x = d; for (let j = 0; j < k; j++) x = riffle(x, r);
        const o = movedOdds(x, k); if (o.indexOf(Math.max(...o)) === m) hit++;
      }
      hits.push(`${WORDS[k]}: <b>${hit}</b> of 200`); out.innerHTML = 'Found after ' + hits.join(', ') + (k < 4 ? ' …' : '.');
      if (++k <= 4) setTimeout(step, 20); else b.disabled = false;
    };
    step();
  });
}
