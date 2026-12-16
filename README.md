# Portfolio

A static site: open `index.html` through any web host. No build step.

- **Contact details:** the `EMAIL`, `LINKEDIN` and `CV` lines near the bottom of `index.html`. The CV is `Aziz_El_Wahab_CV.pdf` in this folder. Replace the file to update it.
- **PixelQuest 3D:** paste the code from itch.io (Edit game > Distribute > Embed game) into `PIXELQUEST_EMBED`, just below those lines, and the game plays on this page. While it is empty, Play opens the itch.io page. `img/pixelquest.webp` is the cover.
- **Publish on GitHub Pages:** create a public repo named `azizelwahab.github.io`, upload everything in this folder, and wait a minute or two.
- **Standalone backup:** `standalone-backup/index.html` in `portfolio-v2.4-backup-and-tests.zip` holds the same site in one file. Use it only if the folder version has a problem.
- **Demos:** `demos/` holds the Uptime Monitor, SafeOps and SkyCast frontends, each bundled into one file with a small in-browser backend and made-up data. SkyCast uses live Open-Meteo weather once hosted.
- **Link previews:** `img/social.png` and the `og:` tags in `index.html` assume the site lives at https://azizelwahab.github.io.
- **Font:** Figtree, SIL Open Font License (see `img/figtree-license.txt`).

## PixelQuest embedded game

The fifth project uses the owner-provided official itch.io browser-player URL:
`https://itch.io/embed-upload/21460630?color=333333`

The game loads only after the visitor clicks **Play PixelQuest 3D**. **Stop** unloads its iframe, and **Open on itch.io** remains available as a fallback. It is hosted by itch.io, not GitHub Pages.

The embed URL is configured near the bottom of `index.html` as `PIXELQUEST_EMBED`. The general `itch.io/embed/<game-id>` widget is **not** a playable embed.

After deployment, test gameplay on a computer with WebGL enabled (mouse capture, keyboard, combat, full screen and Stop). Real gameplay was not verified during packaging.
