import { GAMEPLAY_CONSTANTS, STATE } from "./GAMEPLAY_CONSTANTS.js";
import { clamp, TAU } from "./utils.js";

function playerDir(p) {
  if (Math.abs(p.aimX) < 0.18 && Math.abs(p.aimY) < 0.18) return 0;
  if (Math.abs(p.aimX) > Math.abs(p.aimY)) return p.aimX > 0 ? 1 : 3;
  return p.aimY > 0 ? 2 : 0;
}

function drawArena(ctx, canvas, game, time) {
  ctx.fillStyle = "#17120d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const r1 = game.arenaRadius;
  const r2 = game.arenaRadius + 300;

  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(game.camera.zoom, game.camera.zoom);
  ctx.translate(-game.camera.x, -game.camera.y);

  const lavaGrad = ctx.createRadialGradient(0, 0, r1 * 0.75, 0, 0, r2);
  lavaGrad.addColorStop(0, "#5c230f");
  lavaGrad.addColorStop(1, "#1b0805");
  ctx.fillStyle = lavaGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, r2 * GAMEPLAY_CONSTANTS.projection.isoX, r2 * GAMEPLAY_CONSTANTS.projection.isoY, 0, 0, TAU);
  ctx.fill();

  const wave = 7 + Math.sin(time * 0.002) * 4;
  ctx.strokeStyle = `rgba(255,120,50,${0.35 + Math.sin(time * 0.003) * 0.08})`;
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.ellipse(
    0,
    0,
    r1 * GAMEPLAY_CONSTANTS.projection.isoX + wave,
    r1 * GAMEPLAY_CONSTANTS.projection.isoY + wave * 0.45,
    0,
    0,
    TAU
  );
  ctx.stroke();

  const stoneGrad = ctx.createRadialGradient(0, 0, r1 * 0.2, 0, 0, r1);
  stoneGrad.addColorStop(0, "#7d7a72");
  stoneGrad.addColorStop(1, "#53514a");
  ctx.fillStyle = stoneGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, r1 * GAMEPLAY_CONSTANTS.projection.isoX, r1 * GAMEPLAY_CONSTANTS.projection.isoY, 0, 0, TAU);
  ctx.fill();

  ctx.strokeStyle = "rgba(255,230,180,0.15)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const rr = (r1 * (i + 1)) / 8;
    ctx.beginPath();
    ctx.ellipse(0, 0, rr * GAMEPLAY_CONSTANTS.projection.isoX, rr * GAMEPLAY_CONSTANTS.projection.isoY, 0, 0, TAU);
    ctx.stroke();
  }
  game.arenaDef.drawWorld?.(ctx, game, time);
  ctx.restore();
}

function drawArenaOverlays(ctx, canvas, game, worldToScreenFn) {
  game.arenaDef.drawOverlay?.(ctx, canvas, game, worldToScreenFn);
}

