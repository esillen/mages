import { GAMEPLAY_CONSTANTS, BUTTON, STATE } from "./GAMEPLAY_CONSTANTS.js";
import { clamp, lerp, worldToIso } from "./utils.js";
import { runBotBehavior } from "./bots.js";
import { ARENA_IDS, getArenaById } from "./arenas/index.js";

export function createGame(assets) {
  return {
    state: STATE.TITLE,
    stateTimer: 0,
    round: 1,
    scores: [0, 0, 0, 0],
    lobbyReady: [false, false, false, false],
    lobbyBots: 2,
    seats: [],
    players: [],
    projectiles: [],
    particles: [],
    teleportFx: [],
    arenaRadius: GAMEPLAY_CONSTANTS.arena.startRadius,
    roundTime: 0,
    arenaOrder: [],
    arenaId: "classic",
    arenaName: "Classic Ring",
    arenaDef: getArenaById("classic"),
    arenaState: {},
    arenaBlocks: [],
    arenaTeleporters: [],
    centerLavaRadius: 0,
    healPickup: null,
    healSpawnTimer: 0,
    camera: { x: 0, y: 0, zoom: 0.55, targetX: 0, targetY: 0, targetZoom: 0.55 },
    assets,
    padPrev: new Map(),
    keysDown: new Set(),
    keysPressed: new Set(),
    connectedSlots: [false, false, false, false],
    canvas: null,
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    mousePressed: false,
  };
}

export function setupInput(game, canvas) {
  const canvasEl = canvas || game.canvas || document.getElementById("game");
  game.canvas = canvasEl || null;
  window.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();
    if (key === " " || key === "space") e.preventDefault();
    if (!game.keysDown.has(key)) game.keysPressed.add(key);
    game.keysDown.add(key);
  });

  window.addEventListener("keyup", (e) => {
    game.keysDown.delete(e.key.toLowerCase());
  });

  function updateMousePos(e) {
    if (!game.canvas) return;
    const rect = game.canvas.getBoundingClientRect();
    const sx = game.canvas.width / Math.max(1, rect.width);
    const sy = game.canvas.height / Math.max(1, rect.height);
    game.mouseX = (e.clientX - rect.left) * sx;
    game.mouseY = (e.clientY - rect.top) * sy;
  }

  window.addEventListener("mousemove", updateMousePos);
  if (game.canvas) {
    game.canvas.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      updateMousePos(e);
      game.mousePressed = !game.mouseDown;
      game.mouseDown = true;
    });
  }
  window.addEventListener("mouseup", (e) => {
    if (e.button !== 0) return;
    game.mouseDown = false;
  });
}

// Backward-compatible alias for older entrypoints/imports.
export const setupKeyboard = setupInput;

function screenToWorld(game, sx, sy) {
  const cam = game.camera;
  const isoX = (sx - game.canvas.width / 2) / cam.zoom + cam.x;
  const isoY = (sy - game.canvas.height / 2) / cam.zoom + cam.y;
  const x = (isoX / GAMEPLAY_CONSTANTS.projection.isoX + isoY / GAMEPLAY_CONSTANTS.projection.isoY) * 0.5;
  const y = (isoY / GAMEPLAY_CONSTANTS.projection.isoY - isoX / GAMEPLAY_CONSTANTS.projection.isoX) * 0.5;
  return { x, y };
}

function getPads() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const out = [];
  for (const p of pads) {
    if (p && p.connected) out.push(p);
  }
  out.sort((a, b) => a.index - b.index);
  return out.slice(0, GAMEPLAY_CONSTANTS.maxPlayers);
}

function buttonDown(pad, index) {
  return !!pad?.buttons?.[index]?.pressed;
}

function buttonPressed(game, pad, index) {
  if (!pad) return false;
  const prev = game.padPrev.get(pad.index) || [];
  const cur = buttonDown(pad, index);
  return cur && !prev[index];
}

function updatePadMemory(game, pads) {
  const next = new Map();
  for (const p of pads) next.set(p.index, p.buttons.map((b) => !!b.pressed));
  game.padPrev = next;
}

