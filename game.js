import { STATE } from "./GAMEPLAY_CONSTANTS.js";
import { clamp } from "./utils.js";
import { createAssets } from "./assets.js";
import { createGame, setupInput, pollInputs, updateGame, updateCamera, worldToScreen } from "./gameplay.js";
import { renderGame } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d", { alpha: false });

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

window.addEventListener("resize", resize);
resize();

const game = createGame(createAssets());
setupInput(game, canvas);

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 1 / 20);
  last = now;

  pollInputs(game, dt);
  updateGame(game, dt);

  if (
    game.state === STATE.PLAYING ||
    game.state === STATE.ROUND_INTRO ||
    game.state === STATE.ROUND_SCORE ||
    game.state === STATE.FINAL_SCORE
  ) {
    updateCamera(game, canvas, dt);
  }

  renderGame(ctx, canvas, game, now, worldToScreen);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
