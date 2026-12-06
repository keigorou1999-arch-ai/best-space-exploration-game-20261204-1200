// Builds the Halvard Reach from a seed: two stations, about fifteen star systems with their
// planets and moons, two asteroid belts, nebulae, cold derelict hulls, three lattice fragments
// and the hidden signal source they point to (the Choir).
import { WORLD } from './config.js';
import { between, makeRng, pickWeighted } from './rng.js';
import { KINDS, STAR_CLASSES } from './kinds.js';
import { DERELICT_NAMES, HOME_NAME, RELAY_NAME, RELIC_NAMES, moonName, planetName, systemName } from './names.js';

const SYSTEM_TARGET = 15;
const SYSTEM_SPACING = 1250;

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function generateSector(seed) {
  const rng = makeRng(seed);
  const width = WORLD.width;
  const height = WORLD.height;
  const stations = [
    { id: 'tallow', name: HOME_NAME, x: 900, y: height * 0.52, radius: 34, full: true },
    { id: 'brine', name: RELAY_NAME, x: width * 0.5, y: height * 0.34 + between(rng, -150, 150), radius: 22, full: false },
  ];
  const choirPoint = { x: width * 0.94, y: height * (0.3 + rng() * 0.12) };
  const stars = placeSystems(rng, stations, choirPoint);
  const bodies = [];
  for (const star of stars) addPlanets(rng, star, bodies);
  const belts = placeBelts(rng, stars, bodies);
  const nebulae = placeNebulae(rng, stations);
  const deep = placeDeepSites(rng, stars, bodies, stations, choirPoint);
  bodies.push(...deep);
  linkTraces(bodies);
  for (const body of bodies) body.inNebula = nebulae.some((n) => dist(n, body) < n.radius * 0.8);
  return { width, height, stations, stars, bodies, belts, nebulae };
}

function makeStar(rng, id, x, y, used) {
  const cls = pickWeighted(rng, Object.fromEntries(Object.entries(STAR_CLASSES).map(([k, v]) => [k, v.weight])));
  const info = STAR_CLASSES[cls];
  return { id, name: systemName(rng, used), cls, x, y, radius: info.radius, mass: 110 * info.radius * info.radius, color: info.color, core: info.core, heat: info.heat };
}

function placeSystems(rng, stations, choirPoint) {
  const used = new Set();
  const stars = [];
  const home = stations[0];
  // Two near systems so the first flight has somewhere to go, then the rest scattered.
  const fixed = [
    { x: home.x + 1350, y: home.y - 750 },
    { x: home.x + 1150, y: home.y + 1150 },
  ];
  for (const point of fixed) stars.push(makeStar(rng, `s${stars.length}`, point.x, point.y, used));
  for (let attempt = 0; attempt < 5000 && stars.length < SYSTEM_TARGET; attempt += 1) {
    const point = { x: between(rng, 550, WORLD.width - 550), y: between(rng, 500, WORLD.height - 500) };
    if (stars.some((s) => dist(s, point) < SYSTEM_SPACING)) continue;
    if (stations.some((s) => dist(s, point) < 1000)) continue;
    if (dist(point, choirPoint) < 1300) continue;
    stars.push(makeStar(rng, `s${stars.length}`, point.x, point.y, used));
  }
  return stars;
}

function chooseKind(rng, orbitIndex, star) {
  const warm = star.cls === 'amber' || star.cls === 'white';
  if (orbitIndex === 0) return pickWeighted(rng, { molten: 0.35, barren: 0.45, ocean: warm ? 0.2 : 0.04 });
  if (orbitIndex === 1) return pickWeighted(rng, { barren: 0.25, ocean: warm ? 0.18 : 0.05, gas: 0.3, ringed: 0.15, ice: 0.12 });
  return pickWeighted(rng, { gas: 0.35, ringed: 0.25, ice: 0.4 });
}

function makeBody(rng, fields) {
  const kind = KINDS[fields.kind];
  const radius = Math.round(between(rng, kind.radius[0], kind.radius[1]));
  return {
    known: false, scanned: false, hidden: false, special: null, inNebula: false,
    radius,
    mass: kind.gravity * radius * radius,
    harvestLeft: kind.harvest > 0 ? (fields.kind === 'ice' ? 70 : 120) : 0,
    seed: Math.floor(rng() * 1e9),
    tilt: between(rng, -0.5, 0.5),
    ...fields,
  };
}

const insideFrame = (x, y) => x > 150 && y > 150 && x < WORLD.width - 150 && y < WORLD.height - 150;

function addPlanets(rng, star, bodies) {
  const count = 1 + Math.floor(rng() * 4);
  let orbit = star.radius + 170;
  for (let index = 0; index < count; index += 1) {
    const kind = chooseKind(rng, index, star);
    let angle = rng() * Math.PI * 2;
    // Keep every planet inside the charted frame: swing it round its star if it would fall off the edge.
    for (let turn = 0; turn < 8 && !insideFrame(star.x + Math.cos(angle) * orbit, star.y + Math.sin(angle) * orbit); turn += 1) angle += Math.PI / 4;
    const planet = makeBody(rng, {
      id: `${star.id}p${index}`, name: planetName(star.name, index), kind, starId: star.id, orbit,
      x: star.x + Math.cos(angle) * orbit, y: star.y + Math.sin(angle) * orbit,
    });
    bodies.push(planet);
    if ((kind === 'gas' || kind === 'ringed') && rng() < 0.6) {
      const moonAngle = rng() * Math.PI * 2;
      const moonOrbit = planet.radius * 2.4 + 40;
      bodies.push(makeBody(rng, {
        id: `${planet.id}m`, name: moonName(planet.name), kind: 'ice', starId: star.id, parentId: planet.id, orbit: moonOrbit,
        x: planet.x + Math.cos(moonAngle) * moonOrbit, y: planet.y + Math.sin(moonAngle) * moonOrbit,
      }));
    }
    orbit += between(rng, 150, 210) + planet.radius;
  }
}

