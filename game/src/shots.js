// Screenshot scenes behind ?shot=flight|chart|discovery|station. Each plays a short survey story
// through the real rules (scans, traces, docking, refits, bearings) on the fixed seed, then stops
// at a moment worth showing, so the same URL always draws the same frame.
import { createGame } from './state.js';
import { findBody, findStation } from './sector.js';
import { completeScan } from './discoveries.js';
import { buyService, dock, undock } from './station.js';
import { revealAround } from './fog.js';
import { sensorRange } from './ship.js';
import { stepFlight } from './flight.js';
import { spawnBurst, stepParticles } from './particles.js';
import { addLog } from './log.js';

const STEP = 1 / 60;

/** Sweep the fog along a flown path of [x, y] points. */
function flyPath(game, points) {
  const reach = sensorRange(game.upgrades);
  for (let i = 1; i < points.length; i += 1) {
    const [x0, y0] = points[i - 1], [x1, y1] = points[i];
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 200);
    for (let s = 0; s <= steps; s += 1) {
      const x = x0 + ((x1 - x0) * s) / steps, y = y0 + ((y1 - y0) * s) / steps;
      revealAround(game.fog, x, y, reach);
      for (const body of game.sector.bodies) {
        if (!body.hidden && Math.hypot(body.x - x, body.y - y) < reach) body.known = true;
      }
    }
    game.stats.distance += Math.hypot(x1 - x0, y1 - y0);
  }
}

function scanAt(game, id, day) {
  game.day = day;
  completeScan(game, findBody(game.sector, id));
}

function dockAt(game, id, day, buys) {
  game.day = day;
  dock(game, findStation(game.sector, id));
  for (const key of buys) buyService(game, key);
  undock(game);
}

/** The first two weeks: home system, a trace to a wreck, a refit, and the first lattice bearing. */
function firstFortnight(game) {
  game.mode = 'flight';
  addLog(game, 'Contract signed', 'Fifty days to chart the Reach. Sell data at Tallow Station.', 'trade');
  flyPath(game, [[900, 3120], [1640, 3000], [1700, 3600], [1604, 4300], [1109, 3995], [900, 3120]]);
  scanAt(game, 's0p3', 1.6);
  scanAt(game, 's0p3m', 2.1);
  scanAt(game, 's1p1', 4.0);
  scanAt(game, 'wreck1', 5.3);
  dockAt(game, 'tallow', 6.9, ['3', '1']);
  flyPath(game, [[900, 3120], [2400, 3900], [3373, 4752], [2700, 3300], [2200, 2700]]);
  scanAt(game, 'relic1', 9.6);
  scanAt(game, 's0p1m', 12.2);
  scanAt(game, 's0p0', 13.4);
  game.banner = null;
}

/** Day 14: drifting past the gas giant Ruvemme c on a slow burn, its scan two-thirds done. */
function stageFlight(game) {
  firstFortnight(game);
  const ship = game.ship;
  ship.x = 2215; ship.y = 2715;
  ship.vx = -62; ship.vy = 26;
  ship.angle = Math.PI - 0.32;
  for (let i = 0; i < 70; i += 1) stepFlight(game, { turn: 0, thrust: i > 14, retro: false, boost: false, harvest: false }, STEP);
  stepParticles(game, STEP);
  ship.fuel = 87;
  ship.hull = 82;
  game.day = 14.2;
  game.targetId = 's0p1';
  const next = findBody(game.sector, 's0p2');
  game.waypoint = { x: next.x, y: next.y, bodyId: next.id };
  game.scan = { bodyId: 's0p1', progress: 0.64 };
  game.waves = [{ x: ship.x, y: ship.y, age: 0.45, bodyId: 's0p1' }, { x: ship.x, y: ship.y, age: 1.0, bodyId: 's0p1' }];
  game.camera = { x: 2040, y: 2630, zoom: 0.92 };
  game.time = 3.3;
}

/** Into the third week: north to Tender Osk-12, its log points at Lattice Fragment I. */
function thirdWeek(game) {
  firstFortnight(game);
  scanAt(game, 's0p0', 14.5);
  dockAt(game, 'tallow', 15.8, ['1', '6']);
  flyPath(game, [[900, 3120], [866, 1700], [1897, 1438], [3378, 1515], [3318, 957]]);
  scanAt(game, 'wreck3', 17.9);
  scanAt(game, 's3p1', 19.6);
  scanAt(game, 'wreck0', 21.0);
  dockAt(game, 'brine', 22.4, ['1']);
  flyPath(game, [[3318, 957], [4500, 1894], [5298, 760]]);
  scanAt(game, 's7p0', 23.8);
  game.day = 24.6;
}

function stageChart(game) {
  thirdWeek(game);
  scanAt(game, 'relic0', 25.3);
  game.banner = null;
  const ship = game.ship;
  ship.x = 5330; ship.y = 700; ship.angle = 0.35; ship.fuel = 96; ship.hull = 71;
  game.mode = 'chart';
  game.time = 2;
}

function stageDiscovery(game) {
  thirdWeek(game);
  const ship = game.ship;
  ship.x = 5150; ship.y = 780; ship.vx = 22; ship.vy = -10; ship.angle = -0.5; ship.fuel = 96; ship.hull = 71;
  game.day = 25.3;
  completeScan(game, findBody(game.sector, 'relic0'));
  const relic = findBody(game.sector, 'relic0');
  spawnBurst(game, relic.x, relic.y, relic.radius + 6);
  for (let i = 0; i < 40; i += 1) stepParticles(game, STEP);
  game.banner.age = 1.4;
  game.targetId = 'relic0';
  game.camera = { x: 5235, y: 640, zoom: 1.6 };
  game.time = 4.1;
}

function stageStation(game) {
  thirdWeek(game);
  game.day = 26.0;
  game.held = 342;
  game.ship.fuel = 31;
  game.ship.hull = 58;
  const home = findStation(game.sector, 'tallow');
  dock(game, home);
  buyService(game, '1');
  game.shopNote = `Sold 342 data for 342 cr · took on ${Math.round(game.ship.fuel - 31)} fuel`;
  game.camera = { x: home.x + 120, y: home.y, zoom: 1.1 };
  game.time = 1.2;
}

const SCENES = { flight: stageFlight, chart: stageChart, discovery: stageDiscovery, station: stageStation };

/** Build the game for the named scene; an unknown name gives the title screen. */
export function stageShot(name, seed) {
  const game = createGame(seed);
  const scene = SCENES[name];
  if (scene) scene(game);
  else game.camera = { x: 1700, y: 2700, zoom: 0.8 };
  return game;
}