function drawPlayers(ctx, canvas, game, worldToScreenFn, time) {
  const order = [...game.players].sort((a, b) => a.x + a.y - (b.x + b.y));
  for (const p of order) {
    const screen = worldToScreenFn(game, canvas, p.x, p.y);
    const sx = screen.x;
    const sy = screen.y;

    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(sx, sy + 22 * game.camera.zoom, 14 * game.camera.zoom, 8 * game.camera.zoom, 0, 0, TAU);
    ctx.fill();

    if (!p.alive) {
      ctx.strokeStyle = "#3c1e1e";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx - 14 * game.camera.zoom, sy - 8 * game.camera.zoom);
      ctx.lineTo(sx + 14 * game.camera.zoom, sy + 8 * game.camera.zoom);
      ctx.stroke();
      continue;
    }

    const asset = game.assets[p.profile].sheet;
    const moving = (p.speed || 0) > 28;
    const frame = moving ? Math.floor(p.anim * 10) % asset.frames : 0;
    const dir = playerDir(p);
    ctx.drawImage(
      asset.canvas,
      frame * asset.fw,
      dir * asset.fh,
      asset.fw,
      asset.fh,
      sx - 28 * game.camera.zoom,
      sy - 48 * game.camera.zoom,
      56 * game.camera.zoom,
      64 * game.camera.zoom
    );

    {
      const baseX = p.intentX ?? p.aimX;
      const baseY = p.intentY ?? p.aimY;
      const n = Math.hypot(baseX, baseY);
      if (n > 0.08) {
        const ax = baseX / n;
        const ay = baseY / n;
        const strength = clamp(p.intentStrength ?? 1, 0, 1);
        const dist =
          GAMEPLAY_CONSTANTS.crosshair.minDistance +
          strength * (GAMEPLAY_CONSTANTS.crosshair.maxDistance - GAMEPLAY_CONSTANTS.crosshair.minDistance);
        const target = worldToScreenFn(game, canvas, p.x + ax * dist, p.y + ay * dist);
        const cx = target.x;
        const cy = target.y - GAMEPLAY_CONSTANTS.crosshair.verticalOffset * game.camera.zoom;
        const rr = GAMEPLAY_CONSTANTS.crosshair.ringRadius * game.camera.zoom;
        const armGap = GAMEPLAY_CONSTANTS.crosshair.armGap * game.camera.zoom;
        const armLen = GAMEPLAY_CONSTANTS.crosshair.armLength * game.camera.zoom;
        const color = game.assets[p.profile].aimColor || "#ffffff";

        ctx.strokeStyle = "rgba(10,10,10,0.85)";
        ctx.lineWidth = GAMEPLAY_CONSTANTS.crosshair.outlineWidth * game.camera.zoom;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, TAU);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, cy - rr - armGap);
        ctx.lineTo(cx, cy - rr - armGap - armLen);
        ctx.moveTo(cx + rr + armGap, cy);
        ctx.lineTo(cx + rr + armGap + armLen, cy);
        ctx.moveTo(cx, cy + rr + armGap);
        ctx.lineTo(cx, cy + rr + armGap + armLen);
        ctx.moveTo(cx - rr - armGap, cy);
        ctx.lineTo(cx - rr - armGap - armLen, cy);
        ctx.stroke();

        ctx.strokeStyle = color;
        ctx.lineWidth = GAMEPLAY_CONSTANTS.crosshair.ringWidth * game.camera.zoom;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, TAU);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, cy - rr - armGap);
        ctx.lineTo(cx, cy - rr - armGap - armLen);
        ctx.moveTo(cx + rr + armGap, cy);
        ctx.lineTo(cx + rr + armGap + armLen, cy);
        ctx.moveTo(cx, cy + rr + armGap);
        ctx.lineTo(cx, cy + rr + armGap + armLen);
        ctx.moveTo(cx - rr - armGap, cy);
        ctx.lineTo(cx - rr - armGap - armLen, cy);
        ctx.stroke();
      }
    }

    if (p.castTimer > 0) {
      const chargePulse = Math.sin(time * 0.03 + p.id * 1.8) * 0.12 + 0.88;
      const rr = (12 + 6 * chargePulse) * game.camera.zoom;
      ctx.strokeStyle = "rgba(255,226,150,0.96)";
      ctx.lineWidth = 3.4 * game.camera.zoom;
      ctx.beginPath();
      ctx.arc(sx, sy + 6 * game.camera.zoom, rr, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,160,90,0.85)";
      ctx.lineWidth = 1.8 * game.camera.zoom;
      ctx.beginPath();
      ctx.arc(sx, sy + 6 * game.camera.zoom, rr * 0.55, 0, TAU);
      ctx.stroke();
    }

    if (p.novaFxTimer > 0) {
      const progress = 1 - p.novaFxTimer / GAMEPLAY_CONSTANTS.nova.dischargeFxDuration;
      const center = worldToScreenFn(game, canvas, p.x, p.y);
      const edgeX = worldToScreenFn(game, canvas, p.x + GAMEPLAY_CONSTANTS.nova.radius, p.y);
      const edgeY = worldToScreenFn(game, canvas, p.x, p.y + GAMEPLAY_CONSTANTS.nova.radius);
      const rx = Math.abs(edgeX.x - center.x) * (0.25 + progress * 0.75);
      const ry = Math.abs(edgeY.y - center.y) * (0.25 + progress * 0.75);
      const alpha = 1 - progress;

      ctx.strokeStyle = `rgba(255,238,186,${0.95 * alpha})`;
      ctx.lineWidth = (8 - progress * 4) * game.camera.zoom;
      ctx.beginPath();
      ctx.ellipse(center.x, center.y + 6 * game.camera.zoom, rx, ry, 0, 0, TAU);
      ctx.stroke();

      ctx.fillStyle = `rgba(255,180,95,${0.35 * alpha})`;
      ctx.beginPath();
      ctx.ellipse(center.x, center.y + 6 * game.camera.zoom, rx * 0.45, ry * 0.45, 0, 0, TAU);
      ctx.fill();
    }

    const hpW = 38 * game.camera.zoom;
    const hpH = 5 * game.camera.zoom;
    ctx.fillStyle = "rgba(30,20,15,0.9)";
    ctx.fillRect(sx - hpW / 2, sy - 40 * game.camera.zoom, hpW, hpH);
    ctx.fillStyle = p.hp > 40 ? "#6be26f" : p.hp > 20 ? "#ffcd52" : "#ff5a52";
    ctx.fillRect(sx - hpW / 2, sy - 40 * game.camera.zoom, hpW * (p.hp / GAMEPLAY_CONSTANTS.health.max), hpH);
  }
}

