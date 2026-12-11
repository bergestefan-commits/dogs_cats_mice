import * as THREE from 'three';
import { spawn } from '../core/assets.js';

// Clara, die Spielfigur (F4). Modell: Quaternius Ultimate Modular Women „Casual“ (CC0).
// Das Modell hat keine Animationen, darum bewegen wir Arme und Beine selbst (prozedural).

export const CLARA_MODELS = [{ key: 'Clara', file: 'characters/Casual.glb' }];

const HEIGHT = 1.3;
const SPEED = 2.0; // Felder pro Sekunde
const TURN_SPEED = 10;

// Farben für Clara: weißer Kittel, Jeans, braune Haare
const CLARA_TINT = {
  White: '#fbfaf6',
  Grey: '#9fb6d6',
  Orange: '#f2b49a',
  Brown: '#a8806a',
  Hair_Blond: '#8f6248',
  Hair_Brown: '#8f6248',
  Skin: '#f3cdb3',
};

export class Clara {
  constructor(scene, position) {
    this.root = new THREE.Group();
    this.model = spawn('Clara', { height: HEIGHT, tint: CLARA_TINT });
    this.root.add(this.model);
    this.root.position.copy(position);
    scene.add(this.root);

    this.bones = {};
    this.model.traverse((o) => {
      if (o.isBone) this.bones[o.name.replace(/[.:]/g, '')] = o;
    });
    this.rest = {};
    for (const [name, bone] of Object.entries(this.bones)) this.rest[name] = bone.quaternion.clone();

    this.path = [];
    this.heading = 0;
    this.walkPhase = 0;
    this.walkBlend = 0;
    this.time = 0;
    this.onArrive = null;
  }

  get position() {
    return this.root.position;
  }

  get isWalking() {
    return this.path.length > 0;
  }

  walkPath(points, onArrive) {
    this.path = points.slice(1).map((p) => p.clone());
    this.onArrive = onArrive ?? null;
  }

  update(dt) {
    this.time += dt;
    if (this.path.length) {
      const target = this.path[0];
      const to = new THREE.Vector3(target.x - this.root.position.x, 0, target.z - this.root.position.z);
      const dist = to.length();
      const step = SPEED * dt;
      if (dist <= step) {
        this.root.position.x = target.x;
        this.root.position.z = target.z;
        this.path.shift();
        if (!this.path.length) this.onArrive?.();
      } else {
        to.multiplyScalar(step / dist);
        this.root.position.add(to);
      }
      if (dist > 0.001) {
        const want = Math.atan2(to.x, to.z);
        let diff = want - this.heading;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        this.heading += diff * Math.min(1, TURN_SPEED * dt);
      }
      this.walkPhase += dt * SPEED * 4.2;
    }
    this.walkBlend += ((this.path.length ? 1 : 0) - this.walkBlend) * Math.min(1, dt * 8);
    this.root.rotation.y = this.heading;
    this.pose();
  }

  /** Arme runter, beim Laufen Arme und Beine schwingen, im Stehen leicht atmen. */
  pose() {
    const b = this.bones;
    const w = this.walkBlend;
    const s = Math.sin(this.walkPhase);
    const set = (name, x = 0, y = 0, z = 0) => {
      const bone = b[name];
      if (!bone) return;
      bone.quaternion.copy(this.rest[name]).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)));
    };
    const breathe = Math.sin(this.time * 2) * 0.02 * (1 - w);
    set('UpperArmL', ...ARM_DOWN_L(s * 0.35 * w));
    set('UpperArmR', ...ARM_DOWN_R(s * 0.35 * w));
    set('LowerArmL', ...ELBOW_L(0.15 + 0.15 * w));
    set('LowerArmR', ...ELBOW_R(0.15 + 0.15 * w));
    set('UpperLegL', ...LEG(s * 0.35 * w));
    set('UpperLegR', ...LEG(-s * 0.35 * w));
    set('LowerLegL', ...KNEE(Math.max(0, -s) * 0.5 * w));
    set('LowerLegR', ...KNEE(Math.max(0, s) * 0.5 * w));
    set('Chest', breathe, 0, 0);
    this.model.position.y = Math.abs(Math.cos(this.walkPhase)) * 0.03 * w;
  }
}

// Achsen der Quaternius-Knochen (durch Ausprobieren bestimmt)
// x senkt den Arm aus der T-Haltung, z schwingt ihn vor und zurück
// (bei beiden Armen gleiches Vorzeichen = gegenläufig, wie beim Gehen)
export const POSE = { armL: [-1.3, 0, 0], armR: [-1.3, 0, 0] };
const ARM_DOWN_L = (swing) => [POSE.armL[0], POSE.armL[1], POSE.armL[2] + swing];
const ARM_DOWN_R = (swing) => [POSE.armR[0], POSE.armR[1], POSE.armR[2] + swing];
const ELBOW_L = (bend) => [-bend, 0, 0];
const ELBOW_R = (bend) => [-bend, 0, 0];
const LEG = (swing) => [swing, 0, 0];
const KNEE = (bend) => [-bend, 0, 0];
