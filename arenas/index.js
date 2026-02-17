import { classicArena } from "./classic.js";
import { blocksArena } from "./blocks.js";
import { gatesArena } from "./gates.js";
import { centerLavaArena } from "./center_lava.js";
import { centerHealArena } from "./center_heal.js";

const arenas = [classicArena, blocksArena, gatesArena, centerLavaArena, centerHealArena];
const byId = new Map(arenas.map((a) => [a.id, a]));

export const ARENA_IDS = arenas.map((a) => a.id);

export function getArenaById(id) {
  return byId.get(id) || classicArena;
}