function placeBelts(rng, stars, bodies) {
  const belts = [];
  const hosts = stars.filter((s) => bodies.filter((b) => b.starId === s.id && !b.parentId).length >= 2).slice(2, 4);
  for (const star of hosts) {
    const orbits = bodies.filter((b) => b.starId === star.id && !b.parentId).map((b) => b.orbit);
    const radius = (orbits[0] + orbits[1]) / 2;
    const rocks = [];
    for (let i = 0; i < 320; i += 1) {
      const a = rng() * Math.PI * 2;
      const r = radius + between(rng, -40, 40) + between(rng, -15, 15);
      rocks.push({ x: star.x + Math.cos(a) * r, y: star.y + Math.sin(a) * r, size: between(rng, 1.2, 4.2), shade: between(rng, 0.45, 0.9) });
    }
    belts.push({ starId: star.id, x: star.x, y: star.y, radius, width: 90, rocks });
  }
  return belts;
}

const NEBULA_TINTS = ['#5b4a7a', '#3e6a6e', '#7a4a52', '#4a5a7a'];

function placeNebulae(rng, stations) {
  const nebulae = [];
  for (let attempt = 0; attempt < 200 && nebulae.length < 5; attempt += 1) {
    const n = { x: between(rng, 1500, WORLD.width - 600), y: between(rng, 500, WORLD.height - 500), radius: between(rng, 650, 1050) };
    if (stations.some((s) => dist(s, n) < n.radius + 200)) continue;
    if (nebulae.some((o) => dist(o, n) < o.radius + n.radius * 0.6)) continue;
    const puffs = [];
    for (let i = 0; i < 12; i += 1) {
      const a = rng() * Math.PI * 2;
      const r = rng() * n.radius * 0.55;
      puffs.push({ dx: Math.cos(a) * r, dy: Math.sin(a) * r, radius: n.radius * between(rng, 0.35, 0.65), alpha: between(rng, 0.05, 0.11) });
    }
    nebulae.push({ ...n, tint: NEBULA_TINTS[nebulae.length % NEBULA_TINTS.length], puffs });
  }
  return nebulae;
}

/** Nudge a point until it is clear of every star system. */
function clearOfSystems(rng, point, stars) {
  for (let tries = 0; tries < 60; tries += 1) {
    if (stars.every((s) => dist(s, point) > 900)) return point;
    point = { x: point.x + between(rng, -300, 300), y: point.y + between(rng, -300, 300) };
  }
  return point;
}

function placeDeepSites(rng, stars, bodies, stations, choirPoint) {
  const W = WORLD.width, H = WORLD.height;
  const sites = [];
  const relicSpots = [{ x: W * 0.6, y: H * 0.09 }, { x: W * 0.42, y: H * 0.89 }, { x: W * 0.8, y: H * 0.84 }];
  relicSpots.forEach((spot, index) => {
    const p = clearOfSystems(rng, { x: spot.x + between(rng, -200, 200), y: spot.y + between(rng, -120, 120) }, stars);
    sites.push(makeBody(rng, { id: `relic${index}`, name: RELIC_NAMES[index], kind: 'relic', x: p.x, y: p.y, hidden: true, special: { type: 'bearing' } }));
  });
  sites.push(makeBody(rng, { id: 'choir', name: 'The Choir', kind: 'choir', x: choirPoint.x, y: choirPoint.y, hidden: true, special: { type: 'finale' } }));
  // Five derelicts: three cold hulls whose logs point at the lattice fragments, two with salvage.
  const specials = [
    { type: 'trace', targetId: 'relic0' },
    { type: 'trace', targetId: 'relic1' },
    { type: 'trace', targetId: 'relic2' },
    { type: 'cache', fuel: 40 },
    { type: 'repair', hull: 35 },
  ];
  const anchors = [{ x: W * 0.36, y: H * 0.18 }, { x: W * 0.27, y: H * 0.8 }, { x: W * 0.66, y: H * 0.62 }, { x: W * 0.3, y: H * 0.45 }, { x: W * 0.72, y: H * 0.3 }];
  anchors.forEach((anchor, index) => {
    const p = clearOfSystems(rng, { x: anchor.x + between(rng, -250, 250), y: anchor.y + between(rng, -250, 250) }, stars);
    const away = stations.every((s) => dist(s, p) > 700) ? p : { x: p.x + 800, y: p.y };
    sites.push(makeBody(rng, { id: `wreck${index}`, name: DERELICT_NAMES[index], kind: 'derelict', x: away.x, y: away.y, hidden: index < 3, special: specials[index] }));
  });
  return sites;
}

/** Each cold hull is pointed at by the nearest ordinary planet: scanning it picks up the hull's beacon echo. */
function linkTraces(bodies) {
  const hidden = bodies.filter((b) => b.kind === 'derelict' && b.hidden);
  for (const hull of hidden) {
    let best = null;
    for (const body of bodies) {
      if (body.special || body.kind === 'derelict' || body.kind === 'relic' || body.kind === 'choir') continue;
      if (best === null || dist(body, hull) < dist(best, hull)) best = body;
    }
    if (best) best.special = { type: 'trace', targetId: hull.id };
  }
}

export const findBody = (sector, id) => sector.bodies.find((b) => b.id === id) ?? null;
export const findStation = (sector, id) => sector.stations.find((s) => s.id === id) ?? null;
export const starOf = (sector, body) => sector.stars.find((s) => s.id === body.starId) ?? null;
