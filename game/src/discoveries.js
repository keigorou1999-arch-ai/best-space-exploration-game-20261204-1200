// What a finished scan finds: survey data to sell, and sometimes more: a trace to a cold hull,
// salvaged fuel or hull plate, a bearing toward the signal, or the signal itself.
import { CHOIR_BONUS } from './config.js';
import { KINDS } from './kinds.js';
import { addLog } from './log.js';
import { findBody } from './sector.js';
import { bearingDegrees, formatBearing, formatDistance } from './route.js';
import { tankSize } from './ship.js';
import { SHIP } from './config.js';

/** The field note for a body: one of its kind's notes, always the same one for the same body. */
export const fieldNote = (body) => {
  const notes = KINDS[body.kind].notes;
  return notes[body.seed % notes.length];
};

export const scanValue = (body) => Math.round(KINDS[body.kind].data * (body.inNebula ? 1.5 : 1));

/** Mark `body` scanned, bank its data in the hold, apply what it carries and raise the discovery banner. */
export function completeScan(game, body) {
  body.scanned = true;
  body.known = true;
  const value = scanValue(body);
  game.held += value;
  game.stats.scanned += 1;
  const kind = KINDS[body.kind];
  const extra = [];
  addLog(game, body.name, `${kind.label}: ${fieldNote(body)}. +${value} data${body.inNebula ? ' (nebula)' : ''}`, 'find');
  const special = body.special;
  if (special?.type === 'trace') extra.push(revealTrace(game, body, special.targetId));
  if (special?.type === 'cache') {
    const before = game.ship.fuel;
    game.ship.fuel = Math.min(tankSize(game.upgrades), before + special.fuel);
    extra.push(`Sealed fuel cells salvaged: +${Math.round(game.ship.fuel - before)} fuel`);
    addLog(game, 'Salvage', `${extra[extra.length - 1]} from ${body.name}`, 'trade');
  }
  if (special?.type === 'repair') {
    game.ship.hull = Math.min(SHIP.maxHull, game.ship.hull + special.hull);
    extra.push(`Hull plate cut from the wreck: +${special.hull} hull`);
    addLog(game, 'Salvage', `${extra[extra.length - 1]}`, 'trade');
  }
  if (special?.type === 'bearing') extra.push(...takeBearing(game, body));
  if (special?.type === 'finale') {
    game.held += CHOIR_BONUS;
    extra.push(`The signal answers. Contract fulfilled: +${CHOIR_BONUS} data`);
    addLog(game, 'The Choir', 'Signal source reached and recorded. The Reach is sounded.', 'trace');
    game.endTimer = 5;
  }
  game.banner = { bodyId: body.id, title: body.name, kind: kind.label, value, note: fieldNote(body), extra, age: 0 };
  return game.banner;
}

function revealTrace(game, from, targetId) {
  const target = findBody(game.sector, targetId);
  if (!target) return 'The trace was too faint to follow';
  target.hidden = false;
  target.known = true;
  const d = Math.hypot(target.x - from.x, target.y - from.y);
  const bearing = formatBearing(bearingDegrees(from.x, from.y, target.x, target.y));
  const line = `Trace: ${target.name}, ${formatDistance(d)} at ${bearing}`;
  addLog(game, 'Trace recovered', `${target.name} charted ${formatDistance(d)} from ${from.name}, bearing ${bearing}`, 'trace');
  if (!game.waypoint) game.waypoint = { x: target.x, y: target.y, bodyId: target.id };
  return line;
}

/** A lattice fragment points at the Choir; two bearings cross and fix where it is. */
function takeBearing(game, relic) {
  const choir = findBody(game.sector, 'choir');
  const angle = Math.atan2(choir.y - relic.y, choir.x - relic.x);
  game.bearings.push({ x: relic.x, y: relic.y, angle, from: relic.name });
  const lines = [`Bearing to the signal: ${formatBearing(bearingDegrees(relic.x, relic.y, choir.x, choir.y))}`];
  addLog(game, 'Signal bearing', `${relic.name} hums toward ${lines[0].slice(-4)}`, 'trace');
  if (game.bearings.length >= 2 && choir.hidden) {
    choir.hidden = false;
    choir.known = true;
    game.waypoint = { x: choir.x, y: choir.y, bodyId: choir.id };
    lines.push('Two bearings cross: the signal source is fixed on the chart');
    addLog(game, 'Triangulated', 'Signal source fixed on the chart. Waypoint set.', 'trace');
  }
  return lines;
}
