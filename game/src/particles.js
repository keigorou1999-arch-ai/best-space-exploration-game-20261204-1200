// Exhaust that trails behind the tug (so drift is visible), impact sparks, discovery bursts and
// the expanding rings of a scan sweep. Seeded, so screenshot scenes are repeatable.

const MAX_PARTICLES = 700;

function push(game, particle) {
  if (game.particles.length >= MAX_PARTICLES) game.particles.shift();
  game.particles.push(particle);
}

export function spawnExhaust(game, ship, dt) {
  const rng = game.fx;
  const count = Math.ceil((ship.thrust > 1 ? 70 : 40) * dt);
  const back = ship.retro ? 1 : -1;
  const dir = ship.retro ? Math.atan2(ship.vy, ship.vx) : ship.angle;
  for (let i = 0; i < count; i += 1) {
    const side = rng() < 0.5 ? -1 : 1;
    const ox = Math.cos(ship.angle) * -18 - Math.sin(ship.angle) * 9 * side;
    const oy = Math.sin(ship.angle) * -18 + Math.cos(ship.angle) * 9 * side;
    const spread = (rng() - 0.5) * 0.5;
    const speed = 120 + rng() * 80;
    push(game, {
      x: ship.x + (ship.retro ? Math.cos(dir) * 16 : ox), y: ship.y + (ship.retro ? Math.sin(dir) * 16 : oy),
      vx: ship.vx + Math.cos(dir + spread) * speed * back,
      vy: ship.vy + Math.sin(dir + spread) * speed * back,
      age: 0, life: 0.6 + rng() * 0.6, size: 1.5 + rng() * 2, kind: ship.retro ? 'retro' : 'exhaust',
    });
  }
}

export function spawnSparks(game, x, y, count) {
  const rng = game.fx;
  for (let i = 0; i < count; i += 1) {
    const a = rng() * Math.PI * 2, s = 60 + rng() * 160;
    push(game, { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, age: 0, life: 0.4 + rng() * 0.5, size: 1.5, kind: 'spark' });
  }
}

export function spawnBurst(game, x, y, radius) {
  const rng = game.fx;
  for (let i = 0; i < 90; i += 1) {
    const a = (i / 90) * Math.PI * 2 + rng() * 0.05;
    const s = 50 + rng() * 70;
    push(game, { x: x + Math.cos(a) * radius, y: y + Math.sin(a) * radius, vx: Math.cos(a) * s, vy: Math.sin(a) * s, age: 0, life: 1.2 + rng() * 0.8, size: 1.6, kind: 'burst' });
  }
}

export function stepParticles(game, dt) {
  for (const p of game.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 0.6 * dt;
    p.vy *= 1 - 0.6 * dt;
  }
  game.particles = game.particles.filter((p) => p.age < p.life);
  for (const w of game.waves) w.age += dt;
  game.waves = game.waves.filter((w) => w.age < 1.4);
}
