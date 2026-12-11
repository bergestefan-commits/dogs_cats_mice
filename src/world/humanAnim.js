import * as THREE from 'three';
import { cloneTemplate, getAnimations } from '../core/assets.js';

// F-21: Echte Bewegungen für die Menschen im Spiel.
// Quelle: Quaternius „Universal Animation Library“ (CC0). Die Bewegungen sind für ein
// anderes Skelett gemacht (Unreal-Mannequin). Wir übertragen sie beim Start einmal
// auf jedes Menschen-Modell („Retargeting“): Für jeden Knochen nehmen wir die Drehung
// gegenüber der T-Haltung der Quelle und wenden sie auf die T-Haltung unserer Figur an.

export const HUMAN_ANIM_MODELS = [{ key: 'UAL', file: 'animations/UAL_Humans.glb' }];

// Quelle (Mannequin) → Ziel (Quaternius Modular Women/Men), Eltern vor Kindern
const BONE_MAP = [
  ['pelvis', 'Hips'],
  ['spine_01', 'Abdomen'],
  ['spine_02', 'Torso'],
  ['spine_03', 'Chest'],
  ['neck_01', 'Neck'],
  ['Head', 'Head'],
  ['clavicle_l', 'ShoulderL'],
  ['upperarm_l', 'UpperArmL'],
  ['lowerarm_l', 'LowerArmL'],
  ['hand_l', 'HandL'],
  ['clavicle_r', 'ShoulderR'],
  ['upperarm_r', 'UpperArmR'],
  ['lowerarm_r', 'LowerArmR'],
  ['hand_r', 'HandR'],
  ['thigh_l', 'UpperLegL'],
  ['calf_l', 'LowerLegL'],
  ['foot_l', 'FootL'],
  ['thigh_r', 'UpperLegR'],
  ['calf_r', 'LowerLegR'],
  ['foot_r', 'FootR'],
];

// Name im Spiel → Clip in der Bibliothek
export const HUMAN_CLIPS = {
  idle: 'Idle_Loop',
  walk: 'Walk_Loop',
  talk: 'Idle_Talking_Loop',
  interact: 'Interact',
  pickUp: 'PickUp_Table',
  kneel: 'Fixing_Kneeling',
};

// Gehgeschwindigkeit der Vorlage: 1,3 m in 1,333 s bei ca. 1,8 m Körpergröße
export const WALK_SPEED_PER_HEIGHT = 1.3 / 1.333 / 1.8;

const FPS = 30;
const cache = new Map();

const bonesByName = (root) => {
  const out = {};
  root.traverse((o) => {
    // Die Bibliothek hat kein Modell mehr, ihre Knochen sind dort einfache Knoten
    const name = o.name.replace(/[.:]/g, '');
    if (o.isBone || !out[name]) out[name] = o;
  });
  return out;
};

const worldQuat = (o) => o.getWorldQuaternion(new THREE.Quaternion());
const worldPos = (o) => o.getWorldPosition(new THREE.Vector3());

/** Blickrichtung eines Skeletts in T-Haltung: aus „links nach rechts“ und „unten nach oben“. */
function facing(b, left, right, hips, head) {
  const side = worldPos(b[right]).sub(worldPos(b[left]));
  const up = worldPos(b[head]).sub(worldPos(b[hips]));
  return new THREE.Vector3().crossVectors(side, up).setY(0).normalize();
}

/**
 * Liefert die Clips (idle, walk, …) passend zum Skelett des Modells `key`.
 * Wird pro Modell nur einmal berechnet.
 */
