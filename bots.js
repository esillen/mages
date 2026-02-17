import { GAMEPLAY_CONSTANTS } from "./GAMEPLAY_CONSTANTS.js";
import { clamp, lerp } from "./utils.js";

function nearestThreatInfo(game, bot) {
  let threat = 0;
  let avoidX = 0;
  let avoidY = 0;
  let soonestThreat = Infinity;

  for (const pr of game.projectiles) {
    if (pr.owner === bot.id) continue;
    const relX = bot.x - pr.x;
    const relY = bot.y - pr.y;
    const rvX = bot.vx - pr.vx;
    const rvY = bot.vy - pr.vy;
    const rv2 = rvX * rvX + rvY * rvY;
    if (rv2 < 1) continue;

    const t = clamp(-(relX * rvX + relY * rvY) / rv2, 0, 0.8);
    const cX = relX + rvX * t;
    const cY = relY + rvY * t;
    const dist = Math.hypot(cX, cY);
    if (dist > 62) continue;

    const intensity = ((62 - dist) / 62) * (1 - t / 0.8);
    threat = Math.max(threat, intensity);
    soonestThreat = Math.min(soonestThreat, t);

    let perpX = -pr.vy;
    let perpY = pr.vx;
    const plen = Math.hypot(perpX, perpY) || 1;
    perpX /= plen;
    perpY /= plen;
    const side = Math.sign(perpX * relX + perpY * relY) || 1;
    avoidX += perpX * side * (0.7 + intensity * 1.8);
    avoidY += perpY * side * (0.7 + intensity * 1.8);
  }

  return { threat, avoidX, avoidY, soonestThreat };
}

function pickTarget(enemies, bot) {
  let target = enemies[0];
  let best = Infinity;
  for (const e of enemies) {
    const dx = e.x - bot.x;
    const dy = e.y - bot.y;
    const dist = Math.hypot(dx, dy);
    const score = dist + e.hp * 2.2;
    if (score < best) {
      best = score;
      target = e;
    }
  }
  return target;
}

