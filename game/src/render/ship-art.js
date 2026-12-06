// The Tern-4 survey tug, drawn nose along +x: a long cream spine, a sensor dish on the bow, a
// habitat block with an amber survey stripe and twin engine pods whose flames flicker with thrust.
import { COLORS } from '../config.js';

function flame(ctx, x, y, length, t, seed) {
  const flicker = 0.8 + 0.2 * Math.sin(t * 47 + seed) + 0.1 * Math.sin(t * 91 + seed * 3);
  const L = length * flicker;
  const grad = ctx.createLinearGradient(x, y, x - L, y);
  grad.addColorStop(0, 'rgba(255, 246, 220, 0.95)');
  grad.addColorStop(0.3, 'rgba(255, 190, 100, 0.85)');
  grad.addColorStop(1, 'rgba(240, 120, 60, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x, y - 3);
  ctx.quadraticCurveTo(x - L * 0.5, y - 3.5, x - L, y);
  ctx.quadraticCurveTo(x - L * 0.5, y + 3.5, x, y + 3);
  ctx.closePath();
  ctx.fill();
}

/** Draw the tug at screen point p, scaled by `scale`; `ship.thrust` and `ship.retro` light the engines. */
export function drawTug(ctx, ship, p, scale, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ship.angle);
  ctx.scale(scale * 1.35, scale * 1.35);
  if (ship.thrust > 0) {
    const length = ship.thrust > 1 ? 34 : 20;
    flame(ctx, -19, -7, length, t, 1);
    flame(ctx, -19, 7, length, t, 2);
  }
  if (ship.retro) {
    ctx.fillStyle = 'rgba(255, 220, 160, 0.8)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(6, side * 6);
      ctx.lineTo(13, side * 12);
      ctx.lineTo(9, side * 5);
      ctx.fill();
    }
  }
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#1b1a18';
  // engine pods and their struts
  ctx.fillStyle = '#5d5b56';
  ctx.fillRect(-12, -6.5, 4, 13);
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#4a4844';
    ctx.fillRect(-20, side * 7 - 2.5, 10, 5);
    ctx.strokeRect(-20, side * 7 - 2.5, 10, 5);
    ctx.fillStyle = COLORS.amber;
    ctx.fillRect(-21, side * 7 - 2, 1.5, 4);
  }
  // spine
  ctx.fillStyle = '#e6dac0';
  ctx.fillRect(-16, -2.5, 28, 5);
  ctx.strokeRect(-16, -2.5, 28, 5);
  // habitat block with survey stripe
  ctx.fillStyle = '#efe4cb';
  ctx.beginPath();
  ctx.moveTo(-6, -6); ctx.lineTo(6, -6); ctx.lineTo(9, -3); ctx.lineTo(9, 3); ctx.lineTo(6, 6); ctx.lineTo(-6, 6); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = COLORS.amber;
  ctx.fillRect(-2, -6, 3, 12);
  ctx.fillStyle = '#2b3a4a';
  ctx.fillRect(5, -2, 3, 4);
  // bow sensor dish
  ctx.fillStyle = '#d9cfb8';
  ctx.beginPath();
  ctx.ellipse(15, 0, 3, 6, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3c4a56';
  ctx.beginPath();
  ctx.ellipse(16, 0, 1.4, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e6dac0';
  ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(23, 0); ctx.stroke();
  ctx.restore();
}
