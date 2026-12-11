import * as THREE from 'three';
import { getAnimations, spawn } from '../core/assets.js';

// Hunde im Spiel: Lela, Claras Hund (F5), und Patientenhunde (ab F6).
// Modelle: Quaternius Ultimate Animated Animal Pack (CC0), umgefärbt.

export const LELA_MODELS = [{ key: 'Lela', file: 'animals/ShibaInu.glb' }];

const LELA_TINT = {
  Main: '#e9b67a', // goldenes Fell
  Main_Light: '#fbf0df', // helle Brust und Pfoten
  Black: '#5b4844', // Nase
  Eyes_White: '#ffffff',
};

const WALK_SPEED = 2.1;
const RUN_SPEED = 3.6;
const REPATH_EVERY = 0.4; // Sekunden

export class Dog {
  /**
   * Ein Hund, der einer Person folgt.
   * @param {object} opts
   * @param {string} opts.key            Modell
   * @param {object} opts.tint           Fellfarben
   * @param {number} opts.height
   * @param {number} [opts.keepDistance] so nah bleibt er bei seiner Person
   * @param {boolean} [opts.limp]        humpelt (Patient)
   * @param {object}  [opts.anims]       andere Namen für Animationen (z. B. beim Panda: Gallop → Run)
   * @param {string[]} [opts.hide]       Teile des Modells, die nicht gezeigt werden (z. B. Stirnband)
   */
  constructor(scene, position, nav, { key, tint, height, keepDistance = 1.0, limp = false, anims = {}, hide = [] }) {
    this.anims = anims;
    this.nav = nav;
    this.keepDistance = keepDistance;
    this.startDistance = keepDistance + 0.6;
    this.limp = limp;
    this.limpPhase = 0;
    this.root = new THREE.Group();
    this.model = spawn(key, { height, tint });
    for (const name of hide) {
      const part = this.model.getObjectByName(name);
      if (part) part.visible = false;
    }
    this.root.add(this.model);
    this.root.position.copy(position);
    scene.add(this.root);

    this.mixer = new THREE.AnimationMixer(this.model);
    this.actions = {};
    for (const clip of getAnimations(key)) this.actions[clip.name] = this.mixer.clipAction(clip);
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
    const next = this.actions[this.anims[name] ?? name];
    if (!next || this.current === next) return;
    next.reset().play();
    if (this.current) next.crossFadeFrom(this.current, fade, false);
    this.current = next;
  }

  /** Zu einer Stelle laufen (statt hinterher), z. B. zum Napf. */
  goTo(point, onArrive) {
    this.stay = false;
    this.goal = { position: point.clone(), onArrive };
    this.repathTimer = 0;
    this.path = [];
  }

  /** follow = die Person, der der Hund folgt (hat .position). */
  update(dt, follow) {
    if (this.updateJump(dt)) return;
    if (this.goal) {
      const g = this.goal;
      if (this.root.position.distanceTo(g.position) < 0.2) {
        this.goal = null;
        this.path = [];
        this.stay = true;
        g.onArrive?.();
      } else {
        follow = g;
      }
    }
    if (this.stay) {
      // bleibt, wo er ist (z. B. auf dem Behandlungstisch)
      this.root.rotation.y = this.heading;
      this.model.rotation.z = 0;
      this.model.position.y = 0;
      const moving = ['Walk', 'Gallop', 'Gallop_Jump'].map((n) => this.actions[this.anims[n] ?? n]);
      if (!this.current || moving.includes(this.current)) this.play(this.restAnim ?? 'Idle');
      this.mixer.update(dt);
      return;
    }
    const clara = follow;
    const dist = this.root.position.distanceTo(clara.position);

    // Weg zu Clara neu planen, wenn sie weit genug weg ist
    this.repathTimer -= dt;
    const keep = this.goal ? 0.05 : this.keepDistance;
    if (dist > (this.goal ? 0.1 : this.startDistance) || (this.path.length && dist > keep)) {
      if (this.repathTimer <= 0) {
        this.repathTimer = REPATH_EVERY;
        const path = this.nav.findPath(this.root.position, clara.position);
        this.path = path ? path.slice(1) : [];
      }
    }

    // Nah genug: stehen bleiben
    if (dist <= keep) this.path = [];

    const target = this.path[0];
    if (target) {
      const run = dist > 3 && !this.limp;
      const speed = run ? RUN_SPEED : this.limp ? WALK_SPEED * 0.75 : WALK_SPEED;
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
      if (this.limp) this.limpPhase += dt * 9;
    } else {
      // Steht: schaut zu Clara, ab und zu eine andere Ruhe-Animation
      const look = new THREE.Vector3().subVectors(clara.position, this.root.position);
      if (look.lengthSq() > 0.01) this.turnTowards(Math.atan2(look.x, look.z), dt * 0.5);
      this.idleTimer += dt;
      // Kranke, müde Tiere (F-10) lassen stattdessen den Kopf hängen
      this.play(this.restAnim ?? (this.idleTimer % 12 > 9 ? 'Idle_2' : 'Idle'), 0.4);
    }

    this.root.rotation.y = this.heading;
    // Humpeln: beim Gehen kurz einknicken und zur Seite kippen, Animation etwas langsamer
    const walking = !!target;
    const limpAmount = this.limp && walking ? Math.max(0, Math.sin(this.limpPhase)) : 0;
    this.model.rotation.z = limpAmount * 0.12;
    this.model.position.y = -limpAmount * 0.04;
    this.mixer.update(dt * (this.limp && walking ? 0.75 : 1));
  }

  /** Sofort an eine Stelle setzen (z. B. auf den Behandlungstisch). */
  placeAt(position) {
    this.root.position.copy(position);
    this.path = [];
  }

  /**
   * Springt in einem kleinen Bogen an eine Stelle (z. B. auf den Tisch).
   * stay = danach dort bleiben, statt wieder hinterherzulaufen.
   */
  jumpTo(position, duration = 0.6, { stay = true, height = 0.5, onLand } = {}) {
    this.stay = true;
    this.jump = { from: this.root.position.clone(), to: position.clone(), t: 0, duration, height, stayAfter: stay, onLand };
    this.play('Gallop_Jump', 0.1);
  }

  updateJump(dt) {
    if (!this.jump) return false;
    const j = this.jump;
    j.t = Math.min(1, j.t + dt / j.duration);
    this.root.position.lerpVectors(j.from, j.to, j.t);
    this.root.position.y += Math.sin(j.t * Math.PI) * j.height;
    const dx = j.to.x - j.from.x;
    const dz = j.to.z - j.from.z;
    if (dx * dx + dz * dz > 0.0001) this.turnTowards(Math.atan2(dx, dz), dt);
    this.root.rotation.y = this.heading;
    this.mixer.update(dt);
    if (j.t >= 1) {
      this.jump = null;
      this.stay = j.stayAfter;
      j.onLand?.();
    }
    return true;
  }

  turnTowards(want, dt) {
    let diff = want - this.heading;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.heading += diff * Math.min(1, 9 * dt);
  }
}

/** Lela, Claras Hund: Golden Retriever × Australian Shepherd („Shiba Inu“ golden umgefärbt). */
export class Lela extends Dog {
  constructor(scene, position, nav) {
    super(scene, position, nav, { key: 'Lela', tint: LELA_TINT, height: 0.65 });
  }
}
