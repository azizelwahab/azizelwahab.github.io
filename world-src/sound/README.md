# Sound in portfolio 4.0

## Where it comes from
Every note and effect is written as code in `make.py`: plucked strings, a bansuri-style flute, tabla-style drums, pads, weather, engine, chains and the opening whoosh. There are no samples, no recordings and no borrowed tunes, so nothing needs a licence or a credit. Aziz can use all of it freely.

The music is at 84 beats a minute in D Dorian, over an eight-beat keherwa groove, with the flute and santoor-style strings taking turns. The opening whoosh lands on the same chord that the music starts with.

## Files (`sound/`)
| File | What | Loads |
|---|---|---|
| `whoosh` | The opening move | With the opening title |
| `island`, `sea`, `engine`, `fx` | Main music, shore and birds, truck, all short effects | When someone turns sound on |
| `uptime`, `safeops`, `skycast`, `budgify` | District ambience | On the way to that district |
| `portal` | Fantasy layer for PixelQuest 3D | Near the portal |
| `wind`, `rain`, `night`, `turbo`, `chains` | Weather, crickets, boost rush, truck chains | When first needed |

## How it behaves
- Every visit starts muted. No audio engine exists and no sound file except the small whoosh is fetched until someone asks for sound.
- "On" lasts for the visit (`sessionStorage`). Only the two volume levels are remembered (`localStorage`).
- A project panel turns music and effects down. PixelQuest 3D, a hidden tab and leaving the page stop the sound completely, and it returns only if it was on.
- The professional portfolio has no audio code at all.
- If audio can't run, the button says so or stays quiet, and everything else works.

## Code
`sound.mjs` is the shared engine: volumes, limiter, fades, loading, loops. `audio.mjs` decides what the city sounds like. `gate.mjs` is the welcome page, and its `depth()` curve is the same one `make.py` uses to shape the whoosh.

## Change it
`python3 world-src/sound/make.py` renders everything (numpy, scipy, ffmpeg), or name one: `make.py island`. Then `npm run build:js`. Tests: `python3 world-src/test_audio.py`.
