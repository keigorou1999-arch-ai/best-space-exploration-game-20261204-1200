// The sector chart (M): the whole Reach on a lettered survey grid, uncharted cells under fog,
// every known site, the signal bearings from lattice fragments, and the planned route with its
// fuel and day costs at cruise and at speed. Time stops while the chart is open.
import { COLORS, FONTS, WORLD } from '../config.js';
import { KINDS } from '../kinds.js';
import { findBody } from '../sector.js';
import { estimateRoute, legHome, formatBearing, formatDistance } from '../route.js';
import { chartedShare } from '../fog.js';
import { sensorRange } from '../ship.js';
import { label, panel, rgba, serif, text } from './draw-utils.js';

const SIDEBAR = 300;

/** The chart's mapping from world to screen for this view. */
export function chartFrame(view) {
  const pad = 36;
  const s = Math.min((view.w - SIDEBAR - pad * 2) / WORLD.width, (view.h - pad * 2) / WORLD.height);
  return { s, ox: pad, oy: (view.h - WORLD.height * s) / 2 };
}

export const chartToWorld = (frame, x, y) => ({ x: (x - frame.ox) / frame.s, y: (y - frame.oy) / frame.s });

const KIND_DOT = { barren: '#a89a86', ice: '#cfe0e6', molten: '#e0703c', ocean: '#5aa6c8', gas: '#e0c08e', ringed: '#b9cbbd', derelict: '#9a9a94', relic: COLORS.gold, choir: '#a7e2d2' };

