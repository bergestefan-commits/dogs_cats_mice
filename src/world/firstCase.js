import * as THREE from 'three';
import { Person } from './clara.js';
import { Dog } from './lela.js';
import { showDialog } from '../ui/dialog.js';

// Erster Fall (F6): Herr Sommer kommt mit seinem humpelnden Hund Bello in die Praxis
// und erzählt, was los ist. Untersuchen und Behandeln kommen mit F7 und F8.

export const FIRST_CASE_MODELS = [
  { key: 'Owner', file: 'characters/Farmer.glb' },
  { key: 'Bello', file: 'animals/Husky.glb' },
];

const OWNER_TINT = {
  LightBlue: '#b7d3ea', // Hemd
  Brown: '#b58c74',
  Brown2: '#8f6b5a', // Haare
  Beige: '#efe0c6', // Hose
  Red: '#f2a9a2',
  Skin: '#efc6a8',
};

const BELLO_TINT = {
  Material: '#8e95a6', // dunkles Fell, weich grau-blau
  'Material.001': '#f6f2ec', // helles Fell
  'Material.006': '#5b4844', // Nase
  'Material.003': '#ffffff',
};

// Was Herr Sommer erzählt: wenig Text, große Bilder, gut zum Vorlesen
const STORY = [
  { who: 'Herr Sommer', face: '👨‍🌾', pics: ['👋', '🐕'], text: 'Hallo, Frau Doktor! Das ist mein Hund Bello.' },
  { who: 'Herr Sommer', face: '👨‍🌾', pics: ['🐕', '🦵', '🤕'], text: 'Bello humpelt seit heute Morgen.' },
  { who: 'Herr Sommer', face: '👨‍🌾', pics: ['🎾', '❌', '😢'], text: 'Er will nicht mal mehr mit dem Ball spielen.' },
  { who: 'Clara', face: '👩‍⚕️', pics: ['🩺', '🐾'], text: 'Oh je, armer Bello! Ich schaue mir das gleich an.' },
];

/** Sprechblase „!“ über dem Kopf: zeigt, dass jemand etwas erzählen möchte. */
function makeHint() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#fff8ee';
  g.strokeStyle = '#f2a9a2';
  g.lineWidth = 8;
  g.beginPath();
  g.arc(64, 56, 44, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(50, 96);
  g.lineTo(64, 122);
  g.lineTo(74, 96);
  g.fill();
  g.fillStyle = '#d9776d';
  g.font = 'bold 64px "Trebuchet MS", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('!', 64, 60);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sprite.scale.setScalar(0.55);
  sprite.renderOrder = 10;
  return sprite;
}

export class FirstCase {
  /**
   * @param {object} world  { scene, nav, clinic, clara, start }
   */
  constructor({ scene, nav, clinic, clara, start }) {
    this.nav = nav;
    this.clinic = clinic;
    this.clara = clara;
    this.state = 'waitingToArrive';
    this.timer = 2.5; // kurz nach dem Start kommen sie
    this.onStateChange = null;

    this.owner = new Person(scene, start, { key: 'Owner', height: 1.38, tint: OWNER_TINT, speed: 1.4 });
    this.owner.heading = Math.PI;
    this.bello = new Dog(scene, start.clone().add(new THREE.Vector3(0.6, 0, 0.6)), nav, {
      key: 'Bello',
      tint: BELLO_TINT,
      height: 0.6,
      keepDistance: 0.8,
      limp: true,
    });

    this.hint = makeHint();
    this.hint.visible = false;
    this.hint.position.y = 1.85;
    this.owner.root.add(this.hint);
    this.time = 0;
  }

  setState(state) {
    this.state = state;
    this.onStateChange?.(state);
  }

  /** Objekte, die man antippen kann, um mit Herrn Sommer zu sprechen. */
  get tapTargets() {
    return [this.owner.root, this.bello.root];
  }

  update(dt) {
    this.time += dt;
    this.owner.update(dt);
    this.bello.update(dt, this.owner);
    // Hinweis-Blase wippt
    this.hint.position.y = 1.85 + Math.sin(this.time * 3) * 0.06;

    if (this.state === 'waitingToArrive') {
      this.timer -= dt;
      if (this.timer <= 0) this.arrive();
    }
  }

  /** Herr Sommer geht mit Bello über den Weg in den Wartebereich. */
  arrive() {
    this.setState('arriving');
    const seat = this.clinic.spots.waiting.clone().add(new THREE.Vector3(0.2, 0, 1.2)); // vor dem Tischchen
    const path = this.nav.findPath(this.owner.position, seat);
    if (!path) return;
    this.owner.walkPath(path, () => {
      this.owner.lookAt(this.clinic.spots.reception);
      this.hint.visible = true;
      this.setState('waiting');
    });
  }

  /** Clara wurde zu Herrn Sommer geschickt: hinlaufen und zuhören. */
  talk() {
    if (this.state !== 'waiting') return false;
    this.setState('walkingToOwner');
    const path = this.nav.findPath(this.clara.position, this.standSpot());
    const start = () => {
      this.clara.lookAt(this.owner.position);
      this.owner.lookAt(this.clara.position);
      this.hint.visible = false;
      this.setState('talking');
      showDialog(STORY, () => this.afterTalk());
    };
    if (path) this.clara.walkPath(path, start);
    else start();
    return true;
  }

  /** Stelle vor Herrn Sommer, an die Clara sich zum Reden stellt. */
  standSpot() {
    const o = this.owner.position;
    const dir = new THREE.Vector3().subVectors(this.clara.position, o).setY(0);
    if (dir.lengthSq() < 0.01) dir.set(1, 0, 0);
    dir.normalize().multiplyScalar(0.9);
    return o.clone().add(dir);
  }

  /** Nach dem Gespräch gehen beide in den Behandlungsraum und warten am Tisch (weiter mit F7). */
  afterTalk() {
    this.setState('goingToTreatment');
    const table = this.clinic.spots.treatmentTable;
    const spot = table.clone().add(new THREE.Vector3(0, 0, -0.85));
    const path = this.nav.findPath(this.owner.position, spot);
    const done = () => {
      this.owner.lookAt(table);
      this.setState('readyForExam');
    };
    if (path) this.owner.walkPath(path, done);
    else done();
  }
}
