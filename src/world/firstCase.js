import * as THREE from 'three';
import { Person } from './clara.js';
import { Dog } from './lela.js';
import { showDialog } from '../ui/dialog.js';
import { showExam } from '../ui/exam.js';
import { showChoice, TWEEZERS_SVG } from '../ui/choice.js';
import { addCoins } from '../ui/coins.js';

// Erster Fall: Herr Sommer kommt mit seinem humpelnden Hund Bello in die Praxis (F6),
// Clara untersucht ihn (F7), wählt die Diagnose und behandelt ihn (F8),
// Bello freut sich und Clara bekommt Münzen (F9).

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

// Untersuchung (F7): jedes Werkzeug zeigt ein Ergebnis. Nur die Lupe findet etwas.
const TOOLS = [
  { id: 'stethoscope', icon: '🩺', name: 'Stethoskop', pics: ['💓', '✅'], text: 'Herz und Atmung: alles gut.' },
  { id: 'thermometer', icon: '🌡️', name: 'Thermometer', pics: ['🌡️', '✅'], text: '38,5 Grad: kein Fieber.' },
  { id: 'magnifier', icon: '🔍', name: 'Lupe', pics: ['🐾', '❗'], text: 'In der Pfote steckt etwas Spitzes!' },
  { id: 'scale', icon: '⚖️', name: 'Waage', pics: ['⚖️', '✅'], text: '24 Kilo: genau richtig.' },
];

const AFTER_EXAM = [
  { who: 'Clara', face: '👩‍⚕️', pics: ['🔍', '🐾', '💡'], text: 'Ich habe etwas in Bellos Pfote gefunden!' },
];

// Diagnose (F8): drei Bilder, eins passt. Falsche Tipps bekommen einen Hinweis.
const DIAGNOSIS = {
  question: { pics: ['🐕', '❓'], text: 'Was hat Bello?' },
  options: [
    {
      id: 'fever',
      icon: '🤒',
      name: 'Fieber',
      hint: { pics: ['🌡️', '✅'], text: 'Das Thermometer sagt: kein Fieber. Was hat die Lupe gefunden?' },
    },
    {
      id: 'thorn',
      icon: '🌵',
      name: 'Dorn in der Pfote',
    },
    {
      id: 'tummy',
      icon: '🤢',
      name: 'Bauchweh',
      hint: { pics: ['🐾', '🤔'], text: 'Bello humpelt doch. Schau mal auf die Pfote!' },
    },
  ],
  correct: 'thorn',
  success: { pics: ['🌵', '🐾', '✅'], text: 'Genau! Ein Dorn steckt in der Pfote.' },
};

// Behandlung (F8): erst den Dorn ziehen, dann ein Pflaster
const TREATMENT_TOOLS = [
  { id: 'tweezers', icon: TWEEZERS_SVG, name: 'Pinzette' },
  { id: 'plaster', icon: '🩹', name: 'Pflaster' },
  { id: 'syringe', icon: '💉', name: 'Spritze' },
  { id: 'pill', icon: '💊', name: 'Tablette' },
];

const TREATMENT_STEPS = [
  {
    question: { pics: ['🌵', '➡️', '❓'], text: 'Womit holst du den Dorn heraus?' },
    correct: 'tweezers',
    success: { pics: ['🌵', '👋', '✅'], text: 'Raus ist der Dorn! Ganz vorsichtig.' },
    hints: {
      plaster: { pics: ['🌵', '☝️'], text: 'Erst muss der Dorn raus, dann kommt das Pflaster.' },
      syringe: { pics: ['💉', '🙅'], text: 'Eine Spritze braucht Bello nicht. Der Dorn muss raus!' },
      pill: { pics: ['💊', '🙅'], text: 'Eine Tablette holt den Dorn nicht raus.' },
    },
  },
  {
    question: { pics: ['🐾', '❓'], text: 'Was kommt jetzt auf die Pfote?' },
    correct: 'plaster',
    success: { pics: ['🩹', '🐾', '✅'], text: 'Pflaster drauf, fertig!' },
    hints: {
      syringe: { pics: ['💉', '🙅'], text: 'Eine Spritze braucht Bello nicht. Die Pfote braucht Schutz.' },
      pill: { pics: ['💊', '🙅'], text: 'Keine Tablette nötig. Die kleine Wunde braucht Schutz.' },
    },
  },
];

const AFTER_TREATMENT = [
  { who: 'Clara', face: '👩‍⚕️', pics: ['🐕', '🩹', '😊'], text: 'Bello ist wieder gesund!' },
];

