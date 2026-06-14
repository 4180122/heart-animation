# 3D Beating Heart Viewer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a static HTML page that loads a GLB heart model with baked beating animation, renders it with Three.js, supports orbit controls, and lets the user toggle between a primary and backup model.

**Architecture:** No build step. `index.html` mounts a full-viewport `<canvas>` and pulls Three.js as an ES module from the unpkg CDN via an import map. `main.js` owns scene setup, the GLB loader, the animation mixer, OrbitControls, the resize handler, and the model-swap button. User drops two GLB files (downloaded manually from Sketchfab) into `public/`.

**Tech Stack:** HTML5, ES modules, [Three.js](https://threejs.org/) (`GLTFLoader`, `OrbitControls`, `AnimationMixer`), unpkg CDN.

---

## File Structure

| File | Responsibility |
|---|---|
| `index.html` | Page shell, import map, canvas, status overlay, toggle button |
| `main.js` | Scene/camera/lights, render loop, GLB loading, mixer, controls, model swap, overlay handling |
| `style.css` | Dark background, full-viewport canvas, overlay/button styling |
| `public/heart.glb` | Primary model — Beating Heart by jalmer (user downloads) |
| `public/heart-alt.glb` | Backup model — Animated Beating Heart by nitwit.friends (user downloads) |
| `README.md` | Download links, attribution, run instructions |
| `.gitignore` | Ignore `public/*.glb` so large binaries don't get committed |

Three.js version pinned: `0.160.0` (stable, has working ESM examples paths on unpkg). Engineer should use this exact version in the import map.

---

## Task 1: Project scaffolding (HTML shell + styles + gitignore)

**Files:**
- Create: `/Users/al/Workspace/heart-animation/index.html`
- Create: `/Users/al/Workspace/heart-animation/style.css`
- Create: `/Users/al/Workspace/heart-animation/.gitignore`

- [ ] **Step 1: Create `style.css`**

```css
:root {
  color-scheme: dark;
}

* {
  box-sizing: border-box;
}

html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  background: #0b0d12;
  color: #e6e6e6;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  overflow: hidden;
}

#app {
  position: fixed;
  inset: 0;
}

canvas {
  display: block;
  width: 100%;
  height: 100%;
}

#overlay {
  position: fixed;
  inset: 0;
  display: none;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  text-align: center;
  background: rgba(11, 13, 18, 0.92);
  font-size: 1rem;
  line-height: 1.5;
  z-index: 10;
}

#overlay.visible {
  display: flex;
}

#overlay code {
  background: #1c2028;
  padding: 0.15rem 0.4rem;
  border-radius: 4px;
}

#toggle {
  position: fixed;
  top: 1rem;
  right: 1rem;
  z-index: 5;
  background: #1c2028;
  color: #e6e6e6;
  border: 1px solid #2a2f3a;
  border-radius: 6px;
  padding: 0.5rem 0.85rem;
  font: inherit;
  cursor: pointer;
}

#toggle:hover {
  background: #252a35;
}

#toggle:disabled {
  opacity: 0.5;
  cursor: default;
}
```

- [ ] **Step 2: Create `index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>3D Beating Heart</title>
    <link rel="stylesheet" href="./style.css" />
    <script type="importmap">
      {
        "imports": {
          "three": "https://unpkg.com/three@0.160.0/build/three.module.js",
          "three/addons/": "https://unpkg.com/three@0.160.0/examples/jsm/"
        }
      }
    </script>
  </head>
  <body>
    <div id="app"></div>
    <button id="toggle" type="button">Switch model</button>
    <div id="overlay">
      <div>
        <p>Could not load <code>public/heart.glb</code>.</p>
        <p>Download it from Sketchfab and place it in <code>public/</code>. See <code>README.md</code>.</p>
      </div>
    </div>
    <script type="module" src="./main.js"></script>
  </body>
</html>
```

- [ ] **Step 3: Create `.gitignore`**

```
public/*.glb
.DS_Store
node_modules/
```

- [ ] **Step 4: Verify HTML parses (manual)**

Run: `open /Users/al/Workspace/heart-animation/index.html` (or load via a local server later — at this stage the page will just be dark with a "Switch model" button visible).
Expected: Dark background, "Switch model" button visible in top right. No console errors related to HTML/CSS.

- [ ] **Step 5: Initialize git and commit**

```bash
cd /Users/al/Workspace/heart-animation
git init
git add index.html style.css .gitignore
git commit -m "scaffold: html shell, styles, gitignore"
```

---

## Task 2: Three.js scene boots and renders an empty dark world

**Files:**
- Create: `/Users/al/Workspace/heart-animation/main.js`

- [ ] **Step 1: Create `main.js` with minimal scene**

```js
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const app = document.getElementById("app");

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0d12);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.01,
  100
);
camera.position.set(0, 0.2, 2.5);

const ambient = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambient);

const key = new THREE.DirectionalLight(0xffffff, 1.2);
key.position.set(3, 4, 2);
scene.add(key);

const fill = new THREE.DirectionalLight(0xa0b4ff, 0.4);
fill.position.set(-3, -1, -2);
scene.add(fill);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.target.set(0, 0, 0);

const clock = new THREE.Clock();

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener("resize", onResize);

function tick() {
  const dt = clock.getDelta();
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
tick();
```

- [ ] **Step 2: Start a local server**

Run (in a separate terminal): `cd /Users/al/Workspace/heart-animation && python3 -m http.server 8000`
Expected: `Serving HTTP on :: port 8000`

- [ ] **Step 3: Verify the scene boots in a browser**

Open: `http://localhost:8000`
Expected: Dark background covers the viewport. Browser dev-console shows no errors. Dragging the mouse does nothing visible yet (no objects in the scene) but does not throw.

- [ ] **Step 4: Commit**

```bash
git add main.js
git commit -m "feat: boot three.js scene with camera, lights, controls"
```

---

## Task 3: Load `public/heart.glb` and play its animation

**Files:**
- Modify: `/Users/al/Workspace/heart-animation/main.js`

This task requires a real GLB file on disk. If `public/heart.glb` does not exist yet, the engineer should download it from the Sketchfab link in Task 6's README before testing, OR temporarily drop any GLB at that path to verify load wiring (e.g., `https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/BoxAnimated/glTF-Binary/BoxAnimated.glb`).

- [ ] **Step 1: Replace `main.js` with a version that loads a GLB and plays its animation**

```js
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const app = document.getElementById("app");
const overlay = document.getElementById("overlay");

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0d12);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.01,
  100
);
camera.position.set(0, 0.2, 2.5);

const ambient = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambient);

const key = new THREE.DirectionalLight(0xffffff, 1.2);
key.position.set(3, 4, 2);
scene.add(key);

const fill = new THREE.DirectionalLight(0xa0b4ff, 0.4);
fill.position.set(-3, -1, -2);
scene.add(fill);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.target.set(0, 0, 0);

const loader = new GLTFLoader();
const clock = new THREE.Clock();

let currentRoot = null;
let currentMixer = null;

function frameObject(object3D) {
  const box = new THREE.Box3().setFromObject(object3D);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  object3D.position.sub(center);
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const scale = 1.2 / maxDim;
  object3D.scale.setScalar(scale);
  controls.target.set(0, 0, 0);
  camera.position.set(0, 0.2, 2.5);
  controls.update();
}

function disposeRoot(root) {
  if (!root) return;
  root.traverse((node) => {
    if (node.isMesh) {
      node.geometry?.dispose?.();
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      mats.forEach((m) => {
        if (!m) return;
        for (const key of Object.keys(m)) {
          const val = m[key];
          if (val && val.isTexture) val.dispose();
        }
        m.dispose?.();
      });
    }
  });
}

function loadModel(url) {
  overlay.classList.remove("visible");
  loader.load(
    url,
    (gltf) => {
      if (currentRoot) {
        scene.remove(currentRoot);
        disposeRoot(currentRoot);
      }
      if (currentMixer) {
        currentMixer.stopAllAction();
        currentMixer = null;
      }
      currentRoot = gltf.scene;
      scene.add(currentRoot);
      frameObject(currentRoot);
      if (gltf.animations && gltf.animations.length > 0) {
        currentMixer = new THREE.AnimationMixer(currentRoot);
        currentMixer.clipAction(gltf.animations[0]).play();
      }
    },
    undefined,
    (err) => {
      console.error("GLB load failed:", err);
      overlay.classList.add("visible");
    }
  );
}

loadModel("./public/heart.glb");

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener("resize", onResize);

function tick() {
  const dt = clock.getDelta();
  if (currentMixer) currentMixer.update(dt);
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
tick();
```

- [ ] **Step 2: Verify load failure path**

With `public/heart.glb` NOT present, reload `http://localhost:8000`.
Expected: The dark overlay message appears: "Could not load `public/heart.glb`. …" No JS exceptions other than the load error logged by `console.error`.

- [ ] **Step 3: Verify load success path**

Place ANY valid GLB at `public/heart.glb` (e.g., a quick download of the Khronos BoxAnimated.glb works for sanity, or the real Sketchfab heart if you have it). Reload.
Expected: Mesh appears centered, framed to roughly fill ~60% of viewport. If the GLB has a baked animation, it plays. Drag to rotate works; scroll to zoom works.

- [ ] **Step 4: Commit**

```bash
git add main.js
git commit -m "feat: load GLB heart, play animation, show overlay on failure"
```

---

## Task 4: Toggle button swaps between primary and backup GLB

**Files:**
- Modify: `/Users/al/Workspace/heart-animation/main.js`

- [ ] **Step 1: Add toggle wiring at the bottom of `main.js`, just above `function tick()`**

Insert these lines between the `window.addEventListener("resize", onResize);` line and the `function tick()` declaration:

```js
const MODELS = ["./public/heart.glb", "./public/heart-alt.glb"];
let modelIndex = 0;

const toggleButton = document.getElementById("toggle");
toggleButton.addEventListener("click", () => {
  modelIndex = (modelIndex + 1) % MODELS.length;
  toggleButton.disabled = true;
  loadModel(MODELS[modelIndex]);
});
```

- [ ] **Step 2: Replace the `loadModel` declaration to re-enable the button when load finishes (success or failure)**

Find the existing `function loadModel(url) { ... }` block and replace it with:

```js
function loadModel(url) {
  overlay.classList.remove("visible");
  loader.load(
    url,
    (gltf) => {
      if (currentRoot) {
        scene.remove(currentRoot);
        disposeRoot(currentRoot);
      }
      if (currentMixer) {
        currentMixer.stopAllAction();
        currentMixer = null;
      }
      currentRoot = gltf.scene;
      scene.add(currentRoot);
      frameObject(currentRoot);
      if (gltf.animations && gltf.animations.length > 0) {
        currentMixer = new THREE.AnimationMixer(currentRoot);
        currentMixer.clipAction(gltf.animations[0]).play();
      }
      const btn = document.getElementById("toggle");
      if (btn) btn.disabled = false;
    },
    undefined,
    (err) => {
      console.error("GLB load failed:", err);
      overlay.classList.add("visible");
      const btn = document.getElementById("toggle");
      if (btn) btn.disabled = false;
    }
  );
}
```

- [ ] **Step 3: Also change the initial call line `loadModel("./public/heart.glb");` to read from the array**

Find: `loadModel("./public/heart.glb");`
Replace with: `loadModel(MODELS[modelIndex]);`

Note: This means the `const MODELS` / `let modelIndex` / `toggleButton` block from Step 1 must be placed BEFORE the initial `loadModel(...)` call, not after. Move the initial call so it follows the `MODELS` declaration. The resulting bottom of `main.js` should read (in order):

```js
const MODELS = ["./public/heart.glb", "./public/heart-alt.glb"];
let modelIndex = 0;

const toggleButton = document.getElementById("toggle");
toggleButton.addEventListener("click", () => {
  modelIndex = (modelIndex + 1) % MODELS.length;
  toggleButton.disabled = true;
  loadModel(MODELS[modelIndex]);
});

loadModel(MODELS[modelIndex]);

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener("resize", onResize);

function tick() {
  const dt = clock.getDelta();
  if (currentMixer) currentMixer.update(dt);
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
tick();
```

- [ ] **Step 4: Manual verify**

With both `public/heart.glb` and `public/heart-alt.glb` present, reload `http://localhost:8000`.
Expected: Primary heart loads. Click "Switch model" → backup loads, previous is removed. Click again → primary returns. Button is briefly disabled mid-load.

With only `heart.glb` present: clicking toggle once causes the overlay to appear (the missing alt failed); clicking again restores the primary.

- [ ] **Step 5: Commit**

```bash
git add main.js
git commit -m "feat: toggle button swaps primary/backup heart GLB"
```

---

## Task 5: Write README with download/attribution/run instructions

**Files:**
- Create: `/Users/al/Workspace/heart-animation/README.md`

- [ ] **Step 1: Create `README.md`**

```markdown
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
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: README with setup, controls, attribution"
```

---

## Task 6: Manual end-to-end verification

**No file changes — verification only.**

- [ ] **Step 1: Ensure both GLBs are in `public/`** (downloaded per Task 5 README).

- [ ] **Step 2: Restart the local server**

```bash
cd /Users/al/Workspace/heart-animation
python3 -m http.server 8000
```

- [ ] **Step 3: Open `http://localhost:8000` in a browser**

Expected checklist:
- [ ] No console errors
- [ ] Heart appears centered, beating animation plays
- [ ] Mouse drag rotates; mouse wheel zooms
- [ ] "Switch model" loads the backup; clicking again returns to primary
- [ ] Resize the window — canvas keeps aspect ratio, model stays centered

- [ ] **Step 4: Test failure overlay**

Temporarily rename `public/heart.glb` to `public/heart.glb.bak`, reload.
Expected: Dark overlay appears with download instructions.
Rename it back.

- [ ] **Step 5: Final commit if README needed any tweaks; otherwise no-op.**

```bash
git status
# if clean, you're done
```
