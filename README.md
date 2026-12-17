# Aziz El Wahab — Portfolio v3.0 (preview candidate)

**Not deployed.** This is a redesigned GitHub Pages-ready preview for `azizelwahab.github.io`. It takes structural inspiration from a polished, narrative-led developer portfolio and uses an original visual system and original copy. No code, photos or artwork were reused from the reference site.

## Structure

- `index.html`, `gate.css`, `gate.js`, `img/gate/`: the welcome page. One view of Backend City, half pen drawing and half real, leads to the two experiences. It loads no 3D code.
- `professional.html`, `style.css`, `main.js`: the professional portfolio (this was `index.html` until version 2.1). Old links such as `/#work` still land here. Editorial page with original systems illustration, five project cards, live project workflow selector, skills, experience, accessible contact actions and on-demand interactive previews.
- `classic.html`: preserved v2.6 homepage. It remains accessible from the new footer; all of its prior dynamic workflow and demo functionality stays in its own HTML.
- `explore-3d.html`, `world.js`, `world.css`, `world/`: Backend City 2.0, the drivable 3D island. Optional: every project is also in the professional portfolio, and a simple version appears when 3D isn't available. Source, build steps and tests are in `world-src/README.md`.
- `explore-3d-v1.html`, `world-v1.js`, `world-v1.css`: the earlier 3D page, kept unchanged apart from its file names.
- `demos/`: the original Uptime Monitor, SafeOps and SkyCast HTML demos. Unchanged from v2.6, with the strict `allow-scripts allow-forms` iframe sandbox.
- `img/`: original screenshots and licensed Figtree webfont, plus a new preview image at `img/social.png`.
- `Aziz_El_Wahab_CV.pdf`: existing CV PDF; **contains personal contact information including a phone number**, so review before public deployment.
- `.nojekyll`: allows GitHub Pages to serve the static files as supplied.

## Interaction

- All five projects are accessible directly from `professional.html` as readable cards, with working demo/preview buttons.
- Uptime Monitor, SafeOps and SkyCast load sandboxed demo iframes only after clicking their Launch button. No real backend is executed within the page. The simulations are labelled.
- PixelQuest 3D loads the official itch.io WebGL embed `https://itch.io/embed-upload/21460630?color=333333` only on request, with direct itch.io fallback. The *real Unity game* has not been independently tested in this site.
- Budgify opens a gallery of two images; it is a Java desktop program, not a browser game.
- The **Under the hood** switcher changes heading, five architecture steps, three design notes, and destination link per project.
- `explore-3d.html` can be driven with a keyboard or a thumb, and every project opens from the list at the bottom without driving.

## Preview before publishing

1. Extract this ZIP to a separate working directory. **Do not overwrite `C:\temp\portfolio_deployment` until you approve the design.**
2. In that directory, run `python -m http.server 8000`, then open `http://localhost:8000`.
3. Open Uptime Monitor, SafeOps, SkyCast, Budgify and PixelQuest, verify close/stop/fullscreen behavior, and test on mobile.
4. Verify `classic.html` remains functional and the optional `explore-3d.html` works on your PC's browser.
5. Check the CV and all outbound links before releasing.

## Publish after approval (safe update)

1. Make a backup copy of the live deployment folder and verify `git status` is clean.
2. Extract these new contents **over the root** of `C:\temp\portfolio_deployment` (not into a nested subfolder).
3. Verify `index.html`, `gate.css`, `gate.js`, `professional.html`, `style.css`, `main.js`, `classic.html`, `explore-3d.html`, `world.css`, `world.js` are all in the root.
4. Run `git status --short`, `git diff --stat` and manually review the changes.
5. Commit on a preview branch first if you want to test it through a temporary site or local server; otherwise explicitly approve the production change before pushing to `main`.
6. Deploy with GitHub Pages from `main` and `/(root)`. The live site should be verified afterward.

**Not verified:** local HTTP browser navigation is blocked in the author's container, so testing used an in-memory Chromium page with the exact HTML/CSS/JS injected; that confirms page interactions and viewport layout but does not establish that real demo iframes or the WebGL game run inside the hosted page. Real devices, Safari and Firefox also remain untested.

**Known Uptime Monitor limitation:** the alert-delivery patch is unmerged. Keep that disclosure until the source is fixed and verified.
