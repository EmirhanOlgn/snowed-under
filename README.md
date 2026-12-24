# Snowed Under ❄️

A cozy 2D snow-shoveling game for the browser. Snow keeps piling up on the box. Shovel it, blow it or plow it over the edge before the box gives way.

**Play it: https://snow.emir.ws**

## How to play

- The character follows your cursor (or finger).
- **Hold** to shovel, **release** to throw the snow toward the cursor.
- Snow that goes over the edge earns coins. Spend them on a snow blower, a snow plow, upgrades and salt.
- Past 100% load the box starts to crack. You have 5 seconds to lighten it.
- Watch out for blizzards, giant snowballs and parachuting snowmen. Try throwing snow at the moon.
- **Calm** mode has no game over.

| Key | Action |
| --- | --- |
| `1` `2` `3` | Shovel, snow blower, snow plow |
| `4` | Upgrade the current tool |
| `5` | Salt |
| `P` | Pause |

## Run it locally

No build step and no dependencies. The game uses ES modules, so serve the folder instead of opening the file directly:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Code

| File | What it does |
| --- | --- |
| `js/main.js` | Startup and the fixed-step game loop |
| `js/config.js` | Tools, prices and difficulty tuning |
| `js/state.js` | Shared game state |
| `js/game.js` | Starts a new run |
| `js/simulation.js` | Player, weather, snowmen, throwing, collapse |
| `js/snowpack.js` | Snow height field: piling, sliding, spilling |
| `js/render.js`, `js/sprites.js` | Canvas drawing |
| `js/layout.js` | Sizing and the night backdrop |
| `js/hud.js`, `js/input.js` | Interface, shop and controls |
| `js/audio.js` | Synthesised sound effects |
