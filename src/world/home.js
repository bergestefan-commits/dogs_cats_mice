import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Claras Zuhause auf dem Land (F-13): kleines Häuschen mit Spitzdach, davor Lelas Napf
// und ihr Kissen. Alles selbst gebaut, im Stil der Praxis (weich, pastellig).

export const HOME_TILE = { ix: 3, iz: 4 }; // hintere linke Ecke
export const HOME_SIZE = { w: 4, d: 3 }; // in Feldern
export const HOME_DOOR_IX = 4; // Spalte des Wegs zur Haustür

export const HOME_COLORS = {
  wall: '#fbe7d3',
  trim: '#f3d1b6',
  roof: '#e8a69a',
  roofEdge: '#d98d82',
  door: '#a9c9a4',
  window: '#cfe6f2',
  frame: '#fffaf2',
  chimney: '#d9b8a6',
  bowl: '#f2a9a2',
  kibble: '#b98663',
  cushion: '#f6c9d4',
  cushionRim: '#e8a6b6',
};

export const inHomeArea = (ix, iz) =>
  ix >= HOME_TILE.ix - 1 && ix <= HOME_TILE.ix + HOME_SIZE.w && iz >= HOME_TILE.iz - 1 && iz <= HOME_TILE.iz + HOME_SIZE.d + 1;

/** Weg von der Haustür bis zum großen Weg. */
export const isHomePath = (ix, iz) => ix === HOME_DOOR_IX && iz >= HOME_TILE.iz + HOME_SIZE.d && iz <= 8;

const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0 });

function box(w, h, d, material, radius = 0.03) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, radius), material);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/**
 * @param {THREE.Scene} scene
 * @param {THREE.Vector3} corner  Weltposition der hinteren linken Ecke
 */
