// A deck to riffle, spread into its runs: x = place in the deck, one row per run still in its old order.
import { fresh, riffleDetail, risingSequences, cardLong } from './cards.js';
import { Table } from './table.js';
export function mount(el) {
  el.innerHTML = `<div class="cloth" role="img"></div><p class="readout" aria-live="polite"></p>
    <div class="tools"><button type="button" data-a="riffle" class="primary">Riffle</button><button type="button" data-a="reset">New deck</button></div>`;
  const cloth = el.querySelector('.cloth'), out = el.querySelector('.readout'), t = new Table(cloth); let deck = fresh(52), k = 0;
  function render(from) {
    const { count } = risingSequences(deck);
    t.show(deck, { view: 'runs', from });
    cloth.setAttribute('aria-label', `The deck after ${k} riffle${k === 1 ? '' : 's'}, spread into ${count} run${count === 1 ? '' : 's'}. Top card: ${cardLong(deck[0])}.`);
    out.innerHTML = k ? `After <b>${k}</b> riffle${k === 1 ? '' : 's'}: <b>${count}</b> run${count === 1 ? '' : 's'}. ${2 ** k < 52 ? `At most ${2 ** k} are possible.` : 'From six riffles on, any number up to 52 is possible.'}`
      : 'A new deck: one run of 52 cards, top card on the left.';
  }
  el.addEventListener('click', e => {
    const a = e.target.closest('button')?.dataset.a; if (!a) return;
    if (a === 'riffle') { const d = riffleDetail(deck), from = { deck, cut: d.cut }; deck = d.deck; k++; render(from); } else { deck = fresh(52); k = 0; render(); }
  });
  render();
}