function drawProjectiles(ctx, canvas, game, worldToScreenFn) {
  for (const pr of game.projectiles) {
    const screen = worldToScreenFn(game, canvas, pr.x, pr.y);
    const r = 8 * game.camera.zoom;
    const grd = ctx.createRadialGradient(screen.x, screen.y, 1, screen.x, screen.y, r);
    grd.addColorStop(0, "#fff7c9");
    grd.addColorStop(1, "#ff7a2d");
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(screen.x, screen.y, r, 0, TAU);
    ctx.fill();
  }
}

function drawParticles(ctx, canvas, game, worldToScreenFn) {
  for (const pt of game.particles) {
    const screen = worldToScreenFn(game, canvas, pt.x, pt.y);
    ctx.fillStyle = `rgba(255,190,120,${clamp(pt.t, 0, 1)})`;
    ctx.fillRect(screen.x - 2 * game.camera.zoom, screen.y - 2 * game.camera.zoom, 4 * game.camera.zoom, 4 * game.camera.zoom);
  }
}

function drawTeleportFx(ctx, canvas, game, worldToScreenFn) {
  for (const fx of game.teleportFx) {
    const progress = 1 - fx.t / fx.maxT;
    const head = clamp(progress * 1.9, 0, 1);
    const tail = clamp(head - 0.38, 0, 1);

    const hx = fx.x1 + (fx.x2 - fx.x1) * head;
    const hy = fx.y1 + (fx.y2 - fx.y1) * head;
    const tx = fx.x1 + (fx.x2 - fx.x1) * tail;
    const ty = fx.y1 + (fx.y2 - fx.y1) * tail;

    const hs = worldToScreenFn(game, canvas, hx, hy);
    const ts = worldToScreenFn(game, canvas, tx, ty);
    const alpha = 1 - progress;

    ctx.strokeStyle = `rgba(255,251,226,${0.92 * alpha})`;
    ctx.lineWidth = 8 * game.camera.zoom;
    ctx.beginPath();
    ctx.moveTo(ts.x, ts.y - 8 * game.camera.zoom);
    ctx.lineTo(hs.x, hs.y - 8 * game.camera.zoom);
    ctx.stroke();

    ctx.strokeStyle = `rgba(126,228,255,${0.95 * alpha})`;
    ctx.lineWidth = 3.2 * game.camera.zoom;
    ctx.beginPath();
    ctx.moveTo(ts.x, ts.y - 8 * game.camera.zoom);
    ctx.lineTo(hs.x, hs.y - 8 * game.camera.zoom);
    ctx.stroke();
  }
}

