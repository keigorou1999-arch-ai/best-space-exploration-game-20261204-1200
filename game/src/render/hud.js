// The flight instruments: fuel, hull, contract clock and data in the top-left; the survey log on
// the right; the minimap; speed, heading and drift; the target card with its two route costs;
// and the one-line prompt that says what the keys can do right here.
import { COLORS, FONTS, SHIP, TIME } from '../config.js';
import { KINDS } from '../kinds.js';
import { findBody } from '../sector.js';
import { sensorRange, speedOf, tankSize } from '../ship.js';
import { estimateRoute, formatBearing, formatDistance, bearingDegrees } from '../route.js';
import { formatDay } from '../log.js';
import { scanCandidate } from '../scanner.js';
import { harvestCandidate } from '../harvest.js';
import { dockCandidate } from '../station.js';
import { scanValue } from '../discoveries.js';
import { isCharted } from '../fog.js';
import { gauge, keyCap, label, panel, serif, text, wrapLines } from './draw-utils.js';

const TONE_COLORS = { find: COLORS.teal, trace: COLORS.gold, trade: COLORS.amber, warn: COLORS.rose };

export function drawHud(ctx, game, view) {
  drawInstruments(ctx, game, 16, 16);
  drawLog(ctx, game, view.w - 16 - 330, 16, 330, Math.min(330, view.h - 220));
  drawMinimap(ctx, game, view.w - 16 - 240, view.h - 16 - 160, 240, 160);
  drawReadout(ctx, game, 16, view.h - 16 - 96);
  if (game.targetId) drawTargetCard(ctx, game, 16, view.h - 16 - 96 - 10 - 124);
  if (game.mode !== 'flight') return;
  drawPrompt(ctx, game, view);
  drawKeyStrip(ctx, view);
}

function drawInstruments(ctx, game, x, y) {
  const ship = game.ship;
  const w = 292;
  panel(ctx, x, y, w, 158);
  text(ctx, 'Tern-4', x + 12, y + 22, serif(16), COLORS.cream);
  label(ctx, 'survey tug · halvard reach', x + 70, y + 21, COLORS.dim);
  const tank = tankSize(game.upgrades);
  const fuelLow = ship.fuel < tank * 0.2;
  row(ctx, x, y + 46, w, 'fuel', `${Math.floor(ship.fuel)} / ${tank}`, ship.fuel / tank, fuelLow ? COLORS.rose : COLORS.amber);
  row(ctx, x, y + 78, w, 'hull', `${Math.ceil(ship.hull)}%`, ship.hull / SHIP.maxHull, ship.hull < 35 ? COLORS.rose : COLORS.cream);
  const left = TIME.contractDays - game.day;
  row(ctx, x, y + 110, w, `contract · day ${game.day.toFixed(1)}`, `${left.toFixed(1)} d left`, left / TIME.contractDays, left < 8 ? COLORS.rose : COLORS.teal);
  label(ctx, 'data held', x + 12, y + 146, COLORS.dim);
  text(ctx, String(game.held), x + 92, y + 147, FONTS.monoBig, COLORS.teal);
  label(ctx, 'account', x + 140, y + 146, COLORS.dim);
  text(ctx, `${game.credits} cr`, x + w - 12, y + 147, FONTS.monoBig, COLORS.amber, 'right');
}

function row(ctx, x, y, w, name, value, share, color) {
  label(ctx, name, x + 12, y, COLORS.dim);
  text(ctx, value, x + w - 12, y, FONTS.mono, COLORS.cream, 'right');
  gauge(ctx, x + 12, y + 6, w - 24, 8, share, color);
}

function drawLog(ctx, game, x, y, w, h) {
  panel(ctx, x, y, w, h, `survey log · ${game.stats.scanned} sites scanned`);
  let cy = y + 46;
  for (const entry of game.log) {
    const lines = wrapLines(ctx, entry.detail, w - 92, FONTS.small);
    const need = 18 + lines.length * 15 + 8;
    if (cy + need > y + h - 4) break;
    ctx.fillStyle = TONE_COLORS[entry.tone] ?? COLORS.cream;
    ctx.fillRect(x + 12, cy - 9, 6, 6);
    text(ctx, formatDay(entry.day), x + 24, cy - 2, FONTS.mono, COLORS.dim);
    text(ctx, entry.title, x + 80, cy - 1, serif(14), COLORS.cream);
    lines.forEach((line, i) => text(ctx, line, x + 80, cy + 16 + i * 15, FONTS.small, 'rgba(233, 220, 192, 0.72)'));
    cy += need;
  }
  if (game.log.length === 0) text(ctx, 'Nothing logged yet. Fly out and scan (E).', x + 14, cy, FONTS.small, COLORS.dim);
}

