import * as THREE from 'three';
import { IsoCamera } from './core/isoCamera.js';
import { PointerInput } from './core/input.js';
import { PALETTE } from './core/palette.js';
import { loadModels } from './core/assets.js';
import { buildWorld, GRID, NATURE_MODELS, TILE, tileAt } from './world/world.js';
import { CLINIC_MODELS } from './world/clinic.js';
import { buildClinicStage } from './world/clinicStage.js';
import { addLights, fadeSwitch } from './world/stage.js';
import { SwingDoor } from './world/door.js';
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
import { showDialog } from './ui/dialog.js';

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

addLights(scene, GRID * TILE);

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
const { marker, nav, clinic: clinicHouse, home, shop } = buildWorld(scene);
// Die Praxis von innen ist eine eigene Szene (F-37)
const inside = buildClinicStage();
const { clinic } = inside;

// Clara startet in der Praxis, im Empfang
const savedLook = loadLook();
// Der Tag beginnt zu Hause vor der Haustür (F-13)
const clara = new Clara(scene, home.spots.start, savedLook ?? DEFAULT_LOOK);
// Lela, Claras Hund, sitzt neben ihr und läuft ihr hinterher
const lela = new Lela(scene, clara.position.clone().add(new THREE.Vector3(0.8, 0, 0.3)), nav);
let followCamera = false;

// Der Arbeitstag in der Praxis: morgens kommt ein Patient (F-10: jeden Tag ein anderer),
// danach klingelt das Telefon und ein zweiter Auftrag kommt (F-11)
// Patienten kommen durch die Praxistür herein (F-37)
const clinicDay = new ClinicDay({ scene: inside.scene, nav: inside.nav, clinic, clara, start: clinic.spots.doorway });
initCoins();

const half = (GRID * TILE) / 2 - 2;
const villageBounds = new THREE.Box2(new THREE.Vector2(-half, -half), new THREE.Vector2(half, half));
const iso = new IsoCamera({ viewSize: 12, bounds: villageBounds });

// Bühnen (F-37): das Dorf und die Praxis von innen. Gezeichnet wird immer nur die aktuelle.
const stages = {
  village: { scene, nav, bounds: villageBounds, sky: document.body.style.background },
  clinic: { scene: inside.scene, nav: inside.nav, bounds: inside.bounds, sky: `linear-gradient(180deg, ${PALETTE.indoorTop} 0%, ${PALETTE.indoorBottom} 100%)` },
};
let stage = 'village';
let switching = false;
let villageZoom = 1.3;

// Start: Blick auf Claras Zuhause, die Praxis ist rechts unten zu sehen
iso.target.copy(home.spots.start.clone().lerp(clinicHouse.spots.door, 0.25));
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
    if (switching || isDialogOpen() || isExamOpen() || isChoiceOpen() || isCreatorOpen() || isShopOpen() || isDecorOpen()) return;
    if (stage === 'village' ? tapVillage(point, raycaster) : tapClinic(point, raycaster)) {
      followCamera = true;
      return;
    }
    walkTo(point);
  },
  // Wer die Ansicht selbst verschiebt, bekommt die Kamera zurück
  onPan() {
    followCamera = false;
  },
});

/** Tippen im Dorf: Laden, Zuhause, Praxis. true = erledigt. */
function tapVillage(point, raycaster) {
  // Dorfladen: Stand oder Frau Lind angetippt
  if (shopVisit.tap(point, raycaster)) return true;
  // Zu Hause: Napf füllen oder Lela streicheln
  if (morning.tap(point, raycaster)) return true;
  // Haus angetippt: einrichten (F-16)
  if (raycaster.intersectObject(home.group, true).length > 0 && !raycaster.intersectObject(home.bowl, true).length) {
    openDecor();
    return true;
  }
  // Praxis oder ihre Tür angetippt: hingehen und hinein (F-37)
  if (raycaster.intersectObject(clinicHouse.group, true).length > 0 || point.distanceTo(clinicHouse.spots.door) < 0.5) {
    const path = nav.findPath(clara.position, clinicHouse.spots.door);
    if (path) clara.walkPath(path, enterClinic);
    else enterClinic();
    return true;
  }
  if (!tileAt(point)) return true;
  return false;
}

/** Tippen in der Praxis: Telefon, Patient, Tür. true = erledigt. */
function tapClinic(point, raycaster) {
  // Telefon klingelt und wird angetippt? Dann abnehmen (F-11)
  if (clinicDay.tapPhone(point, raycaster)) return true;
  if (clinicDay.busy) return true;
  const patient = clinicDay.current;
  // Tier auf dem Tisch angetippt? Dann untersuchen.
  const hitsAnimal = raycaster.intersectObject(patient.animal.root, true).length > 0;
  if ((hitsAnimal || patient.isNearTable(point)) && patient.examine()) return true;
  // Besitzer oder Tier angetippt? Dann hingehen und zuhören.
  const hitsPerson = raycaster.intersectObjects(patient.tapTargets, true).length > 0;
  const nearOwner = point.distanceTo(patient.owner.position) < 0.6;
  if ((hitsPerson || nearOwner) && patient.talk()) return true;
  if (['walkingToOwner', 'talking', 'walkingToTable', 'examining', 'examined', 'diagnosing', 'treating', 'treated', 'celebrating'].includes(patient.state)) return true;
  // Tür angetippt: hinausgehen (F-37)
  if (raycaster.intersectObject(clinic.door, true).length > 0 || point.distanceTo(clinic.spots.doorway) < 0.45) {
    leaveClinic();
    return true;
  }
  if (!inside.inside(point)) return true;
  return false;
}