export function runBotBehavior(game, bot, dt, actions) {
  if (!bot.alive) return;
  if (bot.castTimer > 0) {
    bot.moveX = 0;
    bot.moveY = 0;
    bot.intentX = bot.aimX;
    bot.intentY = bot.aimY;
    bot.intentType = "channel";
    bot.intentStrength = 0.35;
    return;
  }

  const enemies = game.players.filter((p) => p.alive && p.id !== bot.id);
  if (!enemies.length) return;

  const target = pickTarget(enemies, bot);
  const dx = target.x - bot.x;
  const dy = target.y - bot.y;
  const d = Math.hypot(dx, dy) || 1;
  const nx = dx / d;
  const ny = dy / d;

  const { threat, avoidX, avoidY, soonestThreat } = nearestThreatInfo(game, bot);

  const lead = clamp(d / 340, 0.08, 0.62);
  const tx = target.x + target.vx * lead;
  const ty = target.y + target.vy * lead;
  const adx = tx - bot.x;
  const ady = ty - bot.y;
  const an = Math.hypot(adx, ady) || 1;
  const fireAimX = adx / an;
  const fireAimY = ady / an;

  bot.aimX = lerp(bot.aimX, fireAimX, dt * 11);
  bot.aimY = lerp(bot.aimY, fireAimY, dt * 11);

  let intentX = fireAimX;
  let intentY = fireAimY;
  let intentType = "fireball";
  let intentStrength = clamp(1 - d / GAMEPLAY_CONSTANTS.bots.engageRange, 0.35, 1);

  const centerDist = Math.hypot(bot.x, bot.y);
  const rnCenter = centerDist || 1;
  const hazards = [
    {
      margin: game.arenaRadius - centerDist,
      avoidDistance: GAMEPLAY_CONSTANTS.bots.outerLavaAvoidDistance,
      gradX: -(bot.x / rnCenter),
      gradY: -(bot.y / rnCenter),
    },
  ];
  if (game.arenaId === "center_lava") {
    hazards.push({
      margin: centerDist - game.centerLavaRadius,
      avoidDistance: GAMEPLAY_CONSTANTS.bots.centerLavaAvoidDistance,
      gradX: bot.x / rnCenter,
      gradY: bot.y / rnCenter,
    });
  }

  let lavaAvoidX = 0;
  let lavaAvoidY = 0;
  let lavaDanger = 0;
  let minLavaMargin = Infinity;
  for (const h of hazards) {
    minLavaMargin = Math.min(minLavaMargin, h.margin);
    if (h.margin < h.avoidDistance) {
      const danger = clamp((h.avoidDistance - h.margin) / h.avoidDistance, 0, 1.6);
      lavaDanger = Math.max(lavaDanger, danger);
      lavaAvoidX += h.gradX * (0.9 + danger * 2.8);
      lavaAvoidY += h.gradY * (0.9 + danger * 2.8);
    }
  }
  const nearLava = lavaDanger > 0.02;

  let mx = nx * 0.95;
  let my = ny * 0.95;
  if (d < GAMEPLAY_CONSTANTS.bots.kiteRange) {
    mx = -nx + -ny * 0.55;
    my = -ny + nx * 0.55;
  } else if (d < GAMEPLAY_CONSTANTS.bots.strafeRange) {
    mx += -ny * 0.45;
    my += nx * 0.45;
  }
  if (nearLava) {
    mx += lavaAvoidX * 1.45;
    my += lavaAvoidY * 1.45;
  }
  if (threat > 0) {
    mx += avoidX * 1.35;
    my += avoidY * 1.35;
  }

  // Nearby stationary/channeling bot likely preparing nova: react immediately.
  let closeNovaThreat = null;
  let closeNovaThreatDist = Infinity;
  for (const e of enemies) {
    if (!e.isBot) continue;
    const dist = Math.hypot(e.x - bot.x, e.y - bot.y);
    const likelyNova = e.castTimer > 0 || (e.stillTimer > GAMEPLAY_CONSTANTS.bots.stillThreatTime && e.hp > 0);
    if (likelyNova && dist < GAMEPLAY_CONSTANTS.nova.radius * 1.08 && dist < closeNovaThreatDist) {
      closeNovaThreat = e;
      closeNovaThreatDist = dist;
    }
  }

  if (closeNovaThreat) {
    const rx = bot.x - closeNovaThreat.x;
    const ry = bot.y - closeNovaThreat.y;
    const rn = Math.hypot(rx, ry) || 1;
    mx = (rx / rn) * 1.35;
    my = (ry / rn) * 1.35;

    if (bot.tpCd <= 0 && closeNovaThreatDist < GAMEPLAY_CONSTANTS.nova.radius * 0.95) {
      intentX = rx / rn;
      intentY = ry / rn;
      intentType = "teleport";
      intentStrength = 1;
      bot.aimX = intentX;
      bot.aimY = intentY;
      actions.doTeleport(game, bot);
    } else if (bot.fireCd <= 0 && closeNovaThreatDist < GAMEPLAY_CONSTANTS.nova.radius * 1.05) {
      intentX = (closeNovaThreat.x - bot.x) / rn;
      intentY = (closeNovaThreat.y - bot.y) / rn;
      intentType = "fireball";
      intentStrength = 0.9;
      bot.aimX = intentX;
      bot.aimY = intentY;
      actions.spawnFireball(game, bot);
    }
  }

  bot.moveX = clamp(mx, -1, 1);
  bot.moveY = clamp(my, -1, 1);

  bot.botThink -= dt;
  if (bot.botThink <= 0) {
    bot.botThink = GAMEPLAY_CONSTANTS.bots.thinkMin + Math.random() * GAMEPLAY_CONSTANTS.bots.thinkRange;

    // Prefer nova if already well inside radius.
    const closestDist = enemies.reduce((m, e) => Math.min(m, Math.hypot(e.x - bot.x, e.y - bot.y)), Infinity);
    if (bot.novaCd <= 0 && closestDist <= GAMEPLAY_CONSTANTS.bots.novaCommitRange) {
      actions.startNova(bot);
      intentType = "channel";
      intentStrength = 0.35;
    } else if (
      bot.novaCd <= 0 &&
      bot.tpCd <= 0 &&
      closestDist > GAMEPLAY_CONSTANTS.bots.novaCommitRange &&
      closestDist <= GAMEPLAY_CONSTANTS.bots.novaTeleportEngageRange
    ) {
      // Teleport into nova range, then instantly begin channel.
      intentX = nx;
      intentY = ny;
      intentType = "teleport";
      intentStrength = 1;
      bot.aimX = intentX;
      bot.aimY = intentY;
      actions.doTeleport(game, bot);

      const postTpClosest = enemies.reduce((m, e) => Math.min(m, Math.hypot(e.x - bot.x, e.y - bot.y)), Infinity);
      if (postTpClosest <= GAMEPLAY_CONSTANTS.nova.radius * 0.95 && bot.novaCd <= 0) {
        actions.startNova(bot);
        intentType = "channel";
        intentStrength = 0.35;
      }
    }

    if (lavaDanger < 0.35 && d < GAMEPLAY_CONSTANTS.bots.engageRange && threat < 0.55 && Math.random() < (d < 250 ? 0.78 : 0.55)) {
      actions.spawnFireball(game, bot);
      intentX = fireAimX;
      intentY = fireAimY;
      intentType = "fireball";
      intentStrength = clamp(1 - d / GAMEPLAY_CONSTANTS.bots.engageRange, 0.35, 1);
    }

    if (bot.tpCd <= 0) {
      if (lavaDanger > 0.58 || minLavaMargin < 22) {
        const anorm = Math.hypot(lavaAvoidX, lavaAvoidY) || 1;
        intentX = lavaAvoidX / anorm;
        intentY = lavaAvoidY / anorm;
        intentType = "teleport";
        intentStrength = 1;
        bot.aimX = intentX;
        bot.aimY = intentY;
        actions.doTeleport(game, bot);
      } else if (threat > 0.5 && soonestThreat < 0.42) {
        const anorm = Math.hypot(avoidX, avoidY) || 1;
        intentX = avoidX / anorm;
        intentY = avoidY / anorm;
        intentType = "teleport";
        intentStrength = 1;
        bot.aimX = intentX;
        bot.aimY = intentY;
        actions.doTeleport(game, bot);
      } else if (
        d > GAMEPLAY_CONSTANTS.bots.teleportChaseMin &&
        d < GAMEPLAY_CONSTANTS.bots.teleportChaseMax &&
        (target.hp < 55 || Math.random() < 0.26)
      ) {
        intentX = nx;
        intentY = ny;
        intentType = "teleport";
        intentStrength = 1;
        bot.aimX = intentX;
        bot.aimY = intentY;
        actions.doTeleport(game, bot);
      }
    }
  }

  bot.intentX = intentX;
  bot.intentY = intentY;
  bot.intentType = intentType;
  bot.intentStrength = intentStrength;
}