export function drawChart(ctx, game, view) {
  const sector = game.sector;
  const f = chartFrame(view);
  const P = (x, y) => ({ x: f.ox + x * f.s, y: f.oy + y * f.s });
  ctx.fillStyle = '#0b1222';
  ctx.fillRect(0, 0, view.w, view.h);
  const mapW = sector.width * f.s, mapH = sector.height * f.s;

  // nebulae, then fog over uncharted cells
  for (const n of sector.nebulae) {
    const c = P(n.x, n.y);
    const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, n.radius * f.s);
    g.addColorStop(0, rgba(n.tint, 0.35));
    g.addColorStop(1, rgba(n.tint, 0));
    ctx.fillStyle = g;
    ctx.fillRect(c.x - n.radius * f.s, c.y - n.radius * f.s, n.radius * f.s * 2, n.radius * f.s * 2);
  }
  const fog = game.fog;
  const cw = mapW / fog.cols, ch = mapH / fog.rows;
  ctx.fillStyle = 'rgba(4, 7, 14, 0.78)';
  for (let r = 0; r < fog.rows; r += 1) {
    for (let c = 0; c < fog.cols; c += 1) if (!fog.cells[r * fog.cols + c]) ctx.fillRect(f.ox + c * cw, f.oy + r * ch, cw + 0.6, ch + 0.6);
  }

  // survey grid: columns A to I, rows 1 to 6
  ctx.strokeStyle = 'rgba(233, 220, 192, 0.1)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 9; i += 1) {
    const x = Math.round(f.ox + i * 1000 * f.s) + 0.5;
    ctx.beginPath(); ctx.moveTo(x, f.oy); ctx.lineTo(x, f.oy + mapH); ctx.stroke();
    if (i < 9) label(ctx, 'ABCDEFGHI'[i], x + 500 * f.s, f.oy - 10, COLORS.dim, 'center');
  }
  for (let j = 0; j <= 6; j += 1) {
    const y = Math.round(f.oy + j * 1000 * f.s) + 0.5;
    ctx.beginPath(); ctx.moveTo(f.ox, y); ctx.lineTo(f.ox + mapW, y); ctx.stroke();
    if (j < 6) label(ctx, String(j + 1), f.ox - 12, y + 500 * f.s + 4, COLORS.dim, 'center');
  }
  ctx.strokeStyle = COLORS.rule;
  ctx.strokeRect(f.ox + 0.5, f.oy + 0.5, mapW, mapH);

  // belts and orbits
  for (const belt of sector.belts) {
    const c = P(belt.x, belt.y);
    ctx.strokeStyle = 'rgba(168, 154, 134, 0.45)';
    ctx.setLineDash([1, 3]);
    ctx.lineWidth = Math.max(2, belt.width * f.s);
    ctx.beginPath(); ctx.arc(c.x, c.y, belt.radius * f.s, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.lineWidth = 1;
  for (const star of sector.stars) {
    const c = P(star.x, star.y);
    const charted = fog.cells[Math.floor(star.y / (sector.height / fog.rows)) * fog.cols + Math.floor(star.x / (sector.width / fog.cols))];
    ctx.fillStyle = star.color;
    ctx.globalAlpha = charted ? 1 : 0.5;
    ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(3, star.radius * f.s), 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    text(ctx, star.name, c.x, c.y - star.radius * f.s - 6, `600 12px ${FONTS.serif}`, charted ? COLORS.cream : COLORS.dim, 'center');
  }
  for (const body of sector.bodies) {
    if (!body.known) continue;
    const c = P(body.x, body.y);
    const r = Math.max(2.5, body.radius * f.s * 1.4);
    ctx.fillStyle = KIND_DOT[body.kind];
    ctx.strokeStyle = KIND_DOT[body.kind];
    ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
    if (body.scanned) ctx.fill(); else ctx.stroke();
    if (body.kind === 'relic' || body.kind === 'derelict' || body.kind === 'choir') {
      text(ctx, body.name, c.x + 7, c.y + 4, FONTS.small, body.kind === 'derelict' ? COLORS.cream : COLORS.gold);
    }
  }
  for (const st of sector.stations) {
    const c = P(st.x, st.y);
    ctx.strokeStyle = COLORS.amber;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(c.x - 5, c.y - 5, 10, 10);
    text(ctx, st.name, c.x, c.y + 20, `600 12px ${FONTS.serif}`, COLORS.amber, 'center');
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(f.ox, f.oy, mapW, mapH);
  ctx.clip();
  drawBearings(ctx, game, P, f);
  ctx.restore();

  // the tug, its sensor circle, and the route
  const ship = P(game.ship.x, game.ship.y);
  ctx.strokeStyle = 'rgba(233, 220, 192, 0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(ship.x, ship.y, sensorRange(game.upgrades) * f.s, 0, Math.PI * 2); ctx.stroke();
  if (game.waypoint) {
    const w = P(game.waypoint.x, game.waypoint.y);
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(ship.x, ship.y); ctx.lineTo(w.x, w.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(w.x, w.y - 7); ctx.lineTo(w.x + 7, w.y); ctx.lineTo(w.x, w.y + 7); ctx.lineTo(w.x - 7, w.y); ctx.closePath(); ctx.stroke();
  }
  ctx.save();
  ctx.translate(ship.x, ship.y); ctx.rotate(game.ship.angle);
  ctx.fillStyle = COLORS.cream;
  ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-6, -5); ctx.lineTo(-6, 5); ctx.closePath(); ctx.fill();
  ctx.restore();

  drawChartSidebar(ctx, game, view);
}

/** Dashed bearing lines from each scanned lattice fragment; once two cross, the fix is marked. */
function drawBearings(ctx, game, P, f) {
  for (const b of game.bearings) {
    const a = P(b.x, b.y);
    const L = 12000 * f.s;
    ctx.strokeStyle = rgba(COLORS.gold, 0.7);
    ctx.lineWidth = 1;
    ctx.setLineDash([8, 5]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x + Math.cos(b.angle) * L, a.y + Math.sin(b.angle) * L); ctx.stroke();
    ctx.setLineDash([]);
  }
  const choir = findBody(game.sector, 'choir');
  if (choir && !choir.hidden) {
    const c = P(choir.x, choir.y);
    ctx.strokeStyle = '#a7e2d2';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(c.x, c.y, 12, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(c.x, c.y, 20, 0, Math.PI * 2); ctx.stroke();
    // Keep the fix label inside the chart: near the right edge it hangs to the left of the rings.
    const edge = f.ox + WORLD.width * f.s;
    const nearEdge = c.x + 80 > edge;
    label(ctx, 'signal source · fixed', nearEdge ? c.x + 20 : c.x, c.y + 38, '#a7e2d2', nearEdge ? 'right' : 'center');
  }
}

function drawChartSidebar(ctx, game, view) {
  const x = view.w - SIDEBAR + 4, w = SIDEBAR - 20;
  panel(ctx, x, 20, w, view.h - 40);
  text(ctx, 'Halvard Reach', x + 14, 50, serif(22), COLORS.cream);
  label(ctx, `survey chart · day ${game.day.toFixed(1)} of 50`, x + 14, 70, COLORS.dim);
  const known = game.sector.bodies.filter((b) => b.known).length;
  const relics = game.sector.bodies.filter((b) => b.kind === 'relic' && b.scanned).length;
  const lines = [
    ['charted', `${Math.round(chartedShare(game.fog) * 100)}% of the Reach`],
    ['sites known', `${known} of ${game.sector.bodies.length}`],
    ['scanned', String(game.stats.scanned)],
    ['lattice bearings', `${relics} of 3`],
    ['fuel', `${Math.floor(game.ship.fuel)}`],
  ];
  lines.forEach(([k, v], i) => {
    label(ctx, k, x + 14, 104 + i * 24, COLORS.dim);
    text(ctx, v, x + w - 14, 104 + i * 24, FONTS.mono, COLORS.cream, 'right');
  });
  let y = 104 + lines.length * 24 + 16;
  ctx.fillStyle = COLORS.rule;
  ctx.fillRect(x + 14, y - 10, w - 28, 1);
  if (game.waypoint) {
    const body = game.waypoint.bodyId ? findBody(game.sector, game.waypoint.bodyId) : null;
    const route = estimateRoute(game, game.waypoint.x, game.waypoint.y);
    label(ctx, 'planned leg', x + 14, y + 8, COLORS.gold);
    text(ctx, body ? body.name : 'Open space', x + 14, y + 32, serif(17), COLORS.cream);
    if (body?.scanned) label(ctx, KINDS[body.kind].label, x + 14, y + 50, COLORS.teal);
    text(ctx, `${formatDistance(route.distance)} at ${formatBearing(route.bearing)}`, x + 14, y + 70, FONTS.mono, COLORS.cream);
    const opt = (o, name, yy) => {
      label(ctx, name, x + 14, yy, COLORS.dim);
      text(ctx, `${o.fuel} fuel`, x + 120, yy, FONTS.mono, o.fuel > game.ship.fuel ? COLORS.rose : COLORS.amber);
      text(ctx, `${o.days.toFixed(1)} days`, x + w - 14, yy, FONTS.mono, COLORS.teal, 'right');
    };
    opt(route.cruise, `cruise ${route.cruise.speed}`, y + 94);
    opt(route.fast, `fast ${route.fast.speed}`, y + 116);
    // Then home: the fuel the tug would have left after a cruise leg, against the cruise back to a station.
    const home = legHome(game, game.waypoint.x, game.waypoint.y);
    const spare = Math.floor(game.ship.fuel) - route.cruise.fuel - home.fuel;
    label(ctx, 'home leg', x + 14, y + 138, COLORS.dim);
    text(ctx, `${home.fuel} fuel`, x + 120, y + 138, FONTS.mono, COLORS.amber);
    text(ctx, spare >= 0 ? `${spare} spare` : 'short', x + w - 14, y + 138, FONTS.mono, spare >= 0 ? COLORS.teal : COLORS.rose, 'right');
    text(ctx, `cruise there, then back to ${home.station.name}`, x + 14, y + 158, FONTS.small, 'rgba(233, 220, 192, 0.6)');
    y += 180;
  } else {
    text(ctx, 'Click the chart to plot a leg.', x + 14, y + 14, FONTS.small, COLORS.dim);
    y += 34;
  }
  const legend = [['#cfe0e6', 'ice · gas: skim fuel'], ['#5aa6c8', 'ocean world: 90 data'], [COLORS.gold, 'lattice fragment'], ['#9a9a94', 'derelict hull'], [COLORS.amber, 'station'], ['#6a5a8a', 'nebula: 60% scan reach, finds ×1.5']];
  legend.forEach(([color, name], i) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + 14, y + 8 + i * 20, 8, 8);
    text(ctx, name, x + 30, y + 16 + i * 20, FONTS.small, 'rgba(233, 220, 192, 0.8)');
  });
  label(ctx, 'click: plot · right-click: clear', x + 14, view.h - 52, COLORS.dim);
  label(ctx, 'm: back to the helm', x + 14, view.h - 34, COLORS.dim);
}
