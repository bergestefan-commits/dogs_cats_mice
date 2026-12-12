import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALETTE, LEAF_TINTS } from '../core/palette.js';
import { spawn } from '../core/assets.js';
import { CLINIC_SIZE } from './clinic.js';
import { buildClinicOutside, CLINIC_DOOR_X } from './clinicOutside.js';
import { NavGrid } from './nav.js';
import { buildHome, HOME_TILE, inHomeArea, isHomePath } from './home.js';
import { buildShop, SHOP_TILE, inShopArea, isShopPath } from './shop.js';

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

// Tierpraxis: hintere linke Ecke auf Feld (11, 12). Seit F-37 ein geschlossenes Haus,
// die Tür ist vorne (zur Kamera hin), der Weg führt vom großen Weg dorthin.
export const CLINIC_TILE = { ix: 11, iz: 12 };
const CLINIC_DOOR_IX = CLINIC_TILE.ix + Math.floor(CLINIC_DOOR_X);
const CLINIC_PATH_IZ = CLINIC_TILE.iz + CLINIC_SIZE.d;
const inClinicArea = (ix, iz) =>
  ix >= CLINIC_TILE.ix - 1 && ix <= CLINIC_TILE.ix + CLINIC_SIZE.w && iz >= CLINIC_TILE.iz - 1 && iz <= CLINIC_TILE.iz + CLINIC_SIZE.d;

function isPath(ix, iz) {
  if (iz === CLINIC_PATH_IZ && ix >= 9 && ix <= CLINIC_DOOR_IX) return true; // Weg zur Praxistür
  if (isHomePath(ix, iz)) return true; // Weg zu Claras Haustür
  if (isShopPath(ix, iz)) return true; // Weg zum Dorfladen

  // Ein Weg-Kreuz als Platzhalter, bis die echten Orte kommen.
  return ix === 9 || ix === 10 ? iz >= 3 && iz <= 16 : (iz === 9 || iz === 10) && ix >= 3 && ix <= 16;
}

// Welche Modelle das Spielfeld braucht (Dateien in public/models/nature/)
export const NATURE_MODELS = [
  'CommonTree_1', 'CommonTree_2', 'CommonTree_3', 'CommonTree_4', 'CommonTree_5',
  'BirchTree_1', 'BirchTree_2', 'BirchTree_3',
  'Bush_1', 'Bush_2', 'BushBerries_1', 'BushBerries_2',
  'Flowers', 'Grass', 'Grass_2', 'Plant_1',
  'Rock_1', 'Rock_2', 'Rock_3', 'Rock_Moss_1', 'TreeStump', 'WoodLog',
].map((name) => ({ key: name, file: `nature/${name}.glb` }));

// Kleinkram, um den Clara herumläuft (Blumen und Gras kann man durchlaufen)
const SOLID_SMALL = new Set(['Rock_2', 'Rock_Moss_1', 'TreeStump', 'WoodLog']);

const pick = (rand, list) => list[Math.floor(rand() * list.length)];

function place(scene, model, ix, iz, rand, jitter = 0.25) {
  const p = tileCenter(ix, iz);
  model.position.set(p.x + (rand() - 0.5) * jitter, 0, p.z + (rand() - 0.5) * jitter);
  model.rotation.y = rand() * Math.PI * 2;
  scene.add(model);
  return model;
}

