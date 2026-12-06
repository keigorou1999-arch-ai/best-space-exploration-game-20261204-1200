// Names for the Halvard Reach: star systems from syllables, planets lettered by their order out
// from the star, and the hand-named landmarks of the contract.
import { pickOne } from './rng.js';

const HEADS = ['Ost', 'Vel', 'Kar', 'Mir', 'Tal', 'Esk', 'Bren', 'Ivo', 'Sal', 'Quen', 'Dor', 'Hal', 'Ruv', 'Ten', 'Ash', 'Lio', 'Wen', 'Cor'];
const TAILS = ['ery', 'ane', 'oth', 'ia', 'un', 'ix', 'ora', 'emme', 'ast', 'ul', 'ence', 'ara', 'ith', 'ow'];
const LETTERS = ['b', 'c', 'd', 'e', 'f'];

export const DERELICT_NAMES = ['Tender Osk-12', 'Ore barge Patience', 'Lamplighter 6', 'The Quiet Halyard', 'Marrowbill'];
export const RELIC_NAMES = ['Lattice Fragment I', 'Lattice Fragment II', 'Lattice Fragment III'];
export const HOME_NAME = 'Tallow Station';
export const RELAY_NAME = 'Brine Relay';
export const SHIP_NAME = 'Tern-4';

export function systemName(rng, used) {
  for (let tries = 0; tries < 200; tries += 1) {
    const name = pickOne(rng, HEADS) + pickOne(rng, TAILS);
    if (!used.has(name)) {
      used.add(name);
      return name;
    }
  }
  return `Reach ${used.size + 1}`;
}

export const planetName = (system, index) => `${system} ${LETTERS[index] ?? index + 2}`;
export const moonName = (planet) => `${planet} I`;
