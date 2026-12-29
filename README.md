# obsidianepoxy.github.io

The portfolio landing page — a 3D parallax project index built with nothing but HTML, CSS and JavaScript.

**Live:** https://obsidianepoxy.github.io/

## What it does

- **3D parallax hero** — layered squares at different depths respond to pointer, touch and scroll through a single `requestAnimationFrame` loop.
- **Live project index** — every public repo is pulled from the GitHub REST API, normalised, and rendered as a tile with a Live link and a Code link.
- **Search + filters** — type to filter by name, description, language or topic; language chips narrow the list further. Press `/` to focus the search, `Esc` to clear.
- **Tilt tiles** — each project card tilts in 3D under the pointer.
- **Respects `prefers-reduced-motion`** — all motion switches off.

## Stack

| Layer | Choice |
| --- | --- |
| Markup | `index.html` — semantic, accessible |
| Styles | `styles.css` — custom properties, grid, no gradients |
| Behaviour | `app.js` — no dependencies, no build step |
| Fonts | Open Sans + JetBrains Mono (Google Fonts) |
| Hosting | GitHub Pages, deployed from `main` |

## Run it locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy

Push to `main`. GitHub Pages serves the repository root automatically.

## Structure

```
index.html   markup
styles.css   design system + layout + motion
app.js       parallax engine, GitHub loader, search, filters
.nojekyll    tells Pages to serve files as-is
```
