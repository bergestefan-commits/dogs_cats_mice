import * as THREE from 'three';

// Aussehen von Clara (F-17): Outfit (bringt die Frisur mit), Farben für Haare, Haut,
// Kleidung und Kittel. Wird im Browser gespeichert.

const KEY = 'hkm.look';

/** Outfits = Quaternius-Figuren. Welche Materialien zu welchem Teil gehören. */
export const OUTFITS = {
  Casual: {
    file: 'characters/Casual.glb',
    icon: '👕',
    name: 'Hose & Shirt',
    parts: { hair: ['Hair_Blond'], skin: ['Skin'], top: ['White'], bottom: ['Orange'], shoes: ['Grey'] },
    fixed: { Brown: '#5b4038', Hair_Brown: '#5b4038' },
  },
  Formal: {
    file: 'characters/Formal.glb',
    icon: '👗',
    name: 'Kleid',
    parts: { hair: ['Red'], skin: ['Skin'], top: ['LimeGreen'], bottom: [], shoes: [] },
    fixed: { Gold: '#f3d9a4', Brown: '#5b4038' },
  },
  Suit: {
    file: 'characters/Suit.glb',
    icon: '🧥',
    name: 'Schick',
    parts: { hair: ['Hair_Blond'], skin: ['Skin'], top: ['Black'], bottom: [], shoes: [] },
    fixed: { White: '#fbfaf6', Brown: '#5b4038', Hair_Brown: '#5b4038' },
  },
};

export const LOOK_MODELS = Object.entries(OUTFITS).map(([id, o]) => ({ key: `Clara_${id}`, file: o.file }));

export const HAIR_COLORS = ['#f3dc9b', '#d9a866', '#a8744f', '#8f6248', '#5b4038', '#3a2e2c', '#d9776d', '#f2a9c4', '#b9a3e3'];
export const SKIN_TONES = ['#f8dcc8', '#f3cdb3', '#e6b48f', '#c98d66', '#9c6646', '#6e4631'];
export const CLOTH_COLORS = ['#fbfaf6', '#f2b49a', '#f2a9c4', '#b9a3e3', '#9fb6d6', '#9fd3b8', '#f7d58c', '#8f9bb3', '#d9776d'];
export const COAT_COLORS = ['#fbfaf6', '#f6c9d4', '#c4e6d6', '#c8daf0', '#ddd0f2', '#f7e3a8'];

export const DEFAULT_LOOK = {
  outfit: 'Casual',
  hair: '#8f6248',
  skin: '#f3cdb3',
  top: '#fbfaf6',
  bottom: '#f2b49a',
  shoes: '#9fb6d6',
  coat: true,
  coatColor: '#fbfaf6',
};

/** Gespeichertes Aussehen oder null, wenn Clara noch nie erstellt wurde. */
export function loadLook() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const look = { ...DEFAULT_LOOK, ...JSON.parse(raw) };
    if (!OUTFITS[look.outfit]) look.outfit = DEFAULT_LOOK.outfit;
    return look;
  } catch {
    return null;
  }
}

export function saveLook(look) {
  try {
    localStorage.setItem(KEY, JSON.stringify(look));
  } catch {
    /* privates Surfen: dann nur für diese Runde */
  }
}

/** Farben je Material für spawn(). */
export function tintFor(look) {
  const o = OUTFITS[look.outfit];
  const tint = { ...o.fixed };
  for (const [part, mats] of Object.entries(o.parts)) for (const m of mats) tint[m] = look[part];
  return tint;
}

/**
 * Kittel: offener Mantel über dem Oberkörper, kurze Ärmel und ein Saum bis übers Knie.
 * Die Teile hängen an den Knochen und bewegen sich mit.
 * @param {import('./clara.js').Person} person
 */
export function buildCoat(person, color) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide });
  const b = person.bones;
  const root = person.root;
  root.updateMatrixWorld(true);
  const local = (bone) => root.worldToLocal(bone.getWorldPosition(new THREE.Vector3()));
  const hips = local(b.Hips);
  const neck = local(b.Neck);
  const knee = local(b.LowerLegL);
  const s = (neck.y - knee.y) / 0.67; // Maße passend zur Figurgröße
  const gap = 0.7; // vorne offen
  const parts = [];

  // Teil in Root-Koordinaten aufbauen, dann an den Knochen hängen (attach behält die Lage)
  const add = (geo, bone, setup) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    setup(m);
    root.add(m);
    m.updateMatrixWorld(true);
    bone.attach(m);
    parts.push(m);
  };

  // Oberteil: von den Schultern bis zur Hüfte, vorne offen
  const topH = neck.y - 0.06 * s - hips.y;
  add(new THREE.CylinderGeometry(0.105 * s, 0.128 * s, topH, 16, 1, true, gap / 2, Math.PI * 2 - gap), b.Chest, (m) => {
    m.position.set(0, hips.y + topH / 2, hips.z);
    m.scale.z = 0.72;
  });
  // Schultern
  add(new THREE.CylinderGeometry(0.055 * s, 0.105 * s, 0.03 * s, 16, 1, true, gap / 2, Math.PI * 2 - gap), b.Chest, (m) => {
    m.position.set(0, hips.y + topH + 0.015 * s, hips.z);
    m.scale.z = 0.72;
  });
  // Saum: von der Hüfte bis übers Knie, leicht ausgestellt
  const top = hips.y + 0.04 * s;
  const skirtH = top - (knee.y - 0.03 * s);
  add(new THREE.CylinderGeometry(0.128 * s, 0.2 * s, skirtH, 16, 1, true, gap / 2, Math.PI * 2 - gap), b.Hips, (m) => {
    m.position.set(0, top - skirtH / 2, hips.z);
    m.scale.z = 0.72;
  });
  // Kurze Ärmel an den Oberarmen
  for (const side of ['L', 'R']) {
    const a = local(b[`UpperArm${side}`]);
    const dir = local(b[`LowerArm${side}`]).sub(a);
    const len = dir.length() * 0.7;
    dir.normalize();
    add(new THREE.CylinderGeometry(0.04 * s, 0.05 * s, len, 10, 1, true), b[`UpperArm${side}`], (m) => {
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      m.position.copy(a).addScaledVector(dir, len / 2);
    });
  }
  return parts;
}
