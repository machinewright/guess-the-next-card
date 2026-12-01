// Fifty-two places on the cloth, four suits by thirteen ranks. A card that has been turned lies in its place, so a run shows
// as a row of cards growing to the right, and the place after it is the natural guess.
import { cardName, cardLong, isRed } from './cards.js';
export function sheet(box, label) {
  box.className = 'sheet'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', label); const btn = [];
  for (let c = 0; c < 52; c++) {
    const b = document.createElement('button'), nm = cardName(c); b.type = 'button'; b.className = 'place' + (isRed(c) ? ' red' : ''); b.dataset.c = c;
    b.innerHTML = `<i class="heat"></i><span>${nm.slice(0, -1)}<br>${nm.slice(-1)}</span>`; b.setAttribute('aria-label', cardLong(c)); box.append(b); btn.push(b);
  }
  return btn;
}
