// Jefes Zombot: un mecha distinto por mundo (opts.mundo 1..9), pilotado por un zombi en una cúpula de vidrio.
// Base común en _zombot_kit.js; cada jefe en _zb_a.js (1–3), _zb_b.js (4–6) y _zb_c.js (7–9). Mira hacia +X.
import { acorazado, demoledor, sepulturero } from './_zb_a.js';
import { escorpion, omega, kraken } from './_zb_b.js';
import { glaciar, dragon, rockstar } from './_zb_c.js';

const JEFES = { 1: acorazado, 2: demoledor, 3: sepulturero, 4: escorpion, 5: omega, 6: kraken, 7: glaciar, 8: dragon, 9: rockstar };

export function build(opts = {}) {
  return (JEFES[opts.mundo] || acorazado)();
}