/** The minimap: the whole sector, charted cells lit, known sites, the tug and the waypoint. */
export function drawMinimap(ctx, game, x, y, w, h) {
  const sector = game.sector;
  panel(ctx, x, y, w, h);
  const s = Math.min((w - 16) / sector.width, (h - 16) / sector.height);
  const ox = x + (w - sector.width * s) / 2, oy = y + (h - sector.height * s) / 2;
  const fog = game.fog;
  const cw = (sector.width / fog.cols) * s, ch = (sector.height / fog.rows) * s;
  ctx.fillStyle = 'rgba(233, 220, 192, 0.07)';
  for (let r = 0; r < fog.rows; r += 1) {
    for (let c = 0; c < fog.cols; c += 1) if (fog.cells[r * fog.cols + c]) ctx.fillRect(ox + c * cw, oy + r * ch, cw + 0.5, ch + 0.5);
  }
  for (const star of sector.stars) {
    ctx.fillStyle = isCharted(fog, star.x, star.y) ? star.color : 'rgba(233, 220, 192, 0.35)';
    ctx.fillRect(ox + star.x * s - 1.5, oy + star.y * s - 1.5, 3, 3);
  }
  for (const body of sector.bodies) {
    if (!body.known) continue;
    ctx.fillStyle = body.scanned ? COLORS.teal : COLORS.cream;
    if (body.kind === 'relic' || body.kind === 'choir') ctx.fillStyle = COLORS.gold;
    ctx.fillRect(ox + body.x * s - 1, oy + body.y * s - 1, 2, 2);
  }
  for (const st of sector.stations) {
    ctx.strokeStyle = COLORS.amber;
    ctx.strokeRect(ox + st.x * s - 2.5, oy + st.y * s - 2.5, 5, 5);
  }
  if (game.waypoint) {
    ctx.strokeStyle = COLORS.gold;
    ctx.setLineDash([2, 3]);
    ctx.beginPath(); ctx.moveTo(ox + game.ship.x * s, oy + game.ship.y * s); ctx.lineTo(ox + game.waypoint.x * s, oy + game.waypoint.y * s); ctx.stroke();
    ctx.setLineDash([]);
  }
  const sx = ox + game.ship.x * s, sy = oy + game.ship.y * s;
  ctx.strokeStyle = 'rgba(233, 220, 192, 0.35)';
  ctx.beginPath(); ctx.arc(sx, sy, sensorRange(game.upgrades) * s, 0, Math.PI * 2); ctx.stroke();
  ctx.save();
  ctx.translate(sx, sy); ctx.rotate(game.ship.angle);
  ctx.fillStyle = COLORS.cream;
  ctx.beginPath(); ctx.moveTo(5, 0); ctx.lineTo(-4, -3.5); ctx.lineTo(-4, 3.5); ctx.closePath(); ctx.fill();
  ctx.restore();
  label(ctx, 'chart  [M]', x + 10, y + h - 8, COLORS.dim);
}

function drawReadout(ctx, game, x, y) {
  const ship = game.ship;
  const w = 292;
  panel(ctx, x, y, w, 96);
  const speed = speedOf(ship);
  label(ctx, 'speed', x + 12, y + 22);
  text(ctx, `${Math.round(speed)}`, x + 12, y + 50, `600 26px "SF Mono", Menlo, monospace`, COLORS.cream);
  label(ctx, 'm/s', x + 74, y + 50);
  const heading = ((ship.angle * 180) / Math.PI + 90 + 360) % 360;
  label(ctx, 'heading', x + 120, y + 22);
  text(ctx, formatBearing(heading), x + 120, y + 48, FONTS.monoBig, COLORS.cream);
  label(ctx, 'drift', x + 200, y + 22);
  const drift = speed > 5 ? formatBearing(bearingDegrees(0, 0, ship.vx, ship.vy)) : '—';
  text(ctx, drift, x + 200, y + 48, FONTS.monoBig, COLORS.teal);
  const hz = game.hazard;
  let status = 'Clear space';
  let tone = COLORS.dim;
  if (game.harvestingId) { status = `Skimming fuel from ${findBody(game.sector, game.harvestingId).name}`; tone = COLORS.amber; }
  else if (hz?.heat) { status = 'Heat warning: hull cooking'; tone = COLORS.rose; }
  else if (hz?.belt) { status = speed > 80 ? 'Asteroid belt: slow below 80!' : 'Asteroid belt: threading slowly'; tone = speed > 80 ? COLORS.rose : COLORS.amber; }
  else if (hz?.nebula) { status = 'Nebula: scanner reach cut, finds worth 1.5x'; tone = COLORS.blue; }
  else if (ship.fuel <= 0) { status = 'Tanks dry: coasting'; tone = COLORS.rose; }
  ctx.fillStyle = 'rgba(233, 220, 192, 0.14)';
  ctx.fillRect(x + 12, y + 62, w - 24, 1);
  text(ctx, status, x + 12, y + 82, FONTS.small, tone);
}

