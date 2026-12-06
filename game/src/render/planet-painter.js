// Paints each planet once, pixel by pixel, as a lit sphere: noise-driven surfaces for every kind
// (craters, ice cracks, lava rifts, oceans with clouds, banded giants), lit from its own star.
import { fbm3 } from '../noise.js';
import { KINDS } from '../kinds.js';
import { hexToRgb } from './draw-utils.js';

const cache = new Map();

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** Surface colour and glow of `kind` at unit-sphere point (x, y, z); `lat` runs pole to pole. */
function surface(kind, pal, x, y, z, lat, seed, craters) {
  const n = fbm3(x * 2.2 + 11, y * 2.2, z * 2.2, seed, 5);
  if (kind === 'barren') {
    let c = mix(pal[0], pal[1], clamp01(n * 1.6 - 0.25));
    c = mix(c, pal[2], clamp01((fbm3(x * 6, y * 6, z * 6, seed + 4, 3) - 0.55) * 3));
    for (const cr of craters) {
      const d = Math.hypot(x - cr.x, y - cr.y, z - cr.z);
      if (d < cr.r) {
        const t = d / cr.r;
        c = mix(c, t > 0.78 ? pal[2] : pal[0], t > 0.78 ? 0.45 : 0.35 * (1 - t * 0.5));
      }
    }
    return { c };
  }
  if (kind === 'ice') {
    let c = mix(pal[0], pal[1], clamp01(n * 1.5 - 0.2));
    c = mix(c, pal[2], clamp01((Math.abs(lat) - 0.55) * 3));
    const crack = Math.abs(fbm3(x * 4, y * 4, z * 4, seed + 7, 4) - 0.5);
    if (crack < 0.03) c = mix(c, [70, 110, 140], 0.6 * (1 - crack / 0.03));
    return { c };
  }
  if (kind === 'molten') {
    const c = mix(pal[0], pal[1], clamp01(n * 1.4 - 0.2));
    const rift = Math.abs(fbm3(x * 3.5, y * 3.5, z * 3.5, seed + 9, 4) - 0.5);
    const glow = rift < 0.05 ? 1 - rift / 0.05 : 0;
    return { c, glow: glow > 0 ? mix(pal[2], [255, 236, 170], glow * 0.6).map((v) => v * glow) : null };
  }
  if (kind === 'ocean') {
    let c;
    if (n > 0.6) c = mix(pal[2], [92, 122, 70], clamp01(fbm3(x * 5, y * 5, z * 5, seed + 2, 3) * 1.4 - 0.3));
    else c = mix(pal[0], pal[1], clamp01((n - 0.3) / 0.3));
    c = mix(c, [236, 240, 236], clamp01((Math.abs(lat) - 0.78) * 5));
    const cloud = fbm3(x * 3 + 5, y * 5, z * 3, seed + 5, 4);
    c = mix(c, [240, 242, 238], clamp01((cloud - 0.55) * 3) * 0.85);
    return { c };
  }
  // gas and ringed giants: bands warped by turbulence, and one storm
  const warp = fbm3(x * 2.5, y * 2.5, z * 2.5, seed + 3, 4);
  const band = 0.5 + 0.5 * Math.sin((lat * 7 + warp * 1.8) * Math.PI);
  let c = mix(pal[0], pal[1], band);
  c = mix(c, pal[2], clamp01((fbm3(x * 8, y * 2, z * 8, seed + 6, 3) - 0.55) * 2.2));
  const storm = Math.hypot((x - 0.35) * 1.4, (lat - 0.3) * 3, z - 0.85);
  if (storm < 0.22) c = mix(c, pal[2], 0.7 * (1 - storm / 0.22));
  return { c };
}

/**
 * The body's painted sphere as a canvas 2R across, lit from direction (lx, ly) in the plane.
 * `pixelRadius` paints it larger than its world size, for close-ups such as the discovery card.
 */
export function paintedBody(body, lx, ly, pixelRadius = body.radius * 1.5) {
  const R = Math.max(8, Math.round(pixelRadius));
  const key = `${body.id}@${R}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const kind = KINDS[body.kind];
  const pal = kind.palette.map(hexToRgb);
  const size = R * 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  const img = g.createImageData(size, size);
  const lz = 0.55;
  const ll = Math.hypot(lx, ly, lz);
  const L = [lx / ll, ly / ll, lz / ll];
  const craters = [];
  let s = body.seed;
  const next = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296);
  for (let i = 0; i < 9; i += 1) {
    const u = next() * 2 - 1, a = next() * Math.PI * 2, k = Math.sqrt(1 - u * u);
    craters.push({ x: k * Math.cos(a), y: u, z: k * Math.sin(a), r: 0.08 + next() * 0.18 });
  }
  const ct = Math.cos(body.tilt), st = Math.sin(body.tilt);
  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      const nx = (px + 0.5 - R) / R, ny = (py + 0.5 - R) / R;
      const r2 = nx * nx + ny * ny;
      if (r2 > 1) continue;
      const nz = Math.sqrt(1 - r2);
      const lat = ny * ct + nx * st;
      const { c, glow } = surface(body.kind, pal, nx, ny, nz, lat, body.seed % 100000, craters);
      const diffuse = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
      const light = (0.07 + 0.93 * Math.pow(diffuse, 0.85)) * (0.78 + 0.22 * nz);
      const i = (py * size + px) * 4;
      img.data[i] = Math.min(255, c[0] * light + (glow ? glow[0] : 0));
      img.data[i + 1] = Math.min(255, c[1] * light + (glow ? glow[1] : 0));
      img.data[i + 2] = Math.min(255, c[2] * light + (glow ? glow[2] : 0));
      img.data[i + 3] = 255 * clamp01((1 - Math.sqrt(r2)) * R * 1.2);
    }
  }
  g.putImageData(img, 0, 0);
  cache.set(key, canvas);
  return canvas;
}
