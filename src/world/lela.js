import * as THREE from 'three';
import { getAnimations, spawn } from '../core/assets.js';

// Lela, Claras Hund (F5): Golden Retriever × Australian Shepherd.
// Modell: Quaternius „Shiba Inu“ (CC0) aus dem Ultimate Animated Animal Pack, umgefärbt.

export const LELA_MODELS = [{ key: 'Lela', file: 'animals/ShibaInu.glb' }];

const LELA_TINT = {
  Main: '#e9b67a', // goldenes Fell
  Main_Light: '#fbf0df', // helle Brust und Pfoten
  Black: '#5b4844', // Nase
  Eyes_White: '#ffffff',
};

const HEIGHT = 0.65;
const KEEP_DISTANCE = 1.0; // so nah bleibt Lela bei Clara
const START_DISTANCE = 1.6; // ab hier läuft sie wieder los
const WALK_SPEED = 2.1;
const RUN_SPEED = 3.6;
const REPATH_EVERY = 0.4; // Sekunden

export class Lela {
  constructor(scene, position, nav) {
    this.nav = nav;
    this.root = new THREE.Group();
    this.model = spawn('Lela', { height: HEIGHT, tint: LELA_TINT });
    this.root.add(this.model);
    this.root.position.copy(position);
    scene.add(this.root);

    this.mixer = new THREE.AnimationMixer(this.model);
    this.actions = {};
    for (const clip of getAnimations('Lela')) this.actions[clip.name] = this.mixer.clipAction(clip);
    this.current = null;
    this.play('Idle');

    this.path = [];
    this.heading = Math.PI * 0.75;
    this.repathTimer = 0;
    this.speed = 0;
    this.idleTimer = 0;
  }

  get position() {
    return this.root.position;
  }

  play(name, fade = 0.25) {
    const next = this.actions[name];
    if (!next || this.current === next) return;
    next.reset().play();
    if (this.current) next.crossFadeFrom(this.current, fade, false);
    this.current = next;
  }

  update(dt, clara) {
    const dist = this.root.position.distanceTo(clara.position);

    // Weg zu Clara neu planen, wenn sie weit genug weg ist
    this.repathTimer -= dt;
    if (dist > START_DISTANCE || (this.path.length && dist > KEEP_DISTANCE)) {
      if (this.repathTimer <= 0) {
        this.repathTimer = REPATH_EVERY;
        const path = this.nav.findPath(this.root.position, clara.position);
        this.path = path ? path.slice(1) : [];
      }
    }

    // Nah genug: stehen bleiben
    if (dist <= KEEP_DISTANCE) this.path = [];

    const target = this.path[0];
    if (target) {
      const run = dist > 3;
      const speed = run ? RUN_SPEED : WALK_SPEED;
      const to = new THREE.Vector3(target.x - this.root.position.x, 0, target.z - this.root.position.z);
      const d = to.length();
      const step = speed * dt;
      if (d <= step) {
        this.root.position.x = target.x;
        this.root.position.z = target.z;
        this.path.shift();
      } else {
        this.root.position.addScaledVector(to, step / d);
      }
      if (d > 0.001) this.turnTowards(Math.atan2(to.x, to.z), dt);
      this.play(run ? 'Gallop' : 'Walk');
      this.idleTimer = 0;
    } else {
      // Steht: schaut zu Clara, ab und zu eine andere Ruhe-Animation
      const look = new THREE.Vector3().subVectors(clara.position, this.root.position);
      if (look.lengthSq() > 0.01) this.turnTowards(Math.atan2(look.x, look.z), dt * 0.5);
      this.idleTimer += dt;
      this.play(this.idleTimer % 12 > 9 ? 'Idle_2' : 'Idle', 0.4);
    }

    this.root.rotation.y = this.heading;
    this.mixer.update(dt);
  }

  turnTowards(want, dt) {
    let diff = want - this.heading;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.heading += diff * Math.min(1, 9 * dt);
  }
}