function axisWithDeadzone(value, dz = 0.2) {
  if (Math.abs(value) < dz) return 0;
  const sign = Math.sign(value);
  const mag = (Math.abs(value) - dz) / (1 - dz);
  return sign * clamp(mag, 0, 1);
}

function shuffledArenaOrder() {
  const pool = [...ARENA_IDS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = pool[i];
    pool[i] = pool[j];
    pool[j] = t;
  }
  return pool.slice(0, GAMEPLAY_CONSTANTS.rounds.total);
}

function startMatch(game, pads) {
  game.scores = [0, 0, 0, 0];
  game.round = 1;
  game.arenaOrder = shuffledArenaOrder();
  game.seats = [];
  let botsLeft = game.lobbyBots;
  for (let i = 0; i < GAMEPLAY_CONSTANTS.maxPlayers; i++) {
    const keyboardP1 = i === 0 && game.lobbyReady[0];
    const humanReady = game.lobbyReady[i] && (!!pads[i] || keyboardP1);
    if (humanReady) {
      game.seats.push({ slot: i, isBot: false, profile: i });
    } else if (botsLeft > 0) {
      game.seats.push({ slot: i, isBot: true, profile: i });
      botsLeft--;
    }
  }
  if (game.seats.length !== GAMEPLAY_CONSTANTS.maxPlayers) return false;
  beginRound(game);
  return true;
}

function beginRound(game) {
  game.players = [];
  game.projectiles = [];
  game.particles = [];
  game.teleportFx = [];
  game.roundTime = 0;
  game.arenaRadius = GAMEPLAY_CONSTANTS.arena.startRadius;
  game.arenaBlocks = [];
  game.arenaTeleporters = [];
  game.centerLavaRadius = 0;
  game.healPickup = null;
  game.healSpawnTimer = 0;
  game.arenaState = {};
  game.arenaId = game.arenaOrder[game.round - 1] || "classic";
  game.arenaDef = getArenaById(game.arenaId);
  game.arenaName = game.arenaDef.name;
  game.arenaDef.setup?.(game);
  game.state = STATE.ROUND_INTRO;
  game.stateTimer = GAMEPLAY_CONSTANTS.rounds.introDuration;
  for (let i = 0; i < GAMEPLAY_CONSTANTS.maxPlayers; i++) {
    const seat = game.seats[i];
    const a = (i / GAMEPLAY_CONSTANTS.maxPlayers) * Math.PI * 2 - Math.PI / 2;
    const r = GAMEPLAY_CONSTANTS.arena.startRadius * 0.5;
    game.players.push({
      id: i,
      slot: seat.slot,
      isBot: seat.isBot,
      profile: seat.profile,
      x: Math.cos(a) * r,
      y: Math.sin(a) * r,
      vx: 0,
      vy: 0,
      aimX: Math.cos(a),
      aimY: Math.sin(a),
      intentX: Math.cos(a),
      intentY: Math.sin(a),
      intentType: "fireball",
      intentStrength: 1,
      moveX: 0,
      moveY: 0,
      hp: GAMEPLAY_CONSTANTS.health.max,
      alive: true,
      fireCd: 0,
      tpCd: 0,
      novaCd: 0,
      castTimer: 0,
      novaFxTimer: 0,
      speed: 0,
      stillTimer: 0,
      anim: 0,
      botThink: Math.random() * 0.6,
      gateCd: 0,
    });
  }
}

function nextRoundOrEnd(game) {
  if (game.round >= GAMEPLAY_CONSTANTS.rounds.total) {
    game.state = STATE.FINAL_SCORE;
    game.stateTimer = 0;
    return;
  }
  game.round += 1;
  beginRound(game);
}

function damagePlayer(game, target, amount, kbX, kbY, kbPower) {
  if (!target.alive) return;
  target.hp -= amount;
  const missing = 1 - target.hp / GAMEPLAY_CONSTANTS.health.max;
  const m = clamp(missing, 0, 1);
  const sens = 1 + m * 1.4 + m * m * 5.1;
  target.vx += kbX * kbPower * sens;
  target.vy += kbY * kbPower * sens;
  if (target.hp <= 0) {
    target.alive = false;
    target.hp = 0;
    for (const p of game.players) {
      if (p.id !== target.id) game.scores[p.id] += 1;
    }
    for (let i = 0; i < 16; i++) {
      game.particles.push({
        x: target.x,
        y: target.y,
        vx: (Math.random() - 0.5) * 240,
        vy: (Math.random() - 0.5) * 240,
        t: 0.8 + Math.random() * 0.5,
      });
    }
  }
}

