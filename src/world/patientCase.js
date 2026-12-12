import * as THREE from 'three';
import { Person } from './clara.js';
import { Dog } from './lela.js';
import { showDialog } from '../ui/dialog.js';
import { showExam } from '../ui/exam.js';
import { showChoice } from '../ui/choice.js';
import { addCoins } from '../ui/coins.js';
import { Hearts } from './effects.js';
import { game, save } from '../core/save.js';
import { examTools, TREATMENT_TOOLS } from './cases.js';

// Ein Fall in der Tierpraxis: Besitzer kommt mit seinem Tier und erzählt (F6),
// Clara untersucht (F7), wählt die Diagnose und behandelt (F8), das Tier freut sich
// und Clara bekommt Münzen (F9). Was genau passiert, steht im Fall (cases.js, ab F-10).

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

export class PatientCase {
  /**
   * @param {object} world  { scene, nav, clinic, clara, start }
   * @param {object} def    der Fall aus cases.js
   */
  constructor({ scene, nav, clinic, clara, start }, def) {
    this.def = def;
    this.scene = scene;
    this.start = start.clone();
    this.hearts = new Hearts(scene);
    /** Weltpunkt → Bildschirmpunkt, setzt main.js (für die fliegenden Münzen) */
    this.toScreen = null;
    this.nav = nav;
    this.clinic = clinic;
    this.clara = clara;
    this.state = 'waitingToArrive';
    this.timer = 2.5; // kurz nachdem Clara in der Praxis ist, kommen sie
    this.started = false;
    this.onStateChange = null;

    const { owner, animal } = def;
    this.owner = new Person(scene, start, { key: owner.key, height: owner.height, tint: owner.tint, speed: 1.4 });
    this.owner.heading = Math.PI;
    this.animal = new Dog(scene, start.clone().add(new THREE.Vector3(0.6, 0, 0.6)), nav, {
      key: animal.key,
      tint: animal.tint,
      height: animal.height,
      keepDistance: 0.8,
      limp: animal.mood === 'limp',
    });
    // Müde Tiere lassen den Kopf hängen, bis sie behandelt sind
    if (animal.mood === 'tired') this.animal.restAnim = 'Idle_2_HeadLow';
    this.scratchTimer = 1.5;

    this.hint = makeHint();
    this.hint.visible = false;
    this.hint.position.y = 1.85;
    this.owner.root.add(this.hint);
    // „!“ über dem Tier, wenn es auf dem Tisch auf die Untersuchung wartet
    this.animalHint = makeHint();
    this.animalHint.visible = false;
    this.animal.root.add(this.animalHint);
    this.props = {};
    this.makeProps();
    this.time = 0;

    // Heute schon behandelt? Dann kommen die beiden heute nicht mehr (F-14)
    if (game.today.cases.includes(def.id)) {
      this.started = true;
      this.state = 'done';
      this.owner.root.visible = false;
      this.animal.root.visible = false;
    }
  }

  /** Name des Tiers (für Texte und Tests). */
  get name() {
    return this.def.animal.name;
  }

  /** Satz des Besitzers oder von Clara als Sprechblase. */
  line(l) {
    const o = this.def.owner;
    return l.clara ? { who: 'Clara', face: '👩‍⚕️', ...l } : { who: o.name, face: o.face, ...l };
  }

  lines(list) {
    return list.map((l) => this.line(l));
  }

  /** Requisiten zeigen/verstecken und kurz zucken lassen (aus dem Fall beschrieben). */
  applyEffect(e) {
    if (!e) return;
    for (const p of e.show ?? []) if (this.props[p]) this.props[p].visible = true;
    for (const p of e.hide ?? []) if (this.props[p]) this.props[p].visible = false;
    if (e.flinch) {
      this.animal.play('Idle_HitReact_Left', 0.1);
      setTimeout(() => this.animal.play(this.animal.restAnim ?? 'Idle', 0.3), 700);
    }
    if (e.rested) this.animal.restAnim = null;
    if (e.anim) {
      this.animal.play(e.anim, 0.2);
      setTimeout(() => this.animal.play(this.animal.restAnim ?? 'Idle', 0.3), (e.duration ?? 1.5) * 1000);
    }
  }

  setState(state) {
    this.state = state;
    this.onStateChange?.(state);
  }

  /** Objekte, die man antippen kann, um mit Herrn Sommer zu sprechen. */
  get tapTargets() {
    return [this.owner.root, this.animal.root];
  }

  update(dt) {
    this.time += dt;
    this.owner.update(dt);
    this.animal.update(dt, this.owner);
    // Hinweis-Blase wippt
    this.hint.position.y = 1.85 + Math.sin(this.time * 3) * 0.06;
    this.animalHint.position.y = 1.0 + Math.sin(this.time * 3) * 0.06;
    // Flöhe jucken: ab und zu schüttelt sich das Tier, bis es behandelt ist
    if (this.def.animal.mood === 'scratch' && !this.scratchCured && this.animal.root.visible && !this.animal.jump) {
      this.scratchTimer -= dt;
      if (this.scratchTimer <= 0) {
        this.scratchTimer = 2.2 + Math.random() * 1.5;
        const walking = this.animal.current === this.animal.actions.Walk;
        if (!walking) {
          this.animal.play(Math.random() < 0.5 ? 'Idle_HitReact_Left' : 'Idle_HitReact_Right', 0.1);
          setTimeout(() => this.animal.play('Idle', 0.3), 650);
        }
      }
    }
    this.hearts.update(dt);

    if (this.state === 'waitingToArrive' && this.started) {
      this.timer -= dt;
      if (this.timer <= 0) this.arrive();
    }
  }

