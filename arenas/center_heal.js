import { GAMEPLAY_CONSTANTS } from "../GAMEPLAY_CONSTANTS.js";
import { TAU } from "../utils.js";

export const centerHealArena = {
  id: "center_heal",
  name: "Center Relic",
  setup(game) {
    game.healPickup = null;
    game.healSpawnTimer = GAMEPLAY_CONSTANTS.arenas.centerHeal.spawnInterval;
  },
  update(game, dt) {
    game.healSpawnTimer -= dt;
    if (game.healSpawnTimer <= 0) {
      game.healSpawnTimer = GAMEPLAY_CONSTANTS.arenas.centerHeal.spawnInterval;
      game.healPickup = { x: 0, y: 0, r: GAMEPLAY_CONSTANTS.arenas.centerHeal.radius };
    }
  },
  onPlayerUpdate(game, p) {
    if (!p.alive || !game.healPickup) return;
    if (Math.hypot(p.x - game.healPickup.x, p.y - game.healPickup.y) < game.healPickup.r + 22) {
      p.hp = Math.min(GAMEPLAY_CONSTANTS.health.max, p.hp + GAMEPLAY_CONSTANTS.arenas.centerHeal.healAmount);
      game.healPickup = null;
      for (let i = 0; i < 12; i++) {
        game.particles.push({
          x: p.x,
          y: p.y,
          vx: (Math.random() - 0.5) * 160,
          vy: (Math.random() - 0.5) * 160,
          t: 0.45 + Math.random() * 0.2,
        });
      }
    }
  },
  onProjectileUpdate() {
    return false;
  },
  onNova() {},
  drawWorld(ctx, game) {
    if (!game.healPickup) return;
    const x = (game.healPickup.x - game.healPickup.y) * GAMEPLAY_CONSTANTS.projection.isoX;
    const y = (game.healPickup.x + game.healPickup.y) * GAMEPLAY_CONSTANTS.projection.isoY;
    const pr = game.healPickup.r;
    ctx.fillStyle = "rgba(114,235,132,0.9)";
    ctx.beginPath();
    ctx.ellipse(x, y, pr * GAMEPLAY_CONSTANTS.projection.isoX, pr * GAMEPLAY_CONSTANTS.projection.isoY, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(213,255,218,0.95)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.lineTo(x + 8, y);
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x, y + 8);
    ctx.stroke();
  },
  drawOverlay() {},
};
