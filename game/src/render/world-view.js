// The flight view of the world: sky, nebulae, systems and sites, the drift path ahead of the tug,
// its exhaust, the scanner's sweep and progress ring, the selected target and the waypoint marker.
import { COLORS, FONTS } from '../config.js';
import { worldToScreen } from '../camera.js';
import { findBody } from '../sector.js';
import { predictDrift } from '../ship.js';
import { scanReach } from '../scanner.js';
import { formatDistance } from '../route.js';
import { drawNebulae, drawSky } from './sky.js';
import { drawBelt, drawChoir, drawDerelict, drawOrbit, drawPlanet, drawRelic, drawSiteLabel, drawStar, drawStation } from './sites.js';
import { drawTug } from './ship-art.js';
import { label, rgba, text } from './draw-utils.js';

const onScreen = (p, r, view) => p.x > -r && p.y > -r && p.x < view.w + r && p.y < view.h + r;

export function drawWorld(ctx, game, view) {
  const cam = game.camera;
  const z = cam.zoom;
  const toScreen = (x, y) => worldToScreen(cam, view, x, y);
  const t = game.time;
  const sector = game.sector;
  drawSky(ctx, view, cam);
  drawNebulae(ctx, sector.nebulae, toScreen, z, view);

  for (const star of sector.stars) {
    const p = toScreen(star.x, star.y);
    if (!onScreen(p, 1400 * z, view)) continue;
    for (const body of sector.bodies) if (body.starId === star.id && !body.parentId) drawOrbit(ctx, p, body.orbit * z);
  }
  for (const belt of sector.belts) drawBelt(ctx, belt, toScreen, z, view);
  for (const star of sector.stars) {
    const p = toScreen(star.x, star.y);
    if (onScreen(p, star.radius * 6 * z, view)) drawStar(ctx, star, p, z);
  }
  for (const station of sector.stations) {
    const p = toScreen(station.x, station.y);
    if (!onScreen(p, 80, view)) continue;
    drawStation(ctx, station, p, z, t);
    text(ctx, station.name, p.x, p.y + station.radius * z + 22, `600 13px ${FONTS.serif}`, COLORS.cream, 'center');
    label(ctx, station.full ? 'data exchange · refit' : 'relay · fuel at 1.6 cr', p.x, p.y + station.radius * z + 36, COLORS.amber, 'center');
  }
  for (const body of sector.bodies) {
    if (body.hidden && !body.known) continue;
    const p = toScreen(body.x, body.y);
    if (!onScreen(p, body.radius * 3 * z + 60, view)) continue;
    const star = sector.stars.find((s) => s.id === body.starId);
    const lightAngle = star ? Math.atan2(star.y - body.y, star.x - body.x) : -2.2;
    if (body.kind === 'derelict') drawDerelict(ctx, body, p, z, t);
    else if (body.kind === 'relic') drawRelic(ctx, body, p, z, t);
    else if (body.kind === 'choir') drawChoir(ctx, body, p, z, t);
    else drawPlanet(ctx, body, p, z, lightAngle);
    if (body.known) drawSiteLabel(ctx, body, p, z, game.scan?.bodyId === body.id || game.targetId === body.id ? 14 : 0);
  }

  drawDriftPath(ctx, game, toScreen);
  drawParticles(ctx, game, toScreen, z);
  drawScan(ctx, game, toScreen, z, t);
  drawTarget(ctx, game, toScreen, z, t);
  drawTug(ctx, game.ship, toScreen(game.ship.x, game.ship.y), z, t);
  drawWaypoint(ctx, game, view, toScreen);
}

/** The dotted ballistic path: where the tug goes if the engines stay cold. */
function drawDriftPath(ctx, game, toScreen) {
  const ship = game.ship;
  if (Math.hypot(ship.vx, ship.vy) < 8) return;
  const points = predictDrift(ship, game.sector, 4, 0.1);
  for (let i = 1; i < points.length; i += 1) {
    const p = toScreen(points[i].x, points[i].y);
    ctx.fillStyle = `rgba(233, 220, 192, ${0.6 * (1 - i / points.length)})`;
    ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
  }
}

function drawParticles(ctx, game, toScreen, z) {
  for (const p of game.particles) {
    const s = toScreen(p.x, p.y);
    const k = 1 - p.age / p.life;
    if (p.kind === 'exhaust') ctx.fillStyle = `rgba(255, ${Math.round(150 + 90 * k)}, ${Math.round(90 + 120 * k)}, ${0.7 * k})`;
    else if (p.kind === 'retro') ctx.fillStyle = `rgba(255, 228, 180, ${0.6 * k})`;
    else if (p.kind === 'burst') ctx.fillStyle = `rgba(167, 226, 210, ${0.9 * k})`;
    else ctx.fillStyle = `rgba(255, 210, 140, ${k})`;
    const size = p.size * z * (p.kind === 'exhaust' ? 1 + (1 - k) * 1.5 : 1);
    ctx.fillRect(s.x - size / 2, s.y - size / 2, size, size);
  }
}