  /** Besitzer und Tier gehen über den Weg in den Wartebereich. */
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
      this.owner.setIdle('talk'); // F-21: Herr Sommer erzählt mit Händen
      showDialog(this.lines(this.def.story), () => {
        this.owner.setIdle('idle');
        this.afterTalk();
      });
    };
    if (path) this.clara.walkPath(path, start);
    else start();
    return true;
  }

  /** Tippt man das Tier oder den Tisch an, während es wartet: Clara geht hin und untersucht. */
  examine() {
    if (this.state !== 'readyForExam') return false;
    this.setState('walkingToTable');
    const table = this.clinic.spots.treatmentTable;
    const spot = table.clone().add(new THREE.Vector3(0, 0, 0.8));
    const start = () => {
      this.clara.lookAt(table);
      this.animalHint.visible = false;
      this.setState('examining');
      showExam(examTools(this.def.exam), {
        onUse: (tool) => {
          this.clara.act('interact'); // F-21: Clara benutzt das Werkzeug
          // Was das Werkzeug findet, sieht man auch am Tier (z. B. den Dorn)
          this.applyEffect(this.def.exam[tool.id]);
        },
        onDone: () =>
          showDialog([this.line({ clara: true, ...this.def.afterExam })], () => {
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
      ...this.def.diagnosis,
      onWrong: () => this.animal.play('Idle_2', 0.2),
      onCorrect: () => this.treat(0),
    });
  }

  /** Behandeln (F8): Schritt für Schritt das richtige Werkzeug wählen. */
  treat(step) {
    this.setState('treating');
    const steps = this.def.treatment;
    const s = steps[step];
    const done = steps.slice(0, step).map((x) => x.correct);
    showChoice({
      question: s.question,
      options: this.def.tools.map((id) => ({ ...TREATMENT_TOOLS[id], hint: s.hints[id] })),
      correct: s.correct,
      success: s.success,
      done,
      onCorrect: () => {
        this.clara.act('interact');
        this.applyEffect(s.effect);
        if (step + 1 < steps.length) this.treat(step + 1);
        else this.healed();
      },
    });
  }

  /** Das Tier ist gesund: humpelt und kratzt nicht mehr, dann gibt es die Belohnung (F9). */
  healed() {
    this.animal.limp = false;
    this.animal.restAnim = null;
    this.scratchCured = true;
    showDialog([this.line({ clara: true, ...this.def.afterTreatment })], () => {
      this.setState('treated');
      this.reward();
    });
  }

  /** Belohnung (F9): das Tier springt vom Tisch und freut sich, Herr Sommer gibt Münzen. */
  reward() {
    this.setState('celebrating');
    const table = this.clinic.spots.treatmentTable;
    const cell = this.nav.nearestFree(table.x + 0.45, table.z - 0.75);
    const floor = cell ? this.nav.toWorld(cell.cx, cell.cz) : new THREE.Vector3(table.x + 0.5, 0, table.z - 0.8);
    floor.y = 0;
    this.animal.jumpTo(floor, 0.6, {
      onLand: () => this.happyHops(3, () => this.thank()),
    });
  }

  /** Das Tier hüpft vor Freude, dabei steigen Herzchen auf. */
  happyHops(n, onDone) {
    if (n <= 0) {
      this.animal.play('Idle', 0.3);
      return onDone();
    }
    this.spawnHeart();
    const here = this.animal.position.clone();
    here.y = 0;
    this.animal.heading += 0.9; // dreht sich dabei ein bisschen im Kreis
    this.animal.jumpTo(here, 0.45, { height: 0.35, onLand: () => this.happyHops(n - 1, onDone) });
  }

  spawnHeart() {
    this.hearts.spawn(this.animal.position.clone().setY(0.8));
  }

  /** Der Besitzer bedankt sich, die Münzen fliegen zu Clara. */
  thank() {
    this.owner.lookAt(this.clara.position);
    this.clara.lookAt(this.owner.position);
    this.owner.setIdle('talk');
    showDialog(this.lines(this.def.thanks), () => {
      this.owner.setIdle('idle');
      const from = this.toScreen?.(this.owner.position.clone().setY(1.2));
      addCoins(this.def.reward, from, () => showDialog([this.line({ clara: true, ...this.def.bye })], () => this.leave()));
    });
  }

  /** Besitzer und Tier gehen nach Hause. */
  leave() {
    this.setState('leaving');
    const path = this.nav.findPath(this.owner.position, this.start);
    const gone = () => {
      this.owner.root.visible = false;
      this.animal.root.visible = false;
      this.setState('done');
    };
    // Fall erledigt: für heute merken (F-14)
    if (!game.today.cases.includes(this.def.id)) game.today.cases.push(this.def.id);
    save();
    if (path) this.owner.walkPath(path, gone);
    else gone();
  }

  /** Halter an einem Knochen des Tiers, mit Größe in Weltmaßen (der Knochen ist mitskaliert). */
  holderAt(...names) {
    const bone = names.map((n) => this.animal.model.getObjectByName(n)).find(Boolean);
    const holder = new THREE.Group();
    (bone ?? this.animal.root).add(holder);
    this.animal.root.updateMatrixWorld(true);
    const ws = new THREE.Vector3();
    holder.getWorldScale(ws);
    holder.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z);
    return holder;
  }

  /** Kleine Requisiten am Tier: Dorn, Pflaster, Flöhe, Schaum, Splitter (unsichtbar, bis gebraucht). */
  makeProps() {
    const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
    const add = (name, holder, obj) => {
      obj.visible = false;
      holder.add(obj);
      this.props[name] = obj;
    };

    const paw = this.holderAt('FrontLowerLegL_end', 'FrontLowerLegL');
    const thorn = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.14, 8), mat('#7a9a4f'));
    thorn.position.set(0, 0.05, 0.06);
    thorn.rotation.x = Math.PI / 2.6;
    add('thorn', paw, thorn);
    const plaster = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 14), mat('#f6b8c4'));
    plaster.position.set(0, 0.05, 0);
    add('plaster', paw, plaster);

    // Flöhe, Schaum und Splitter: Stellen auf dem Fell per Strahl von oben bzw. vorn suchen,
    // dort hinsetzen und an den passenden Knochen hängen, damit sie mitwackeln.
    const root = this.animal.root;
    const model = this.animal.model;
    root.updateMatrixWorld(true);
    model.traverse((o) => {
      if (o.isSkinnedMesh) {
        o.skeleton.update();
        o.computeBoundingBox();
        o.computeBoundingSphere();
      }
    });
    const box = new THREE.Box3().setFromObject(model, true);
    const size = box.getSize(new THREE.Vector3());
    const ray = new THREE.Raycaster();
    const surface = (x, z) => {
      ray.set(new THREE.Vector3(x, box.max.y + 1, z), new THREE.Vector3(0, -1, 0));
      return ray.intersectObject(model, true)[0]?.point;
    };
    const rand = mulberry(7);
    const torso = this.animal.model.getObjectByName('Torso') ?? root;
    const head = this.animal.model.getObjectByName('Head') ?? root;
    const c = box.getCenter(new THREE.Vector3());
    const onBack = (n, make) => {
      const g = new THREE.Group();
      g.position.copy(c);
      root.add(g);
      for (let i = 0; i < n; i++) {
        // Rücken: mittleres Drittel in der Länge (z), schmal in der Breite (x)
        const p = surface(c.x + (rand() - 0.5) * size.x * 0.45, c.z + (rand() - 0.65) * size.z * 0.4);
        if (!p) continue;
        const m = make();
        m.position.copy(g.worldToLocal(p.clone()));
        g.add(m);
      }
      torso.attach(g);
      return g;
    };
    const fleaGeo = new THREE.SphereGeometry(0.012, 6, 4);
    const fleaMat = mat('#2f2624');
    add('fleas', torso, onBack(16, () => new THREE.Mesh(fleaGeo, fleaMat)));
    const foamMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4, transparent: true, opacity: 0.92 });
    add('foam', torso, onBack(18, () => new THREE.Mesh(new THREE.SphereGeometry(0.04 + rand() * 0.035, 10, 8), foamMat)));

    // Splitter quer im Maul: die Schnauzenspitze ist der vorderste Punkt auf Kopfhöhe
    const headPos = head.getWorldPosition(new THREE.Vector3());
    let tip = null;
    for (let dy = 0; dy < 0.12; dy += 0.01) {
      ray.set(new THREE.Vector3(c.x, headPos.y - dy, box.max.z + 1), new THREE.Vector3(0, 0, -1));
      const h = ray.intersectObject(model, true)[0]?.point;
      if (h && (!tip || h.z > tip.z)) tip = h;
    }
    const splinter = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.16, 6), mat('#b08455'));
    splinter.position.copy(tip ?? headPos).add(new THREE.Vector3(0, -0.015, -0.035));
    splinter.rotation.z = Math.PI / 2; // quer zur Schnauze
    root.add(splinter);
    splinter.position.copy(root.worldToLocal(splinter.position.clone()));
    head.attach(splinter);
    splinter.visible = false;
    this.props.splinter = splinter;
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
      // Das Tier springt auf den Behandlungstisch
      this.animal.jumpTo(new THREE.Vector3(table.x, TABLE_TOP, table.z));
      this.animal.heading = Math.PI / 2;
      setTimeout(() => {
        this.animalHint.visible = true;
        this.setState('readyForExam');
      }, 700);
    };
    if (path) this.owner.walkPath(path, done);
    else done();
  }
}

/** Kleiner Zufallsgenerator mit festem Startwert, damit Flöhe und Schaum immer gleich sitzen. */
function mulberry(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
