# Sound in portfolio 4.0

## Where it comes from
Every note and effect is written as code in `make.py`: plucked strings, a bansuri-style flute, tabla-style drums, pads, weather, engine, chains and the opening whoosh. There are no samples, no recordings and no borrowed tunes, so nothing needs a licence or a credit. Aziz can use all of it freely.

The music is at 84 beats a minute in D Dorian, over an eight-beat keherwa groove, with the flute and santoor-style strings taking turns. The opening whoosh lands on the same chord that the music starts with.

## Files (`sound/`)
| File | What | Loads |
|---|---|---|
| `whoosh` | The opening move | With the opening title |
| `island`, `sea`, `engine`, `fx` | Main music, shore and birds, truck, all short effects | With the first click, tap or key in the city |
| `uptime`, `safeops`, `skycast`, `budgify` | District ambience | On the way to that district |
| `portal` | Fantasy layer for PixelQuest 3D | Near the portal |
| `wind`, `rain`, `night`, `turbo`, `chains` | Weather, crickets, boost rush, truck chains | When first needed |

## How it behaves
- Sound is always on in the intro and the city, and the page has no switch for it. Browsers only allow audio after a click, a tap or a key press, so that is when it starts. Before that, only the small whoosh file is fetched.
- Nothing about sound is stored.
- A project panel turns music and effects down. PixelQuest 3D, a hidden tab and leaving the page stop the sound completely, and it returns afterwards.
- The professional portfolio has no audio code at all.
- If audio can't run, everything else still works.

## Code
`sound.mjs` is the shared engine: volumes, limiter, fades, loading, loops. `audio.mjs` decides what the city sounds like. `gate.mjs` is the welcome page, and its `depth()` curve is the same one `make.py` uses to shape the whoosh.

## Change it
`python3 world-src/sound/make.py` renders everything (numpy, scipy, ffmpeg), or name one: `make.py island`. Then `npm run build:js`. Tests: `python3 world-src/test_audio.py`.
