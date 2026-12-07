// Playtest: plays Long Sounding in headless Chrome with real key and mouse events, from the title
// screen through a dock, flight, scans, the chart and pause, to the end-of-contract report and into a
// new contract, counting every console error, uncaught exception and failed request.
// Usage: node serve.ts --port 8123 & node tools/autoplay.mjs <outdir>
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT = process.argv[2] ?? 'playtest';
mkdirSync(OUT, { recursive: true });
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9333', '--window-size=1280,720', `--user-data-dir=${OUT}/profile`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(2000);
const targets = await (await fetch('http://127.0.0.1:9333/json')).json();
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });

let nextId = 0;
const waiting = new Map();
const errors = [];
ws.onmessage = (message) => {
  const d = JSON.parse(message.data);
  if (d.id && waiting.has(d.id)) { waiting.get(d.id)(d.result); waiting.delete(d.id); }
  if (d.method === 'Runtime.exceptionThrown') errors.push(`exception: ${JSON.stringify(d.params.exceptionDetails).slice(0, 300)}`);
  if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) errors.push(`console.${d.params.type}: ${JSON.stringify(d.params.args).slice(0, 300)}`);
  if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') errors.push(`log: ${d.params.entry.text}`);
  if (d.method === 'Network.loadingFailed') errors.push(`network: ${d.params.errorText}`);
  if (d.method === 'Network.responseReceived' && d.params.response.status >= 400) errors.push(`http ${d.params.response.status}: ${d.params.response.url}`);
};
const send = (method, params = {}) => new Promise((r) => { nextId += 1; waiting.set(nextId, r); ws.send(JSON.stringify({ id: nextId, method, params })); });

const KEYS = { Enter: ['Enter', 13], KeyW: ['w', 87], KeyA: ['a', 65], KeyD: ['d', 68], KeyS: ['s', 83], KeyE: ['e', 69], KeyR: ['r', 82], KeyF: ['f', 70], KeyM: ['m', 77], KeyP: ['p', 80], KeyT: ['t', 84], ShiftLeft: ['Shift', 16], Digit1: ['1', 49], Digit2: ['2', 50] };
const key = (type, code) => send('Input.dispatchKeyEvent', { type, code, key: KEYS[code][0], windowsVirtualKeyCode: KEYS[code][1] });
const hold = async (code, ms) => { await key('keyDown', code); await sleep(ms); await key('keyUp', code); await sleep(120); };
const tap = (code) => hold(code, 80);
const click = async (x, y, button = 'left') => {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button, clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button, clickCount: 1 });
  await sleep(150);
};
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 70 });
  writeFileSync(`${OUT}/${name}.jpg`, Buffer.from(r.data, 'base64'));
};
const status = async () => (await send('Runtime.evaluate', { expression: 'document.getElementById("status").textContent' })).result.value;
const dayOf = (s) => Number(/Day ([\d.]+)/.exec(s)?.[1] ?? 0);

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable'); await send('Network.enable');
await send('Page.navigate', { url: 'http://localhost:8123/' });
await sleep(2500);
await shot('a-title');
await tap('Enter');
await sleep(500);
await tap('KeyF'); await sleep(400); await tap('Digit1'); await tap('Digit2'); await shot('b-dock'); await tap('Enter'); await sleep(300);
await hold('KeyW', 2500);
await hold('KeyA', 600);
await key('keyDown', 'ShiftLeft'); await hold('KeyW', 1200); await key('keyUp', 'ShiftLeft');
await hold('KeyS', 1500);
await click(700, 380); await tap('KeyE'); await sleep(3000);
await shot('c-flight');
console.log('flight:', await status());
await tap('KeyM'); await sleep(300); await click(400, 300); await shot('d-chart'); await click(400, 300, 'right'); await tap('KeyM');
await tap('KeyP'); await sleep(300); await shot('e-pause'); await tap('KeyP');
await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 640, y: 360, deltaX: 0, deltaY: 300 });
await hold('KeyR', 1500); await tap('KeyT');

// Keep flying and scanning until the fifty-day contract runs out (0.1 day for each second of flight).
const start = Date.now();
let last = '';
while (Date.now() - start < 600000) {
  await hold('KeyD', 300);
  await hold('KeyW', 400);
  await tap('KeyE'); await tap('KeyT');
  await hold('KeyS', 800);
  await sleep(2500);
  const s = await status();
  if (s === last) break; // flight moves the clock every second; only the report screen stops the status line
  last = s;
  if (Math.floor(dayOf(s)) % 10 === 0) console.log(s);
}
await sleep(1500);
await shot('f-report');
await tap('Enter'); await sleep(1500);
await shot('g-new-contract');
console.log('after restart:', await status());
console.log('ERRORS', errors.length);
for (const e of errors) console.log(e);
ws.close();
chrome.kill();
process.exit(0);
