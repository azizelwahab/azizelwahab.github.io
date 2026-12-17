# Backend City, the 3D part of portfolio 4.0

The source of `explore-3d.html`. The website doesn't need this folder to run and has no build step. You only need it to change the 3D world.

| File | What it holds |
|---|---|
| `layout.mjs` | The island: where districts and roads are, hills and shoreline |
| `kit.mjs` | Modelling tools: rounded boxes, lathes, 3D letters, people, colours |
| `districts.mjs`, `props.mjs`, `truck.mjs` | The models, all written in code |
| `bake.mjs` | Turns the models into `world/city.bin` and paints `world/ground.webp` |
| `world.mjs` | Loads the city: light, weather, sea, portal, plants |
| `drive.mjs` | Truck physics, collisions and the follow camera |
| `sky.mjs` | Time of day, time zones, weather codes and the weather service. Pure logic, no drawing |
| `map.mjs` | Draws the island map and the small map from the real land and road data |
| `app.mjs` | Keys, touch, project panels, demos, map, fast travel, time and weather, fallback |
| `sound.mjs`, `audio.mjs`, `sound/` | The sound engine, what the city sounds like, and the script that makes every sound |
| `gate.mjs` | The welcome page and its opening title. Built into `gate.js` |
| `pages/professional.py` | Holds the case-study text and writes `professional.html` |
| `gate.py`, `gate-views.json` | Renders the welcome page's pictures from the 3D city, and with `--places` the five district drawings |
| `test.py` | Drives the real page in a browser and checks it |
| `test_gate.py` | Checks the welcome page, every route and the professional portfolio |
| `test_audio.py` | Checks sound and the opening title with the browser's real audio engine |
| `test_v4.py` | Checks boost, roads, map, fast travel, time, weather (with mocked answers) and how they work together |

Project text comes from `main.js` (the professional portfolio), through `src-data.mjs`. Change it there once, then run `npm run build:js`.

## Change something

```
cd world-src
npm install
npm run build:js      # code only, a second
npm run build         # models and ground too, about three minutes (needs Python with Pillow)
python3 gate.py       # only if the welcome page's view changes (needs numpy and opencv)
npm run build:fast    # a quick, rougher bake
node bake.mjs --fast --check   # only checks that every road is clear
npm test              # needs: pip install playwright, then playwright install chromium
```

## Handy addresses

- `explore-3d.html?flat` shows the simple version without 3D
- `explore-3d.html?q=low` forces the lighter graphics, `?q=high` the full ones

## Go back

`explore-3d-v1.html` is the old 3D page, kept as it was. To undo the whole change, run `git revert` on the Backend City commit.

Licences for the open-source parts are in `world/LICENSES.txt`.