/** Clara läuft zum angetippten Punkt (um Hindernisse herum). */
function walkTo(point) {
  const path = stages[stage].nav.findPath(clara.position, point);
  if (!path) return;
  const goal = path[path.length - 1];
  marker.position.set(goal.x, 0.02, goal.z);
  markerFade = 1;
  clara.walkPath(path);
  followCamera = true;
}

/** Wechselt die Bühne: Clara, Lela und die Markierung ziehen mit um. */
function switchStage(name, at, heading, onDone) {
  switching = true;
  clara.path = [];
  fadeSwitch(
    () => {
      const s = stages[name];
      if (stage === 'village') villageZoom = iso.camera.zoom;
      s.scene.add(clara.root, lela.root, marker);
      clara.root.position.copy(at);
      clara.heading = heading;
      clara.root.rotation.y = heading;
      // Lela kommt gleich hinterher und steht hinter Clara
      lela.nav = s.nav;
      lela.path = [];
      lela.goal = null;
      lela.stay = false;
      const behind = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading)).multiplyScalar(-0.45);
      const cell = s.nav.nearestFree(at.x + behind.x, at.z + behind.z);
      lela.root.position.copy(cell ? s.nav.toWorld(cell.cx, cell.cz) : at);
      lela.heading = heading;
      markerFade = 0;
      marker.material.opacity = 0;
      document.body.style.background = s.sky;
      stage = name;
      iso.bounds = s.bounds;
      iso.target.copy(at).setY(0);
      iso.setZoom(name === 'clinic' ? 1.55 : villageZoom);
      iso.update();
      followCamera = false;
    },
    () => {
      switching = false;
      onDone?.();
    },
  );
}

/** Durch die Tür in die Praxis (F-37). Beim ersten Mal am Tag beginnt der Arbeitstag. */
function enterClinic() {
  if (stage !== 'village' || switching) return;
  switchStage('clinic', clinic.spots.door, 0, () => {
    // Ein paar Schritte hinein zur Theke, damit die Tür frei bleibt
    const path = inside.nav.findPath(clara.position, clinic.spots.reception);
    if (path) clara.walkPath(path, () => clara.lookAt(clinic.spots.door));
    if (!clinicDay.started) {
      clinicDay.started = true;
      morning.arrivedAtClinic();
    }
  });
}

// Praxistür geht auf und zu (F-23): außen nach innen, innen in den Raum hinein
const outsideDoor = new SwingDoor(clinicHouse.doorHinge, 1.45, [clinicHouse.spots.door]);
const insideDoor = new SwingDoor(clinic.doorHinge, -1.45, [clinic.spots.doorway]);
const patientsInside = () => {
  const list = [];
  for (const c of [clinicDay.walkIn, clinicDay.call]) if (c) list.push(c.owner, c.animal);
  return list;
};

// Feierabend in der Praxis: ein leuchtender Ring an der Tür zeigt den Weg hinaus
const exitGuide = new THREE.Mesh(
  new THREE.RingGeometry(0.3, 0.42, 32),
  new THREE.MeshBasicMaterial({ color: '#fff6e6', transparent: true, opacity: 0.9, depthWrite: false }),
);
exitGuide.rotation.x = -Math.PI / 2;
exitGuide.position.set(clinic.spots.door.x, 0.08, clinic.spots.door.z);
exitGuide.visible = false;
inside.scene.add(exitGuide);

const STAY = [{ who: 'Clara', face: '👩‍⚕️', pics: ['🐾', '🏥'], text: 'Erst kümmere ich mich um meine Patienten!' }];

/** Durch die Tür hinaus ins Dorf. Während eines Falls bleibt Clara in der Praxis. */
function leaveClinic() {
  if (stage !== 'clinic' || switching) return;
  // Erst wenn alle Fälle des Tages erledigt sind, ist Feierabend
  if (clinicDay.state !== 'done') {
    showDialog(STAY);
    return;
  }
  const path = inside.nav.findPath(clara.position, clinic.spots.door);
  const go = () => {
    clara.lookAt(clinic.spots.doorway);
    switchStage('village', clinicHouse.spots.door.clone().add(new THREE.Vector3(0, 0, 0.35)), 0);
  };
  if (path) clara.walkPath(path, go);
  else go();
}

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
  if (stage === 'village') outsideDoor.update(dt, [clara, lela]);
  else insideDoor.update(dt, [clara, lela, ...patientsInside()]);
  exitGuide.visible = clinicDay.state === 'done';
  if (exitGuide.visible) exitGuide.scale.setScalar(1 + Math.sin(clock.elapsedTime * 4) * 0.12);
  day?.update(dt);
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
  renderer.render(stages[stage].scene, iso.camera);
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
const morning = new Morning({ scene, home, clara, lela, nav, guideAt: clinicHouse.spots.door });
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
  scene, iso, renderer, clara, lela, nav, clinic, clinicHouse, inside, home, POSE, clinicDay, morning, day, shop, shopVisit, openCreator, openDecor,
  enterClinic, leaveClinic,
  get stage() {
    return stage;
  },
  /** der Fall, um den es gerade geht (für Tests) */
  get firstCase() {
    return clinicDay.current;
  },
};
