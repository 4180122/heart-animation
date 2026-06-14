# 3D Beating Heart Viewer — Design

## Goal

A single-page web viewer that displays a 3D beating heart loaded from a GLB file, with orbit controls and the ability to switch between a primary and backup model.

## Stack

- Plain HTML + JavaScript (ES modules)
- Three.js loaded via ESM CDN import from unpkg, with a specific version pinned in `index.html` (chosen at implementation time from the latest stable release)
- `GLTFLoader`, `OrbitControls`, `AnimationMixer` from the Three.js examples
- No bundler, no package manager, no build step

## Models

Two CC-BY animated heart GLBs are used. The user downloads them manually from Sketchfab (login required there) and drops them into `public/`.

- **Primary:** [Beating Heart by jalmer](https://sketchfab.com/3d-models/beating-heart-d9845afb1ee64ad094adc96320c67d98) → `public/heart.glb`
- **Backup:** [Animated Beating Heart by nitwit.friends](https://sketchfab.com/3d-models/animated-beating-heart-335cd677c2014ca19e89efd65c7ddc55) → `public/heart-alt.glb`

Attribution for both authors goes in the README.

## File layout

```
heart-animation/
├── index.html          # Page shell: canvas mount, status overlay, toggle button
├── main.js             # Scene setup, GLB loader, animation loop, model swap
├── style.css           # Dark background, full-viewport canvas, overlay styling
├── public/
│   ├── heart.glb       # Primary model (user-provided)
│   └── heart-alt.glb   # Backup model (user-provided)
└── README.md           # Download links, attribution, run instructions
```

## Runtime behavior

1. **Scene boot.** Create `WebGLRenderer` sized to the viewport, `PerspectiveCamera`, ambient light + directional key light, dark background.
2. **Model load.** `GLTFLoader` fetches `public/heart.glb`. On success: add the glTF scene root to the world, create an `AnimationMixer`, and play the first `AnimationClip` (if any).
3. **Controls.** `OrbitControls` for drag-to-rotate and scroll-to-zoom. Damping enabled.
4. **Loop.** `requestAnimationFrame` drives a delta-time tick that advances the mixer and renders the scene.
5. **Resize.** Window resize updates camera aspect and renderer size.
6. **Model toggle.** A corner button switches between `heart.glb` and `heart-alt.glb`. Switching disposes the previous mesh/materials/textures and stops the previous mixer before loading the new file.
7. **Missing file.** If the GLB fetch fails (404 or parse error), show an overlay: "Place `heart.glb` in `public/` — see README." The viewer stays running so a successful retry could refresh.

## Verification

This is a visual viewer. There are no automated tests. Verification is manual:

- Page loads with no console errors.
- Heart appears centered, beating animation plays.
- Mouse drag rotates the model; scroll zooms.
- Toggle button swaps to the backup heart and back.
- With both GLBs removed, the overlay message appears.

This is called out explicitly rather than skipped silently.

## Running locally

Open `index.html` via a local HTTP server (because `fetch` cannot load files via `file://`):

```
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Out of scope

- Heartbeat audio
- Anatomical labels
- Multiple cameras / cinematic angles
- Mobile-specific gesture tuning beyond what OrbitControls provides by default
- Hosting / deployment configuration
