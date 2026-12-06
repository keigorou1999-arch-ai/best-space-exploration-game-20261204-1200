// Long Sounding: boots the canvas, runs the fixed-step game loop and routes keys and clicks to
// the mode in play (title, flight, chart, docked, report). ?shot=<scene> draws a screenshot scene.
import { WORLD } from './config.js';
import { createGame } from './state.js';
import { createInput, flightControls } from './input.js';
import { createAudio } from './audio.js';
import { followShip, screenToWorld, zoomCamera } from './camera.js';
import { callTow, stepFlight } from './flight.js';
import { beginScan } from './scanner.js';
import { stepParticles, spawnBurst } from './particles.js';
import { buyService, dock, dockCandidate, undock } from './station.js';
import { addLog } from './log.js';
import { findBody } from './sector.js';
import { drawFrame } from './render/frame.js';
import { chartFrame, chartToWorld } from './render/chart.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || WORLD.seed;
const view = { w: 0, h: 0 };
let game = createGame(seed);
const input = createInput(canvas);
const audio = createAudio();

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  view.w = window.innerWidth;
  view.h = window.innerHeight;
  canvas.width = Math.round(view.w * dpr);
  canvas.height = Math.round(view.h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function say(text) {
  if (status.textContent !== text) status.textContent = text;
}

/** Click in flight: target the site nearest the pointer, if one is close enough on screen. */
function targetUnderPointer(click) {
  const world = screenToWorld(game.camera, view, click.x, click.y);
  let best = null, bestD = 40 / game.camera.zoom;
  for (const body of game.sector.bodies) {
    if (!body.known) continue;
    const d = Math.hypot(body.x - world.x, body.y - world.y) - body.radius;
    if (d < bestD) { best = body; bestD = d; }
  }
  game.targetId = best ? best.id : null;
  if (best) game.waypoint = { x: best.x, y: best.y, bodyId: best.id };
}

function updateTitle() {
  game.camera.x += 14 * STEP;
  if (input.wasPressed('Enter', 'Space')) {
    audio.unlock();
    game.mode = 'flight';
    addLog(game, 'Contract signed', 'Fifty days to chart the Reach. Sell data at Tallow Station.', 'trade');
  }
}

function updateFlight(dt) {
  if (input.wasPressed('KeyP')) game.paused = !game.paused;
  if (game.paused) return;
  if (input.wasPressed('KeyM', 'Tab')) { game.mode = 'chart'; return; }
  if (input.wasPressed('KeyE') && beginScan(game)) audio.play('scan');
  if (input.wasPressed('KeyF')) {
    const station = dockCandidate(game);
    if (station) { dock(game, station); audio.play('dock'); return; }
  }
  if (input.wasPressed('KeyT') && game.adriftTime > 1.5) callTow(game);
  if (input.mouse.click) {
    if (input.mouse.click.button === 2) { game.targetId = null; }
    else targetUnderPointer(input.mouse.click);
  }
  if (input.mouse.wheel) zoomCamera(game.camera, input.mouse.wheel);
  if (input.wasPressed('Minus')) zoomCamera(game.camera, 2);
  if (input.wasPressed('Equal')) zoomCamera(game.camera, -2);
  const controls = flightControls(input);
  const sounds = stepFlight(game, controls, dt);
  for (const name of sounds) {
    audio.play(name);
    if (name === 'discovery') {
      const body = findBody(game.sector, game.banner.bodyId);
      spawnBurst(game, body.x, body.y, body.radius + 6);
    }
  }
  audio.setEngine(game.ship.thrust || (game.ship.retro ? 0.6 : 0));
  followShip(game.camera, game.ship, dt);
  const target = game.targetId && findBody(game.sector, game.targetId);
  say(`Day ${game.day.toFixed(1)}. Fuel ${Math.floor(game.ship.fuel)}. Hull ${Math.ceil(game.ship.hull)}.${target ? ` Target ${target.name}.` : ''}`);
}

function updateChart() {
  if (input.wasPressed('KeyM', 'Tab', 'Escape')) { game.mode = 'flight'; return; }
  const click = input.mouse.click;
  if (!click) return;
  if (click.button === 2) { game.waypoint = null; return; }
  const frame = chartFrame(view);
  const world = chartToWorld(frame, click.x, click.y);
  if (world.x < 0 || world.y < 0 || world.x > game.sector.width || world.y > game.sector.height) return;
  let best = null, bestD = 22 / frame.s;
  for (const body of game.sector.bodies) {
    if (!body.known) continue;
    const d = Math.hypot(body.x - world.x, body.y - world.y);
    if (d < bestD) { best = body; bestD = d; }
  }
  game.waypoint = best ? { x: best.x, y: best.y, bodyId: best.id } : { x: world.x, y: world.y, bodyId: null };
  game.targetId = best ? best.id : game.targetId;
  audio.play('click');
}

function updateDocked() {
  for (const key of ['1', '2', '3', '4', '5', '6']) {
    if (input.wasPressed(`Digit${key}`) && buyService(game, key)) audio.play('click');
  }
  const click = input.mouse.click;
  if (click) {
    const row = Math.floor((click.y - (view.h / 2 - 220 + 150 - 22)) / 38);
    if (Math.abs(click.x - view.w / 2) < 300 && row >= 0 && row < 6 && buyService(game, String(row + 1))) audio.play('click');
  }
  if (input.wasPressed('Enter', 'Space', 'KeyF', 'Escape')) undock(game);
}

function updateReport() {
  if (input.wasPressed('Enter')) {
    game = createGame(seed);
    game.mode = 'flight';
    addLog(game, 'Contract signed', 'Fifty days to chart the Reach. Sell data at Tallow Station.', 'trade');
  }
}

function update(dt) {
  game.time += dt;
  if (game.banner) game.banner.age += dt;
  if (game.flash) game.flash.age += dt;
  if (game.mode === 'title') updateTitle();
  else if (game.mode === 'flight') updateFlight(dt);
  else if (game.mode === 'chart') updateChart();
  else if (game.mode === 'docked') updateDocked();
  else if (game.mode === 'report') updateReport();
  stepParticles(game, dt);
  input.endFrame();
}

const shot = params.get('shot');
if (shot) {
  // The scene is frozen; it is redrawn every frame only so a headless capture always finds it composited.
  game = stageShot(shot, seed, view);
  const still = () => {
    drawFrame(ctx, game, view);
    document.body.dataset.ready = 'yes';
    requestAnimationFrame(still);
  };
  requestAnimationFrame(still);
} else {
  let last = performance.now();
  let carry = 0;
  const frame = (now) => {
    carry = Math.min(0.25, carry + (now - last) / 1000);
    last = now;
    while (carry >= STEP) {
      update(STEP);
      carry -= STEP;
    }
    drawFrame(ctx, game, view);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