function drawHud(ctx, canvas, game) {
  const uiScale = clamp(Math.min(canvas.width / 1920, canvas.height / 1080), 0.95, 1.9);
  const pad = Math.floor(18 * uiScale);
  const cardW = Math.floor(290 * uiScale);
  const cardH = Math.floor(122 * uiScale);
  const portrait = Math.floor(96 * uiScale);
  const corners = [
    { x: pad, y: pad },
    { x: canvas.width - cardW - pad, y: pad },
    { x: pad, y: canvas.height - cardH - pad },
    { x: canvas.width - cardW - pad, y: canvas.height - cardH - pad },
  ];
  for (let i = 0; i < game.players.length; i++) {
    const p = game.players[i];
    const x = corners[i].x;
    const y = corners[i].y;
    ctx.fillStyle = "rgba(20,16,13,0.72)";
    ctx.fillRect(x, y, cardW, cardH);
    ctx.drawImage(game.assets[p.profile].portrait, x + 10 * uiScale, y + 10 * uiScale, portrait, portrait);
    ctx.fillStyle = "#f4e8cd";
    ctx.font = `bold ${Math.floor(28 * uiScale)}px Trebuchet MS`;
    ctx.fillText(`${p.isBot ? "BOT" : "P" + (p.slot + 1)} ${game.assets[p.profile].name}`, x + 20 * uiScale + portrait, y + 38 * uiScale);
    ctx.fillStyle = "#ffcf7a";
    ctx.font = `bold ${Math.floor(32 * uiScale)}px Trebuchet MS`;
    ctx.fillText(`Score: ${game.scores[i]}`, x + 20 * uiScale + portrait, y + 76 * uiScale);
    ctx.fillStyle = "#c8ffcb";
    ctx.font = `bold ${Math.floor(24 * uiScale)}px Trebuchet MS`;
    ctx.fillText(`HP ${Math.max(0, Math.ceil(p.hp))}/${GAMEPLAY_CONSTANTS.health.max}`, x + 20 * uiScale + portrait, y + 108 * uiScale);
  }

  const remain = Math.max(0, GAMEPLAY_CONSTANTS.arena.shrinkDuration - game.roundTime);
  ctx.fillStyle = "rgba(24,20,15,0.8)";
  ctx.fillRect(canvas.width - 186, 16, 170, 74);
  ctx.fillStyle = "#f7e5bd";
  ctx.font = "bold 24px Trebuchet MS";
  ctx.fillText(`Round ${game.round}/${GAMEPLAY_CONSTANTS.rounds.total}`, canvas.width - 176, 46);
  ctx.font = "16px Trebuchet MS";
  ctx.fillText(`Arena: ${remain.toFixed(0)}s`, canvas.width - 176, 72);
  ctx.fillText(game.arenaName, canvas.width - 176, 90);
}

function drawOffscreenIndicators(ctx, canvas, game, worldToScreenFn) {
  const margin = GAMEPLAY_CONSTANTS.camera.offscreenMargin;
  for (const p of game.players) {
    if (!p.alive) continue;
    const screen = worldToScreenFn(game, canvas, p.x, p.y);
    if (
      screen.x >= margin &&
      screen.x <= canvas.width - margin &&
      screen.y >= margin &&
      screen.y <= canvas.height - margin
    ) {
      continue;
    }
    const cx = clamp(screen.x, margin, canvas.width - margin);
    const cy = clamp(screen.y, margin, canvas.height - margin);
    ctx.fillStyle = "rgba(18,14,11,0.8)";
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, TAU);
    ctx.fill();
    ctx.drawImage(game.assets[p.profile].portrait, cx - 14, cy - 14, 28, 28);
  }
}

