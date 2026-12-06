// A new contract: the sector, the tug at Tallow Station, an empty log and fifty days on the clock.
import { START_CREDITS, WORLD } from './config.js';
import { createFog, revealAround } from './fog.js';
import { makeRng } from './rng.js';
import { generateSector } from './sector.js';
import { createShip, sensorRange } from './ship.js';

export function createGame(seed = WORLD.seed) {
  const sector = generateSector(seed);
  const home = sector.stations[0];
  const ship = createShip(home.x, home.y + home.radius + 30);
  const game = {
    seed, sector, ship,
    mode: 'title',
    paused: false,
    day: 0,
    held: 0,
    credits: START_CREDITS,
    banked: 0,
    upgrades: { tank: 0, scanner: 0, engine: 0, sensor: 0 },
    log: [],
    scan: null,
    bearings: [],
    fog: createFog(),
    targetId: null,
    waypoint: null,
    banner: null,
    flash: null,
    particles: [],
    waves: [],
    fx: makeRng(seed ^ 0x51f0),
    dockedAt: null,
    receipt: null,
    shopNote: '',
    outcome: null,
    endTimer: 0,
    adriftTime: 0,
    harvestingId: null,
    hazard: null,
    stats: { scanned: 0, distance: 0 },
    time: 0,
    camera: { x: ship.x, y: ship.y, zoom: 1 },
  };
  revealAround(game.fog, ship.x, ship.y, sensorRange(game.upgrades));
  return game;
}
