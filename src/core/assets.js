import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { MATERIAL_COLORS } from './palette.js';

// Alle Modelle liegen in public/models/ (Lizenzen: public/models/LICENSES.md).
const BASE = `${import.meta.env.BASE_URL}models/`;

const loader = new GLTFLoader();
const templates = new Map();
const animations = new Map();
const materialCache = new Map();

/** Lädt eine Liste von Modellen ({ key, file }) und meldet den Fortschritt (0…1). */
export async function loadModels(list, onProgress) {
  let done = 0;
  await Promise.all(
    list.map(async ({ key, file }) => {
      const gltf = await loader.loadAsync(BASE + file);
      templates.set(key, gltf.scene);
      animations.set(key, gltf.animations ?? []);
      onProgress?.(++done / list.length);
    }),
  );
}

/** Kopie der Originalszene eines geladenen Modells (ohne Umfärben und Skalieren). */
export function cloneTemplate(key) {
  const t = templates.get(key);
  if (!t) throw new Error(`Modell fehlt: ${key}`);
  return cloneSkinned(t);
}

/** Animationen eines geladenen Modells (z. B. „Walk“, „Idle“), Namen ohne Präfix „Armature|“. */
export function getAnimations(key) {
  return (animations.get(key) ?? []).map((clip) => {
    const c = clip.clone();
    c.name = clip.name.split('|').pop();
    return c;
  });
}

/**
 * Pastell-Version einer Farbe: heller, etwas weniger gesättigt, leicht ins Warme gezogen.
 * Wird für Materialien genutzt, die nicht in MATERIAL_COLORS stehen.
 */
export function pastelize(color) {
  const hsl = {};
  color.getHSL(hsl);
  const out = new THREE.Color().setHSL(hsl.h, Math.min(hsl.s, 0.45) * 0.85, 0.72 + hsl.l * 0.2);
  return out.lerp(new THREE.Color('#ffe9d6'), 0.12);
}

function pastelMaterial(original, tint) {
  const name = original.name.replace(/\.\d+$/, ''); // „Green.001“ → „Green“
  const tinted = tint?.[original.name] ?? tint?.[name]; // genauer Name geht vor
  // Modelle mit Bild-Textur (z. B. der Panda, F-12) behalten ihr Bild, nur etwas weicher im Licht
  if (original.map && !tinted) {
    const key = `map|${original.map.uuid}`;
    if (!materialCache.has(key)) {
      materialCache.set(key, new THREE.MeshStandardMaterial({ name, map: original.map, roughness: 0.92, metalness: 0, side: original.side }));
    }
    return materialCache.get(key);
  }
  const key = `${name}|${original.name}|${tinted ?? ''}`;
  if (!materialCache.has(key)) {
    const hex = tinted ?? MATERIAL_COLORS[name];
    const color = hex ? new THREE.Color(hex) : pastelize(original.color);
    materialCache.set(
      key,
      new THREE.MeshStandardMaterial({ name, color, roughness: 0.92, metalness: 0, side: original.side }),
    );
  }
  return materialCache.get(key);
}

/**
 * Erzeugt eine Kopie eines geladenen Modells: Pastell-Farben, Schatten an,
 * auf die gewünschte Höhe skaliert und mit dem Fuß auf y = 0.
 * @param {string} key
 * @param {object} opts
 * @param {number} [opts.height] Höhe in Welt-Einheiten (1 = ein Feld)
 * @param {number} [opts.width]  stattdessen: größte Breite (für flache Dinge wie Teppiche)
 * @param {object} [opts.tint]   Farben für einzelne Materialien, z. B. { Green: '#f5c4cf' }
 */
export function spawn(key, { height = 1, width, tint } = {}) {
  const template = templates.get(key);
  if (!template) throw new Error(`Modell fehlt: ${key}`);
  const model = cloneSkinned(template); // funktioniert auch für Figuren mit Skelett
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.material = Array.isArray(o.material) ? o.material.map((m) => pastelMaterial(m, tint)) : pastelMaterial(o.material, tint);
    o.castShadow = true;
    o.receiveShadow = true;
    if (o.isSkinnedMesh) o.frustumCulled = false; // Skelett-Figuren nicht wegclippen, wenn sie sich bewegen
  });

  // Figuren mit Skelett: erst Knochen in Position bringen, sonst stimmt die Größe nicht
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    if (o.isSkinnedMesh) {
      o.skeleton.update();
      o.computeBoundingBox();
    }
  });
  const box = new THREE.Box3().setFromObject(model, true);
  const size = box.getSize(new THREE.Vector3());
  const scale = width ? width / Math.max(size.x, size.z) : height / size.y;
  model.scale.multiplyScalar(scale);
  const center = box.getCenter(new THREE.Vector3());

  // In eine Gruppe packen, damit Position/Drehung von außen einfach bleiben.
  const holder = new THREE.Group();
  model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  holder.add(model);
  return holder;
}

/**
 * Flache Dinge wie Teppiche liegen sonst genau auf dem Boden. Dann streiten
 * sich Boden und Teppich, wer vorne ist, und der Teppich flackert beim Bewegen.
 * Darum: ein Stück anheben, immer vor dem Boden zeichnen, keinen eigenen Schatten.
 */
export function layFlat(model, lift = 0.012) {
  model.position.y += lift;
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = false;
    o.receiveShadow = true;
    // Materialien sind zwischen Modellen geteilt, deshalb eine eigene Kopie
    const flat = (m) => {
      const c = m.clone();
      c.polygonOffset = true;
      c.polygonOffsetFactor = -2;
      c.polygonOffsetUnits = -2;
      return c;
    };
    o.material = Array.isArray(o.material) ? o.material.map(flat) : flat(o.material);
  });
  return model;
}
