// Draws one whole frame for whichever mode the game is in.
import { drawWorld } from './world-view.js';
import { drawHud } from './hud.js';
import { drawBanner } from './banner.js';
import { drawChart } from './chart.js';
import { drawPause, drawReport, drawStationLedger, drawTitle } from './screens.js';

export function drawFrame(ctx, game, view) {
  if (game.mode === 'chart') {
    drawChart(ctx, game, view);
    return;
  }
  drawWorld(ctx, game, view);
  if (game.mode === 'title') {
    drawTitle(ctx, game, view);
    return;
  }
  drawHud(ctx, game, view);
  drawBanner(ctx, game, view);
  if (game.mode === 'docked') drawStationLedger(ctx, game, view);
  if (game.mode === 'report') drawReport(ctx, game, view);
  if (game.paused && game.mode === 'flight') drawPause(ctx, view);
}
