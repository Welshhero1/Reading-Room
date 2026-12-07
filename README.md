# The Reading Room

A 3D reading room (and music, screening and games rooms) built with Three.js and published as a Claude artifact.

## Layout

| Path | What it is |
|---|---|
| `src/html/` | The page shell: head, body markup, closing tags |
| `src/css/styles.css` | All styles |
| `src/js/` | The app, one file per area (data per room, reader, librarian, 3D scene, worlds, rotunda, constellation, start-up) |
| `build.manifest` | The order the source files are joined in |
| `build.sh` | Builds `dist/index.html`, the page that gets published |
| `original/index.html` | The page as downloaded from the artifact before the split (the baseline) |
| `docs/course/` | Training materials |

## Build

```bash
./build.sh
```

The JavaScript files share one global scope (they are joined into a single `<script>`), so the order in `build.manifest` matters.