function spawnFireball(game, p) {
  if (Math.hypot(p.aimX, p.aimY) <= 0.2 || p.fireCd > 0 || !p.alive || p.castTimer > 0) return;
  const n = Math.hypot(p.aimX, p.aimY);
  const ax = p.aimX / n;
  const ay = p.aimY / n;
  game.projectiles.push({
    owner: p.id,
    x: p.x + ax * GAMEPLAY_CONSTANTS.fireball.spawnOffset,
    y: p.y + ay * GAMEPLAY_CONSTANTS.fireball.spawnOffset,
    vx: ax * GAMEPLAY_CONSTANTS.fireball.speed,
    vy: ay * GAMEPLAY_CONSTANTS.fireball.speed,
    life: GAMEPLAY_CONSTANTS.fireball.life,
    r: GAMEPLAY_CONSTANTS.fireball.radius,
  });
  p.fireCd = GAMEPLAY_CONSTANTS.fireball.cooldown;
}

function doTeleport(game, p) {
  if (p.tpCd > 0 || !p.alive || p.castTimer > 0) return;
  const n = Math.hypot(p.aimX, p.aimY);
  if (n < 0.2) return;
  const startX = p.x;
  const startY = p.y;
  const ax = p.aimX / n;
  const ay = p.aimY / n;
  p.x += ax * GAMEPLAY_CONSTANTS.teleport.distance;
  p.y += ay * GAMEPLAY_CONSTANTS.teleport.distance;
  game.teleportFx.push({
    x1: startX,
    y1: startY,
    x2: p.x,
    y2: p.y,
    t: GAMEPLAY_CONSTANTS.teleport.swishDuration,
    maxT: GAMEPLAY_CONSTANTS.teleport.swishDuration,
  });
  p.vx *= GAMEPLAY_CONSTANTS.teleport.velocityRetain;
  p.vy *= GAMEPLAY_CONSTANTS.teleport.velocityRetain;
  p.tpCd = GAMEPLAY_CONSTANTS.teleport.cooldown;
  for (let i = 0; i < GAMEPLAY_CONSTANTS.teleport.particles; i++) {
    game.particles.push({
      x: p.x,
      y: p.y,
      vx: (Math.random() - 0.5) * GAMEPLAY_CONSTANTS.teleport.particleSpeed,
      vy: (Math.random() - 0.5) * GAMEPLAY_CONSTANTS.teleport.particleSpeed,
      t: GAMEPLAY_CONSTANTS.teleport.particleLifetime,
    });
  }
}

function startNova(p) {
  if (p.novaCd > 0 || p.castTimer > 0 || !p.alive) return;
  p.castTimer = GAMEPLAY_CONSTANTS.nova.channelDuration;
  p.vx = 0;
  p.vy = 0;
}

function finishNova(game, p) {
  p.castTimer = 0;
  p.novaCd = GAMEPLAY_CONSTANTS.nova.cooldown;
  p.novaFxTimer = GAMEPLAY_CONSTANTS.nova.dischargeFxDuration;
  damagePlayer(game, p, GAMEPLAY_CONSTANTS.nova.selfDamage, 0, 0, 0);
  for (const t of game.players) {
    if (!t.alive || t.id === p.id) continue;
    const dx = t.x - p.x;
    const dy = t.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d <= GAMEPLAY_CONSTANTS.nova.radius && d > 0) {
      damagePlayer(game, t, GAMEPLAY_CONSTANTS.nova.damage, dx / d, dy / d, GAMEPLAY_CONSTANTS.nova.knockback);
    }
  }
  game.arenaDef.onNova?.(game, p.x, p.y, GAMEPLAY_CONSTANTS.nova.radius);
}

