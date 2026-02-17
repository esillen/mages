# Mages

Local browser multiplayer arena game for up to 4 controller players (with bots).

## Run

Use a local static server (recommended for controller/browser security behavior):

```bash
cd /Users/erik/gitstuff/mages
python3 -m http.server 8080
```

Then open http://localhost:8080 in a desktop browser.

## Controls

### Lobby
- `A`: ready
- `B`: unready
- `Y` (Player 1): cycle bot count `0..4`
- `START` (Player 1): start match when `ready players + bots = 4`
- Keyboard `Y`: cycle bot count `0..4`
- Keyboard `Space`: start match when `ready players + bots = 4` (supports bots-only mode)

### Match
- Left stick: move
- Right stick: aim
- `RT`: fireball (short cooldown)
- `LT`: short teleport in aim direction
- `A`: 2s channel nova (self damage + AoE damage/knockback)

## Notes
- 3 rounds total with score screens between rounds and a final scoreboard.
- Arena shrinks over time; lava deals continuous damage.
