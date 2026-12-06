// The screens around the flight: the title and contract brief, the station ledger where data is
// sold and the tug refitted, the pause card, and the end-of-contract survey report.
import { COLORS, FONTS, TIME } from '../config.js';
import { KINDS } from '../kinds.js';
import { findStation } from '../sector.js';
import { stationServices } from '../station.js';
import { tankSize } from '../ship.js';
import { formatDay } from '../log.js';
import { chartedShare } from '../fog.js';
import { keyCap, label, panel, serif, text, wrapLines } from './draw-utils.js';

export function drawTitle(ctx, game, view) {
  ctx.fillStyle = 'rgba(7, 11, 22, 0.55)';
  ctx.fillRect(0, 0, view.w, view.h);
  const x = Math.max(60, view.w * 0.08);
  const y = view.h * 0.26;
  label(ctx, 'a survey contract in the halvard reach', x, y - 34, COLORS.amber);
  text(ctx, 'Long Sounding', x, y + 30, serif(68, 600), COLORS.cream);
  ctx.fillStyle = COLORS.amber;
  ctx.fillRect(x, y + 50, 64, 3);
  const brief = 'Tallow Station has hired the tug Tern-4 for fifty days. Chart the Reach, scan what you find and sell the data back at the station. Three lattice fragments hum somewhere past the charted edge; two bearings from them will fix the source of the signal the Station calls the Choir.';
  wrapLines(ctx, brief, 520, `17px ${FONTS.serif}`).forEach((line, i) => text(ctx, line, x, y + 92 + i * 26, `17px ${FONTS.serif}`, 'rgba(233, 220, 192, 0.86)'));
  const keys = [['W', 'thrust (Shift: boost, 2.6× fuel)'], ['A D', 'turn'], ['S', 'retro burn: kill drift'], ['E', 'scan a site in reach'], ['R', 'skim fuel at ice or gas'], ['F', 'dock at a station'], ['M', 'sector chart: plot a leg'], ['Click', 'target a site · wheel zoom']];
  keys.forEach(([k, d], i) => {
    const col = i % 2, rowIndex = Math.floor(i / 2);
    const kx = x + col * 290, ky = y + 230 + rowIndex * 30;
    const w = keyCap(ctx, k, kx, ky);
    text(ctx, d, kx + w + 10, ky, FONTS.small, COLORS.cream);
  });
  const blink = Math.sin(game.time * 3) > -0.3;
  if (blink) {
    keyCap(ctx, 'Enter', x, y + 370);
    text(ctx, 'sign the contract and undock', x + 60, y + 370, `italic 17px ${FONTS.serif}`, COLORS.amber);
  }
}

export function drawStationLedger(ctx, game, view) {
  const station = findStation(game.sector, game.dockedAt);
  ctx.fillStyle = 'rgba(7, 11, 22, 0.6)';
  ctx.fillRect(0, 0, view.w, view.h);
  const w = 640, h = 440;
  const x = view.w / 2 - w / 2, y = view.h / 2 - h / 2;
  panel(ctx, x, y, w, h);
  label(ctx, station.full ? 'survey exchange · refit yard' : 'relay · fuel and data only', x + 24, y + 30, COLORS.amber);
  text(ctx, station.name, x + 24, y + 66, serif(32), COLORS.cream);
  label(ctx, `day ${game.day.toFixed(1)} · ${(TIME.contractDays - game.day).toFixed(1)} days left`, x + w - 24, y + 30, COLORS.dim, 'right');
  ctx.fillStyle = COLORS.rule;
  ctx.fillRect(x + 24, y + 84, w - 48, 1);
  text(ctx, game.shopNote, x + 24, y + 110, `italic 16px ${FONTS.serif}`, COLORS.teal);
  label(ctx, 'account', x + w - 160, y + 108, COLORS.dim);
  text(ctx, `${game.credits} cr`, x + w - 24, y + 110, FONTS.monoBig, COLORS.amber, 'right');
  const rows = stationServices(game);
  rows.forEach((row, i) => {
    const ry = y + 150 + i * 38;
    ctx.fillStyle = i % 2 ? 'rgba(233, 220, 192, 0.03)' : 'rgba(233, 220, 192, 0.06)';
    ctx.fillRect(x + 24, ry - 22, w - 48, 34);
    keyCap(ctx, row.key, x + 34, ry);
    const tone = row.done ? COLORS.dim : COLORS.cream;
    text(ctx, row.label, x + 66, ry, `600 15px ${FONTS.serif}`, tone);
    text(ctx, row.detail, x + 290, ry, FONTS.small, row.done ? COLORS.dim : 'rgba(233, 220, 192, 0.75)');
    const price = row.done ? (row.upgrade ? 'fitted' : 'full') : `${row.cost} cr`;
    text(ctx, price, x + w - 34, ry, FONTS.mono, row.done ? COLORS.teal : game.credits >= row.cost ? COLORS.amber : COLORS.rose, 'right');
  });
  const ship = game.ship;
  const fy = y + h - 30;
  label(ctx, `fuel ${Math.floor(ship.fuel)}/${tankSize(game.upgrades)}  ·  hull ${Math.ceil(ship.hull)}%  ·  banked ${game.banked} data`, x + 24, fy, COLORS.dim);
  keyCap(ctx, 'Enter', x + w - 170, fy + 2);
  text(ctx, 'undock', x + w - 110, fy + 2, `italic 15px ${FONTS.serif}`, COLORS.cream);
}

