import * as THREE from 'three';
import { PatientCase } from './patientCase.js';
import { caseForDay, phoneCaseForDay } from './cases.js';
import { Phone } from './phone.js';
import { showDialog } from '../ui/dialog.js';
import { game, save } from '../core/save.js';

// Ein Arbeitstag in der Praxis (ab F-11): morgens kommt ein Patient von selbst,
// danach klingelt das Telefon und ein zweiter Auftrag kommt herein.
// Erst wenn beide erledigt sind, ist Feierabend.

export class ClinicDay {
  /** @param {object} world  { scene, nav, clinic, clara, start } */
  constructor(world) {
    this.world = world;
    this.walkIn = new PatientCase(world, caseForDay(game.day));
    this.phoneDef = phoneCaseForDay(game.day);
    this.call = null; // der Fall aus dem Anruf, sobald angenommen
    this.toScreen = null;

    // Telefon auf der Theke, links neben der Lampe
    this.phone = new Phone(world.clinic.group, new THREE.Vector3(2.2, 0.84, 1.33));
    this.callState = game.today.cases.includes(this.phoneDef.id) ? 'done' : 'idle'; // idle → ringing → walking → talking → done
    // Schon angenommen, aber noch nicht behandelt (Seite neu geladen)? Dann kommen sie gleich.
    if (this.callState === 'idle' && game.today.answered) this.acceptCall(true);
  }

  /** Der Fall, um den es gerade geht (für Antippen, Kamera, Tests). */
  get current() {
    return this.call ?? this.walkIn;
  }

  /** 'done' erst, wenn beide Fälle des Tages erledigt sind (dann Feierabend). */
  get state() {
    if (this.walkIn.state === 'done' && this.callState === 'done' && (!this.call || this.call.state === 'done')) return 'done';
    // Zwischen den Fällen: Telefon klingelt gleich bzw. wird gerade abgenommen
    if (!this.call && this.walkIn.state === 'done') return `phone-${this.callState}`;
    return this.current.state;
  }

  get started() {
    return this.walkIn.started;
  }

  set started(v) {
    this.walkIn.started = v;
  }

  setToScreen(fn) {
    this.toScreen = fn;
    this.walkIn.toScreen = fn;
    if (this.call) this.call.toScreen = fn;
  }

  update(dt) {
    this.walkIn.update(dt);
    this.call?.update(dt);
    this.phone.update(dt);
    // Kurz nach dem ersten Fall klingelt das Telefon
    if (this.callState === 'idle' && this.walkIn.state === 'done') {
      this.ringDelay = (this.ringDelay ?? 2.5) - dt;
      if (this.ringDelay <= 0) {
        this.callState = 'ringing';
        this.phone.ring(true);
      }
    }
  }

  /** Telefon oder Theke angetippt? Dann hingehen und abnehmen. */
  tapPhone(point, raycaster) {
    if (this.callState !== 'ringing') return false;
    const p = this.phone.position;
    const hit = raycaster.intersectObject(this.phone.group, true).length > 0 || Math.hypot(point.x - p.x, point.z - p.z) < 0.8;
    if (!hit) return false;
    this.callState = 'walking';
    const { clara, nav } = this.world;
    const spot = p.clone().setY(0).add(new THREE.Vector3(0, 0, 0.65)); // vor der Theke
    const path = nav.findPath(clara.position, spot);
    const answer = () => {
      clara.lookAt(p);
      this.phone.ring(false);
      this.phone.pickUp(true);
      clara.act('interact');
      this.callState = 'talking';
      const o = this.phoneDef.owner;
      showDialog(
        [
          { who: 'Clara', face: '👩‍⚕️', pics: ['📞', '👋'], text: 'Tierarztpraxis, hallo?' },
          { who: o.name, face: o.face, ...this.phoneDef.call },
          { who: 'Clara', face: '👩‍⚕️', pics: ['👍', '🏥'], text: 'Kommen Sie gleich vorbei!' },
        ],
        () => {
          this.phone.pickUp(false);
          this.acceptCall();
        },
      );
    };
    if (path) clara.walkPath(path, answer);
    else answer();
    return true;
  }

  /** Auftrag angenommen: Besitzer und Tier machen sich auf den Weg. */
  acceptCall(fromSave = false) {
    this.callState = 'done';
    game.today.answered = true;
    save();
    this.call = new PatientCase(this.world, this.phoneDef);
    this.call.toScreen = this.toScreen;
    this.call.started = true;
    this.call.timer = fromSave ? 1 : 3;
  }

  /** Läuft gerade ein Gespräch am Telefon? (dann nicht woanders hinlaufen) */
  get busy() {
    return this.callState === 'walking' || this.callState === 'talking';
  }
}
