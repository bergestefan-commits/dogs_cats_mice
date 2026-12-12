import * as THREE from 'three';
import { IsoCamera } from './core/isoCamera.js';
import { PointerInput } from './core/input.js';
import { PALETTE } from './core/palette.js';
import { loadModels } from './core/assets.js';
import { buildWorld, CLINIC_TILE, GRID, NATURE_MODELS, TILE, tileAt, tileCenter } from './world/world.js';
import { CLINIC_MODELS, CLINIC_SIZE } from './world/clinic.js';
import { Clara, CLARA_MODELS, POSE } from './world/clara.js';
import { HUMAN_ANIM_MODELS } from './world/humanAnim.js';
import { Lela, LELA_MODELS } from './world/lela.js';
import { CASE_MODELS } from './world/cases.js';
import { ClinicDay } from './world/clinicDay.js';
import { isDialogOpen } from './ui/dialog.js';
import { isExamOpen } from './ui/exam.js';
import { isChoiceOpen } from './ui/choice.js';
import { initCoins } from './ui/coins.js';
import { isCreatorOpen, showCreator } from './ui/creator.js';
import { DEFAULT_LOOK, loadLook, saveLook } from './world/look.js';
import { Morning } from './world/morning.js';
import { DayCycle } from './world/dayCycle.js';
import { ShopVisit } from './world/shopVisit.js';
import { isShopOpen } from './ui/shop.js';
import { FURNITURE, FURNITURE_MODELS, arrangeFurniture, isPlaced } from './world/furniture.js';
import { isDecorOpen, showDecor } from './ui/decor.js';
import { game, save } from './core/save.js';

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
  await loadModels([...NATURE_MODELS, ...CLINIC_MODELS, ...CLARA_MODELS, ...HUMAN_ANIM_MODELS, ...LELA_MODELS, ...CASE_MODELS, ...FURNITURE_MODELS], (p) => {
    loading.textContent = `Lädt … ${Math.round(p * 100)} %`;
  });
} catch (err) {
  // Nicht endlos „Lädt …“ zeigen, sondern sagen, was fehlt.
  loading.textContent = 'Das Spiel konnte nicht geladen werden. Bitte Seite neu laden.';
  throw err;
}
const { marker, nav, clinic, home, shop } = buildWorld(scene);

// Clara startet in der Praxis, im Empfang
const savedLook = loadLook();
// Der Tag beginnt zu Hause vor der Haustür (F-13)
const clara = new Clara(scene, home.spots.start, savedLook ?? DEFAULT_LOOK);
// Lela, Claras Hund, sitzt neben ihr und läuft ihr hinterher
const lela = new Lela(scene, clara.position.clone().add(new THREE.Vector3(0.8, 0, 0.3)), nav);
let followCamera = false;

// Der Arbeitstag in der Praxis: morgens kommt ein Patient (F-10: jeden Tag ein anderer),
// danach klingelt das Telefon und ein zweiter Auftrag kommt (F-11)
const clinicDay = new ClinicDay({ scene, nav, clinic, clara, start: tileCenter(10, 19) });
initCoins();

const half = (GRID * TILE) / 2 - 2;
const iso = new IsoCamera({
  viewSize: 12,
  bounds: new THREE.Box2(new THREE.Vector2(-half, -half), new THREE.Vector2(half, half)),
});

// Start: Blick auf die Tierpraxis
const clinicCenter = tileCenter(CLINIC_TILE.ix, CLINIC_TILE.iz).add(
  new THREE.Vector3((CLINIC_SIZE.w - 1) / 2, 0, (CLINIC_SIZE.d - 1) / 2),
);
// Start: Blick auf Claras Zuhause, die Praxis ist rechts unten zu sehen
iso.target.copy(home.spots.start.clone().lerp(clinicCenter, 0.25));
iso.setZoom(1.3);
iso.update();

// Für die fliegenden Münzen: Weltpunkt → Bildschirmpunkt
clinicDay.setToScreen((p) => {
  const v = p.clone().project(iso.camera);
  const r = renderer.domElement.getBoundingClientRect();
  return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
});

