// The sky behind the Reach: a faint band of the galaxy, three layers of parallax stars and the
// nebulae drawn as soft overlapping clouds in the world.
import { makeRng } from '../rng.js';
import { fbm3 } from '../noise.js';
import { rgba } from './draw-utils.js';

const TILE = 1600;
let layers = null;
let band = null;

function buildLayers() {
  const rng = makeRng(99);
  const make = (count, depth, size, alpha) => Array.from({ length: count }, () => ({
    x: rng() * TILE, y: rng() * TILE, size: size * (0.5 + rng()), alpha: alpha * (0.4 + rng() * 0.6),
    tint: rng() < 0.15 ? '#ffd6a8' : rng() < 0.25 ? '#c8dcff' : '#f4efe4', depth,
  }));
  layers = [make(420, 0.06, 0.8, 0.55), make(220, 0.16, 1.1, 0.7), make(90, 0.32, 1.5, 0.9)];
}

/** The galaxy band: a diagonal haze painted once from noise into a small canvas and stretched. */
function buildBand() {
  const size = 256;
  band = document.createElement('canvas');
  band.width = size;
  band.height = size;
  const g = band.getContext('2d');
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / size, v = y / size;
      const across = Math.abs(v - (0.25 + u * 0.5)) * 4.2;
      const n = fbm3(u * 5, v * 5, 0.5, 31, 5);
      const a = Math.max(0, 1 - across) * (0.35 + n * 0.9) * 0.22;
      const i = (y * size + x) * 4;
      img.data[i] = 150 + n * 60;
      img.data[i + 1] = 140 + n * 40;
      img.data[i + 2] = 170;
      img.data[i + 3] = a * 255;
    }
  }
  g.putImageData(img, 0, 0);
}

export function drawSky(ctx, view, camera) {
  if (!layers) buildLayers();
  if (!band) buildBand();
  ctx.fillStyle = '#070b16';
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.globalAlpha = 1;
  const bx = -(camera.x * 0.02) % 200 - 200;
  const by = -(camera.y * 0.02) % 200 - 200;
  ctx.drawImage(band, bx, by, view.w + 400, view.h + 400);
  for (const layer of layers) {
    for (const star of layer) {
      const x = ((star.x - camera.x * star.depth) % TILE + TILE) % TILE;
      const y = ((star.y - camera.y * star.depth) % TILE + TILE) % TILE;
      for (let ox = x; ox < view.w; ox += TILE) {
        for (let oy = y; oy < view.h; oy += TILE) {
          ctx.globalAlpha = star.alpha;
          ctx.fillStyle = star.tint;
          ctx.fillRect(ox, oy, star.size, star.size);
        }
      }
    }
  }
  ctx.globalAlpha = 1;
}

/** Nebulae in world space; `toScreen` maps world points, `scale` is pixels per world unit. */
export function drawNebulae(ctx, nebulae, toScreen, scale, view) {
  for (const n of nebulae) {
    const c = toScreen(n.x, n.y);
    const r = n.radius * scale * 1.3;
    if (c.x + r < 0 || c.y + r < 0 || c.x - r > view.w || c.y - r > view.h) continue;
    for (const puff of n.puffs) {
      const px = c.x + puff.dx * scale, py = c.y + puff.dy * scale, pr = puff.radius * scale;
      const grad = ctx.createRadialGradient(px, py, 0, px, py, pr);
      grad.addColorStop(0, rgba(n.tint, puff.alpha * 1.6));
      grad.addColorStop(0.6, rgba(n.tint, puff.alpha * 0.7));
      grad.addColorStop(1, rgba(n.tint, 0));
      ctx.fillStyle = grad;
      ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    }
  }
}
