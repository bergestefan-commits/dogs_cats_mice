import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Dorfladen (F-15): ein Marktstand mit gestreiftem Dach, Theke und Regal voller Sachen.
// Selbst gebaut, im Stil von Praxis und Häuschen.

export const SHOP_TILE = { ix: 4, iz: 12 }; // hintere linke Ecke
export const SHOP_SIZE = { w: 4, d: 2 };
export const SHOP_PATH_IZ = 15;

const C = {
  wood: '#e6cba9',
  woodDark: '#c9a88c',
  counter: '#fbe7d3',
  stripeA: '#f6c9d4',
  stripeB: '#fffaf2',
  sign: '#fff6e6',
  signText: '#b07a63',
};

export const inShopArea = (ix, iz) =>
  ix >= SHOP_TILE.ix - 1 && ix <= SHOP_TILE.ix + SHOP_SIZE.w && iz >= SHOP_TILE.iz - 1 && iz <= SHOP_TILE.iz + SHOP_SIZE.d + 1;

/** Weg vom Laden zum großen Weg. */
export const isShopPath = (ix, iz) => iz === SHOP_PATH_IZ && ix >= SHOP_TILE.ix && ix <= 8;

const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0 });

function box(w, h, d, color, radius = 0.03) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, radius), mat(color));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function signTexture(text) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = C.sign;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = C.signText;
  g.font = 'bold 70px "Trebuchet MS", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * @param {THREE.Scene} scene
 * @param {THREE.Vector3} corner  Weltposition der hinteren linken Ecke
 */
export function buildShop(scene, corner) {
  const g = new THREE.Group();
  g.position.copy(corner);
  scene.add(g);

  const W = 3.2;
  const x0 = 0.4;
  const cx = x0 + W / 2;
  const backZ = 0.35;
  const frontZ = 1.75;

  // Rückwand mit Regal
  const back = box(W, 1.6, 0.12, C.woodDark);
  back.position.set(cx, 0.8, backZ);
  g.add(back);
  for (const y of [0.55, 1.05]) {
    const shelf = box(W - 0.2, 0.06, 0.34, C.wood);
    shelf.position.set(cx, y, backZ + 0.22);
    g.add(shelf);
  }
  // Sachen im Regal: Dosen, Bälle, Knochen, Fläschchen
  const goods = [
    ['can', '#f2b49a'], ['can', '#9fd3b8'], ['ball', '#f7d58c'], ['bone', '#fff6e6'], ['bottle', '#b9a3e3'],
    ['ball', '#f2a9c4'], ['can', '#9fb6d6'], ['bottle', '#9fd3b8'], ['bone', '#fff6e6'], ['ball', '#9fb6d6'],
  ];
  goods.forEach(([type, color], i) => {
    const row = i % 2;
    const x = x0 + 0.3 + Math.floor(i / 2) * 0.62 + row * 0.2;
    const y = (row ? 1.08 : 0.58) + 0.03;
    let m;
    if (type === 'can') m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 14), mat(color));
    if (type === 'ball') m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), mat(color));
    if (type === 'bottle') m = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.12, 4, 10), mat(color));
    if (type === 'bone') {
      m = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.18, 4, 8), mat(color));
      m.rotation.z = Math.PI / 2;
    }
    m.position.set(x, y + (type === 'ball' ? 0.1 : 0.09), backZ + 0.22);
    m.castShadow = true;
    g.add(m);
  });

  // Pfosten und gestreiftes Dach
  for (const px of [x0 + 0.06, x0 + W - 0.06]) {
    for (const pz of [backZ, frontZ]) {
      const post = box(0.1, 2.0, 0.1, C.wood);
      post.position.set(px, 1.0, pz);
      g.add(post);
    }
  }
  const stripes = 8;
  const roofTilt = 0.32;
  const roofDepth = frontZ - backZ + 0.5;
  for (let i = 0; i < stripes; i++) {
    const s = box(W / stripes + 0.01, 0.06, roofDepth, i % 2 ? C.stripeB : C.stripeA, 0.02);
    s.rotation.x = roofTilt;
    s.position.set(x0 + (i + 0.5) * (W / stripes), 2.05, (backZ + frontZ) / 2 + 0.1);
    g.add(s);
  }
  // Volant vorne
  for (let i = 0; i < stripes * 2; i++) {
    const v = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.16, 3), mat(i % 2 ? C.stripeB : C.stripeA));
    v.rotation.x = Math.PI;
    v.position.set(x0 + (i + 0.5) * (W / (stripes * 2)), 1.88 - Math.sin(roofTilt) * 0.05, frontZ + 0.42);
    g.add(v);
  }

  // Theke vorne
  const counter = box(W - 0.3, 0.85, 0.4, C.counter, 0.05);
  counter.position.set(cx, 0.425, frontZ - 0.05);
  g.add(counter);
  const top = box(W - 0.2, 0.06, 0.5, C.wood, 0.02);
  top.position.set(cx, 0.88, frontZ - 0.05);
  g.add(top);
  // Kiste mit Äpfeln auf der Theke
  const crate = box(0.4, 0.14, 0.28, C.woodDark, 0.02);
  crate.position.set(x0 + 0.6, 0.98, frontZ - 0.05);
  g.add(crate);
  for (let i = 0; i < 4; i++) {
    const a = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat(i % 2 ? '#f28b9b' : '#b5d98f'));
    a.position.set(x0 + 0.48 + (i % 2) * 0.12, 1.07, frontZ - 0.1 + Math.floor(i / 2) * 0.1);
    g.add(a);
  }

  // Schild
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshStandardMaterial({ map: signTexture('Dorfladen') }));
  sign.position.set(cx, 2.35, frontZ + 0.5);
  sign.rotation.x = -0.15;
  g.add(sign);

  const world = (v) => v.clone().add(corner);
  return {
    group: g,
    counter,
    obstacles: [{ x0: corner.x + x0 - 0.05, z0: corner.z + backZ - 0.1, x1: corner.x + x0 + W + 0.05, z1: corner.z + frontZ + 0.2 }],
    spots: {
      customer: world(new THREE.Vector3(x0 + W - 0.3, 0, frontZ + 0.8)),
      // Frau Lind steht neben dem Stand (unter dem Dach sähe man sie von oben nicht)
      keeper: world(new THREE.Vector3(x0 + W + 0.45, 0, frontZ + 0.2)),
      counter: world(new THREE.Vector3(cx, 0, frontZ)),
    },
  };
}
