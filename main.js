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
scene.background = new THREE.Color(0x02020a);

const STAR_VERTEX_SHADER = `
  attribute float aSize;
  varying vec3 vColor;
  void main() {
    vColor = color;
    gl_PointSize = aSize;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const STAR_FRAGMENT_SHADER = `
  varying vec3 vColor;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.05, d);
    gl_FragColor = vec4(vColor, a);
  }
`;

function makeStarLayer({ count, radius, type, baseSizeMin, baseSizeMax }) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const baseSizes = new Float32Array(count);
  const sizes = new Float32Array(count);
  const phaseOffsets = new Float32Array(count);
  const pulseAmps = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    let x, y, z;
    if (type === "sphere") {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = radius * (0.92 + Math.random() * 0.08);
      x = r * Math.sin(phi) * Math.cos(theta);
      y = r * Math.sin(phi) * Math.sin(theta);
      z = r * Math.cos(phi);
    } else {
      const arms = 4;
      const arm = Math.floor(Math.random() * arms);
      const r = Math.pow(Math.random(), 0.6) * radius;
      const armAngle = (arm * Math.PI * 2) / arms;
      const spiral = r * 0.18;
      const jitter = (Math.random() - 0.5) * 0.6;
      const angle = armAngle + spiral + jitter;
      const thickness = radius * 0.04 * (0.4 + 0.6 * (1 - r / radius));
      x = Math.cos(angle) * r;
      y = (Math.random() - 0.5) * thickness;
      z = Math.sin(angle) * r;
    }
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    let cr, cg, cb;
    if (type === "sphere") {
      const t = Math.random();
      if (t < 0.7) { cr = 1.0; cg = 1.0; cb = 1.0; }
      else if (t < 0.88) { cr = 0.7; cg = 0.8; cb = 1.0; }
      else { cr = 1.0; cg = 0.8; cb = 0.6; }
    } else {
      const tNorm = Math.sqrt(x * x + z * z) / radius;
      cr = 1.0 - tNorm * 0.4;
      cg = 0.75 + Math.random() * 0.2;
      cb = 0.55 + tNorm * 0.45;
    }
    const brightness = 0.4 + Math.random() * 0.6;
    colors[i * 3] = cr * brightness;
    colors[i * 3 + 1] = cg * brightness;
    colors[i * 3 + 2] = cb * brightness;

    const baseS = baseSizeMin + Math.random() * (baseSizeMax - baseSizeMin);
    baseSizes[i] = baseS;
    sizes[i] = baseS;
    phaseOffsets[i] = Math.random() * 0.18;
    pulseAmps[i] = 0.3 + Math.random() * 1.7;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    vertexShader: STAR_VERTEX_SHADER,
    fragmentShader: STAR_FRAGMENT_SHADER,
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  const sizeAttr = geo.attributes.aSize;

  function update(elapsed) {
    for (let i = 0; i < count; i++) {
      const b = sampleBeat(elapsed - phaseOffsets[i]);
      sizes[i] = baseSizes[i] * (1 + b * pulseAmps[i]);
    }
    sizeAttr.needsUpdate = true;
  }

  return { points, update };
}

const galaxy = new THREE.Group();
const starSphereLayer = makeStarLayer({
  count: 4000,
  radius: 45,
  type: "sphere",
  baseSizeMin: 1.0,
  baseSizeMax: 3.5,
});
galaxy.add(starSphereLayer.points);
const galaxyDiskLayer = makeStarLayer({
  count: 9000,
  radius: 38,
  type: "disk",
  baseSizeMin: 1.5,
  baseSizeMax: 4.0,
});
galaxyDiskLayer.points.rotation.x = 0.55;
galaxyDiskLayer.points.rotation.z = 0.25;
galaxy.add(galaxyDiskLayer.points);
scene.add(galaxy);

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
let currentDriver = null;

function frameObject(object3D) {
  object3D.position.set(0, 0, 0);
  object3D.scale.set(1, 1, 1);
  const box = new THREE.Box3().setFromObject(object3D);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const scale = 1.2 / maxDim;
  object3D.scale.setScalar(scale);
  object3D.position.copy(center).multiplyScalar(-scale);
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

// Sampled from primary heart's atrium translation curve (jalmer's "Beating Heart").
// 31 frames over a 1-second cycle, normalized to [0, 1]. Fast contraction
// (peak ~13% of cycle), long smooth relaxation — natural cardiac rhythm.
const PRIMARY_BEAT = [
  0.0, 0.2969, 0.625, 0.8906, 1.0, 0.9957, 0.9832, 0.9631, 0.9363, 0.9033,
  0.8648, 0.8216, 0.7742, 0.7235, 0.67, 0.6145, 0.5576, 0.5, 0.4424, 0.3855,
  0.33, 0.2765, 0.2258, 0.1784, 0.1352, 0.0967, 0.0637, 0.0369, 0.0168, 0.0043,
  0.0,
];
const PRIMARY_BEAT_PERIOD = 1.0;

function sampleBeat(elapsed) {
  let phase = (elapsed / PRIMARY_BEAT_PERIOD) % 1;
  if (phase < 0) phase += 1;
  const fIdx = phase * (PRIMARY_BEAT.length - 1);
  const i = Math.floor(fIdx);
  const j = Math.min(i + 1, PRIMARY_BEAT.length - 1);
  const t = fIdx - i;
  return PRIMARY_BEAT[i] * (1 - t) + PRIMARY_BEAT[j] * t;
}

// Atria (top) contract before ventricles (bottom) by ~PR interval.
// Tuned larger than physiological PR so the wave reads visually.
const ATRIA_VENTRICLE_DELAY = 0.25;
// Vertices above this normalized Y are "atria" and lead the beat.
// Below ATRIA_FADE_END they all share the full ventricular lag.
const ATRIA_LEAD_START = 0.55;
const ATRIA_LEAD_END = 0.8;

function makeSmoothBeatDriver(root) {
  let mesh = null;
  root.traverse((n) => {
    if (n.isMesh && n.morphTargetInfluences && n.morphTargetInfluences.length > 0) {
      mesh = n;
    }
  });
  if (!mesh) return null;

  // Drive vertices on CPU so each can have its own phase. Disable GPU morph.
  mesh.morphTargetInfluences[0] = 0;

  const geo = mesh.geometry;
  const posAttr = geo.attributes.position;
  const morphAttr = geo.morphAttributes.position[0];
  const count = posAttr.count;

  const basePos = new Float32Array(posAttr.array.length);
  basePos.set(posAttr.array);
  const morphDelta = morphAttr.array;

  let yMin = Infinity, yMax = -Infinity;
  for (let i = 0; i < count; i++) {
    const y = basePos[i * 3 + 1];
    if (y < yMin) yMin = y;
    if (y > yMax) yMax = y;
  }
  const yRange = yMax - yMin || 1;

  // Top vertices lead (atria), bottom share the late phase (ventricles),
  // with a soft transition band in between.
  const phaseOffsets = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const u = (basePos[i * 3 + 1] - yMin) / yRange;
    let lead;
    if (u >= ATRIA_LEAD_END) lead = 1.0;
    else if (u <= ATRIA_LEAD_START) lead = 0.0;
    else lead = (u - ATRIA_LEAD_START) / (ATRIA_LEAD_END - ATRIA_LEAD_START);
    phaseOffsets[i] = (1 - lead) * ATRIA_VENTRICLE_DELAY;
  }

  const arr = posAttr.array;
  return (elapsed) => {
    for (let i = 0; i < count; i++) {
      const w = sampleBeat(elapsed - phaseOffsets[i]);
      const i3 = i * 3;
      arr[i3] = basePos[i3] + w * morphDelta[i3];
      arr[i3 + 1] = basePos[i3 + 1] + w * morphDelta[i3 + 1];
      arr[i3 + 2] = basePos[i3 + 2] + w * morphDelta[i3 + 2];
    }
    posAttr.needsUpdate = true;
    geo.computeVertexNormals();
  };
}

function applyBeigeShine(root) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xd6b899,
    roughness: 0.45,
    metalness: 0.0,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
  });
  root.traverse((node) => {
    if (node.isMesh) {
      node.geometry.computeVertexNormals();
      const old = Array.isArray(node.material) ? node.material : [node.material];
      old.forEach((m) => m && m.dispose?.());
      node.material = mat;
    }
  });
}

function loadModel(entry) {
  overlay.classList.remove("visible");
  loader.load(
    entry.url,
    (gltf) => {
      if (currentRoot) {
        scene.remove(currentRoot);
        disposeRoot(currentRoot);
      }
      if (currentMixer) {
        currentMixer.stopAllAction();
        currentMixer = null;
      }
      currentDriver = null;
      currentRoot = gltf.scene;
      scene.add(currentRoot);
      frameObject(currentRoot);
      if (entry.restyle) entry.restyle(currentRoot);
      currentDriver = entry.makeDriver ? entry.makeDriver(currentRoot) : null;
      if (!currentDriver && gltf.animations && gltf.animations.length > 0) {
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

const MODELS = [
  { url: "./public/heart.glb" },
  {
    url: "./public/heart-alt.glb",
    restyle: applyBeigeShine,
    makeDriver: makeSmoothBeatDriver,
  },
];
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
  if (currentDriver) currentDriver(clock.elapsedTime);
  galaxy.rotation.y += dt * 0.015;
  starSphereLayer.update(clock.elapsedTime);
  galaxyDiskLayer.update(clock.elapsedTime);
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
tick();