function drawTargetCard(ctx, game, x, y) {
  const body = findBody(game.sector, game.targetId);
  if (!body) return;
  const w = 292;
  panel(ctx, x, y, w, 124);
  label(ctx, 'target', x + 12, y + 18, COLORS.amber);
  text(ctx, body.name, x + 12, y + 40, serif(17), COLORS.cream);
  const kind = body.scanned ? KINDS[body.kind].label : 'unscanned';
  label(ctx, body.scanned ? `${kind} · scanned` : `${kind} · ~${scanValue(body)} data`, x + w - 12, y + 18, body.scanned ? COLORS.teal : COLORS.dim, 'right');
  const route = estimateRoute(game, body.x, body.y);
  text(ctx, `${formatDistance(route.distance)} at ${formatBearing(route.bearing)}`, x + 12, y + 60, FONTS.mono, COLORS.cream);
  const fuel = game.ship.fuel;
  const option = (o, name, yy) => {
    label(ctx, name, x + 12, yy, COLORS.dim);
    text(ctx, `${o.speed} m/s`, x + 82, yy, FONTS.mono, COLORS.cream);
    text(ctx, `${o.fuel} fuel`, x + 170, yy, FONTS.mono, o.fuel > fuel ? COLORS.rose : COLORS.amber);
    text(ctx, `${o.days.toFixed(1)} d`, x + w - 12, yy, FONTS.mono, COLORS.teal, 'right');
  };
  option(route.cruise, 'cruise', y + 86);
  option(route.fast, 'fast', y + 108);
}

/** What the keys can do right here, most urgent first. */
export function contextPrompt(game) {
  const ship = game.ship;
  if (game.adriftTime > 1.5) return { key: 'T', text: `Adrift and dry: call a tow to Tallow (−${TIME.towDays} days, hold lost)` };
  const station = dockCandidate(game);
  if (station) return { key: 'F', text: `Dock at ${station.name}: sell ${game.held} data${station.full ? ', refuel, refit' : ', refuel'}` };
  if (game.scan) return null;
  const harvest = harvestCandidate(game);
  if (harvest && ship.fuel < tankSize(game.upgrades) - 1) return { key: 'R', text: `Hold to skim fuel from ${harvest.name} (${Math.ceil(harvest.harvestLeft)} left, time runs ×7)` };
  const scan = scanCandidate(game);
  if (scan) return { key: 'E', text: `Scan ${scan.name}` };
  return null;
}

function drawPrompt(ctx, game, view) {
  const prompt = contextPrompt(game);
  if (prompt) {
    ctx.font = `15px ${FONTS.serif}`;
    const width = ctx.measureText(prompt.text).width + 34;
    const x = view.w / 2 - width / 2;
    ctx.fillStyle = 'rgba(11, 17, 32, 0.7)';
    ctx.fillRect(x - 10, 18, width + 20, 30);
    keyCap(ctx, prompt.key, x, 38);
    text(ctx, prompt.text, x + 30, 38, `15px ${FONTS.serif}`, COLORS.cream);
  }
  if (game.flash && game.flash.age < 2.5) {
    ctx.globalAlpha = Math.min(1, 2.5 - game.flash.age);
    text(ctx, game.flash.text, view.w / 2, 70, `italic 15px ${FONTS.serif}`, COLORS.rose, 'center');
    ctx.globalAlpha = 1;
  }
}

function drawKeyStrip(ctx, view) {
  const keys = 'W thrust · A D turn · S retro · Shift boost · E scan · R skim · F dock · M chart · click target';
  // A dark strip under the key line, so a site label drifting past never prints on top of it.
  ctx.font = FONTS.small;
  const width = ctx.measureText(keys).width;
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(316, view.h - 30, width + 16, 24);
  text(ctx, keys, 324, view.h - 14, FONTS.small, 'rgba(233, 220, 192, 0.6)');
}
