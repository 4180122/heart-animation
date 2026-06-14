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
