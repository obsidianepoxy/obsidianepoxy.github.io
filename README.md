# obsidianepoxy.github.io

Where the experiments live — a three.js wave field on top of a hand-written project index.

**Live:** https://obsidianepoxy.github.io/

## What's on it

- **Hero scene** — a 9,048-point wave field in three.js, with a ripple that follows the cursor across the ground plane, 14 floating wireframe cubes, camera parallax on pointer **and** device orientation, and an afterimage pass for the motion blur. Falls back to a flat dotted backdrop if WebGL is missing.
- **Accent switch** — five colours (white, ice, ember, ultra, rose — white is the default) picked from the swatches in the header or with the `c` key. It repaints the CSS variable *and* the three.js materials, and it's remembered in `localStorage`.
- **Project index** — `projects.json` is a committed snapshot, so the tiles are there on the first frame; the GitHub REST API then refreshes them live (and the **refresh** button asks again). If the API is rate limited or offline, the snapshot stays.
- **Search + filters** — type to filter by name, description, language or topic; language chips narrow it further. `/` focuses the search, `Esc` clears it.
- **Tilt tiles** — each project card tilts in 3D under the pointer.
- **HUD** — a live FPS counter and the scene's own stats, bottom right.

## Keyboard

| Key | Does |
| --- | --- |
| `/` | focus the search |
| `Esc` | clear the search |
| `c` | next accent |
| `g` | open GitHub |
| `?` | the command list |

There is also a konami code, and the logo likes being clicked five times.

## Stack

| Layer | Choice |
| --- | --- |
| Markup | `index.html` — semantic, accessible |
| Styles | `styles.css` — custom properties and grid |
| Behaviour | `app.js` — UI, search, accent, toasts, no dependencies |
| 3D | `scene.js` — three.js r160, vendored under `vendor/` (no CDN) |
| Fonts | Open Sans + JetBrains Mono (Google Fonts) |
| Hosting | GitHub Pages, deployed from `main` |

## Run it locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

ES modules need http, not `file://` — the import map won't resolve otherwise.

## Deploy

Push to `main`. GitHub Pages serves the repository root automatically.

## Structure

```
index.html          markup + the import map for three
styles.css          design system, layout, motion
app.js              accent, search, filters, tilt, toasts, easter eggs
scene.js            the three.js hero: field, cubes, blur, parallax
vendor/             three.module.min.js + the postprocessing addons it needs
.nojekyll           tells Pages to serve files as-is
```