function drawTitle(ctx, canvas, game) {
  ctx.fillStyle = "#100c09";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, "#20160f");
  grad.addColorStop(1, "#130d08");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const uiScale = clamp(Math.min(canvas.width / 1920, canvas.height / 1080), 0.85, 2.2);
  ctx.fillStyle = "#ffb95d";
  ctx.font = `bold ${Math.floor(84 * uiScale)}px Trebuchet MS`;
  ctx.textAlign = "center";
  ctx.fillText("MAGES", canvas.width / 2, 112 * uiScale);

  ctx.font = `${Math.floor(24 * uiScale)}px Trebuchet MS`;
  ctx.fillStyle = "#f2dfba";
  ctx.fillText("Controller Arena Brawler", canvas.width / 2, 148 * uiScale);

  const margin = Math.floor(26 * uiScale);
  const portraitW = Math.floor(canvas.width * 0.34);
  const portraitH = Math.floor(canvas.height * 0.38);
  const slots = [
    { x: margin, y: margin + 150 * uiScale, infoX: margin + 12 * uiScale, infoY: margin + 150 * uiScale + portraitH + 10 * uiScale, align: "left" },
    {
      x: canvas.width - portraitW - margin,
      y: margin + 150 * uiScale,
      infoX: canvas.width - margin - 12 * uiScale,
      infoY: margin + 150 * uiScale + portraitH + 10 * uiScale,
      align: "right",
    },
    {
      x: margin,
      y: canvas.height - portraitH - margin - 120 * uiScale,
      infoX: margin + 12 * uiScale,
      infoY: canvas.height - margin - 104 * uiScale,
      align: "left",
    },
    {
      x: canvas.width - portraitW - margin,
      y: canvas.height - portraitH - margin - 120 * uiScale,
      infoX: canvas.width - margin - 12 * uiScale,
      infoY: canvas.height - margin - 104 * uiScale,
      align: "right",
    },
  ];

  for (let i = 0; i < GAMEPLAY_CONSTANTS.maxPlayers; i++) {
    const slot = slots[i];
    const x = slot.x;
    const y = slot.y;
    const connected = game.connectedSlots[i];
    const ready = game.lobbyReady[i] && connected;
    ctx.fillStyle = ready ? "rgba(49,92,44,0.82)" : "rgba(33,28,23,0.86)";
    ctx.fillRect(x, y, portraitW, portraitH);
    ctx.drawImage(game.assets[i].portrait, x + 6, y + 6, portraitW - 12, portraitH - 12);

    ctx.textAlign = slot.align;
    ctx.fillStyle = "#f4e6c6";
    ctx.font = `bold ${Math.floor(42 * uiScale)}px Trebuchet MS`;
    ctx.fillText(`Player ${i + 1}: ${game.assets[i].name}`, slot.infoX, slot.infoY);
    ctx.font = `${Math.floor(28 * uiScale)}px Trebuchet MS`;
    ctx.fillText(game.assets[i].title, slot.infoX, slot.infoY + 34 * uiScale);

    ctx.font = `bold ${Math.floor(34 * uiScale)}px Trebuchet MS`;
    if (!connected) {
      ctx.fillStyle = "#e17f76";
      ctx.fillText("No controller", slot.infoX, slot.infoY + 76 * uiScale);
    } else if (ready) {
      ctx.fillStyle = "#99ff7f";
      ctx.fillText("READY", slot.infoX, slot.infoY + 76 * uiScale);
    } else {
      ctx.fillStyle = "#ffcb77";
      ctx.fillText("Press A to Ready", slot.infoX, slot.infoY + 76 * uiScale);
    }
    ctx.fillStyle = "#dbc8a2";
    ctx.font = `${Math.floor(26 * uiScale)}px Trebuchet MS`;
    ctx.fillText("Press B to Unready", slot.infoX, slot.infoY + 108 * uiScale);

    if (i === 0) {
      ctx.fillStyle = "#c1baff";
      ctx.fillText(`Y: Bots = ${game.lobbyBots}`, slot.infoX, slot.infoY + 142 * uiScale);
      ctx.fillStyle = "#ffd67a";
      ctx.fillText("START: Launch", slot.infoX, slot.infoY + 174 * uiScale);
    }
  }

  const readyCount = game.lobbyReady.filter((r, i) => r && game.connectedSlots[i]).length;
  const valid = readyCount + game.lobbyBots === GAMEPLAY_CONSTANTS.maxPlayers;

  ctx.textAlign = "center";
  ctx.fillStyle = valid ? "#95ffa0" : "#ff9f8e";
  ctx.font = `bold ${Math.floor(30 * uiScale)}px Trebuchet MS`;
  ctx.fillText(
    valid
      ? `Ready to start: ${readyCount} players + ${game.lobbyBots} bots = ${GAMEPLAY_CONSTANTS.maxPlayers}`
      : `Need players + bots to equal ${GAMEPLAY_CONSTANTS.maxPlayers} (currently ${readyCount + game.lobbyBots})`,
    canvas.width / 2,
    canvas.height - 70 * uiScale
  );
}

