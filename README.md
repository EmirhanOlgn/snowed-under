# Snowed Under ❄️

A cozy 2D snow-shoveling game for the browser. Snow keeps piling up on the box. Shovel it, blow it or plow it over the edge before the box gives way.

**Play it: https://snow.emir.ws** (works on computers, phones and tablets)

[![A small orange character shovels, blows and plows snow and a snowman off the edge](assets/gameplay.gif)](https://snow.emir.ws/assets/trailer.mp4)

**[Watch the 30-second trailer with sound](https://snow.emir.ws/assets/trailer.mp4)**

| Break the ice | Mind the penguin |
| --- | --- |
| ![The shovel cracks a block of ice until it shatters](assets/ice.gif) | ![The snow plow lifts its blade to pass over a penguin](assets/penguin.gif) |
| **Survive the blizzard** | **On your phone, too** |
| ![Wind piles up the snow while a giant snowball falls](assets/storm.gif) | ![The game on a phone held sideways and upright](assets/phone.gif) |

## How to play

- The character follows your cursor (or finger).
- **Hold** to shovel, **release** to throw the snow toward the cursor.
- Snow that goes over the edge earns coins. Spend them on a snow blower, a snow plow, upgrades and salt.
- Past 100% load the box starts to crack. You have 5 seconds to lighten it.
- Engines overheat. Let go before the gauge above the machine fills up.
- Ice stops the plow. Switch to the shovel and break it with three clicks.
- Penguins parachute in and walk to the edge they face. Helping one along is fine, but pushing it off the wrong edge sets your goal back. Let go to lift the blade over it.
- Watch out for blizzards, giant snowballs and parachuting snowmen. Try throwing snow at the moon.

### On a phone

Play upright or sideways; sideways gives you more room. Touch to move and work, lift your finger to raise the blade or throw. You can switch tools with a second finger. For full screen, use the button in the menu, or on an iPhone choose Share, then Add to Home Screen.

### Levels

Clear enough snow to fill the goal bar. Every level adds something new: golden flakes, snowmen, wind, blizzards, penguins, ice, giant snowballs, wet snow. After level 12, deep winter keeps getting harder.

- Keep the peak load low to earn up to three flakes per level.
- The snow blower goes on sale at level 3, the snow plow at level 5. Each tool has 8 ranks.
- Coins, tools and flakes are saved in your browser. If the box breaks you keep your coins.

**Endless** mode starts from scratch and only gets faster. **Calm** mode has no game over.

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

## Release

Bump the version in `index.html` so browsers do not mix old and new files:

```bash
sed -i 's/?v=8/?v=9/g' index.html
```

## Code

| File | What it does |
| --- | --- |
| `js/main.js` | Startup and the fixed-step game loop |
| `js/levels.js` | Level list, unlocks and saved progress |
| `js/config.js` | Tools, prices and difficulty tuning |
| `js/state.js` | Shared game state |
| `js/game.js` | Starts a new run |
| `js/simulation.js` | Player, weather, snowmen, throwing, collapse |
| `js/snowpack.js` | Snow height field: piling, sliding, spilling |
| `js/render.js`, `js/sprites.js` | Canvas drawing |
| `js/layout.js` | Sizing and the night backdrop |
| `js/hud.js`, `js/input.js` | Interface, shop and controls |
| `js/audio.js` | Synthesised sound effects |
