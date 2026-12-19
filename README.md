# Aziz El Wahab: portfolio 4.0

**Release candidate. Not deployed.** A static site for `azizelwahab.github.io`: no build step, no accounts, no trackers, and no outside scripts or fonts.

## Pages

| Page | What it is |
|---|---|
| `index.html`, `gate.css`, `gate.js` | Opening title, then the welcome page with two ways in. The title plays once per visit. Loads no 3D code. Old links such as `/#work` go to the portfolio |
| `professional.html`, `pro.css`, `main.js` | The portfolio: five case studies, architecture explorer, skills, experience, contact |
| `explore-3d.html`, `world.css`, `world.js`, `world/` | Backend City, the drivable 3D island. Source, build steps and tests: `world-src/README.md` |
| `portfolio-v3.html`, `classic.html`, `explore-3d-v1.html` | Earlier versions, kept working |
| `sound/` | Original music and effects, made for this site. On from the first click, tap or key. Details: `world-src/sound/README.md` |
| `demos/` | The Uptime Monitor, SafeOps and SkyCast browser demos, always opened in `sandbox="allow-scripts allow-forms"` |
| `Aziz_El_Wahab_CV.pdf` | The CV. **It contains a phone number**, so decide whether that should be public |

The case studies are written in `world-src/pages/professional.py`, which writes `professional.html` (run `python3 world-src/pages/professional.py`). The architecture steps and demo links are in `main.js`, which the 3D city also reads: after changing it, run `npm run build:js` in `world-src`.

## What is real and what is simulated

- The Uptime Monitor and SafeOps demos are browser simulations with sample data. SkyCast’s demo tries live weather and labels its sample data when it can’t connect.
- PixelQuest 3D is the real early playtest, hosted on itch.io and loaded only when someone asks for it.
- In the city, the light follows the visitor's clock, and the weather is live on arrival for the main city of their time zone (Asia/Karachi gives Karachi). No permission prompt: only that city's name goes to [Open-Meteo](https://open-meteo.com/) (free for non-commercial use, CC BY 4.0, credited in the dialog). **Sync My Weather** asks for the exact area; that position is rounded to about a kilometre and never stored. Visitors can switch to Default or a simulated sky, and that choice is remembered. If the service fails, the usual sky stays and nothing is made up.
- Uptime Monitor’s alert-delivery patch is not merged. Keep that note on the site until it is.

## Look at it on your computer

Double-click `Start Preview.bat`, or run `python -m http.server 8000` in this folder and open `http://localhost:8000`. Opening the files directly won’t work, because browsers block the 3D data from `file://`.

## Publish, only after approval

1. In `C:\temp\portfolio_deployment`, check that `git status` is clean and note the current commit: `git rev-parse HEAD`.
2. Bring in the branch from the bundle: `git fetch path\to\Portfolio_4.0.bundle dev/portfolio-v4-production:dev/portfolio-v4-production`
3. Keep a way back: `git tag before-v4`
4. `git merge --no-ff dev/portfolio-v4-production`, look at the site locally, then `git push origin main before-v4`.
5. Wait a minute or two for GitHub Pages and check the live site on a computer and a phone.

**To go back:** `git revert -m 1 HEAD`, then `git push`. Nothing is lost, and the earlier site returns.
