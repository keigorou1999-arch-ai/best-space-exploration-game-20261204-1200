// Everything with a place in the Reach, drawn at its spot: stars with their glow and orbit rings,
// painted planets with atmospheres and rings, asteroid belts, derelict hulls, lattice fragments,
// the Choir, and the two stations.
import { COLORS, FONTS } from '../config.js';
import { KINDS } from '../kinds.js';
import { paintedBody } from './planet-painter.js';
import { label, rgba, text } from './draw-utils.js';

export function drawStar(ctx, star, p, scale) {
  const r = star.radius * scale;
  const glow = ctx.createRadialGradient(p.x, p.y, r * 0.6, p.x, p.y, r * 6);
  glow.addColorStop(0, rgba(star.color, 0.45));
  glow.addColorStop(0.25, rgba(star.color, 0.12));
  glow.addColorStop(1, rgba(star.color, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(p.x - r * 6, p.y - r * 6, r * 12, r * 12);
  const corona = ctx.createRadialGradient(p.x, p.y, r * 0.95, p.x, p.y, r * 1.7);
  corona.addColorStop(0, rgba(star.color, 0.55));
  corona.addColorStop(1, rgba(star.color, 0));
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 1.7, 0, Math.PI * 2);
  ctx.fill();
  // limb darkening: bright core falling to the star's own colour, then darker at the very edge
  const disc = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
  disc.addColorStop(0, '#ffffff');
  disc.addColorStop(0.35, star.core);
  disc.addColorStop(0.82, star.color);
  disc.addColorStop(1, rgba(star.color, 0.85));
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  // slow granulation: a few soft cells drifting over the face
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.clip();
  for (let i = 0; i < 9; i += 1) {
    const a = i * 2.39996, d = r * (0.25 + (i % 4) * 0.17);
    const cx = p.x + Math.cos(a) * d, cy = p.y + Math.sin(a) * d;
    const cell = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 0.32);
    cell.addColorStop(0, rgba(star.color, 0.22));
    cell.addColorStop(1, rgba(star.color, 0));
    ctx.fillStyle = cell;
    ctx.fillRect(cx - r * 0.32, cy - r * 0.32, r * 0.64, r * 0.64);
  }
  ctx.restore();
}

export function drawOrbit(ctx, p, radius) {
  ctx.strokeStyle = 'rgba(233, 220, 192, 0.07)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
  ctx.stroke();
}

function drawRingHalf(ctx, body, p, scale, front) {
  const R = body.radius * scale;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(body.tilt * 0.6 - 0.25);
  ctx.scale(1, 0.3);
  const bands = [[1.35, 0.28, 3], [1.55, 0.5, 6], [1.78, 0.32, 4], [1.95, 0.18, 2]];
  for (const [k, alpha, width] of bands) {
    ctx.strokeStyle = `rgba(224, 214, 186, ${alpha})`;
    ctx.lineWidth = width * scale / 0.3 * 0.3;
    ctx.beginPath();
    ctx.arc(0, 0, R * k, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** A painted planet or moon at screen point p; `lightAngle` points toward its star. */
export function drawPlanet(ctx, body, p, scale, lightAngle) {
  const R = body.radius * scale;
  if (body.kind === 'ringed') drawRingHalf(ctx, body, p, scale, false);
  if (body.kind === 'ocean' || body.kind === 'gas' || body.kind === 'ringed') {
    const atmo = ctx.createRadialGradient(p.x, p.y, R * 0.9, p.x, p.y, R * 1.25);
    const tint = body.kind === 'ocean' ? '#8fc8e8' : KINDS[body.kind].palette[1];
    atmo.addColorStop(0, rgba(tint, 0.35));
    atmo.addColorStop(1, rgba(tint, 0));
    ctx.fillStyle = atmo;
    ctx.beginPath();
    ctx.arc(p.x, p.y, R * 1.25, 0, Math.PI * 2);
    ctx.fill();
  }
  const image = paintedBody(body, Math.cos(lightAngle), Math.sin(lightAngle));
  ctx.drawImage(image, p.x - R, p.y - R, R * 2, R * 2);
  if (body.kind === 'ringed') drawRingHalf(ctx, body, p, scale, true);
}

export function drawDerelict(ctx, body, p, scale, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(t * 0.15 + body.seed);
  ctx.scale(scale * 1.3, scale * 1.3);
  ctx.fillStyle = '#6b6a66';
  ctx.strokeStyle = '#2a2a2c';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-14, -4); ctx.lineTo(6, -5); ctx.lineTo(9, -1); ctx.lineTo(3, 2); ctx.lineTo(5, 5); ctx.lineTo(-12, 5); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#a0552e';
  ctx.fillRect(-10, -4, 3, 9);
  ctx.fillStyle = '#4b4a47';
  ctx.fillRect(10, -7, 6, 4);
  ctx.strokeStyle = '#8b8a84';
  ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-20, -3); ctx.stroke();
  ctx.restore();
}

export function drawRelic(ctx, body, p, scale, t, color = COLORS.gold) {
  const R = body.radius * scale;
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.2 + body.seed);
  const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, R * 3);
  glow.addColorStop(0, rgba(color, 0.35 + pulse * 0.2));
  glow.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(p.x - R * 3, p.y - R * 3, R * 6, R * 6);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.3;
  for (let ring = 0; ring < 2; ring += 1) {
    ctx.beginPath();
    for (let i = 0; i <= 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + t * (ring ? -0.4 : 0.3);
      const r = R * (ring ? 0.55 : 1);
      if (i === 0) ctx.moveTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
      else ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
    }
    ctx.stroke();
  }
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + t * 0.3;
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + Math.cos(a) * R, p.y + Math.sin(a) * R);
  }
  ctx.stroke();
}

