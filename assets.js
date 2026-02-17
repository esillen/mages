import { TAU } from "./utils.js";

export const profiles = [
  { name: "Pyra", title: "Witch of Sparks", robe: "#ff7a2d", trim: "#ffd3a8", hat: "#8b1f00", skin: "#ffd8b9", aimColor: "#ff9d59" },
  { name: "Moss", title: "Bog Wizard", robe: "#5a9a4f", trim: "#d3f0b0", hat: "#244a20", skin: "#f2c8a7", aimColor: "#8de06f" },
  { name: "Cobalt", title: "Storm Hexer", robe: "#4f7ad3", trim: "#d9e7ff", hat: "#122f74", skin: "#f0c4a4", aimColor: "#78b9ff" },
  { name: "Vex", title: "Moon Warlock", robe: "#b765c8", trim: "#f6d8ff", hat: "#5f1b6e", skin: "#ffdbbf", aimColor: "#e38eff" },
];

function createCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

export function createAssets() {
  return profiles.map((p, i) => ({
    ...p,
    portrait: makePortrait(p, i),
    sheet: makeSheet(p),
  }));
}

function makePortrait(p, idx) {
  const c = createCanvas(220, 220);
  const g = c.getContext("2d");
  g.fillStyle = ["#4d2617", "#22381a", "#182e54", "#3a1d44"][idx];
  g.fillRect(0, 0, 220, 220);
  g.fillStyle = "rgba(255,255,255,0.06)";
  for (let i = 0; i < 32; i++) g.fillRect((i * 31) % 220, (i * 47) % 220, 20, 20);

  g.fillStyle = p.robe;
  g.beginPath();
  g.moveTo(20, 220);
  g.lineTo(200, 220);
  g.lineTo(168, 122);
  g.lineTo(52, 122);
  g.closePath();
  g.fill();
  g.fillStyle = p.trim;
  g.fillRect(103, 120, 14, 100);

  g.fillStyle = p.skin;
  g.beginPath();
  g.arc(110, 96, 44, 0, TAU);
  g.fill();

  g.fillStyle = "#2a1b14";
  g.fillRect(80, 84, 18, 5);
  g.fillRect(122, 84, 18, 5);
  g.fillRect(98, 122, 24, 4);

  g.fillStyle = "#1f1410";
  const eyeOffsets = [0, -2, 2, 1][idx];
  g.fillRect(83 + eyeOffsets, 97, 12, 10);
  g.fillRect(125 + eyeOffsets, 97, 12, 10);

  if (idx === 0) g.fillRect(108, 108, 6, 14);
  if (idx === 1) g.fillRect(95, 112, 28, 4);
  if (idx === 2) g.fillRect(104, 108, 14, 2);
  if (idx === 3) g.fillRect(100, 110, 20, 6);

  g.fillStyle = p.hat;
  g.beginPath();
  g.moveTo(52, 74);
  g.lineTo(168, 74);
  g.lineTo(110, 8);
  g.closePath();
  g.fill();
  g.fillRect(46, 74, 128, 10);
  g.fillStyle = p.trim;
  g.fillRect(72, 76, 76, 5);

  g.strokeStyle = "#f6e6c8";
  g.lineWidth = 6;
  g.strokeRect(4, 4, 212, 212);
  return c;
}

function makeSheet(p) {
  const fw = 56;
  const fh = 64;
  const frames = 8;
  const dirs = 4;
  const c = createCanvas(fw * frames, fh * dirs);
  const g = c.getContext("2d");
  for (let d = 0; d < dirs; d++) {
    for (let f = 0; f < frames; f++) {
      const x = f * fw + fw / 2;
      const y = d * fh + 44;
      const t = (f / frames) * TAU;
      drawMage(g, p, x, y, 1, d, {
        bob: Math.sin(t) * 2.1,
        stride: Math.sin(t) * 3.8,
        swing: Math.cos(t) * 3.2,
        cloak: Math.sin(t + 0.9) * 1.7,
        wand: Math.sin(t + 1.3) * 1.9,
      });
    }
  }
  return { canvas: c, fw, fh, frames, dirs };
}

function drawMage(g, p, cx, cy, scale, dir, pose = {}) {
  const bob = pose.bob || 0;
  const stride = pose.stride || 0;
  const swing = pose.swing || 0;
  const cloak = pose.cloak || 0;
  const wand = pose.wand || 0;
  g.save();
  g.translate(cx, cy + bob * scale);
  g.scale(scale, scale);
  g.fillStyle = "rgba(0,0,0,0.22)";
  g.beginPath();
  g.ellipse(0, 12, 10, 5, 0, 0, TAU);
  g.fill();

  const sideBias = dir === 1 ? 1 : dir === 3 ? -1 : 0;
  g.fillStyle = "#3e2f27";
  g.fillRect(-5 + sideBias, 5 + stride * 0.25, 3, 7);
  g.fillRect(2 + sideBias, 5 - stride * 0.25, 3, 7);

  g.fillStyle = p.trim;
  g.fillRect(-8, -2 + swing * 0.2, 2, 10);
  g.fillRect(6, -2 - swing * 0.2, 2, 10);

  g.fillStyle = p.robe;
  g.beginPath();
  g.moveTo(-10, 10);
  g.lineTo(10, 10);
  g.lineTo(7 + cloak * 0.35, -7);
  g.lineTo(-7 - cloak * 0.35, -7);
  g.closePath();
  g.fill();

  g.fillStyle = "rgba(255,255,255,0.1)";
  g.fillRect(-7, -6, 14, 2);

  g.fillStyle = p.trim;
  g.fillRect(-2, -7, 4, 17);

  g.fillStyle = p.skin;
  g.beginPath();
  g.arc(0, -11, 5.5, 0, TAU);
  g.fill();

  g.fillStyle = "#553426";
  g.fillRect(-2.3, -8, 4.6, 1.5);

  g.fillStyle = "#20150f";
  const eyeX = dir === 3 ? -2.6 : dir === 1 ? 2.6 : 0;
  g.fillRect(eyeX - 2.3, -12.5, 1.8, 1.8);
  g.fillRect(eyeX + 0.5, -12.5, 1.8, 1.8);

  g.fillStyle = p.hat;
  g.beginPath();
  g.moveTo(-8, -13);
  g.lineTo(8, -13);
  g.lineTo(0, -25);
  g.closePath();
  g.fill();
  g.fillRect(-9, -13, 18, 2);

  g.strokeStyle = "#f6d58b";
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(4, -4);
  g.lineTo(11 + wand, -9 + wand * 0.3);
  g.stroke();
  g.fillStyle = "#ffd479";
  g.beginPath();
  g.arc(11 + wand, -9 + wand * 0.3, 1.7, 0, TAU);
  g.fill();

  g.restore();
}