export function pollInputs(game, dt) {
  const pads = getPads();
  game.connectedSlots = [false, false, false, false];
  for (let i = 0; i < GAMEPLAY_CONSTANTS.maxPlayers; i++) game.connectedSlots[i] = !!pads[i];
  game.connectedSlots[0] = true;

  if (game.state === STATE.TITLE) {
    for (let i = 0; i < GAMEPLAY_CONSTANTS.maxPlayers; i++) {
      const pad = pads[i];
      if (!pad) {
        if (i !== 0) game.lobbyReady[i] = false;
        continue;
      }
      if (buttonPressed(game, pad, BUTTON.A)) game.lobbyReady[i] = true;
      if (buttonPressed(game, pad, BUTTON.B)) game.lobbyReady[i] = false;
    }
    if (game.keysPressed.has("r")) game.lobbyReady[0] = true;
    if (game.keysPressed.has("u")) game.lobbyReady[0] = false;

    const p1 = pads[0];
    if ((p1 && buttonPressed(game, p1, BUTTON.Y)) || game.keysPressed.has("y")) {
      game.lobbyBots = (game.lobbyBots + 1) % (GAMEPLAY_CONSTANTS.maxPlayers + 1);
    }

    const startPressed = game.keysPressed.has(" ") || game.keysPressed.has("space");
    if ((p1 && buttonPressed(game, p1, BUTTON.START)) || startPressed) {
      const readyCount = game.lobbyReady.filter((r, i) => {
        if (!r) return false;
        if (i === 0) return true;
        return !!pads[i];
      }).length;
      if (readyCount + game.lobbyBots === GAMEPLAY_CONSTANTS.maxPlayers) {
        startMatch(game, pads);
      }
    }
  } else if (game.state === STATE.PLAYING || game.state === STATE.ROUND_INTRO) {
    for (const p of game.players) {
      if (p.isBot) {
        runBotBehavior(game, p, dt, { spawnFireball, doTeleport, startNova });
        continue;
      }
      const pad = pads[p.slot];
      const keyboardMouseP1 = p.slot === 0 && !pad;
      if ((!pad && !keyboardMouseP1) || !p.alive) {
        p.moveX = 0;
        p.moveY = 0;
        p.intentStrength = 0;
        continue;
      }

      if (keyboardMouseP1) {
        if (p.castTimer <= 0) {
          const sx = (game.keysDown.has("d") ? 1 : 0) - (game.keysDown.has("a") ? 1 : 0);
          const sy = (game.keysDown.has("s") ? 1 : 0) - (game.keysDown.has("w") ? 1 : 0);
          if (sx !== 0 || sy !== 0) {
            // Convert screen-space intent (WASD) into isometric world movement.
            const wx = sx + sy;
            const wy = -sx + sy;
            const wlen = Math.hypot(wx, wy) || 1;
            p.moveX = wx / wlen;
            p.moveY = wy / wlen;
          } else {
            p.moveX = 0;
            p.moveY = 0;
          }

          const mw = screenToWorld(game, game.mouseX, game.mouseY);
          const ax = mw.x - p.x;
          const ay = mw.y - p.y;
          const an = Math.hypot(ax, ay);
          if (an > 1) {
            p.aimX = ax / an;
            p.aimY = ay / an;
          }
          p.intentX = p.aimX;
          p.intentY = p.aimY;
          p.intentType = "fireball";
          p.intentStrength = clamp(an / 380, 0, 1);
        } else {
          p.moveX = 0;
          p.moveY = 0;
          p.intentX = p.aimX;
          p.intentY = p.aimY;
          p.intentType = "channel";
          p.intentStrength = 0.35;
        }

        if (game.mousePressed) spawnFireball(game, p);
        if (game.keysPressed.has("shift")) {
          p.intentX = p.aimX;
          p.intentY = p.aimY;
          p.intentType = "teleport";
          p.intentStrength = Math.max(0.85, p.intentStrength || 0);
          doTeleport(game, p);
        }
        if (game.keysPressed.has(" ") || game.keysPressed.has("space")) startNova(p);
      } else {
        if (p.castTimer <= 0) {
          p.moveX = axisWithDeadzone(pad.axes[0] || 0);
          p.moveY = axisWithDeadzone(pad.axes[1] || 0);
          const ax = axisWithDeadzone(pad.axes[2] || 0);
          const ay = axisWithDeadzone(pad.axes[3] || 0);
          const aimStrength = clamp(Math.hypot(ax, ay), 0, 1);
          if (Math.hypot(ax, ay) > 0.2) {
            p.aimX = ax;
            p.aimY = ay;
          }
          p.intentX = p.aimX;
          p.intentY = p.aimY;
          p.intentType = "fireball";
          p.intentStrength = aimStrength;
        } else {
          p.moveX = 0;
          p.moveY = 0;
          p.intentX = p.aimX;
          p.intentY = p.aimY;
          p.intentType = "channel";
          p.intentStrength = 0.35;
        }

        if (buttonPressed(game, pad, BUTTON.RT)) spawnFireball(game, p);
        if (buttonPressed(game, pad, BUTTON.LT)) {
          p.intentX = p.aimX;
          p.intentY = p.aimY;
          p.intentType = "teleport";
          p.intentStrength = Math.max(0.85, p.intentStrength || 0);
          doTeleport(game, p);
        }
        if (buttonPressed(game, pad, BUTTON.A)) startNova(p);
      }
    }
  } else if (game.state === STATE.ROUND_SCORE || game.state === STATE.FINAL_SCORE) {
    const p1 = pads[0];
    const startPressed = game.keysPressed.has(" ") || game.keysPressed.has("space");
    if ((p1 && buttonPressed(game, p1, BUTTON.START)) || startPressed) {
      if (game.state === STATE.ROUND_SCORE) nextRoundOrEnd(game);
      else game.state = STATE.TITLE;
    }
  }

  updatePadMemory(game, pads);
  game.mousePressed = false;
  game.keysPressed.clear();
}

