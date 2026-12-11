import * as THREE from 'three';
import { spawn } from '../core/assets.js';
import { buildCoat, DEFAULT_LOOK, LOOK_MODELS, tintFor } from './look.js';
import { buildExtras } from './extras.js';
import { game } from '../core/save.js';
import { humanClips, WALK_SPEED_PER_HEIGHT } from './humanAnim.js';

// Menschen im Spiel (Clara ab F4, Tierbesitzer ab F6).
// Modelle: Quaternius Ultimate Modular Women/Men (CC0). Sie haben selbst keine Animationen;
// seit F-21 bekommen sie die Bewegungen aus der Universal Animation Library (siehe humanAnim.js).

export const CLARA_MODELS = LOOK_MODELS;

const TURN_SPEED = 10;

export class Person {
  /**
   * @param {object} opts
   * @param {string} opts.key     Modell (aus loadModels)
   * @param {number} opts.height  Größe in Feldern
   * @param {object} opts.tint    Farben je Material
   * @param {number} [opts.speed] Laufgeschwindigkeit in Feldern pro Sekunde
   */
  constructor(scene, position, { key, height, tint, speed = 2.0 }) {
    this.speed = speed;
    this.height = height;
    this.root = new THREE.Group();
    this.root.position.copy(position);
    scene.add(this.root);
    this.setModel(key, tint);

    this.path = [];
    this.heading = 0;
    this.walkBlend = 0;
    this.time = 0;
    this.onArrive = null;
  }

  /** Figur (neu) setzen, z. B. wenn Clara ein anderes Outfit bekommt. */
  setModel(key, tint) {
    if (this.model) this.root.remove(this.model);
    const heading = this.root.rotation.y;
    this.root.rotation.y = 0; // Kittel-Teile werden in Grundhaltung angebaut
    this.model = spawn(key, { height: this.height, tint });
    this.root.add(this.model);
    this.bones = {};
    this.model.traverse((o) => {
      if (o.isBone) this.bones[o.name.replace(/[.:]/g, '')] = o;
    });
    this.rest = {};
    for (const [name, bone] of Object.entries(this.bones)) this.rest[name] = bone.quaternion.clone();
    this.root.rotation.y = heading;

    // Bewegungen (F-21): Stehen und Gehen laufen immer mit und werden überblendet
    this.mixer = new THREE.AnimationMixer(this.model);
    this.clips = humanClips(key);
    this.actions = {};
    for (const [name, clip] of Object.entries(this.clips)) this.actions[name] = this.mixer.clipAction(clip);
    this.idleName = this.idleName ?? 'idle';
    for (const name of ['idle', 'walk', 'talk']) {
      const a = this.actions[name];
      a.play();
      a.setEffectiveWeight(0);
    }
    this.oneShot = null;
    this.mixer.addEventListener('finished', (e) => {
      if (e.action !== this.oneShot?.action) return;
      const done = this.oneShot.onDone;
      e.action.fadeOut(0.25);
      this.oneShot = null;
      done?.();
    });
  }

  /** Ruhe-Bewegung wechseln: 'idle' (stehen) oder 'talk' (beim Erzählen gestikulieren). */
  setIdle(name) {
    this.idleName = this.actions[name] ? name : 'idle';
  }

  /** Einmalige Bewegung abspielen, z. B. 'interact', 'pickUp', 'kneel'. */
  act(name, { onDone, speed = 1 } = {}) {
    const a = this.actions[name];
    if (!a) return onDone?.();
    if (this.oneShot) this.oneShot.action.fadeOut(0.15);
    a.reset();
    a.setLoop(THREE.LoopOnce, 1);
    a.clampWhenFinished = true;
    a.timeScale = speed;
    a.setEffectiveWeight(1);
    a.fadeIn(0.2).play();
    this.oneShot = { action: a, onDone };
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
    if (!this.path.length) onArrive?.();
  }

  /** Sofort in eine Richtung schauen (z. B. zum Gesprächspartner). */
  lookAt(point) {
    this.heading = Math.atan2(point.x - this.root.position.x, point.z - this.root.position.z);
  }

  update(dt) {
    this.time += dt;
    if (this.path.length) {
      const target = this.path[0];
      const to = new THREE.Vector3(target.x - this.root.position.x, 0, target.z - this.root.position.z);
      const dist = to.length();
      const step = this.speed * dt;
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
    }
    this.walkBlend += ((this.path.length ? 1 : 0) - this.walkBlend) * Math.min(1, dt * 8);
    this.root.rotation.y = this.heading;
    this.pose(dt);
  }

  /** Stehen, Gehen und Erzählen je nach Lage überblenden und die Bewegungen weiterlaufen lassen. */
  pose(dt = 0) {
    const w = this.walkBlend;
    const base = 1 - (this.oneShot ? this.oneShot.action.getEffectiveWeight() : 0);
    for (const name of ['idle', 'talk']) {
      this.actions[name].setEffectiveWeight(name === this.idleName ? (1 - w) * base : 0);
    }
    this.actions.walk.setEffectiveWeight(w * base);
    // Schrittlänge passt zur Laufgeschwindigkeit, damit die Füße nicht rutschen;
    // nach oben begrenzt, damit die Beine bei Clara nicht hektisch wirken
    this.actions.walk.timeScale = Math.min(2.2, this.speed / (WALK_SPEED_PER_HEIGHT * this.height));
    this.mixer.update(dt);
  }
}

/** Clara, die Spielfigur. */
export class Clara extends Person {
  constructor(scene, position, look = DEFAULT_LOOK) {
    super(scene, position, { key: `Clara_${look.outfit}`, height: 1.3, tint: tintFor(look), speed: 2.0 });
    this.applyLook(look);
  }

  /** Aussehen übernehmen (F-17): Outfit, Farben, Kittel. */
  applyLook(look) {
    this.look = { ...look };
    this.setModel(`Clara_${look.outfit}`, tintFor(look));
    const heading = this.root.rotation.y;
    this.root.rotation.y = 0;
    if (look.coat) buildCoat(this, look.coatColor);
    // Extras aus dem Dorfladen (F-16): nur, was gekauft ist
    buildExtras(this, (look.extras ?? []).filter((id) => game.owned.includes(id)));
    this.root.rotation.y = heading;
    this.pose();
  }
}

// Früher für die Arm-Haltung per Code gebraucht; bleibt für Tests im Browser erreichbar
export const POSE = { armL: [-1.3, 0, 0], armR: [-1.3, 0, 0] };
