// The dangers of the Reach: star heat close in, molten worlds, asteroid belts taken too fast,
// and nebulae that blind the scanner (but hide richer finds).

export function inNebula(sector, x, y) {
  return sector.nebulae.some((n) => Math.hypot(n.x - x, n.y - y) < n.radius * 0.8);
}

/** The hazards at (x, y) for a ship moving at `speed`: hull damage per second and which ones apply. */
export function hazardsAt(sector, x, y, speed) {
  let damage = 0;
  const found = { heat: false, belt: false, nebula: inNebula(sector, x, y) };
  for (const star of sector.stars) {
    const d = Math.hypot(star.x - x, star.y - y);
    const edge = star.radius * 1.9; // inside the innermost orbit, so every planet can be visited cool
    if (d < edge) {
      damage += star.heat * (1 - (d - star.radius) / (edge - star.radius));
      found.heat = true;
    }
  }
  for (const body of sector.bodies) {
    if (body.kind !== 'molten') continue;
    if (Math.hypot(body.x - x, body.y - y) < body.radius + 60) {
      damage += 5;
      found.heat = true;
    }
  }
  for (const belt of sector.belts) {
    const d = Math.hypot(belt.x - x, belt.y - y);
    if (Math.abs(d - belt.radius) < belt.width / 2) {
      found.belt = true;
      if (speed > 80) damage += (speed - 80) * 0.09;
    }
  }
  return { damage, ...found };
}
