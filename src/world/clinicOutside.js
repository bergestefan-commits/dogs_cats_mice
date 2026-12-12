import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CLINIC } from '../core/palette.js';
import { signTexture } from './clinic.js';

// Die Tierpraxis von außen (F-37): ein geschlossenes Haus im Dorf mit Dach, Fenstern
// und Schild. Durch die Tür vorne geht Clara hinein, der Innenraum ist eine eigene Szene.

export const CLINIC_OUTSIDE_COLORS = {
  roof: '#9fd3c4',
  roofEdge: '#86c2b2',
  door: '#f2a9a2',
  doorFrame: '#fffaf2',
  window: '#cfe6f2',
  frame: '#fffaf2',
  base: '#f2c9b5',
};

const W = 5.5; // Breite (x)
const D = 4.4; // Tiefe (z)
const H = 1.9; // Wandhöhe
const T = 0.14; // Wanddicke
const X0 = 0.25;
const Z0 = 0.25;
export const CLINIC_DOOR_X = 1.5; // Türmitte (lokal), liegt auf der Spalte des Wegs
const DOOR_W = 0.8;
const DOOR_H = 1.3;

const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0 });

function box(w, h, d, material, radius = 0.03) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, radius), material);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/**
 * Satteldach mit First entlang x, das genau auf den Wänden aufliegt.
 * Die Dachlinie geht durch die Oberkante der Außenwände, der Überstand ragt darüber hinaus.
 */
function gableRoof(g, { cx, cz, w, d, h, pitch, overhang, thickness, roofMat, edgeMat, gableMat }) {
  const tan = Math.tan(pitch);
  const half = d / 2 + overhang; // waagerechter Abstand First → Traufe
  const slope = half / Math.cos(pitch);
  for (const s of [-1, 1]) {
    const panel = box(w + 2 * overhang, thickness, slope, roofMat, 0.04);
    panel.rotation.x = s * pitch;
    // Mitte des Dachstücks liegt bei half/2 vom First; Unterseite auf der Dachlinie
    const u = half / 2;
    panel.position.set(cx, h + tan * (d / 2 - u) + thickness / 2 / Math.cos(pitch), cz + s * u);
    g.add(panel);
  }
  const ridge = box(w + 2 * overhang + 0.05, 0.12, 0.18, edgeMat, 0.05);
  ridge.position.set(cx, h + tan * (d / 2) + thickness, cz);
  g.add(ridge);
  // Giebel: Dreiecke an beiden Seiten, genau bis unter die Dachlinie
  const shape = new THREE.Shape();
  shape.moveTo(-d / 2, 0);
  shape.lineTo(d / 2, 0);
  shape.lineTo(0, tan * (d / 2));
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false });
  for (const s of [-1, 1]) {
    const gm = new THREE.Mesh(geo, gableMat);
    gm.rotation.y = Math.PI / 2;
    // Extrusion läuft nach +x (nach der Drehung): rechts nach innen, links nach außen
    gm.position.set(cx + s * (w / 2) - (s > 0 ? T : 0), h - 0.001, cz);
    gm.castShadow = true;
    gm.receiveShadow = true;
    g.add(gm);
  }
}

function windowAt(parent, x, y, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const frame = box(0.7, 0.62, 0.06, mat(CLINIC_OUTSIDE_COLORS.frame), 0.03);
  const glass = box(0.56, 0.48, 0.07, mat(CLINIC_OUTSIDE_COLORS.window), 0.02);
  const bar = box(0.04, 0.48, 0.08, mat(CLINIC_OUTSIDE_COLORS.frame), 0.01);
  const sill = box(0.8, 0.06, 0.14, mat(CLINIC_OUTSIDE_COLORS.base), 0.02);
  sill.position.set(0, -0.33, 0.05);
  g.add(frame, glass, bar, sill);
  parent.add(g);
  return g;
}

/**
 * @param {THREE.Scene} scene
 * @param {THREE.Vector3} corner  Weltposition der hinteren linken Ecke (wie früher die offene Praxis)
 */