let markerFade = 0;
new PointerInput(renderer.domElement, iso, {
  // Tippen/Klicken: Clara läuft dorthin (um Hindernisse herum)
  onTap(point, raycaster) {
    if (isDialogOpen() || isExamOpen() || isChoiceOpen() || isCreatorOpen() || isShopOpen() || isDecorOpen()) return;
    // Dorfladen: Stand oder Frau Lind angetippt
    if (shopVisit.tap(point, raycaster)) {
      followCamera = true;
      return;
    }
    // Zu Hause: Napf füllen oder Lela streicheln
    if (morning.tap(point, raycaster)) {
      followCamera = true;
      return;
    }
    // Haus angetippt: einrichten (F-16)
    if (raycaster.intersectObject(home.group, true).length > 0 && !raycaster.intersectObject(home.bowl, true).length) {
      openDecor();
      return;
    }
    // Telefon klingelt und wird angetippt? Dann abnehmen (F-11)
    if (clinicDay.tapPhone(point, raycaster)) {
      followCamera = true;
      return;
    }
    if (clinicDay.busy) return;
    const patient = clinicDay.current;
    // Tier auf dem Tisch angetippt? Dann untersuchen.
    const hitsAnimal = raycaster.intersectObject(patient.animal.root, true).length > 0;
    if ((hitsAnimal || patient.isNearTable(point)) && patient.examine()) {
      followCamera = true;
      return;
    }
    // Besitzer oder Tier angetippt? Dann hingehen und zuhören.
    const hitsPerson = raycaster.intersectObjects(patient.tapTargets, true).length > 0;
    const nearOwner = point.distanceTo(patient.owner.position) < 0.6;
    if ((hitsPerson || nearOwner) && patient.talk()) {
      followCamera = true;
      return;
    }
    if (['walkingToOwner', 'talking', 'walkingToTable', 'examining', 'examined', 'diagnosing', 'treating', 'treated', 'celebrating'].includes(patient.state)) return;
    if (!tileAt(point)) return;
    const path = nav.findPath(clara.position, point);
    if (!path) return;
    const goal = path[path.length - 1];
    marker.position.set(goal.x, 0.02, goal.z);
    markerFade = 1;
    clara.walkPath(path);
    followCamera = true;
  },
  // Wer die Ansicht selbst verschiebt, bekommt die Kamera zurück
  onPan() {
    followCamera = false;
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
  const dt = Math.min(clock.getDelta(), 0.1);
  clara.update(dt);
  lela.update(dt, clara);
  // Während Clara angezogen wird, wartet der Fall
  if (!isCreatorOpen()) clinicDay.update(dt);
  morning.update(dt);
  shopVisit?.update(dt);
  day?.update(dt);
  // Sobald Clara die Praxis betritt, kommt der erste Patient
  if (!clinicDay.started) {
    const t = tileAt(clara.position);
    if (t && t.ix >= CLINIC_TILE.ix && t.ix < CLINIC_TILE.ix + CLINIC_SIZE.w && t.iz >= CLINIC_TILE.iz && t.iz < CLINIC_TILE.iz + CLINIC_SIZE.d) {
      clinicDay.started = true;
      morning.arrivedAtClinic();
    }
  }
  if (camFocus) {
    // Kamera fährt nah heran (Clara beim Anziehen, das Haus beim Einrichten); unten ist das Menü
    const k = 1 - Math.exp(-dt * 5);
    const want = camFocus();
    iso.target.lerp(want.target, k);
    iso.camera.zoom += (want.zoom - iso.camera.zoom) * k;
    iso.camera.updateProjectionMatrix();
    iso.update();
  } else if (followCamera) {
    // Kamera gleitet sanft hinter Clara her
    const k = 1 - Math.exp(-dt * 2.5);
    iso.target.x += (clara.position.x - iso.target.x) * k;
    iso.target.z += (clara.position.z - iso.target.z) * k;
    iso.update();
    if (!clara.isWalking && iso.target.distanceTo(clara.position.clone().setY(0)) < 0.05) followCamera = false;
  }
  if (markerFade > 0) {
    markerFade = Math.max(0, markerFade - dt * 0.8);
    marker.material.opacity = markerFade;
    marker.scale.setScalar(1 + (1 - markerFade) * 0.4);
  }
  renderer.render(scene, iso.camera);
});

// Charakter erstellen (F-17): Knopf oben links, beim ersten Start automatisch
let camFocus = null;
let savedView = null;
const camUp = new THREE.Vector3();

function creatorView() {
  const top = iso.camera.top;
  const zoom = (0.5 * 2 * top) / 1.3;
  camUp.set(0, 1, 0).applyQuaternion(iso.camera.quaternion);
  const center = clara.position.clone().setY(0.65);
  return { zoom, target: center.addScaledVector(camUp, (-0.28 * top) / zoom) };
}

function faceCamera() {
  clara.heading = Math.atan2(iso.offset.x, iso.offset.z);
  clara.root.rotation.y = clara.heading;
}

function openCreator(onClosed) {
  if (isCreatorOpen() || isDialogOpen() || isExamOpen() || isChoiceOpen() || isShopOpen() || isDecorOpen()) return;
  savedView = { target: iso.target.clone(), zoom: iso.camera.zoom };
  followCamera = false;
  clara.path = [];
  faceCamera();
  camFocus = creatorView;
  showCreator(clara.look, {
    onChange(look) {
      clara.applyLook(look);
      faceCamera();
    },
    onDone(look) {
      saveLook(look);
      camFocus = null;
      iso.target.copy(savedView.target);
      iso.setZoom(savedView.zoom);
      iso.update();
      if (typeof onClosed === 'function') onClosed();
    },
  });
}

const creatorBtn = document.createElement('button');
creatorBtn.id = 'creator-btn';
creatorBtn.type = 'button';
creatorBtn.textContent = '👩‍⚕️';
creatorBtn.title = 'Aussehen ändern';
creatorBtn.setAttribute('aria-label', 'Aussehen ändern');
creatorBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
creatorBtn.addEventListener('click', openCreator);
document.body.appendChild(creatorBtn);
const morning = new Morning({ scene, home, clara, lela, nav, guideAt: clinic.spots.door });
const day = new DayCycle({ scene, home, clara, clinicDay, morning });
const shopVisit = new ShopVisit({ scene, shop, clara, nav, home });
arrangeFurniture(home);

// Zuhause einrichten (F-16): Clara geht zur Tür, das Haus klappt auf
function decorView() {
  const top = iso.camera.top;
  const i = home.interior;
  const center = home.group.position.clone().add(new THREE.Vector3((i.x0 + i.x1) / 2, 0.4, (i.z0 + i.z1) / 2));
  const zoom = Math.min((2 * top * 0.5) / 2.6, (2 * iso.camera.right * 0.8) / 3.6);
  camUp.set(0, 1, 0).applyQuaternion(iso.camera.quaternion);
  return { zoom, target: center.addScaledVector(camUp, (-0.25 * top) / zoom) };
}

function openDecor() {
  if (isDecorOpen()) return;
  const start = () => {
    savedView = { target: iso.target.clone(), zoom: iso.camera.zoom };
    followCamera = false;
    home.setOpen(true);
    camFocus = decorView;
    showDecor({
      items: FURNITURE.filter((f) => game.owned.includes(f.id)),
      isPlaced,
      onToggle(id, placed) {
        game.placed[id] = placed;
        save();
        arrangeFurniture(home);
      },
      onDone() {
        home.setOpen(false);
        camFocus = null;
        iso.target.copy(savedView.target);
        iso.setZoom(savedView.zoom);
        iso.update();
      },
    });
  };
  const path = nav.findPath(clara.position, home.spots.door);
  if (path) {
    followCamera = true;
    clara.walkPath(path, start);
  } else start();
}
const startDay = () => {
  morning.start();
  day.start();
};
// Erster Start: erst Clara anziehen, dann beginnt der Morgen
if (!savedLook) openCreator(startDay);
else startDay();

loading.classList.add('hidden');

// Für Tests im Browser
window.__game = {
  scene, iso, renderer, clara, lela, nav, clinic, home, POSE, clinicDay, morning, day, shop, shopVisit, openCreator, openDecor,
  /** der Fall, um den es gerade geht (für Tests) */
  get firstCase() {
    return clinicDay.current;
  },
};
