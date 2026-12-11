import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALETTE } from '../core/palette.js';

export const TILE = 1;
export const GRID = 20; // 20 × 20 Felder

// Kleiner fester Zufall, damit die Wiese bei jedem Start gleich aussieht.
function seeded(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** Feld-Koordinate (0…GRID-1) → Weltposition der Feldmitte. */
export function tileCenter(ix, iz) {
  const half = (GRID * TILE) / 2;
  return new THREE.Vector3(ix * TILE - half + TILE / 2, 0, iz * TILE - half + TILE / 2);
}

/** Weltposition → Feld-Koordinate oder null außerhalb. */
export function tileAt(point) {
  const half = (GRID * TILE) / 2;
  const ix = Math.floor((point.x + half) / TILE);
  const iz = Math.floor((point.z + half) / TILE);
  return ix >= 0 && iz >= 0 && ix < GRID && iz < GRID ? { ix, iz } : null;
}

function isPath(ix, iz) {
  // Ein Weg-Kreuz als Platzhalter, bis die echten Orte kommen.
  return ix === 9 || ix === 10 ? iz >= 3 && iz <= 16 : (iz === 9 || iz === 10) && ix >= 3 && ix <= 16;
}

export function buildWorld(scene) {
  const rand = seeded(7);
  const tileH = 0.3;

  // Boden: alle Felder in einem einzigen InstancedMesh (schnell auch auf dem Handy)
  const tileGeo = new RoundedBoxGeometry(TILE * 0.98, tileH, TILE * 0.98, 2, 0.06);
  const tileMat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  const tiles = new THREE.InstancedMesh(tileGeo, tileMat, GRID * GRID);
  tiles.receiveShadow = true;
  const m = new THREE.Matrix4();
  const c = new THREE.Color();
  let i = 0;
  for (let ix = 0; ix < GRID; ix++) {
    for (let iz = 0; iz < GRID; iz++) {
      const p = tileCenter(ix, iz);
      const path = isPath(ix, iz);
      const y = -tileH / 2 + (path ? -0.03 : rand() * 0.03);
      m.makeTranslation(p.x, y, p.z);
      tiles.setMatrixAt(i, m);
      const colors = path ? PALETTE.path : PALETTE.grass;
      tiles.setColorAt(i, c.set(colors[Math.floor(rand() * colors.length)]));
      i++;
    }
  }
  scene.add(tiles);

  // Sockel unter der Wiese, damit die Insel von der Seite Tiefe hat
  const baseGeo = new THREE.BoxGeometry(GRID * TILE, 1.2, GRID * TILE);
  const base = new THREE.Mesh(baseGeo, new THREE.MeshStandardMaterial({ color: PALETTE.grassSide, roughness: 1 }));
  base.position.y = -tileH - 0.6 + 0.01;
  scene.add(base);

  // Platzhalter-Bäume (einfache Formen). Werden in F2 durch KayKit-Modelle ersetzt.
  const trunkGeo = new THREE.CylinderGeometry(0.08, 0.11, 0.5, 8);
  const trunkMat = new THREE.MeshStandardMaterial({ color: PALETTE.trunk, roughness: 0.9 });
  const crownGeo = new THREE.IcosahedronGeometry(0.42, 1);
  const spots = [
    [2, 2], [4, 1], [1, 6], [16, 2], [18, 4], [17, 1], [2, 15], [1, 18], [5, 17],
    [15, 17], [18, 15], [17, 18], [6, 5], [13, 6], [6, 13], [14, 14],
  ];
  for (const [ix, iz] of spots) {
    const p = tileCenter(ix, iz);
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 0.25;
    const crown = new THREE.Mesh(
      crownGeo,
      new THREE.MeshStandardMaterial({
        color: PALETTE.leaves[Math.floor(rand() * PALETTE.leaves.length)],
        roughness: 0.85,
        flatShading: true,
      }),
    );
    crown.position.y = 0.75;
    crown.scale.setScalar(0.85 + rand() * 0.4);
    tree.add(trunk, crown);
    tree.position.copy(p);
    tree.rotation.y = rand() * Math.PI;
    tree.traverse((o) => {
      o.castShadow = true;
      o.receiveShadow = true;
    });
    scene.add(tree);
  }

  // Markierung für das zuletzt angetippte Feld (Grundlage für F4: Clara läuft dorthin)
  const marker = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.4, 32),
    new THREE.MeshBasicMaterial({ color: PALETTE.highlight, transparent: true, opacity: 0, depthWrite: false }),
  );
  marker.rotation.x = -Math.PI / 2;
  marker.position.y = 0.02;
  scene.add(marker);

  return { tiles, marker };
}
