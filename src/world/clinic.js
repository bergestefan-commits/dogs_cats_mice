import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { spawn, layFlat } from '../core/assets.js';
import { CLINIC } from '../core/palette.js';
import { hingeLeft } from './door.js';

// Tierpraxis (F3): ein Raum im Puppenhaus-Schnitt. Nur die hinteren Wände stehen,
// damit man von schräg oben hineinsieht. Innen: Empfang, Wartebereich, Behandlungsraum.
// Seit F-37 ist das der Innenraum, eine eigene Szene (siehe clinicStage.js);
// im Dorf steht die Praxis als geschlossenes Haus (clinicOutside.js).

export const CLINIC_MODELS = [
  'Door_1', 'Window_Large1', 'Window_Small1', 'Chair_2', 'Couch_Small1', 'Houseplant_1', 'Houseplant_3',
  'Kitchen_Sink', 'Drawer_3', 'Shelf_Small1', 'Table_RoundSmall', 'Carpet_Round',
  'Trashcan_Small1', 'Light_Desk', 'Stool',
].map((name) => ({ key: name, file: `interior/${name}.glb` }));

// Größe der Praxis in Feldern
export const CLINIC_SIZE = { w: 6, d: 5 };
const WALL_H = 1.9;
const WALL_T = 0.14;
const DOOR = { from: 1.0, to: 2.0 }; // Türöffnung in der hinteren Wand (x)
const PARTITION_X = 3.2; // Trennwand zwischen Warten und Behandlung

function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...extra });
}

function box(w, h, d, material, radius = 0.03) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, radius), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Wandstück von a bis b entlang x (axis 'x') oder z (axis 'z'). */
function wall(group, axis, from, to, height, material, trimMat, y0 = 0) {
  const len = to - from;
  if (len <= 0.01) return;
  const w = box(axis === 'x' ? len : WALL_T, height, axis === 'x' ? WALL_T : len, material, 0.02);
  const mid = (from + to) / 2;
  w.position.set(axis === 'x' ? mid : WALL_T / 2, y0 + height / 2, axis === 'x' ? WALL_T / 2 : mid);
  w.userData.walkable = y0 > 0; // Sturz über der Tür: drunter darf man durch
  group.add(w);
  // Abschlussleiste oben
  const t = box(axis === 'x' ? len : WALL_T + 0.06, 0.08, axis === 'x' ? WALL_T + 0.06 : len, trimMat, 0.02);
  t.position.set(w.position.x, y0 + height + 0.04, w.position.z);
  t.userData.walkable = y0 > 0;
  group.add(t);
}

