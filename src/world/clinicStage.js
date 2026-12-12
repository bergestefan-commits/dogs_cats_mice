import * as THREE from 'three';
import { buildClinic, CLINIC_SIZE } from './clinic.js';
import { NavGrid } from './nav.js';
import { addLights } from './stage.js';

// Die Praxis von innen als eigene Szene (F-37). Der Raum liegt in der Mitte der Szene,
// außen herum ist nichts: Clara kommt durch die Tür herein und geht durch sie wieder hinaus.

const NAV_SIZE = 10;

export function buildClinicStage() {
  const scene = new THREE.Scene();
  addLights(scene, NAV_SIZE);
  const { w, d } = CLINIC_SIZE;
  const origin = new THREE.Vector3(-w / 2, 0, -d / 2);
  const clinic = buildClinic(scene, origin);

  // Laufgitter: nur der Raum ist begehbar, Wände und Möbel sperren
  const nav = new NavGrid(NAV_SIZE, 0.25);
  const H = NAV_SIZE / 2;
  const x0 = origin.x;
  const z0 = origin.z;
  const x1 = origin.x + w;
  const z1 = origin.z + d;
  nav.blockRect(-H, -H, x0, H, 0); // links
  nav.blockRect(x1, -H, H, H, 0); // rechts
  nav.blockRect(-H, -H, H, z0, 0); // hinten
  nav.blockRect(-H, z1, H, H, 0); // vorne
  for (const o of clinic.obstacles) nav.blockObject(o, 0.12);

  return {
    scene,
    nav,
    clinic,
    // Bereich, in dem die Kamera bleiben darf
    bounds: new THREE.Box2(new THREE.Vector2(x0 + 0.5, z0 + 0.5), new THREE.Vector2(x1 - 0.5, z1 - 0.5)),
    /** Ist der Punkt im Raum? (Antippen außerhalb wird ignoriert) */
    inside: (p) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1,
  };
}
