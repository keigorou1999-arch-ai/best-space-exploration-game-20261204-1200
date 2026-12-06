// The chart's fog of war: a grid of cells, each charted once the tug's sensors have swept it.
import { FOG_CELL, WORLD } from './config.js';

export function createFog() {
  const cols = Math.ceil(WORLD.width / FOG_CELL);
  const rows = Math.ceil(WORLD.height / FOG_CELL);
  return { cols, rows, cells: new Uint8Array(cols * rows), charted: 0 };
}

export function revealAround(fog, x, y, radius) {
  const c0 = Math.max(0, Math.floor((x - radius) / FOG_CELL));
  const c1 = Math.min(fog.cols - 1, Math.floor((x + radius) / FOG_CELL));
  const r0 = Math.max(0, Math.floor((y - radius) / FOG_CELL));
  const r1 = Math.min(fog.rows - 1, Math.floor((y + radius) / FOG_CELL));
  for (let r = r0; r <= r1; r += 1) {
    for (let c = c0; c <= c1; c += 1) {
      const cx = (c + 0.5) * FOG_CELL, cy = (r + 0.5) * FOG_CELL;
      const index = r * fog.cols + c;
      if (fog.cells[index] === 0 && Math.hypot(cx - x, cy - y) < radius) {
        fog.cells[index] = 1;
        fog.charted += 1;
      }
    }
  }
}

export function isCharted(fog, x, y) {
  const c = Math.floor(x / FOG_CELL), r = Math.floor(y / FOG_CELL);
  if (c < 0 || r < 0 || c >= fog.cols || r >= fog.rows) return false;
  return fog.cells[r * fog.cols + c] === 1;
}

export const chartedShare = (fog) => fog.charted / fog.cells.length;
