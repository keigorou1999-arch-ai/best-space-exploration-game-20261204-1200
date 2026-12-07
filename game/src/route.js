// The route planner: for any point on the chart, what a leg there costs at cruise or at speed,
// in fuel and in contract days. Coasting is free, so the choice is fuel against time.
import { CRUISE, SHIP, TIME } from './config.js';
import { fuelRate } from './ship.js';

/** Fuel and days for one leg at `speed`: burn up to speed, coast, burn down to a stop. */
function leg(distance, speed, upgrades, boost) {
  const thrust = SHIP.thrust * (boost ? SHIP.boostThrust : 1);
  const burnSeconds = speed / thrust;
  const fuel = 2 * burnSeconds * fuelRate(upgrades) * (boost ? SHIP.boostFuel : 1) * 1.1;
  const burnDistance = Math.min(distance, speed * burnSeconds);
  const seconds = 2 * burnSeconds + Math.max(0, distance - burnDistance) / speed;
  return { speed, fuel: Math.ceil(fuel), days: seconds * TIME.daysPerSecond };
}

export function estimateRoute(game, x, y) {
  const ship = game.ship;
  const distance = Math.hypot(x - ship.x, y - ship.y);
  const cruise = leg(distance, CRUISE.slow, game.upgrades, false);
  const fast = leg(distance, CRUISE.fast, game.upgrades, true);
  return { distance, bearing: bearingDegrees(ship.x, ship.y, x, y), cruise, fast };
}

/** The leg back from (x, y) to the nearest station at cruise: can the tug still get home after this one? */
export function legHome(game, x, y) {
  let best = null, bestD = Infinity;
  for (const station of game.sector.stations) {
    const d = Math.hypot(station.x - x, station.y - y);
    if (d < bestD) { best = station; bestD = d; }
  }
  return { station: best, ...leg(bestD, CRUISE.slow, game.upgrades, false) };
}

/** Compass bearing from one point to another: 0° is up the chart, clockwise. */
export function bearingDegrees(fromX, fromY, toX, toY) {
  const deg = (Math.atan2(toX - fromX, -(toY - fromY)) * 180) / Math.PI;
  return (deg + 360) % 360;
}

export const formatDistance = (d) => (d >= 1000 ? `${(d / 1000).toFixed(1)}k km` : `${Math.round(d)} km`);
export const formatBearing = (deg) => `${String(Math.round(deg) % 360).padStart(3, '0')}°`;