export function drawPause(ctx, view) {
  ctx.fillStyle = 'rgba(7, 11, 22, 0.6)';
  ctx.fillRect(0, 0, view.w, view.h);
  text(ctx, 'Holding position', view.w / 2, view.h / 2, serif(34), COLORS.cream, 'center');
  label(ctx, 'p to resume', view.w / 2, view.h / 2 + 30, COLORS.dim, 'center');
}

const HEADLINES = {
  found: ['The Choir answered', 'You reached the signal source and recorded it. The Reach is sounded.'],
  expired: ['Contract closed', 'Fifty days are up. Tallow Station pays for what was sold.'],
  lost: ['Tern-4 lost', 'The hull gave out. Only the data already sold is on the books.'],
};

export function drawReport(ctx, game, view) {
  ctx.fillStyle = 'rgba(7, 11, 22, 0.78)';
  ctx.fillRect(0, 0, view.w, view.h);
  const w = 720, h = 470;
  const x = view.w / 2 - w / 2, y = view.h / 2 - h / 2;
  panel(ctx, x, y, w, h);
  const [headline, sub] = HEADLINES[game.outcome] ?? HEADLINES.expired;
  label(ctx, 'survey report · halvard reach', x + 28, y + 34, COLORS.amber);
  text(ctx, headline, x + 28, y + 78, serif(38), COLORS.cream);
  text(ctx, sub, x + 28, y + 106, `italic 16px ${FONTS.serif}`, 'rgba(233, 220, 192, 0.8)');
  const stats = [
    ['data sold', `${game.banked}`],
    ['sites scanned', `${game.stats.scanned}`],
    ['reach charted', `${Math.round(chartedShare(game.fog) * 100)}%`],
    ['distance flown', `${Math.round(game.stats.distance / 1000)}k km`],
    ['days used', `${game.day.toFixed(1)}`],
  ];
  stats.forEach(([k, v], i) => {
    label(ctx, k, x + 28, y + 150 + i * 30, COLORS.dim);
    text(ctx, v, x + 250, y + 150 + i * 30, FONTS.monoBig, COLORS.cream, 'right');
  });
  label(ctx, 'notable finds', x + 300, y + 150, COLORS.dim);
  const finds = game.sector.bodies.filter((b) => b.scanned).sort((a, b) => KINDS[b.kind].data - KINDS[a.kind].data).slice(0, 8);
  finds.forEach((b, i) => {
    text(ctx, b.name, x + 300, y + 176 + i * 22, `600 14px ${FONTS.serif}`, COLORS.cream);
    text(ctx, KINDS[b.kind].label, x + w - 28, y + 176 + i * 22, FONTS.small, COLORS.teal, 'right');
  });
  if (finds.length === 0) text(ctx, 'None.', x + 300, y + 176, FONTS.small, COLORS.dim);
  ctx.fillStyle = COLORS.rule;
  ctx.fillRect(x + 28, y + h - 80, w - 56, 1);
  label(ctx, 'score', x + 28, y + h - 44, COLORS.dim);
  text(ctx, String(game.score ?? game.banked), x + 100, y + h - 40, `600 30px "SF Mono", Menlo, monospace`, COLORS.amber);
  keyCap(ctx, 'Enter', x + w - 200, y + h - 42);
  text(ctx, 'take a new contract', x + w - 140, y + h - 42, `italic 15px ${FONTS.serif}`, COLORS.cream);
  if (game.log.length) text(ctx, `Last entry ${formatDay(game.log[0].day)}: ${game.log[0].title}`, x + 28, y + h - 92, FONTS.small, COLORS.dim);
}
