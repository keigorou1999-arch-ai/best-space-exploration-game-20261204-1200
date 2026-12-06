// Small drawing helpers shared by the HUD, the chart and the screens: instrument panels with
// hairline rules, labelled bars, and text that fits.
import { COLORS, FONTS } from '../config.js';

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export const rgba = (hex, alpha) => {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

/** A square instrument panel: translucent ink, a hairline border and corner ticks. */
export function panel(ctx, x, y, w, h, title = null) {
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = COLORS.rule;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.strokeStyle = COLORS.cream;
  ctx.beginPath();
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    ctx.moveTo(cx + 0.5 * dx, cy + 7 * dy);
    ctx.lineTo(cx + 0.5 * dx, cy + 0.5 * dy);
    ctx.lineTo(cx + 7 * dx, cy + 0.5 * dy);
  }
  ctx.stroke();
  if (title) {
    label(ctx, title, x + 12, y + 18, COLORS.dim);
    ctx.fillStyle = COLORS.rule;
    ctx.fillRect(x + 12, y + 25, w - 24, 1);
  }
}

/** Small spaced capitals, the voice of every label. */
export function label(ctx, text, x, y, color = COLORS.dim, align = 'left') {
  ctx.font = FONTS.label;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '1.5px';
  ctx.fillText(text.toUpperCase(), x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

export function text(ctx, value, x, y, font, color = COLORS.cream, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}

export const serif = (size, weight = 600) => `${weight} ${size}px ${FONTS.serif}`;

/** A segmented gauge: `share` of `w` filled in `color`, with quarter ticks. */
export function gauge(ctx, x, y, w, h, share, color) {
  ctx.fillStyle = 'rgba(233, 220, 192, 0.08)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, share)) * w, h);
  ctx.fillStyle = 'rgba(7, 11, 22, 0.7)';
  for (let i = 1; i < 10; i += 1) ctx.fillRect(Math.round(x + (w * i) / 10), y, 1, h);
}

/** Wrap `value` to lines no wider than `width` in the current font. */
export function wrapLines(ctx, value, width, font) {
  ctx.font = font;
  const words = value.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > width && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** A key cap, such as [E], drawn as a small outlined box with its letter. */
export function keyCap(ctx, key, x, y) {
  ctx.font = '600 11px "SF Mono", Menlo, monospace';
  const w = Math.max(18, ctx.measureText(key).width + 10);
  ctx.strokeStyle = COLORS.cream;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y - 12.5, w, 17);
  ctx.fillStyle = COLORS.cream;
  ctx.textAlign = 'center';
  ctx.fillText(key, x + w / 2 + 0.5, y);
  return w;
}