// Belohnung (F9)
const THANKS = [
  { who: 'Herr Sommer', face: '👨‍🌾', pics: ['🐕', '🎾', '💖'], text: 'Schau mal, Bello springt wieder herum!' },
  { who: 'Herr Sommer', face: '👨‍🌾', pics: ['🙏', '🪙'], text: 'Vielen Dank, Frau Doktor! Das ist für dich.' },
];
const REWARD = 10;
const BYE = [{ who: 'Clara', face: '👩‍⚕️', pics: ['👋', '🐕'], text: 'Tschüss, Bello! Gute Besserung!' }];

const TABLE_TOP = 0.68; // Höhe der Liegefläche des Behandlungstischs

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

let heartTexture = null;

/** Herzchen über Bello, wenn er sich freut (F9). */
function makeHeart() {
  if (!heartTexture) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#f28b9b';
    g.beginPath();
    g.moveTo(32, 56);
    g.bezierCurveTo(4, 36, 6, 10, 22, 10);
    g.bezierCurveTo(28, 10, 32, 16, 32, 20);
    g.bezierCurveTo(32, 16, 36, 10, 42, 10);
    g.bezierCurveTo(58, 10, 60, 36, 32, 56);
    g.fill();
    heartTexture = new THREE.CanvasTexture(c);
    heartTexture.colorSpace = THREE.SRGBColorSpace;
  }
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTexture, transparent: true, depthTest: false }));
  sprite.scale.setScalar(0.3);
  sprite.renderOrder = 10;
  return sprite;
}