export function humanClips(key) {
  if (cache.has(key)) return cache.get(key);

  // Quelle vorbereiten: Mannequin in T-Haltung
  const srcClips = getAnimations('UAL');
  const src = cloneTemplate('UAL');
  const srcHolder = new THREE.Group();
  srcHolder.add(src);
  const sb = bonesByName(src);
  const mixer = new THREE.AnimationMixer(src);
  const tpose = mixer.clipAction(srcClips.find((c) => c.name === 'A_TPose'));
  tpose.play();
  mixer.setTime(0);

  // Ziel: frische Kopie des Modells in Grundhaltung (= T-Haltung)
  const tgt = cloneTemplate(key);
  const tb = bonesByName(tgt);
  tgt.updateMatrixWorld(true);

  // Beide Skelette in dieselbe Richtung drehen
  src.updateMatrixWorld(true);
  const fs = facing(sb, 'upperarm_l', 'upperarm_r', 'pelvis', 'Head');
  const ft = facing(tb, 'UpperArmL', 'UpperArmR', 'Hips', 'Head');
  srcHolder.quaternion.setFromUnitVectors(fs, ft);
  srcHolder.updateMatrixWorld(true);

  const map = BONE_MAP.filter(([s, t]) => sb[s] && tb[t]);
  const srcRest = new Map(map.map(([s]) => [s, worldQuat(sb[s]).invert()]));
  const tgtRest = new Map(map.map(([, t]) => [t, worldQuat(tb[t])]));
  const tgtRestLocal = new Map(map.map(([, t]) => [t, tb[t].quaternion.clone()]));

  // Hüfthöhe in beiden Skeletten, um das Auf und Ab der Hüfte umzurechnen
  const footY = (b, l, r) => Math.min(worldPos(b[l]).y, worldPos(b[r]).y);
  const srcHipH = worldPos(sb.pelvis).y - footY(sb, 'foot_l', 'foot_r');
  const tgtHipH = worldPos(tb.Hips).y - footY(tb, 'FootL', 'FootR');
  const hipScale = tgtHipH / srcHipH;
  const srcHipRest = worldPos(sb.pelvis);
  const tgtHipRest = worldPos(tb.Hips);
  const hipParentInv = new THREE.Matrix4().copy(tb.Hips.parent.matrixWorld).invert();
  const hipRestLocal = tb.Hips.position.clone();
  // Bei unseren Figuren hängen die Beine nicht an der Hüfte, sondern am Wurzelknochen.
  // Damit sie beim Hinknien mit nach unten gehen, merken wir uns ihre Lage relativ
  // zur Hüfte und schieben sie in jedem Bild mit.
  const hipInv = new THREE.Matrix4().copy(tb.Hips.matrixWorld).invert();
  const legs = ['UpperLegL', 'UpperLegR'].filter((n) => tb[n] && tb[n].parent !== tb.Hips);
  const legRel = new Map(legs.map((n) => [n, worldPos(tb[n]).applyMatrix4(hipInv)]));
  const legRestLocal = new Map(legs.map((n) => [n, tb[n].position.clone()]));
  tpose.stop();

  const out = {};
  for (const [name, clipName] of Object.entries(HUMAN_CLIPS)) {
    const clip = srcClips.find((c) => c.name === clipName);
    if (!clip) continue;
    mixer.stopAllAction();
    const action = mixer.clipAction(clip);
    action.play();
    const frames = Math.max(2, Math.round(clip.duration * FPS) + 1);
    const times = new Float32Array(frames);
    const quats = new Map(map.map(([, t]) => [t, new Float32Array(frames * 4)]));
    const hipPos = new Float32Array(frames * 3);
    const legPos = new Map(legs.map((n) => [n, new Float32Array(frames * 3)]));
    for (let f = 0; f < frames; f++) {
      const time = Math.min(clip.duration, f / FPS);
      times[f] = time;
      mixer.setTime(time);
      srcHolder.updateMatrixWorld(true);
      // Hüfte: Auf-und-ab-Bewegung, umgerechnet auf die Größe unserer Figur
      const d = worldPos(sb.pelvis).sub(srcHipRest).multiplyScalar(hipScale);
      const p = tgtHipRest.clone().add(d).applyMatrix4(hipParentInv);
      p.toArray(hipPos, f * 3);
      tb.Hips.position.copy(p);
      tb.Hips.updateMatrixWorld(true);
      for (const [s, t] of map) {
        // Drehung gegenüber T-Haltung (in Weltkoordinaten) auf das Ziel übertragen
        const delta = worldQuat(sb[s]).multiply(srcRest.get(s));
        const want = delta.multiply(tgtRest.get(t));
        const parentInv = worldQuat(tb[t].parent).invert();
        tb[t].quaternion.copy(parentInv.multiply(want));
        tb[t].updateMatrixWorld(true);
        if (t === 'Hips') {
          // Beine mit der Hüfte mitführen (siehe oben)
          for (const n of legs) {
            const pos = legRel.get(n).clone().applyMatrix4(tb.Hips.matrixWorld);
            tb[n].position.copy(pos.applyMatrix4(new THREE.Matrix4().copy(tb[n].parent.matrixWorld).invert()));
            tb[n].updateMatrixWorld(true);
            tb[n].position.toArray(legPos.get(n), f * 3);
          }
        }
        tb[t].quaternion.toArray(quats.get(t), f * 4);
      }
    }
    // Ziel wieder in Grundhaltung
    for (const [, t] of map) tb[t].quaternion.copy(tgtRestLocal.get(t));
    tb.Hips.position.copy(hipRestLocal);
    for (const n of legs) tb[n].position.copy(legRestLocal.get(n));
    tgt.updateMatrixWorld(true);

    const tracks = map.map(([, t]) => new THREE.QuaternionKeyframeTrack(`${t}.quaternion`, times, quats.get(t)));
    tracks.push(new THREE.VectorKeyframeTrack('Hips.position', times, hipPos));
    for (const n of legs) tracks.push(new THREE.VectorKeyframeTrack(`${n}.position`, times, legPos.get(n)));
    out[name] = new THREE.AnimationClip(name, clip.duration, tracks);
    action.stop();
  }
  cache.set(key, out);
  return out;
}
