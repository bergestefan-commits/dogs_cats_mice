import * as THREE from 'three';

// Tür, die aufgeht, wenn jemand davorsteht, und wieder zufällt (F-23).
// Die Tür hängt an einem Scharnier (Gruppe an der Türkante), das sich um y dreht.

const SPEED = 4; // wie schnell die Tür schwingt
const NEAR = 1.0; // ab diesem Abstand zur Tür geht sie auf

export class SwingDoor {
  /**
   * @param {THREE.Object3D} hinge  Gruppe am Scharnier
   * @param {number} openAngle      Drehung im offenen Zustand (Vorzeichen = Richtung)
   * @param {THREE.Vector3[]} spots Weltpunkte vor/hinter der Tür, an denen sie aufgehen soll
   */
  constructor(hinge, openAngle, spots) {
    this.hinge = hinge;
    this.openAngle = openAngle;
    this.spots = spots;
    this.amount = 0; // 0 = zu, 1 = offen
  }

  get isOpen() {
    return this.amount > 0.95;
  }

  /** who = Liste von Dingen mit .position (Clara, Lela, Besitzer, Tiere). */
  update(dt, who) {
    const near = who.some((w) => w && w.root?.visible !== false && this.spots.some((s) => Math.hypot(w.position.x - s.x, w.position.z - s.z) < NEAR));
    const want = near ? 1 : 0;
    const step = dt * SPEED;
    this.amount = want > this.amount ? Math.min(want, this.amount + step) : Math.max(want, this.amount - step * 0.7);
    // weich anfahren und abbremsen
    const t = this.amount * this.amount * (3 - 2 * this.amount);
    this.hinge.rotation.y = this.openAngle * t;
  }
}

/** Hängt ein fertiges Türmodell an ein Scharnier an seiner linken Kante (x-min). */
export function hingeLeft(model) {
  const parent = model.parent;
  parent.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const hinge = new THREE.Group();
  const corner = parent.worldToLocal(new THREE.Vector3(box.min.x, 0, (box.min.z + box.max.z) / 2));
  hinge.position.set(corner.x, model.position.y, corner.z);
  parent.add(hinge);
  hinge.updateMatrixWorld(true);
  hinge.attach(model);
  return hinge;
}
