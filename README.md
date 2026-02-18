# MAGES

```text
 __  __    _    ____ _____ ____  
|  \/  |  / \  / ___| ____/ ___| 
| |\/| | / _ \| |  _|  _| \___ \ 
| |  | |/ ___ \ |_| | |___ ___) |
|_|  |_/_/   \_\____|_____|____/ 
```

Local browser arena brawler for 1-4 players (controllers, bots, and keyboard/mouse support).
Fast rounds, lava pressure, knockback chaos, teleport mind games.

---

## What It Is

**Mages** is a top-down isometric local multiplayer combat game inspired by classic arena custom maps.

- Up to **4 combatants** per round (humans + bots).
- **3 rounds** per match, with score screens between rounds.
- Arena shrinks over time, forcing fights into tighter spaces.
- High-damage collisions and knockback escalation when low HP.

---

## Features

### Combat

- **Fireball**: quick ranged poke with knockback.
- **Teleport**: instant reposition with momentum reset and swish VFX.
- **Nova**: channel then discharge AoE burst around your mage.
- Lava damages continuously.

### Camera + Presentation

- Dynamic camera follows live action and zooms smoothly.
- Offscreen indicators show players outside current view.
- Character portraits, animated sprites, and per-player crosshair aiming.

### Arena Variety

A random non-repeating arena is chosen each round in a match:

- **Classic Ring**
- **Shatter Blocks** (destructible pillars)
- **Gates** (dynamic teleport gates with open/closed states)
- **Molten Core** (center lava hazard)
- **Center Relic** (periodic center heal pickup)

---

## Controls

## Lobby

- Controller `A`: Ready
- Controller `B`: Unready
- Player 1 controller `Y`: Cycle bot count
- Player 1 controller `START`: Start match
- Keyboard `R`: Player 1 ready
- Keyboard `U`: Player 1 unready
- Keyboard `Y`: Cycle bot count
- Keyboard `Space`: Start match

## In Match (Controller)

- Left stick: Move
- Right stick: Aim
- `RT`: Fireball
- `LT`: Teleport
- `A`: Nova

## In Match (Keyboard + Mouse, Player 1)

- `W A S D`: Move (screen-relative)
- Mouse: Aim
- Left click: Fireball
- `Shift`: Teleport
- `Space`: Nova

---

## Quick Start (Python Server)

From this folder:

```bash
cd /Users/erik/gitstuff/mages
python3 -m http.server 8080
```

Then open:

- [http://localhost:8080](http://localhost:8080)

Use a desktop browser for best controller behavior.

---

## Project Structure

```text
/Users/erik/gitstuff/mages
├── index.html
├── style.css
├── game.js                # app entrypoint
├── gameplay.js            # state + gameplay loop + inputs
├── render.js              # all rendering
├── bots.js                # bot AI logic
├── assets.js              # portrait + sprite generation
├── GAMEPLAY_CONSTANTS.js  # tuning values
└── arenas/
    ├── index.js
    ├── classic.js
    ├── blocks.js
    ├── gates.js
    ├── center_lava.js
    └── center_heal.js
```

---

## Notes

- This is a local game: no online networking.
- Controller support depends on browser/gamepad permissions.
- Tuning values are centralized in `GAMEPLAY_CONSTANTS.js`.
