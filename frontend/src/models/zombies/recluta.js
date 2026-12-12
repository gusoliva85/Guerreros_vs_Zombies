// Zombi Recluta: soldado enemigo básico zombificado. Uniforme raído con parches, placa colgando,
// bota desatada arrastrando, ojos desparejos, dientes torcidos, joroba y brazos al frente.
import { createZombie } from './_base.js';

export function build(opts = {}) {
  const z = createZombie({
    seed: 1, hair: true, bandaid: true, hunch: 1.1, gait: 'drag', walkPeriod: 1.3,
    armPose: [1.75, 1.5], ...opts,
  });
  return z.finish();
}
