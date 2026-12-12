// Registro de escenarios por mundo (la "trinchera" del Mundo 1 vive en ../campo.js).
import { buildCiudad } from './ciudad.js';
import { buildNoche } from './noche.js';
import { buildDesierto } from './desierto.js';
import { buildFuturo } from './futuro.js';
import { buildPuerto } from './puerto.js';
import { buildArtico } from './artico.js';
import { buildCastillo } from './castillo.js';
import { buildRock } from './rock.js';

export const TEMAS = {
  ciudad: buildCiudad, noche: buildNoche, desierto: buildDesierto, futuro: buildFuturo,
  puerto: buildPuerto, artico: buildArtico, castillo: buildCastillo, rock: buildRock,
};
