import { GAMEPLAY_CONSTANTS } from "../GAMEPLAY_CONSTANTS.js";
import { clamp, lerp, TAU } from "../utils.js";

export const centerLavaArena = {
  id: "center_lava",
  name: "Molten Core",
  setup(game) {
    game.centerLavaRadius = GAMEPLAY_CONSTANTS.arenas.centerLava.startRadius;
  },
  update(game) {
    game.centerLavaRadius = lerp(
      GAMEPLAY_CONSTANTS.arenas.centerLava.startRadius,
      GAMEPLAY_CONSTANTS.arenas.centerLava.endRadius,
      clamp(game.roundTime / GAMEPLAY_CONSTANTS.arena.shrinkDuration, 0, 1)
    );
  },
  onPlayerUpdate(game, p, dt, helpers) {
    if (p.alive && Math.hypot(p.x, p.y) <= game.centerLavaRadius + 10) {
      helpers.damagePlayer(game, p, GAMEPLAY_CONSTANTS.arena.lavaDps * dt, 0, 0, 0);
    }
  },
  onProjectileUpdate() {
    return false;
  },
  onNova() {},
  drawWorld(ctx, game) {
    const rr = game.centerLavaRadius;
    const coreGrad = ctx.createRadialGradient(0, 0, rr * 0.2, 0, 0, rr);
    coreGrad.addColorStop(0, "rgba(255,146,64,0.75)");
    coreGrad.addColorStop(1, "rgba(132,36,18,0.9)");
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rr * GAMEPLAY_CONSTANTS.projection.isoX, rr * GAMEPLAY_CONSTANTS.projection.isoY, 0, 0, TAU);
    ctx.fill();
  },
  drawOverlay() {},
};