function drawScan(ctx, game, toScreen, z, t) {
  const ship = toScreen(game.ship.x, game.ship.y);
  for (const wave of game.waves) {
    const body = findBody(game.sector, wave.bodyId);
    if (!body) continue;
    const target = toScreen(body.x, body.y);
    const reach = Math.hypot(target.x - ship.x, target.y - ship.y);
    const k = wave.age / 1.4;
    ctx.strokeStyle = rgba(COLORS.teal, 0.7 * (1 - k));
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const a = Math.atan2(target.y - ship.y, target.x - ship.x);
    ctx.arc(ship.x, ship.y, reach * k, a - 0.5, a + 0.5);
    ctx.stroke();
  }
  if (!game.scan) return;
  const body = findBody(game.sector, game.scan.bodyId);
  const p = toScreen(body.x, body.y);
  const r = body.radius * z + 14;
  ctx.strokeStyle = rgba(COLORS.teal, 0.25);
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 5]);
  ctx.beginPath(); ctx.moveTo(ship.x, ship.y); ctx.lineTo(p.x, p.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = rgba(COLORS.teal, 0.25);
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = COLORS.teal;
  ctx.beginPath(); ctx.arc(p.x, p.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * game.scan.progress); ctx.stroke();
  // the sweep line turning across the disc
  const sweep = t * 4;
  ctx.strokeStyle = rgba(COLORS.teal, 0.55);
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(sweep) * r, p.y + Math.sin(sweep) * r); ctx.stroke();
  label(ctx, `scanning ${Math.floor(game.scan.progress * 100)}%`, p.x, p.y - r - 10, COLORS.teal, 'center');
  ctx.strokeStyle = rgba(COLORS.teal, 0.12);
  ctx.setLineDash([2, 6]);
  ctx.beginPath(); ctx.arc(ship.x, ship.y, scanReach(game) * z, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
}

function drawTarget(ctx, game, toScreen, z, t) {
  if (!game.targetId) return;
  const body = findBody(game.sector, game.targetId);
  if (!body || game.scan?.bodyId === body.id) return;
  const p = toScreen(body.x, body.y);
  const r = body.radius * z + 10 + Math.sin(t * 3) * 2;
  ctx.strokeStyle = COLORS.amber;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, a - 0.3, a + 0.3);
    ctx.stroke();
  }
}

/** The waypoint: a diamond where it lies, or an arrow at the screen edge pointing to it. */
function drawWaypoint(ctx, game, view, toScreen) {
  if (!game.waypoint) return;
  const p = toScreen(game.waypoint.x, game.waypoint.y);
  const d = Math.hypot(game.waypoint.x - game.ship.x, game.waypoint.y - game.ship.y);
  const margin = 40;
  const inside = p.x > margin && p.y > margin && p.x < view.w - margin && p.y < view.h - margin;
  ctx.strokeStyle = COLORS.gold;
  ctx.fillStyle = COLORS.gold;
  ctx.lineWidth = 1.5;
  if (inside) {
    if (game.waypoint.bodyId && (game.waypoint.bodyId === game.targetId || game.waypoint.bodyId === game.scan?.bodyId)) return;
    ctx.beginPath(); ctx.moveTo(p.x, p.y - 9); ctx.lineTo(p.x + 9, p.y); ctx.lineTo(p.x, p.y + 9); ctx.lineTo(p.x - 9, p.y); ctx.closePath(); ctx.stroke();
    return;
  }
  const cx = view.w / 2, cy = view.h / 2;
  const a = Math.atan2(p.y - cy, p.x - cx);
  // the edge marker rides the border of the open middle of the screen, clear of the instrument panels
  const left = Math.min(cx - 60, 330), right = Math.max(cx + 60, view.w - 350), top = 80, bottom = view.h - 64;
  const kx = Math.cos(a) > 0 ? (right - cx) / Math.cos(a) : (left - cx) / Math.cos(a);
  const ky = Math.sin(a) > 0 ? (bottom - cy) / Math.sin(a) : (top - cy) / Math.sin(a);
  const k = Math.min(Math.abs(kx), Math.abs(ky));
  const ex = cx + Math.cos(a) * k, ey = cy + Math.sin(a) * k;
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(a);
  ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -7); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
  const below = ey < cy;
  label(ctx, `waypoint ${formatDistance(d)}`, ex - Math.cos(a) * 30, ey + (below ? 26 : -16), COLORS.gold, Math.cos(a) > 0.3 ? 'right' : Math.cos(a) < -0.3 ? 'left' : 'center');
}