export function buildClinicOutside(scene, corner) {
  const g = new THREE.Group();
  g.position.copy(corner);
  scene.add(g);

  const cx = X0 + W / 2;
  const cz = Z0 + D / 2;
  const front = Z0 + D;
  const wallMat = mat(CLINIC.wall);
  const piece = (w, h, d, x, y, z) => {
    const m = box(w, h, d, wallMat, 0.02);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };

  // Sockel
  const base = box(W + 0.12, 0.16, D + 0.12, mat(CLINIC_OUTSIDE_COLORS.base), 0.04);
  base.position.set(cx, 0.08, cz);
  g.add(base);

  // Wände: hinten, links, rechts ganz; vorne mit Türöffnung
  piece(W, H, T, cx, H / 2, Z0 + T / 2);
  piece(T, H, D, X0 + T / 2, H / 2, cz);
  piece(T, H, D, X0 + W - T / 2, H / 2, cz);
  const leftW = CLINIC_DOOR_X - DOOR_W / 2 - X0;
  const rightW = X0 + W - (CLINIC_DOOR_X + DOOR_W / 2);
  piece(leftW, H, T, X0 + leftW / 2, H / 2, front - T / 2);
  piece(rightW, H, T, X0 + W - rightW / 2, H / 2, front - T / 2);
  piece(DOOR_W, H - DOOR_H, T, CLINIC_DOOR_X, DOOR_H + (H - DOOR_H) / 2, front - T / 2);
  // Zierleiste unter dem Dach
  const trim = box(W + 0.06, 0.08, D + 0.06, mat(CLINIC.wallTrim), 0.02);
  trim.position.set(cx, H - 0.04, cz);
  g.add(trim);

  gableRoof(g, {
    cx, cz, w: W, d: D, h: H, pitch: 0.5, overhang: 0.25, thickness: 0.1,
    roofMat: mat(CLINIC_OUTSIDE_COLORS.roof),
    edgeMat: mat(CLINIC_OUTSIDE_COLORS.roofEdge),
    gableMat: wallMat,
  });

  // Tür: Rahmen fest, Türblatt an einem Scharnier (links), damit es aufgehen kann
  const frameMat = mat(CLINIC_OUTSIDE_COLORS.doorFrame);
  const fl = box(0.08, DOOR_H + 0.06, 0.1, frameMat, 0.02);
  fl.position.set(CLINIC_DOOR_X - DOOR_W / 2 - 0.02, (DOOR_H + 0.06) / 2, front + 0.01);
  const fr = fl.clone();
  fr.position.x = CLINIC_DOOR_X + DOOR_W / 2 + 0.02;
  const ft = box(DOOR_W + 0.14, 0.08, 0.1, frameMat, 0.02);
  ft.position.set(CLINIC_DOOR_X, DOOR_H + 0.04, front + 0.01);
  g.add(fl, fr, ft);
  const doorHinge = new THREE.Group();
  doorHinge.position.set(CLINIC_DOOR_X - DOOR_W / 2 + 0.02, 0, front - T / 2);
  const leaf = box(DOOR_W - 0.06, DOOR_H - 0.04, 0.07, mat(CLINIC_OUTSIDE_COLORS.door), 0.03);
  leaf.position.set((DOOR_W - 0.06) / 2, (DOOR_H - 0.04) / 2 + 0.02, 0);
  const pane = box(0.36, 0.3, 0.08, mat(CLINIC_OUTSIDE_COLORS.window), 0.03);
  pane.position.set(leaf.position.x, 0.95, 0.005);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mat('#f3d9a4'));
  knob.position.set(DOOR_W - 0.17, 0.62, 0.06);
  doorHinge.add(leaf, pane, knob);
  g.add(doorHinge);
  // Stufe und Fußmatte vor der Tür
  const step = box(1.1, 0.08, 0.4, mat(CLINIC_OUTSIDE_COLORS.base), 0.03);
  step.position.set(CLINIC_DOOR_X, 0.04, front + 0.22);
  g.add(step);

  // Fenster vorne und rechts
  windowAt(g, 3.0, 0.85, front + 0.02);
  windowAt(g, 4.6, 0.85, front + 0.02);
  windowAt(g, X0 + W + 0.02, 0.95, 1.4, Math.PI / 2);
  windowAt(g, X0 + W + 0.02, 0.95, 3.4, Math.PI / 2);

  // Schild „Tierpraxis“ über den vorderen Fenstern
  const signBack = box(2.02, 0.68, 0.08, mat(CLINIC.wallTrim), 0.04);
  signBack.position.set(3.8, 1.55, front + 0.03);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.92, 0.6),
    new THREE.MeshStandardMaterial({ map: signTexture('Tierpraxis'), roughness: 0.8 }),
  );
  sign.position.set(3.8, 1.55, front + 0.075);
  g.add(signBack, sign);

  g.updateMatrixWorld(true);
  const world = (x, z) => new THREE.Vector3(x, 0, z).add(corner);
  return {
    group: g,
    doorHinge,
    // Für das Laufgitter: das Haus als Rechteck in Weltkoordinaten
    obstacles: [{ x0: corner.x + X0, z0: corner.z + Z0, x1: corner.x + X0 + W, z1: corner.z + front }],
    spots: {
      /** vor der Tür: hier geht Clara hinein und kommt wieder heraus */
      door: world(CLINIC_DOOR_X, front + 0.5),
    },
  };
}
