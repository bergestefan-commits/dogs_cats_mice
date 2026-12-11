import * as THREE from 'three';
import { IsoCamera } from './core/isoCamera.js';
import { PointerInput } from './core/input.js';
import { PALETTE } from './core/palette.js';
import { loadModels } from './core/assets.js';
import { buildWorld, CLINIC_TILE, GRID, NATURE_MODELS, TILE, tileAt, tileCenter } from './world/world.js';
import { CLINIC_MODELS, CLINIC_SIZE } from './world/clinic.js';

const container = document.getElementById('game');

// Renderer: weiches Licht, Schatten, Pixeldichte begrenzt (spart Akku auf Handy/Tablet)
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// Pastell-Himmel als Verlauf hinter der Szene
document.body.style.background = `linear-gradient(180deg, ${PALETTE.skyTop} 0%, ${PALETTE.skyBottom} 100%)`;

const scene = new THREE.Scene();

// Warmes Licht: Himmel/Boden-Licht für Pastelltöne + tief stehende Sonne für weiche Schatten
scene.add(new THREE.HemisphereLight(PALETTE.hemiSky, PALETTE.hemiGround, 1.6));
const sun = new THREE.DirectionalLight(PALETTE.sunLight, 2.2);
sun.position.set(-8, 14, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
const s = (GRID * TILE) / 2 + 2;
Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 50 });
sun.shadow.radius = 4;
sun.shadow.bias = -0.0005;
scene.add(sun);

const loading = document.getElementById('loading');
try {
  await loadModels([...NATURE_MODELS, ...CLINIC_MODELS], (p) => {
    loading.textContent = `Lädt … ${Math.round(p * 100)} %`;
  });
} catch (err) {
  // Nicht endlos „Lädt …“ zeigen, sondern sagen, was fehlt.
  loading.textContent = 'Das Spiel konnte nicht geladen werden. Bitte Seite neu laden.';
  throw err;
}
const { marker } = buildWorld(scene);

const half = (GRID * TILE) / 2 - 2;
const iso = new IsoCamera({
  viewSize: 12,
  bounds: new THREE.Box2(new THREE.Vector2(-half, -half), new THREE.Vector2(half, half)),
});

// Start: Blick auf die Tierpraxis
const clinicCenter = tileCenter(CLINIC_TILE.ix, CLINIC_TILE.iz).add(
  new THREE.Vector3((CLINIC_SIZE.w - 1) / 2, 0, (CLINIC_SIZE.d - 1) / 2),
);
iso.target.copy(clinicCenter);
iso.setZoom(1.3);
iso.update();

let markerFade = 0;
new PointerInput(renderer.domElement, iso, {
  onTap(point) {
    const tile = tileAt(point);
    if (!tile) return;
    marker.position.copy(tileCenter(tile.ix, tile.iz)).setY(0.02);
    markerFade = 1;
  },
});

function resize() {
  const w = container.clientWidth;
  const h = container.clientHeight;
  renderer.setSize(w, h, false);
  iso.resize(w, h);
}
new ResizeObserver(resize).observe(container);
resize();

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = clock.getDelta();
  if (markerFade > 0) {
    markerFade = Math.max(0, markerFade - dt * 0.8);
    marker.material.opacity = markerFade;
    marker.scale.setScalar(1 + (1 - markerFade) * 0.4);
  }
  renderer.render(scene, iso.camera);
});

loading.classList.add('hidden');

// Für Tests im Browser
window.__game = { scene, iso, renderer };
