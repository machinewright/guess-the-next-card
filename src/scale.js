// What is left after k riffles: the cards the guesser names (of 52) and the exact distance from a random deck.
import { GUESS_TABLE, CHANCE } from './data.js';
export function mount(el) {
  const rows = [...Array(10)].map((_, j) => { const k = j + 1, d = GUESS_TABLE[k];
    return `<tr><th scope="row">${k}</th><td class="rib"><span class="lit" style="--v:${d.mean}"></span></td><td class="v">${d.mean.toFixed(1)}</td><td class="bd">${d.bd.toFixed(2)}</td><td class="dist"><span class="well"><i style="height:${100 * d.tv}%"></i></span>${d.tv.toFixed(2)}</td></tr>`; }).join('');
  el.innerHTML = `<table class="scale" style="--luck:${CHANCE}"><thead><tr><th scope="col">Riffles</th><th scope="col" colspan="2">Cards the guesser names, of 52</th><th scope="col" class="bd">In 1992</th><th scope="col">Distance from random</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="note">The notch across the ribbons is pure luck: 4.5 cards. “In 1992” is Bayer and Diaconis's experiment, with McGrath's rule. Our averages are over 4,000 decks each; distances are exact, rounded.</p>`;
}