export class FirstCase {
  /**
   * @param {object} world  { scene, nav, clinic, clara, start }
   */
  constructor({ scene, nav, clinic, clara, start }) {
    this.scene = scene;
    this.start = start.clone();
    this.hearts = [];
    /** Weltpunkt → Bildschirmpunkt, setzt main.js (für die fliegenden Münzen) */
    this.toScreen = null;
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
    // „!“ über Bello, wenn er auf dem Tisch auf die Untersuchung wartet
    this.belloHint = makeHint();
    this.belloHint.visible = false;
    this.bello.root.add(this.belloHint);
    this.makePawProps();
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
    this.belloHint.position.y = 1.0 + Math.sin(this.time * 3) * 0.06;
    // Herzchen steigen auf und verblassen
    for (const h of this.hearts) {
      h.t += dt;
      h.sprite.position.y += dt * 0.6;
      h.sprite.material.opacity = Math.max(0, 1 - h.t / 1.6);
    }
    this.hearts = this.hearts.filter((h) => {
      if (h.t < 1.6) return true;
      this.scene.remove(h.sprite);
      h.sprite.material.dispose();
      return false;
    });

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

  /** Tippt man Bello oder den Tisch an, während er wartet: Clara geht hin und untersucht. */
  examine() {
    if (this.state !== 'readyForExam') return false;
    this.setState('walkingToTable');
    const table = this.clinic.spots.treatmentTable;
    const spot = table.clone().add(new THREE.Vector3(0, 0, 0.8));
    const start = () => {
      this.clara.lookAt(table);
      this.belloHint.visible = false;
      this.setState('examining');
      showExam(TOOLS, {
        onUse: (tool) => {
          // Bello zuckt kurz, wenn Clara die Pfote mit der Lupe anschaut
          if (tool.id === 'magnifier') {
            this.thorn.visible = true;
            this.bello.play('Idle_HitReact_Left', 0.1);
            setTimeout(() => this.bello.play('Idle', 0.3), 700);
          }
        },
        onDone: () =>
          showDialog(AFTER_EXAM, () => {
            this.setState('examined');
            this.diagnose();
          }),
      });
    };
    const path = this.nav.findPath(this.clara.position, spot);
    if (path) this.clara.walkPath(path, start);
    else start();
    return true;
  }

  /** Diagnose wählen (F8). */
  diagnose() {
    this.setState('diagnosing');
    showChoice({
      ...DIAGNOSIS,
      onWrong: () => this.bello.play('Idle_2', 0.2),
      onCorrect: () => this.treat(0),
    });
  }

  /** Behandeln (F8): Schritt für Schritt das richtige Werkzeug wählen. */
  treat(step) {
    this.setState('treating');
    const s = TREATMENT_STEPS[step];
    const done = TREATMENT_STEPS.slice(0, step).map((x) => x.correct);
    showChoice({
      question: s.question,
      options: TREATMENT_TOOLS.map((t) => ({ ...t, hint: s.hints[t.id] })),
      correct: s.correct,
      success: s.success,
      done,
      onCorrect: () => {
        if (s.correct === 'tweezers') {
          this.thorn.visible = false;
          this.bello.play('Idle_HitReact_Left', 0.1);
          setTimeout(() => this.bello.play('Idle', 0.3), 700);
        }
        if (s.correct === 'plaster') this.plaster.visible = true;
        if (step + 1 < TREATMENT_STEPS.length) this.treat(step + 1);
        else this.healed();
      },
    });
  }

  /** Bello ist gesund: humpelt nicht mehr, dann gibt es die Belohnung (F9). */
  healed() {
    this.bello.limp = false;
    showDialog(AFTER_TREATMENT, () => {
      this.setState('treated');
      this.reward();
    });
  }

  /** Belohnung (F9): Bello springt vom Tisch und freut sich, Herr Sommer gibt Münzen. */
  reward() {
    this.setState('celebrating');
    const table = this.clinic.spots.treatmentTable;
    const cell = this.nav.nearestFree(table.x + 0.45, table.z - 0.75);
    const floor = cell ? this.nav.toWorld(cell.cx, cell.cz) : new THREE.Vector3(table.x + 0.5, 0, table.z - 0.8);
    floor.y = 0;
    this.bello.jumpTo(floor, 0.6, {
      onLand: () => this.happyHops(3, () => this.thank()),
    });
  }

  /** Bello hüpft vor Freude, dabei steigen Herzchen auf. */
  happyHops(n, onDone) {
    if (n <= 0) {
      this.bello.play('Idle', 0.3);
      return onDone();
    }
    this.spawnHeart();
    const here = this.bello.position.clone();
    here.y = 0;
    this.bello.heading += 0.9; // dreht sich dabei ein bisschen im Kreis
    this.bello.jumpTo(here, 0.45, { height: 0.35, onLand: () => this.happyHops(n - 1, onDone) });
  }

  spawnHeart() {
    const sprite = makeHeart();
    sprite.position.copy(this.bello.position).add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.8, 0));
    this.scene.add(sprite);
    this.hearts.push({ sprite, t: 0 });
  }

  /** Herr Sommer bedankt sich, die Münzen fliegen zu Clara. */
  thank() {
    this.owner.lookAt(this.clara.position);
    this.clara.lookAt(this.owner.position);
    showDialog(THANKS, () => {
      const from = this.toScreen?.(this.owner.position.clone().setY(1.2));
      addCoins(REWARD, from, () => showDialog(BYE, () => this.leave()));
    });
  }

  /** Herr Sommer und Bello gehen nach Hause. */
  leave() {
    this.setState('leaving');
    const path = this.nav.findPath(this.owner.position, this.start);
    const gone = () => {
      this.owner.root.visible = false;
      this.bello.root.visible = false;
      this.setState('done');
    };
    if (path) this.owner.walkPath(path, gone);
    else gone();
  }

  /** Dorn und Pflaster an Bellos Vorderpfote (für F7/F8). */
  makePawProps() {
    const bone =
      this.bello.model.getObjectByName('FrontLowerLeg.L_end') ?? this.bello.model.getObjectByName('FrontLowerLeg.L');
    const holder = new THREE.Group();
    (bone ?? this.bello.root).add(holder);
    // Bone ist mitskaliert: Größe in Weltmaßen ausgleichen
    this.bello.root.updateMatrixWorld(true);
    const ws = new THREE.Vector3();
    holder.getWorldScale(ws);
    holder.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z);

    this.thorn = new THREE.Mesh(
      new THREE.ConeGeometry(0.025, 0.14, 8),
      new THREE.MeshStandardMaterial({ color: '#7a9a4f', roughness: 0.8 }),
    );
    this.thorn.position.set(0, 0.05, 0.06);
    this.thorn.rotation.x = Math.PI / 2.6;
    this.thorn.visible = false;
    holder.add(this.thorn);

    this.plaster = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.08, 14),
      new THREE.MeshStandardMaterial({ color: '#f6b8c4', roughness: 0.9 }),
    );
    this.plaster.position.set(0, 0.05, 0);
    this.plaster.visible = false;
    holder.add(this.plaster);
  }

  /** Nahe am Behandlungstisch getippt? */
  isNearTable(point) {
    const t = this.clinic.spots.treatmentTable;
    return Math.abs(point.x - t.x) < 0.8 && Math.abs(point.z - t.z) < 0.5;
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
      // Bello springt auf den Behandlungstisch
      this.bello.jumpTo(new THREE.Vector3(table.x, TABLE_TOP, table.z));
      this.bello.heading = Math.PI / 2;
      setTimeout(() => {
        this.belloHint.visible = true;
        this.setState('readyForExam');
      }, 700);
    };
    if (path) this.owner.walkPath(path, done);
    else done();
  }
}
