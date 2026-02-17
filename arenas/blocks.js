import { GAMEPLAY_CONSTANTS } from "../GAMEPLAY_CONSTANTS.js";
import { TAU } from "../utils.js";

function damageBlocks(game, x, y, radius, hits) {
  if (!game.arenaBlocks.length) return;
  for (const b of game.arenaBlocks) {
    if (b.hp <= 0) continue;
    const d = Math.hypot(b.x - x, b.y - y);
    if (d <= radius + b.r) {
      b.hp = Math.max(0, b.hp - hits);
      for (let i = 0; i < 4; i++) {
        game.particles.push({
          x: b.x + (Math.random() - 0.5) * b.r,
          y: b.y + (Math.random() - 0.5) * b.r,
          vx: (Math.random() - 0.5) * 120,
          vy: (Math.random() - 0.5) * 120,
          t: 0.45 + Math.random() * 0.25,
        });
      }
    }
  }
  game.arenaBlocks = game.arenaBlocks.filter((b) => b.hp > 0);
}

export const blocksArena = {
  id: "blocks",
  name: "Shatter Blocks",
  setup(game) {
    game.arenaBlocks = GAMEPLAY_CONSTANTS.arenas.blocks.positions.map((pos) => ({
      x: pos.x,
      y: pos.y,
      r: GAMEPLAY_CONSTANTS.arenas.blocks.radius,
      hp: GAMEPLAY_CONSTANTS.arenas.blocks.hp,
      maxHp: GAMEPLAY_CONSTANTS.arenas.blocks.hp,
    }));
  },
  update() {},
  onPlayerUpdate(game, p) {
    if (!game.arenaBlocks.length || !p.alive) return;
    for (const b of game.arenaBlocks) {
      const dx = p.x - b.x;
      const dy = p.y - b.y;
      const d = Math.hypot(dx, dy) || 1;
      const minD = b.r + 24;
      if (d < minD) {
        const push = minD - d;
        p.x += (dx / d) * push;
        p.y += (dy / d) * push;
        p.vx *= 0.82;
        p.vy *= 0.82;
      }
    }
  },
  onProjectileUpdate(game, pr) {
    for (const b of game.arenaBlocks) {
      const dBlock = Math.hypot(pr.x - b.x, pr.y - b.y);
      if (dBlock < pr.r + b.r) {
        damageBlocks(game, pr.x, pr.y, pr.r + 3, 1);
        return true;
      }
    }
    return false;
  },
  onNova(game, x, y, radius) {
    damageBlocks(game, x, y, radius, 1);
  },
  drawWorld(ctx, game) {
    for (const b of game.arenaBlocks) {
      const bx = (b.x - b.y) * GAMEPLAY_CONSTANTS.projection.isoX;
      const by = (b.x + b.y) * GAMEPLAY_CONSTANTS.projection.isoY;
      const rx = b.r * GAMEPLAY_CONSTANTS.projection.isoX;
      const ry = b.r * GAMEPLAY_CONSTANTS.projection.isoY;
      const h = 24;

      ctx.fillStyle = "rgba(56,54,50,0.98)";
      ctx.beginPath();
      ctx.ellipse(bx, by + h, rx, ry, 0, 0, TAU);
      ctx.fill();

      ctx.fillStyle = "rgba(66,63,59,0.95)";
      ctx.fillRect(bx - rx, by, rx * 2, h);

      ctx.fillStyle = "rgba(98,95,90,0.98)";
      ctx.beginPath();
      ctx.ellipse(bx, by, rx, ry, 0, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = "rgba(144,141,137,0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(bx, by, Math.max(2, rx - 4), Math.max(2, ry - 4), 0, 0, TAU);
      ctx.stroke();
    }
  },
  drawOverlay(ctx, canvas, game, worldToScreenFn) {
    for (const b of game.arenaBlocks) {
      if (b.hp >= b.maxHp) continue;
      const s = worldToScreenFn(game, canvas, b.x, b.y);
      const w = 34 * game.camera.zoom;
      const h = 5 * game.camera.zoom;
      const x = s.x - w / 2;
      const y = s.y - 38 * game.camera.zoom;
      ctx.fillStyle = "rgba(20,20,20,0.6)";
      ctx.fillRect(x, y, w, h);
      const parts = Math.max(1, b.maxHp);
      const segW = w / parts;
      for (let i = 0; i < parts; i++) {
        ctx.fillStyle = i < b.hp ? "rgba(196,232,196,0.65)" : "rgba(68,68,68,0.45)";
        ctx.fillRect(x + i * segW + 0.5, y + 0.5, segW - 1, h - 1);
      }
    }
  },
};