function drawScoreScreen(ctx, canvas, game, final) {
  ctx.fillStyle = "#110d09";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = "center";
  ctx.fillStyle = "#f8e4b8";
  ctx.font = "bold 64px Trebuchet MS";
  ctx.fillText(final ? "Final Score" : `Round ${game.round} Results`, canvas.width / 2, 100);

  const panelW = 680;
  const panelX = (canvas.width - panelW) / 2;
  const top = 150;
  const rowH = 95;

  const board = game.players.map((p, idx) => ({ idx, p, score: game.scores[idx] }));
  board.sort((a, b) => b.score - a.score);

  for (let r = 0; r < board.length; r++) {
    const e = board[r];
    const y = top + r * rowH;
    ctx.fillStyle = r === 0 ? "rgba(132,92,26,0.74)" : "rgba(34,27,20,0.8)";
    ctx.fillRect(panelX, y, panelW, rowH - 8);
    ctx.drawImage(game.assets[e.p.profile].portrait, panelX + 12, y + 10, 74, 74);
    ctx.textAlign = "left";
    ctx.fillStyle = "#f7e7c5";
    ctx.font = "bold 30px Trebuchet MS";
    ctx.fillText(`${r + 1}. ${e.p.isBot ? "BOT" : "Player " + (e.p.slot + 1)} ${game.assets[e.p.profile].name}`, panelX + 106, y + 43);
    ctx.fillStyle = "#ffcd66";
    ctx.font = "bold 28px Trebuchet MS";
    ctx.fillText(`${e.score} pts`, panelX + 106, y + 75);
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "#f6d8a8";
  ctx.font = "22px Trebuchet MS";
  ctx.fillText(final ? "Press START to return to title" : "Press START for next round", canvas.width / 2, canvas.height - 64);
}

export function renderGame(ctx, canvas, game, time, worldToScreenFn) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;

  if (game.state === STATE.TITLE) {
    drawTitle(ctx, canvas, game);
    return;
  }

  drawArena(ctx, canvas, game, time);
  drawArenaOverlays(ctx, canvas, game, worldToScreenFn);
  drawTeleportFx(ctx, canvas, game, worldToScreenFn);
  drawParticles(ctx, canvas, game, worldToScreenFn);
  drawProjectiles(ctx, canvas, game, worldToScreenFn);
  drawPlayers(ctx, canvas, game, worldToScreenFn, time);
  drawOffscreenIndicators(ctx, canvas, game, worldToScreenFn);
  drawHud(ctx, canvas, game);

  if (game.state === STATE.ROUND_INTRO) {
    ctx.fillStyle = "rgba(11,9,7,0.55)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe1a8";
    ctx.font = "bold 58px Trebuchet MS";
    ctx.fillText(`Round ${game.round}`, canvas.width / 2, canvas.height / 2 - 20);
    ctx.font = "28px Trebuchet MS";
    ctx.fillText("Fight!", canvas.width / 2, canvas.height / 2 + 24);
    ctx.font = "20px Trebuchet MS";
    ctx.fillStyle = "#f2d39a";
    ctx.fillText(game.arenaName, canvas.width / 2, canvas.height / 2 + 56);
  }

  if (game.state === STATE.ROUND_SCORE) drawScoreScreen(ctx, canvas, game, false);
  if (game.state === STATE.FINAL_SCORE) drawScoreScreen(ctx, canvas, game, true);
}
