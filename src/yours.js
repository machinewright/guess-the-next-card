// Your own deck: sort a real deck into the page's order, riffle it, then lay the cards out here from the top down.
import { riffle, fresh, riffleFit, cardName, cardLong, isRed } from './cards.js';
import { sheet } from './sheet.js';
import { Table } from './table.js';

export function mount(el) {
  const n = 52; let entered = [], table = null;
  el.innerHTML = `<p class="call" aria-live="polite"></p><p class="log"></p><div data-sheet></div>
    <div class="tools"><button type="button" data-a="undo">Undo</button><button type="button" data-a="clear">Clear</button><button type="button" data-a="demo">No deck? Try one riffled 3 times</button></div>
    <div class="cloth" role="img" hidden></div><div class="readout" aria-live="polite"></div>`;
  const $ = s => el.querySelector(s), btn = sheet($('[data-sheet]'), 'Tap the cards in the order they come off the top of your deck'), cloth = $('.cloth'), out = $('.readout');
  const fmtPow = x => { const e = x / Math.LN10; return e >= 3 ? `about 10<sup>${Math.floor(e)}</sup>` : `about ${Math.exp(x) >= 10 ? Math.round(Math.exp(x)) : Math.exp(x).toFixed(1)}`; };
  function render() {
    const done = entered.length === n, set = new Set(entered);
    btn.forEach((b, c) => { b.disabled = set.has(c) || done; b.classList.toggle('up', set.has(c)); b.classList.toggle('now', c === entered.at(-1)); });
    $('[data-a=undo]').disabled = !entered.length;
    $('.log').innerHTML = entered.length ? `Your deck from the top (${entered.length} of 52): ` + entered.map(c => `<span class="${isRed(c) ? 'r' : ''}">${cardName(c)}</span>`).join(' ') : '';
    const lastName = entered.length ? `${cardLong(entered.at(-1))} is card ${entered.length}. ` : '';
    $('.call').innerHTML = done ? `${lastName}All 52 cards in.` : entered.length ? `${lastName}Next: card ${entered.length + 1} from the top.` : 'Tap the top card of your deck first, then the next one down, and so on.';
    cloth.hidden = !done;
    if (!done) { out.innerHTML = ''; return; }
    const { r, rows, pAtMost, pAtLeast } = riffleFit(entered);
    table ||= new Table(cloth); table.measure(); table.show(entered, { view: 'runs' });
    cloth.setAttribute('aria-label', `Your deck spread into its ${r} rising sequence${r === 1 ? '' : 's'}, one row each.`);
    const fewest = Math.ceil(Math.log2(r)), shown = rows.filter(x => x.k >= Math.max(1, fewest) && x.k <= Math.max(fewest + 3, 7));
    let html = `<p>Your deck has <b>${r}</b> rising sequence${r === 1 ? '' : 's'}. A perfectly shuffled deck has 26.5 on average. ` +
      (r === 1 ? 'It is still in order.' : `The fewest riffles that can make ${r} is <b>${fewest}</b> (one riffle at most doubles them)` +
        (r > 2 && Math.ceil(Math.log2(r - 1)) < fewest ? `, or possibly ${Math.ceil(Math.log2(r - 1))} if you also cut the deck.` : '.')) +
      ` Cutting the deck between riffles barely matters: in simulations it never added more than one in total.</p>`;
    if (r > 1) {
      html += `<p>How much more likely a deck exactly like yours is after <i>k</i> riffles than from a perfect shuffle:</p><table class="data"><tbody>` +
        shown.map(x => `<tr><td>${x.k} riffle${x.k === 1 ? '' : 's'}</td><td>${x.logRatio >= 0 ? fmtPow(x.logRatio) + ' times' : `${fmtPow(-x.logRatio)} times <i>less</i> likely`}</td></tr>`).join('') + `</tbody></table>`;
      const best = rows.find(x => x.logRatio > -Infinity);
      const top = best ? best.logRatio : -Infinity;
      const pct = p => p < 0.001 ? 'under 0.1%' : `${(100 * p).toFixed(p < 0.1 ? 1 : 0)}%`;
      html += top > Math.log(1000) ? `<p>Your deck still clearly remembers its order: a perfect shuffle would almost never leave it like this.</p>`
        : top > Math.log(10) || pAtMost < 0.01 ? `<p>Some order is left: a perfect shuffle leaves ${r} or fewer rising sequences in ${pct(pAtMost)} of deals.</p>`
        : pAtLeast < 0.01 ? `<p>That is too many: a perfect shuffle leaves ${r} or more in ${pct(pAtLeast)} of deals. Something put runs of cards in reverse order; dealing cards into a pile reverses them, for example.</p>`
        : `<p>By this test your deck looks well shuffled: a perfect shuffle gives ${r} or fewer rising sequences in ${pct(pAtMost)} of deals.</p>`;
    }
    out.innerHTML = html;
  }
  // the verdict is below the cards: bring it into view once the deck is complete
  const show = () => { if (entered.length === n) cloth.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  $('[data-sheet]').addEventListener('click', e => { const b = e.target.closest('button.place'); if (b && !b.disabled && entered.length < n) { const had = b === document.activeElement; entered.push(+b.dataset.c); render(); show();
    if (had) (btn.slice(+b.dataset.c).find(x => !x.disabled) || btn.find(x => !x.disabled) || $('[data-a=clear]')).focus({ preventScroll: true }); } });
  el.addEventListener('click', e => {
    const a = e.target.closest('button')?.dataset.a; if (!a || !['undo', 'clear', 'demo'].includes(a)) return;
    if (a === 'undo') entered.pop();
    if (a === 'clear') entered = [];
    if (a === 'demo') { let d = fresh(n); for (let i = 0; i < 3; i++) d = riffle(d); entered = d; }
    render(); if (a === 'demo') show();
  });
  render();
}
