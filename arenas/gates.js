import { GAMEPLAY_CONSTANTS } from "../GAMEPLAY_CONSTANTS.js";
import { TAU } from "../utils.js";

export const gatesArena = {
  id: "gates",
  name: "Gates",
  setup(game) {
    const g = GAMEPLAY_CONSTANTS.arenas.gates;
    game.arenaTeleporters = [
      { id: "north", baseX: g.north.x, baseY: g.north.y, x: g.north.x, y: g.north.y, r: g.radius, closedTimer: 0 },
      { id: "south", baseX: g.south.x, baseY: g.south.y, x: g.south.x, y: g.south.y, r: g.radius, closedTimer: 0 },
      { id: "west", baseX: g.west.x, baseY: g.west.y, x: g.west.x, y: g.west.y, r: g.radius, closedTimer: 0 },
      { id: "east", baseX: g.east.x, baseY: g.east.y, x: g.east.x, y: g.east.y, r: g.radius, closedTimer: 0 },
    ];
  },
  update(game, dt) {
    const factor = game.arenaRadius / GAMEPLAY_CONSTANTS.arena.startRadius;
    for (const gate of game.arenaTeleporters) {
      gate.closedTimer = Math.max(0, gate.closedTimer - dt);
      gate.x = gate.baseX * factor;
      gate.y = gate.baseY * factor;
    }
  },
  onPlayerUpdate(game, p) {
    if (!p.alive || p.gateCd > 0) return;
    let entered = null;
    for (const gate of game.arenaTeleporters) {
      if (gate.closedTimer > 0) continue;
      const d = Math.hypot(p.x - gate.x, p.y - gate.y);
      if (d <= gate.r) {
        entered = gate;
        break;
      }
    }
    if (!entered) return;

    const exits = game.arenaTeleporters.filter((g) => g.id !== entered.id && g.closedTimer <= 0);
    if (!exits.length) return;
    const exit = exits[Math.floor(Math.random() * exits.length)];

    const dir = Math.hypot(p.aimX, p.aimY) || 1;
    p.x = exit.x + (p.aimX / dir) * 54;
    p.y = exit.y + (p.aimY / dir) * 54;
    p.gateCd = GAMEPLAY_CONSTANTS.arena.teleporterCooldown;
    exit.closedTimer = 5;
    for (let i = 0; i < 9; i++) {
      game.particles.push({
        x: p.x,
        y: p.y,
        vx: (Math.random() - 0.5) * 200,
        vy: (Math.random() - 0.5) * 200,
        t: 0.3 + Math.random() * 0.2,
      });
    }
  },
  onProjectileUpdate() {
    return false;
  },
  onNova() {},
  drawWorld(ctx, game) {
    for (const gate of game.arenaTeleporters) {
      const gx = (gate.x - gate.y) * GAMEPLAY_CONSTANTS.projection.isoX;
      const gy = (gate.x + gate.y) * GAMEPLAY_CONSTANTS.projection.isoY;
      const open = gate.closedTimer <= 0;
      ctx.strokeStyle = open ? "rgba(130,239,255,0.72)" : "rgba(255,120,96,0.7)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(gx, gy, gate.r * GAMEPLAY_CONSTANTS.projection.isoX, gate.r * GAMEPLAY_CONSTANTS.projection.isoY, 0, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = open ? "rgba(196,255,255,0.38)" : "rgba(255,196,184,0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(
        gx,
        gy,
        (gate.r - 12) * GAMEPLAY_CONSTANTS.projection.isoX,
        (gate.r - 12) * GAMEPLAY_CONSTANTS.projection.isoY,
        0,
        0,
        TAU
      );
      ctx.stroke();
    }
  },
  drawOverlay() {},
};