function placeNature(scene, rand) {
  const obstacles = [];
  const used = new Set();
  const free = (ix, iz) => !isPath(ix, iz) && !inClinicArea(ix, iz) && !inHomeArea(ix, iz) && !inShopArea(ix, iz) && !used.has(`${ix},${iz}`);
  const take = (ix, iz) => used.add(`${ix},${iz}`);

  // Bäume: vor allem am Rand, damit die Mitte für Praxis und Haus frei bleibt
  const treeSpots = [
    [1, 1], [3, 0], [0, 4], [5, 1], [16, 1], [18, 3], [19, 0], [14, 0], [1, 16], [0, 19], [3, 18], [6, 19],
    [16, 18], [19, 16], [18, 19], [13, 19], [0, 9], [19, 11], [1, 12], [18, 7], [7, 3], [12, 16], [6, 13], [14, 5],
  ];
  for (const [ix, iz] of treeSpots) {
    if (!free(ix, iz)) continue;
    take(ix, iz);
    const birch = rand() < 0.3;
    const key = birch ? pick(rand, ['BirchTree_1', 'BirchTree_2', 'BirchTree_3']) : pick(rand, ['CommonTree_1', 'CommonTree_2', 'CommonTree_3', 'CommonTree_4', 'CommonTree_5']);
    const leaf = pick(rand, LEAF_TINTS);
    const tree = spawn(key, { height: (birch ? 2.3 : 2.0) + rand() * 0.6, tint: { Green: leaf, DarkGreen: leaf } });
    place(scene, tree, ix, iz, rand);
    obstacles.push({ object: tree, trunk: true });
  }

  // Büsche entlang der Wege
  for (let n = 0; n < 22; n++) {
    const along = 3 + Math.floor(rand() * 14);
    const side = rand() < 0.5 ? 8 : 11;
    const [ix, iz] = rand() < 0.5 ? [side, along] : [along, side];
    if (!free(ix, iz)) continue;
    take(ix, iz);
    const berries = rand() < 0.35;
    const bush = spawn(berries ? pick(rand, ['BushBerries_1', 'BushBerries_2']) : pick(rand, ['Bush_1', 'Bush_2']), {
      height: 0.5 + rand() * 0.2,
    });
    obstacles.push({ object: place(scene, bush, ix, iz, rand, 0.3) });
  }

  // Blumen, Gras, Steine und Kleinkram über die Wiese verteilt
  const small = [
    { key: 'Flowers', h: 0.5, n: 55 },
    { key: 'Grass', h: 0.32, n: 30 },
    { key: 'Grass_2', h: 0.32, n: 30 },
    { key: 'Plant_1', h: 0.3, n: 10 },
    { key: 'Rock_1', h: 0.25, n: 5 },
    { key: 'Rock_2', h: 0.3, n: 4 },
    { key: 'Rock_Moss_1', h: 0.3, n: 4 },
    { key: 'Rock_3', h: 0.25, n: 3 },
    { key: 'TreeStump', h: 0.35, n: 2 },
    { key: 'WoodLog', h: 0.3, n: 2 },
  ];
  const flowerTints = [{}, { Cyan: '#f6b8cf' }, { Cyan: '#fff0b3' }, { Cyan: '#bfe3f5' }];
  for (const { key, h, n } of small) {
    for (let k = 0; k < n; k++) {
      const ix = Math.floor(rand() * GRID);
      const iz = Math.floor(rand() * GRID);
      if (isPath(ix, iz) || inClinicArea(ix, iz) || inHomeArea(ix, iz) || inShopArea(ix, iz)) continue;
      const tint = key === 'Flowers' ? pick(rand, flowerTints) : undefined;
      const m = place(scene, spawn(key, { height: h * (0.8 + rand() * 0.4), tint }), ix, iz, rand, 0.8);
      if (SOLID_SMALL.has(key)) obstacles.push({ object: m });
    }
  }
  return obstacles;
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

  const natureObstacles = placeNature(scene, rand);
  const corner = tileCenter(CLINIC_TILE.ix, CLINIC_TILE.iz).add(new THREE.Vector3(-TILE / 2, 0, -TILE / 2));
  const clinic = buildClinicOutside(scene, corner);
  const homeCorner = tileCenter(HOME_TILE.ix, HOME_TILE.iz).add(new THREE.Vector3(-TILE / 2, 0, -TILE / 2));
  const home = buildHome(scene, homeCorner);
  const shopCorner = tileCenter(SHOP_TILE.ix, SHOP_TILE.iz).add(new THREE.Vector3(-TILE / 2, 0, -TILE / 2));
  const shop = buildShop(scene, shopCorner);

  // Laufgitter: Bäume (nur Stamm), Büsche, Steine, Wände und Möbel sperren
  const nav = new NavGrid(GRID * TILE, 0.25);
  for (const { object, trunk } of natureObstacles) {
    if (trunk) {
      const p = object.position;
      nav.blockRect(p.x - 0.15, p.z - 0.15, p.x + 0.15, p.z + 0.15, 0.1);
    } else {
      nav.blockObject(object, 0.05);
    }
  }
  for (const r of [...clinic.obstacles, ...home.obstacles, ...shop.obstacles]) nav.blockRect(r.x0, r.z0, r.x1, r.z1, 0.12);
  nav.blockRect(home.spots.bowl.x - 0.15, home.spots.bowl.z - 0.15, home.spots.bowl.x + 0.15, home.spots.bowl.z + 0.15, 0.05);

  // Markierung für das zuletzt angetippte Feld (Grundlage für F4: Clara läuft dorthin)
  const marker = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.4, 32),
    new THREE.MeshBasicMaterial({ color: PALETTE.highlight, transparent: true, opacity: 0, depthWrite: false }),
  );
  marker.rotation.x = -Math.PI / 2;
  marker.position.y = 0.02;
  scene.add(marker);

  return { tiles, marker, clinic, home, shop, nav };
}
