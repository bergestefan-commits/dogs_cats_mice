import * as THREE from 'three';
import { makeHint } from './effects.js';

// F-11: Das Telefon auf der Empfangstheke. Wenn es klingelt, wackelt der Hörer
// und eine Sprechblase mit 📞 hüpft darüber.

export class Phone {
  /** @param {THREE.Object3D} parent  die Praxis-Gruppe; at = Stelle auf der Theke (lokal) */
  constructor(parent, at) {
    const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.7 });
    this.group = new THREE.Group();
    this.group.position.copy(at);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.15), mat('#f2a9a2'));
    base.position.y = 0.03;
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.01, 16), mat('#fff8ee'));
    dial.position.set(0, 0.065, 0.025);
    this.handset = new THREE.Group();
    const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.16, 4, 8), mat('#e88f86'));
    grip.rotation.z = Math.PI / 2;
    this.handset.add(grip);
    this.handset.position.set(0, 0.095, -0.035);
    this.group.add(base, dial, this.handset);
    parent.add(this.group);

    this.bubble = makeHint('📞');
    this.bubble.scale.setScalar(0.45);
    this.bubble.visible = false;
    this.group.add(this.bubble);
    this.ringing = false;
    this.time = 0;
  }

  /** Weltposition des Telefons. */
  get position() {
    return this.group.getWorldPosition(new THREE.Vector3());
  }

  ring(on = true) {
    this.ringing = on;
    this.bubble.visible = on;
    if (!on) this.handset.position.y = 0.095;
    this.handset.rotation.set(0, 0, 0);
  }

  /** Hörer abnehmen (beim Gespräch) oder wieder auflegen. */
  pickUp(up) {
    this.handset.visible = !up;
  }

  update(dt) {
    this.time += dt;
    if (!this.ringing) return;
    // Klingeln: kurze Wackel-Stöße, dazwischen Pause
    const burst = this.time % 1.2 < 0.7;
    this.handset.position.y = 0.095 + (burst ? Math.abs(Math.sin(this.time * 40)) * 0.02 : 0);
    this.handset.rotation.z = burst ? Math.sin(this.time * 50) * 0.12 : 0;
    this.bubble.position.y = 0.45 + Math.sin(this.time * 3) * 0.05;
  }
}