export function updateGame(game, dt) {
  game.stateTimer -= dt;
  if (game.state === STATE.ROUND_INTRO) {
    if (game.stateTimer <= 0) {
      game.state = STATE.PLAYING;
      game.stateTimer = 0;
    }
    return;
  }
  if (game.state === STATE.ROUND_SCORE) {
    return;
  }
  if (game.state !== STATE.PLAYING) return;

  game.roundTime += dt;
  game.arenaRadius = lerp(
    GAMEPLAY_CONSTANTS.arena.startRadius,
    GAMEPLAY_CONSTANTS.arena.endRadius,
    clamp(game.roundTime / GAMEPLAY_CONSTANTS.arena.shrinkDuration, 0, 1)
  );
  game.arenaDef.update?.(game, dt, { damagePlayer });

  for (const p of game.players) {
    if (!p.alive) continue;

    p.fireCd = Math.max(0, p.fireCd - dt);
    p.tpCd = Math.max(0, p.tpCd - dt);
    p.novaCd = Math.max(0, p.novaCd - dt);
    p.novaFxTimer = Math.max(0, p.novaFxTimer - dt);
    p.gateCd = Math.max(0, (p.gateCd || 0) - dt);

    if (p.castTimer > 0) {
      p.castTimer -= dt;
      if (p.castTimer <= 0) finishNova(game, p);
    }

    const mx = p.castTimer > 0 ? 0 : p.moveX;
    const my = p.castTimer > 0 ? 0 : p.moveY;

    p.vx += mx * GAMEPLAY_CONSTANTS.movement.accel * dt;
    p.vy += my * GAMEPLAY_CONSTANTS.movement.accel * dt;

    const damping = Math.exp(-GAMEPLAY_CONSTANTS.movement.damping * dt);
    p.vx *= damping;
    p.vy *= damping;

    const s = Math.hypot(p.vx, p.vy);
    p.speed = s;
    if (p.speed < GAMEPLAY_CONSTANTS.bots.stillSpeedThreshold) p.stillTimer += dt;
    else p.stillTimer = 0;
    if (s > GAMEPLAY_CONSTANTS.movement.maxSpeed) {
      p.vx = (p.vx / s) * GAMEPLAY_CONSTANTS.movement.maxSpeed;
      p.vy = (p.vy / s) * GAMEPLAY_CONSTANTS.movement.maxSpeed;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    game.arenaDef.onPlayerUpdate?.(game, p, dt, { damagePlayer });

    p.anim += (Math.hypot(p.vx, p.vy) / 100) * dt;

    const distFromCenter = Math.hypot(p.x, p.y);
    if (distFromCenter >= game.arenaRadius - 10) {
      damagePlayer(game, p, GAMEPLAY_CONSTANTS.arena.lavaDps * dt, 0, 0, 0);
    }
  }

  for (const pr of game.projectiles) {
    pr.life -= dt;
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;

    if (Math.hypot(pr.x, pr.y) > game.arenaRadius + GAMEPLAY_CONSTANTS.fireball.despawnRadiusPad) pr.life = 0;
    if (pr.life <= 0) continue;

    if (game.arenaDef.onProjectileUpdate?.(game, pr, { damagePlayer })) pr.life = 0;
    if (pr.life <= 0) continue;

    for (const p of game.players) {
      if (!p.alive || p.id === pr.owner) continue;
      const d = Math.hypot(p.x - pr.x, p.y - pr.y);
      if (d < pr.r + 16) {
        const n = d > 0 ? 1 / d : 0;
        damagePlayer(
          game,
          p,
          GAMEPLAY_CONSTANTS.fireball.damage,
          (p.x - pr.x) * n,
          (p.y - pr.y) * n,
          GAMEPLAY_CONSTANTS.fireball.knockback
        );
        pr.life = 0;
        break;
      }
    }
  }
  game.projectiles = game.projectiles.filter((x) => x.life > 0);

  for (const pt of game.particles) {
    pt.t -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.95;
    pt.vy *= 0.95;
  }
  game.particles = game.particles.filter((p) => p.t > 0);

  for (const fx of game.teleportFx) fx.t -= dt;
  game.teleportFx = game.teleportFx.filter((fx) => fx.t > 0);

  const alive = game.players.filter((p) => p.alive);
  if (alive.length <= 1) {
    game.state = STATE.ROUND_SCORE;
    game.stateTimer = GAMEPLAY_CONSTANTS.rounds.scoreDuration;
  }
}

export function updateCamera(game, canvas, dt) {
  const alive = game.players.filter((p) => p.alive);
  if (!alive.length) return;

  let cx = 0;
  let cy = 0;
  for (const p of alive) {
    cx += p.x;
    cy += p.y;
  }
  cx /= alive.length;
  cy /= alive.length;

  const centerIso = worldToIso(cx, cy, GAMEPLAY_CONSTANTS.projection);

  let maxDx = GAMEPLAY_CONSTANTS.camera.minBoundsX;
  let maxDy = GAMEPLAY_CONSTANTS.camera.minBoundsY;
  for (const p of alive) {
    const iso = worldToIso(p.x, p.y, GAMEPLAY_CONSTANTS.projection);
    maxDx = Math.max(maxDx, Math.abs(iso.x - centerIso.x));
    maxDy = Math.max(maxDy, Math.abs(iso.y - centerIso.y));
  }
  maxDx += GAMEPLAY_CONSTANTS.camera.paddingX;
  maxDy += GAMEPLAY_CONSTANTS.camera.paddingY;

  const zX = canvas.width / (maxDx * 2);
  const zY = canvas.height / (maxDy * 2);
  const targetZoom = clamp(Math.min(zX, zY), GAMEPLAY_CONSTANTS.camera.minZoom, GAMEPLAY_CONSTANTS.camera.maxZoom);

  game.camera.targetX = centerIso.x;
  game.camera.targetY = centerIso.y;
  game.camera.targetZoom = targetZoom;

  const smooth = 1 - Math.exp(-GAMEPLAY_CONSTANTS.camera.smooth * dt);
  game.camera.x = lerp(game.camera.x, game.camera.targetX, smooth);
  game.camera.y = lerp(game.camera.y, game.camera.targetY, smooth);
  game.camera.zoom = lerp(game.camera.zoom, game.camera.targetZoom, smooth);
}

export function worldToScreen(game, canvas, x, y, cam = game.camera) {
  const iso = worldToIso(x, y, GAMEPLAY_CONSTANTS.projection);
  return {
    x: (iso.x - cam.x) * cam.zoom + canvas.width / 2,
    y: (iso.y - cam.y) * cam.zoom + canvas.height / 2,
    isoX: iso.x,
    isoY: iso.y,
  };
}
