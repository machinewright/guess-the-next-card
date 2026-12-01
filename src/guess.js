// Guess the next card, against a guesser that knows the exact odds given the cards turned so far.
import { fresh, riffle, nextProbs, cardName, cardLong, isRed } from './cards.js';
import { GUESS_TABLE } from './data.js';
import { sheet } from './sheet.js';
const W = ['', 'once', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times', 'eight times'];
export function mount(el) {
  const n = 52; let k = 3, deck, i, you, bot, luck, probs, odds = false, last = null, hits, played;
  el.innerHTML = `
    <fieldset class="chips"><legend>Riffles before the deal</legend>${W.slice(1).map((w, j) => `<label><input type="radio" name="gk" value="${j + 1}"${j === 2 ? ' checked' : ''}><span>${j + 1}</span></label>`).join('')}</fieldset>
    <div class="deal"><div class="stock" aria-hidden="true"><div class="pc"></div></div>
      <div class="talk"><p class="call" aria-live="polite"></p><p class="log"></p></div>
      <dl class="score"><div><dt>You</dt><dd data-s="you">0</dd></div><div><dt>Guesser</dt><dd data-s="bot">0</dd></div><div><dt>Pure luck so far</dt><dd data-s="luck">0.0</dd></div></dl></div>
    <div data-sheet></div>
    <p class="readout" aria-live="polite"></p>
    <div class="tools"><button type="button" data-a="odds" aria-pressed="false">Show the guesser's odds</button><button type="button" data-a="auto">Turn the rest over</button><button type="button" data-a="new">New deck</button></div>`;
  const $ = s => el.querySelector(s), btn = sheet($('[data-sheet]'), 'Name the next card'), stock = $('.stock'), call = $('.call'), log = $('.log'), out = $('.readout');
  function deal() { deck = fresh(n); for (let r = 0; r < k; r++) deck = riffle(deck); i = you = bot = luck = 0; last = null; hits = new Set(); played = true; update(); }
  const best = () => { let b = -1, p = -1; for (const [c, v] of probs) if (v > p + 1e-15) { p = v; b = c; } return { card: b, p }; };
  function step(guess) {
    const g = best(), c = deck[i]; luck += 1 / (n - i); if (guess === c) { you++; hits.add(c); } if (guess < 0) played = false; if (g.card === c) bot++;
    last = { guess, g: g.card, c }; i++; probs = i < n ? nextProbs(deck.slice(0, i), 2 ** k, n) : new Map();
  }
  function update() {
    const done = i >= n; probs = done ? new Map() : nextProbs(deck.slice(0, i), 2 ** k, n);
    let max = 0; for (const p of probs.values()) max = Math.max(max, p);
    const up = new Set(deck.slice(0, i));
    btn.forEach((b, c) => {
      b.disabled = up.has(c) || done; b.classList.toggle('up', up.has(c)); b.classList.toggle('now', !!last && c === last.c); b.classList.toggle('hit', hits.has(c));
      b.firstChild.style.opacity = odds && probs.has(c) ? (0.95 * probs.get(c) / max).toFixed(3) : 0;
      b.setAttribute('aria-label', cardLong(c) + (up.has(c) ? ', already turned' : odds && probs.has(c) ? `, guesser's odds ${(100 * probs.get(c)).toFixed(1)}%` : ''));
    });
    $('[data-a=auto]').disabled = done; stock.classList.toggle('empty', done); stock.style.setProperty('--left', n - i);
    $('[data-s=you]').textContent = you; $('[data-s=bot]').textContent = bot; $('[data-s=luck]').textContent = luck.toFixed(1);
    const ok = x => x ? 'right' : 'wrong', red = c => `<span class="${isRed(c) ? 'r' : ''}">${cardName(c)}</span>`;
    call.innerHTML = done ? 'That was the deck.' : last ? `${red(last.c)}. ${last.guess >= 0 ? `You said ${cardName(last.guess)}: <b>${ok(last.guess === last.c)}</b>. ` : ''}The guesser said ${cardName(last.g)}: ${ok(last.g === last.c)}.`
      : 'Which card is on top? Tap its place.';
    log.innerHTML = i ? `Card ${i} of 52. Latest: ` + deck.slice(Math.max(0, i - 9), i).map(red).join(' ') : 'The deck was in order, ace of spades on top, before the riffles.';
    if (done) out.innerHTML = `${played ? `You named <b>${you}</b> of 52, the guesser <b>${bot}</b>.` : `The guesser named <b>${bot}</b> of 52${you ? `; you had ${you} when you stopped` : ''}.`} ` +
      `Pure luck gets 4.5 on average; over thousands of decks riffled ${W[k]}, the guesser averages <b>${GUESS_TABLE[k].mean.toFixed(1)}</b>.`;
    else if (odds) { const g = best(), ch = 1 / (n - i);
      out.innerHTML = `The guesser says <b>${cardName(g.card)}</b>, with odds ${(100 * g.p).toFixed(1)}%. A blind guess has ${(100 * ch).toFixed(1)}%. ${g.p < 1.5 * ch ? 'The odds are nearly flat: the glow exaggerates small differences.' : 'The brighter the place, the more likely the card.'}`;
    } else out.innerHTML = '';
  }
  $('[data-sheet]').addEventListener('click', e => {
    const b = e.target.closest('button.place'); if (!b || b.disabled) return; const had = b === document.activeElement; step(+b.dataset.c); update();
    if (had && b.disabled) { const c = +b.dataset.c; (btn.slice(c).find(x => !x.disabled) || btn.find(x => !x.disabled) || $('[data-a=new]')).focus({ preventScroll: true }); }
  });
  el.addEventListener('change', e => { if (e.target.name === 'gk') { k = +e.target.value; deal(); } });
  el.addEventListener('click', e => {
    const a = e.target.closest('button')?.dataset.a; if (a === 'new') deal();
    if (a === 'odds') { odds = !odds; e.target.setAttribute('aria-pressed', String(odds)); update(); }
    if (a === 'auto') { while (i < n) step(-1); update(); $('[data-a=new]').focus({ preventScroll: true }); }
  });
  deal();
}
