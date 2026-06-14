# 3D Beating Heart Viewer

A static HTML + Three.js viewer for a beating heart GLB model.

## Setup

1. Download the primary model from Sketchfab (free, CC BY) — log in is required:
   [Beating Heart by jalmer](https://sketchfab.com/3d-models/beating-heart-d9845afb1ee64ad094adc96320c67d98)
   Choose the "glTF" download. If you get a `.zip`, the `.glb` file is inside.
   Save it as `public/heart.glb`.

2. (Optional) Download the backup model:
   [Animated Beating Heart by nitwit.friends](https://sketchfab.com/3d-models/animated-beating-heart-335cd677c2014ca19e89efd65c7ddc55)
   Save it as `public/heart-alt.glb`.

3. Start a local server (required — browsers block `fetch` from `file://`):

   ```bash
   python3 -m http.server 8000
   ```

4. Open `http://localhost:8000`.

## Controls

- Drag to rotate
- Scroll to zoom
- "Switch model" button (top right) toggles between primary and backup GLB

## Attribution

- "Beating Heart" by jalmer — CC BY 4.0 — https://sketchfab.com/3d-models/beating-heart-d9845afb1ee64ad094adc96320c67d98
- "Animated Beating Heart" by nitwit.friends — CC BY 4.0 — https://sketchfab.com/3d-models/animated-beating-heart-335cd677c2014ca19e89efd65c7ddc55

## Stack

- Three.js 0.160.0 (ESM via unpkg)
- No build step
