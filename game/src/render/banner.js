// The discovery banner: a survey entry card that slides in when a scan completes, with the site's
// portrait, its name and kind, the data it earned and whatever else it gave up.
import { COLORS, FONTS } from '../config.js';
import { findBody } from '../sector.js';
import { paintedBody } from './planet-painter.js';
import { drawDerelict, drawRelic, drawChoir } from './sites.js';
import { label, panel, serif, text } from './draw-utils.js';

export const BANNER_SECONDS = 5;

export function drawBanner(ctx, game, view) {
  const banner = game.banner;
  if (!banner || banner.age > BANNER_SECONDS) return;
  const body = findBody(game.sector, banner.bodyId);
  const enter = Math.min(1, banner.age / 0.35);
  const leave = Math.min(1, (BANNER_SECONDS - banner.age) / 0.4);
  const ease = 1 - Math.pow(1 - Math.min(enter, leave), 3);
  const w = 560, h = 142 + banner.extra.length * 20;
  const x = view.w / 2 - w / 2;
  const y = 64 - (1 - ease) * 40;
  ctx.globalAlpha = ease;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = COLORS.teal;
  ctx.fillRect(x, y, Math.min(1, banner.age / 0.9) * w, 2);
  // portrait
  const cx = x + 74, cy = y + 72;
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 12, y + 12, 124, 118); ctx.clip();
  ctx.fillStyle = '#070b16';
  ctx.fillRect(x + 12, y + 12, 124, 118);
  if (body.kind === 'derelict') drawDerelict(ctx, body, { x: cx, y: cy }, 2.6, game.time);
  else if (body.kind === 'relic') drawRelic(ctx, body, { x: cx, y: cy }, 2.6, game.time);
  else if (body.kind === 'choir') drawChoir(ctx, body, { x: cx, y: cy }, 1.4, game.time);
  else {
    const star = game.sector.stars.find((s) => s.id === body.starId);
    const a = star ? Math.atan2(star.y - body.y, star.x - body.x) : -2.2;
    const img = paintedBody(body, Math.cos(a), Math.sin(a), 50);
    ctx.drawImage(img, cx - 50, cy - 50, 100, 100);
  }
  ctx.restore();
  ctx.strokeStyle = COLORS.rule;
  ctx.strokeRect(x + 12.5, y + 12.5, 123, 117);
  const tx = x + 152;
  label(ctx, 'new survey entry', tx, y + 28, COLORS.teal);
  label(ctx, `day ${game.day.toFixed(1)}`, x + w - 16, y + 28, COLORS.dim, 'right');
  text(ctx, banner.title, tx, y + 62, serif(30), COLORS.cream);
  text(ctx, banner.kind, tx, y + 86, `italic 16px ${FONTS.serif}`, COLORS.teal);
  text(ctx, `+${banner.value} data`, x + w - 16, y + 86, FONTS.monoBig, COLORS.amber, 'right');
  text(ctx, banner.note, tx, y + 112, FONTS.small, 'rgba(233, 220, 192, 0.8)');
  banner.extra.forEach((line, i) => {
    ctx.fillStyle = COLORS.gold;
    ctx.fillRect(tx, y + 128 + i * 20, 6, 6);
    text(ctx, line, tx + 14, y + 135 + i * 20, `600 13px ${FONTS.serif}`, COLORS.gold);
  });
  ctx.globalAlpha = 1;
}