export function signTexture(text) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = CLINIC.sign;
  g.fillRect(0, 0, c.width, c.height);
  // Pfote
  g.fillStyle = CLINIC.paw;
  const px = 80;
  const py = 92;
  g.beginPath();
  g.ellipse(px, py + 12, 26, 22, 0, 0, Math.PI * 2);
  g.fill();
  for (const [dx, dy] of [[-30, -20], [-11, -38], [11, -38], [30, -20]]) {
    g.beginPath();
    g.ellipse(px + dx, py + dy, 10, 12, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = CLINIC.signText;
  g.font = 'bold 72px "Trebuchet MS", sans-serif';
  g.textBaseline = 'middle';
  g.fillText(text, 140, 86);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Behandlungstisch: eigener Bau, im Gratis-Fundus gibt es keinen. */
function treatmentTable() {
  const g = new THREE.Group();
  const base = box(0.5, 0.45, 0.4, mat(CLINIC.tableBase), 0.05);
  base.position.y = 0.225;
  const top = box(1.3, 0.1, 0.7, mat('#d9ece4'), 0.04);
  top.position.y = 0.5;
  const pad = box(1.2, 0.08, 0.6, mat(CLINIC.tablePad), 0.04);
  pad.position.y = 0.58;
  const foot = box(0.9, 0.05, 0.55, mat('#cfe3da'), 0.02);
  foot.position.y = 0.025;
  g.add(base, top, pad, foot);
  return g;
}

/** Empfangstheke: eigener Bau in Pastell. */
function receptionDesk() {
  const g = new THREE.Group();
  const body = box(1.1, 0.72, 0.42, mat('#f6d6cb'), 0.05);
  body.position.y = 0.36;
  const top = box(1.2, 0.06, 0.52, mat(CLINIC.tablePad), 0.03);
  top.position.y = 0.75;
  const stripe = box(1.12, 0.1, 0.44, mat(CLINIC.wallTrim), 0.03);
  stripe.position.y = 0.5;
  g.add(body, top, stripe);
  return g;
}

function floor(group, x0, x1, z0, z1, color) {
  const f = box(x1 - x0, 0.06, z1 - z0, mat(color), 0.01);
  f.position.set((x0 + x1) / 2, 0.03, (z0 + z1) / 2);
  f.castShadow = false;
  f.userData.walkable = true;
  group.add(f);
}

// Darüber oder hindurch darf Clara laufen (alles andere ist ein Hindernis)
const WALKABLE = new Set(['Carpet_Round', 'Door_1', 'Window_Large1', 'Window_Small1']);

/** Platziert ein Modell im Praxis-Raum. rot = Drehung in Vierteln (0…3). */
function put(group, key, x, z, opts, rot = 0, y = 0) {
  const m = spawn(key, opts);
  m.userData.walkable = WALKABLE.has(key);
  m.position.set(x, y + 0.06, z);
  m.rotation.y = (rot * Math.PI) / 2;
  group.add(m);
  return m;
}

/**
 * Baut die Praxis. origin = Weltposition der hinteren linken Ecke.
 * Gibt die Gruppe und die wichtigen Stellen zurück (für spätere Features).
 */
export function buildClinic(scene, origin) {
  const g = new THREE.Group();
  g.position.copy(origin);
  const { w, d } = CLINIC_SIZE;

  const wallMat = mat(CLINIC.wall);
  const wallTreatMat = mat(CLINIC.wallTreatment);
  const trimMat = mat(CLINIC.wallTrim);

  // Böden: warmes Holz für Empfang/Warten, helles Mint für Behandlung
  floor(g, 0, PARTITION_X, 0, d, CLINIC.floorWaiting);
  floor(g, PARTITION_X, w, 0, d, CLINIC.floorTreatment);

  // Hintere Wand (entlang x) mit Türöffnung
  wall(g, 'x', 0, DOOR.from, WALL_H, wallMat, trimMat);
  wall(g, 'x', DOOR.to, PARTITION_X, WALL_H, wallMat, trimMat);
  wall(g, 'x', DOOR.from, DOOR.to, WALL_H - 1.45, wallMat, trimMat, 1.45); // Sturz über der Tür
  wall(g, 'x', PARTITION_X, w, WALL_H, wallTreatMat, trimMat);
  // Linke Wand (entlang z)
  wall(g, 'z', 0, d, WALL_H, wallMat, trimMat);
  // Trennwand Warten | Behandlung, halbhoch, mit Durchgang
  const part = box(WALL_T, 1.0, d - 2.2, wallMat, 0.02);
  part.position.set(PARTITION_X, 0.5, 2.2 + (d - 2.2) / 2);
  g.add(part);
  const partTrim = box(WALL_T + 0.06, 0.08, d - 2.2, trimMat, 0.02);
  partTrim.position.set(PARTITION_X, 1.04, part.position.z);
  g.add(partTrim);
  // Niedrige Sockelleiste an den offenen Seiten, damit man den Grundriss erkennt
  const skirtMat = trimMat;
  const s1 = box(w, 0.14, 0.08, skirtMat, 0.02);
  s1.position.set(w / 2, 0.07, d - 0.04);
  const s2 = box(0.08, 0.14, d, skirtMat, 0.02);
  s2.position.set(w - 0.04, 0.07, d / 2);
  g.add(s1, s2);

  // Tür, Fenster
  const door = put(g, 'Door_1', (DOOR.from + DOOR.to) / 2, WALL_T / 2, { height: 1.45 });
  // F-23: die Tür hängt an einem Scharnier und kann aufgehen
  const doorHinge = hingeLeft(door);
  // Fenster sitzen vor der Wand-Innenseite (die Modelle sind dünner als unsere Wand)
  put(g, 'Window_Large1', 4.6, WALL_T + 0.03, { height: 0.75 }, 0, 0.95);
  put(g, 'Window_Small1', WALL_T + 0.03, 3.3, { height: 0.6 }, 1, 1.0);

  // Empfang: Theke gleich rechts neben der Tür, Hocker dahinter (Wandseite), Lampe darauf
  const desk = receptionDesk();
  desk.position.set(2.55, 0.06, 1.35);
  g.add(desk);
  put(g, 'Light_Desk', 2.95, 1.3, { height: 0.35 }, 2, 0.8);
  put(g, 'Stool', 2.55, 0.75, { height: 0.5 });
  put(g, 'Houseplant_3', 0.35, 0.4, { height: 0.9 });

  // Wartebereich: Stühle an der Wand, Sofa, Tischchen, Teppich
  layFlat(put(g, 'Carpet_Round', 1.3, 3.3, { width: 1.8 }));
  put(g, 'Chair_2', 0.45, 2.4, { height: 0.75 }, 1);
  put(g, 'Chair_2', 0.45, 4.3, { height: 0.75 }, 1);
  put(g, 'Couch_Small1', 0.5, 3.35, { height: 0.7 }, 1);
  put(g, 'Table_RoundSmall', 1.5, 3.3, { height: 0.4 });
  put(g, 'Houseplant_1', 2.8, 4.6, { height: 0.7 });

  // Behandlungsraum: Tisch in der Mitte, Waschbecken und Schrank an der Wand
  const table = treatmentTable();
  table.position.set(4.6, 0.06, 2.9);
  g.add(table);
  put(g, 'Kitchen_Sink', 4.6, 0.45, { height: 0.75 });
  put(g, 'Drawer_3', 3.85, 0.4, { width: 0.9 });
  put(g, 'Shelf_Small1', 5.6, 0.25, { height: 0.35 }, 0, 1.2);
  put(g, 'Trashcan_Small1', 5.6, 0.45, { height: 0.35 });

  // Sockel unter dem Raum: seit F-37 steht die Praxis als eigene Szene für sich
  const plinth = box(w + 0.3, 0.5, d + 0.3, mat(CLINIC.wallTrim), 0.06);
  plinth.position.set(w / 2, -0.25 + 0.001, d / 2);
  plinth.castShadow = false;
  plinth.userData.walkable = true;
  g.add(plinth);

  scene.add(g);
  g.updateMatrixWorld(true);
  return {
    group: g,
    door,
    doorHinge,
    // Hindernisse für die Wegfindung
    obstacles: g.children.filter((o) => !o.userData.walkable),
    spots: {
      door: new THREE.Vector3((DOOR.from + DOOR.to) / 2, 0, 0.6).add(origin),
      /** in der Türöffnung: hier kommen Clara und die Patienten herein */
      doorway: new THREE.Vector3((DOOR.from + DOOR.to) / 2, 0, 0.12).add(origin),
      reception: new THREE.Vector3(2.1, 0, 1.25).add(origin),
      waiting: new THREE.Vector3(1.3, 0, 3.3).add(origin),
      treatmentTable: new THREE.Vector3(4.6, 0, 2.9).add(origin),
    },
  };
}