export function buildHome(scene, corner) {
  const g = new THREE.Group();
  g.position.copy(corner);
  scene.add(g);

  const W = 3.0; // Hausbreite (x)
  const D = 2.0; // Haustiefe (z)
  const H = 1.5; // Wandhöhe
  const x0 = 0.5;
  const z0 = 0.5;
  const cx = x0 + W / 2;
  const cz = z0 + D / 2;

  // Haus aus einzelnen Wänden, damit man es zum Einrichten aufklappen kann (F-16).
  // closed = nur bei geschlossenem Haus sichtbar (Dach, vordere und rechte Wand),
  // open = nur beim Einrichten (niedrige Wandkanten wie bei der Praxis).
  const closed = new THREE.Group();
  const open = new THREE.Group();
  open.visible = false;
  g.add(closed, open);
  const T = 0.12; // Wanddicke
  const front = z0 + D;
  const doorX = HOME_DOOR_IX - HOME_TILE.ix + 0.5;
  const wallMat = mat(HOME_COLORS.wall);
  const wallPiece = (parent, w, h, d, x, y, z) => {
    const m = box(w, h, d, wallMat, 0.03);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  const base = box(W + 0.1, 0.16, D + 0.1, mat(HOME_COLORS.trim), 0.04);
  base.position.set(cx, 0.08, cz);
  g.add(base);
  const floor = box(W - 2 * T, 0.03, D - 2 * T, mat('#ead2b2'), 0.01);
  floor.position.set(cx, 0.17, cz);
  g.add(floor);

  // Hinten und links: bleiben immer stehen
  wallPiece(g, W, H, T, cx, H / 2, z0 + T / 2);
  wallPiece(g, T, H, D, x0 + T / 2, H / 2, cz);
  // Vorne mit Türöffnung, rechts ganz – nur geschlossen
  const doorW = 0.7;
  const doorH = 1.12;
  const leftW = doorX - doorW / 2 - x0;
  const rightW = x0 + W - (doorX + doorW / 2);
  wallPiece(closed, leftW, H, T, x0 + leftW / 2, H / 2, front - T / 2);
  wallPiece(closed, rightW, H, T, x0 + W - rightW / 2, H / 2, front - T / 2);
  wallPiece(closed, doorW, H - doorH, T, doorX, doorH + (H - doorH) / 2, front - T / 2);
  wallPiece(closed, T, H, D, x0 + W - T / 2, H / 2, cz);
  // Aufgeklappt: niedrige Kanten
  const cut = 0.32;
  wallPiece(open, leftW, cut, T, x0 + leftW / 2, cut / 2, front - T / 2);
  wallPiece(open, rightW, cut, T, x0 + W - rightW / 2, cut / 2, front - T / 2);
  wallPiece(open, T, cut, D, x0 + W - T / 2, cut / 2, cz);

  // Spitzdach (First entlang x) mit Giebeln
  const pitch = 0.62;
  const half = D / 2 + 0.25;
  const slope = half / Math.cos(pitch);
  const roofMat = mat(HOME_COLORS.roof);
  for (const s of [-1, 1]) {
    const panel = box(W + 0.4, 0.1, slope, roofMat, 0.04);
    panel.rotation.x = s * pitch;
    panel.position.set(cx, H + Math.sin(pitch) * slope * 0.5, cz + s * (half / 2));
    closed.add(panel);
  }
  const ridge = box(W + 0.45, 0.12, 0.16, mat(HOME_COLORS.roofEdge), 0.05);
  ridge.position.set(cx, H + Math.tan(pitch) * half + 0.02, cz);
  closed.add(ridge);
  const gable = new THREE.Shape();
  gable.moveTo(-D / 2, 0);
  gable.lineTo(D / 2, 0);
  gable.lineTo(0, Math.tan(pitch) * (D / 2));
  gable.closePath();
  const gableGeo = new THREE.ShapeGeometry(gable);
  for (const s of [-1, 1]) {
    const gm = new THREE.Mesh(gableGeo, mat(HOME_COLORS.wall));
    gm.material.side = THREE.DoubleSide;
    gm.rotation.y = Math.PI / 2;
    gm.position.set(cx + s * (W / 2 - 0.001), H - 0.001, cz);
    gm.castShadow = true;
    closed.add(gm);
  }
  // Schornstein
  const chimney = box(0.3, 0.7, 0.3, mat(HOME_COLORS.chimney), 0.04);
  chimney.position.set(cx + W * 0.28, H + 0.75, cz - 0.35);
  closed.add(chimney);

  // Tür und Fenster
  const door = box(0.62, 1.0, 0.08, mat(HOME_COLORS.door), 0.04);
  door.position.set(doorX, 0.58, front + 0.02);
  closed.add(door);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), mat('#f3d9a4'));
  knob.position.set(doorX + 0.2, 0.58, front + 0.08);
  closed.add(knob);
  const step = box(0.9, 0.08, 0.35, mat(HOME_COLORS.trim), 0.03);
  step.position.set(doorX, 0.04, front + 0.18);
  g.add(step);
  const windowAt = (parent, x, y, z, rotY = 0) => {
    const frame = box(0.62, 0.56, 0.06, mat(HOME_COLORS.frame), 0.03);
    frame.position.set(x, y, z);
    frame.rotation.y = rotY;
    parent.add(frame);
    const glass = box(0.48, 0.42, 0.07, mat(HOME_COLORS.window), 0.02);
    glass.position.copy(frame.position);
    glass.rotation.y = rotY;
    parent.add(glass);
    const sill = box(0.72, 0.06, 0.14, mat(HOME_COLORS.trim), 0.02);
    sill.position.set(x, y - 0.3, z);
    sill.rotation.y = rotY;
    sill.translateZ(0.05);
    parent.add(sill);
  };
  windowAt(closed, x0 + W - 0.75, 0.9, front + 0.02);
  windowAt(closed, x0 + W + 0.02, 0.9, cz, Math.PI / 2);
  // Fenster in der Rückwand (innen sichtbar, wenn aufgeklappt)
  windowAt(g, x0 + W - 0.9, 0.95, z0 + T + 0.01);

  // Möbel stehen in einer eigenen Gruppe im Haus
  const furniture = new THREE.Group();
  g.add(furniture);

  // Lelas Kissen und Napf vor dem Haus
  const yard = new THREE.Vector3(x0 + W - 0.4, 0, front + 1.25);
  const cushion = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.1, 10, 24), mat(HOME_COLORS.cushionRim));
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.1;
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 24), mat(HOME_COLORS.cushion));
  pad.position.y = 0.05;
  cushion.add(rim, pad);
  cushion.traverse((o) => (o.receiveShadow = o.castShadow = true));
  cushion.position.copy(yard).add(new THREE.Vector3(0.5, 0, -0.35));
  g.add(cushion);

  const bowl = new THREE.Group();
  const bowlMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.1, 20, 1, true), mat(HOME_COLORS.bowl));
  bowlMesh.material.side = THREE.DoubleSide;
  bowlMesh.position.y = 0.05;
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.13, 20), mat(HOME_COLORS.bowl));
  bottom.rotation.x = -Math.PI / 2;
  bottom.position.y = 0.01;
  bowl.add(bowlMesh, bottom);
  // Futter: kleine Bröckchen, erst sichtbar, wenn Clara füllt
  const kibble = new THREE.Group();
  const kMat = mat(HOME_COLORS.kibble);
  const kGeo = new THREE.IcosahedronGeometry(0.035, 0);
  for (let i = 0; i < 14; i++) {
    const k = new THREE.Mesh(kGeo, kMat);
    const a = i * 2.4;
    const r = 0.03 + (i % 5) * 0.022;
    k.position.set(Math.cos(a) * r, 0.05 + (i % 3) * 0.02, Math.sin(a) * r);
    kibble.add(k);
  }
  kibble.visible = false;
  bowl.add(kibble);
  bowl.traverse((o) => (o.castShadow = true));
  bowl.position.copy(yard).add(new THREE.Vector3(-0.45, 0, 0.1));
  g.add(bowl);

  // Für das Laufgitter: Haus als Rechteck in Weltkoordinaten
  const obstacles = [
    { x0: corner.x + x0 - 0.05, z0: corner.z + z0 - 0.05, x1: corner.x + x0 + W + 0.05, z1: corner.z + front + 0.05 },
  ];
  const world = (v) => v.clone().add(corner);
  return {
    group: g,
    furniture,
    /** Haus aufklappen (Einrichten) oder schließen. */
    setOpen(isOpen) {
      closed.visible = !isOpen;
      open.visible = isOpen;
    },
    interior: { x0: x0 + T, z0: z0 + T, x1: x0 + W - T, z1: front - T, floorY: 0.185 },
    bowl,
    kibble,
    cushion,
    obstacles,
    spots: {
      door: world(new THREE.Vector3(doorX, 0, front + 0.45)),
      start: world(new THREE.Vector3(doorX + 0.3, 0, front + 0.9)),
      bowl: world(bowl.position.clone()),
      cushion: world(cushion.position.clone()),
    },
  };
}
