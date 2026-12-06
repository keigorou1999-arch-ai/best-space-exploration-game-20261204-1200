// Docking and trade: Tallow Station buys survey data, refuels, repairs and fits upgrades;
// Brine Relay, halfway out, buys data and sells fuel at a mark-up.
import { DOCK, PRICES, SHIP, TIME, UPGRADES } from './config.js';
import { addLog } from './log.js';
import { findStation } from './sector.js';
import { speedOf, tankSize } from './ship.js';

export function dockCandidate(game) {
  const ship = game.ship;
  for (const station of game.sector.stations) {
    if (Math.hypot(station.x - ship.x, station.y - ship.y) < DOCK.reach) return speedOf(ship) < DOCK.maxSpeed ? station : null;
  }
  return null;
}

/** Dock: stop the ship, sell every unit of data in the hold, open the station ledger. */
export function dock(game, station) {
  game.mode = 'docked';
  game.dockedAt = station.id;
  game.ship.vx = 0;
  game.ship.vy = 0;
  game.ship.x = station.x;
  game.ship.y = station.y + station.radius + 30;
  game.day += TIME.dockDays;
  const sold = game.held;
  game.credits += sold;
  game.banked += sold;
  game.held = 0;
  game.receipt = { sold, station: station.name };
  game.shopNote = sold > 0 ? `Sold ${sold} data for ${sold} cr` : 'Nothing in the hold to sell';
  addLog(game, `Docked: ${station.name}`, sold > 0 ? `Sold ${sold} data, ${game.credits} cr on account` : 'Hold empty, nothing sold', 'trade');
}

export function undock(game) {
  const station = findStation(game.sector, game.dockedAt);
  game.mode = 'flight';
  game.dockedAt = null;
  if (station) {
    game.ship.vx = 0;
    game.ship.vy = 20;
  }
}

/** The ledger rows offered at the docked station, each with its key, price and whether it can be bought. */
export function stationServices(game) {
  const station = findStation(game.sector, game.dockedAt);
  if (!station) return [];
  const ship = game.ship;
  const fuelPrice = station.full ? PRICES.fuel : PRICES.relayFuel;
  const missingFuel = Math.max(0, Math.floor(tankSize(game.upgrades) - ship.fuel));
  const missingHull = Math.max(0, Math.floor(SHIP.maxHull - ship.hull));
  const rows = [
    { key: '1', id: 'fuel', label: 'Refuel', detail: `${missingFuel} units at ${fuelPrice} cr`, cost: Math.ceil(missingFuel * fuelPrice), done: missingFuel === 0 },
    { key: '2', id: 'hull', label: 'Patch hull', detail: `${missingHull} points at ${PRICES.hull} cr`, cost: missingHull * PRICES.hull, done: missingHull === 0 },
  ];
  if (station.full) {
    UPGRADES.forEach((up, index) => {
      const level = game.upgrades[up.id];
      const done = level >= up.costs.length;
      rows.push({ key: String(index + 3), id: up.id, label: up.label + (up.costs.length > 1 ? ` ${level + 1 > up.costs.length ? up.costs.length : level + 1}/${up.costs.length}` : ''), detail: up.detail, cost: done ? 0 : up.costs[level], done, upgrade: true });
    });
  }
  return rows.map((row) => ({ ...row, affordable: row.done || game.credits >= Math.min(row.cost, row.upgrade ? row.cost : 1) }));
}

/** Buy the ledger row with `key`. Refuel and repair fill as far as the credits go. */
export function buyService(game, key) {
  const row = stationServices(game).find((r) => r.key === key);
  if (!row || row.done) return false;
  const station = findStation(game.sector, game.dockedAt);
  const ship = game.ship;
  if (row.id === 'fuel') {
    const price = station.full ? PRICES.fuel : PRICES.relayFuel;
    const units = Math.min(tankSize(game.upgrades) - ship.fuel, Math.floor(game.credits / price));
    if (units <= 0) return note(game, 'Not enough credits for fuel');
    ship.fuel += units;
    game.credits -= Math.ceil(units * price);
    return note(game, `Took on ${Math.floor(units)} fuel`);
  }
  if (row.id === 'hull') {
    const points = Math.min(Math.ceil(SHIP.maxHull - ship.hull), Math.floor(game.credits / PRICES.hull));
    if (points <= 0) return note(game, 'Not enough credits for repairs');
    ship.hull = Math.min(SHIP.maxHull, ship.hull + points);
    game.credits -= points * PRICES.hull;
    return note(game, `Hull patched by ${Math.floor(points)}`);
  }
  if (game.credits < row.cost) return note(game, `${row.label} costs ${row.cost} cr`);
  game.credits -= row.cost;
  game.upgrades[row.id] += 1;
  addLog(game, 'Refit', `${row.label.replace(/ \d\/\d$/, '')} fitted at ${station.name}`, 'trade');
  return note(game, `${row.label.replace(/ \d\/\d$/, '')} fitted`);
}

function note(game, text) {
  game.shopNote = text;
  return true;
}