export function drawChoir(ctx, body, p, scale, t) {
  const R = body.radius * scale;
  for (let i = 0; i < 4; i += 1) {
    const k = ((t * 0.35 + i / 4) % 1);
    ctx.strokeStyle = `rgba(167, 226, 210, ${0.5 * (1 - k)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, R * (1 + k * 4), 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2 + t * 0.2;
    drawRelic(ctx, { radius: 7, seed: i }, { x: p.x + Math.cos(a) * R, y: p.y + Math.sin(a) * R }, scale, t, '#a7e2d2');
  }
}

export function drawStation(ctx, station, p, scale, t) {
  const R = station.radius * scale;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (station.full) {
    ctx.rotate(t * 0.12);
    ctx.strokeStyle = '#cfc6b2';
    ctx.lineWidth = 5 * scale;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2 * scale;
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R); ctx.stroke();
    }
    ctx.fillStyle = '#8f8a7d';
    ctx.fillRect(-7 * scale, -7 * scale, 14 * scale, 14 * scale);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.fillStyle = i % 3 === 0 ? COLORS.amber : '#f6e7c4';
      ctx.fillRect(Math.cos(a) * R - 1.5, Math.sin(a) * R - 1.5, 3, 3);
    }
  } else {
    ctx.strokeStyle = '#bdb5a2';
    ctx.lineWidth = 3 * scale;
    ctx.beginPath(); ctx.moveTo(-R, 0); ctx.lineTo(R, 0); ctx.moveTo(0, -R * 1.4); ctx.lineTo(0, R * 0.6); ctx.stroke();
    ctx.fillStyle = '#7f7a6f';
    ctx.fillRect(-R - 6 * scale, -5 * scale, 10 * scale, 10 * scale);
    ctx.fillRect(R - 4 * scale, -5 * scale, 10 * scale, 10 * scale);
    ctx.fillStyle = Math.sin(t * 3) > 0 ? COLORS.rose : '#5a2a24';
    ctx.beginPath(); ctx.arc(0, -R * 1.4, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawBelt(ctx, belt, toScreen, scale, view) {
  for (const rock of belt.rocks) {
    const p = toScreen(rock.x, rock.y);
    if (p.x < -10 || p.y < -10 || p.x > view.w + 10 || p.y > view.h + 10) continue;
    const s = Math.max(1, rock.size * scale);
    ctx.fillStyle = `rgba(${Math.round(150 * rock.shade)}, ${Math.round(138 * rock.shade)}, ${Math.round(122 * rock.shade)}, 1)`;
    ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
  }
}

/** The name under a site, and its kind once scanned (or "unscanned"). */
export function drawSiteLabel(ctx, body, p, scale, push = 0) {
  const y = p.y + body.radius * scale * (body.kind === 'ringed' ? 1.2 : 1) + 16 + push;
  text(ctx, body.name, p.x, y, `600 13px ${FONTS.serif}`, body.scanned ? COLORS.cream : 'rgba(233, 220, 192, 0.75)', 'center');
  label(ctx, body.scanned ? KINDS[body.kind].label : 'unscanned', p.x, y + 14, body.scanned ? COLORS.teal : COLORS.dim, 'center');
}
