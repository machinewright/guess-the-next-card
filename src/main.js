import * as trick from './trick.js';
import * as runs from './runs.js';
import * as guess from './guess.js';
import * as scale from './scale.js';
import * as yours from './yours.js';
const on = (id, f) => { const el = document.getElementById(id); if (el) f(el); };
on('trick', trick.mount); on('rates', trick.mountRates); on('runs', runs.mount); on('guess', guess.mount); on('scale', scale.mount); on('yours', yours.mount);
