import * as THREE from 'three';
import { showDialog } from '../ui/dialog.js';
import { Hearts } from './effects.js';
import { game, save } from '../core/save.js';

// Der Tag beginnt zu Hause (F-13): Lela füttern und streicheln, dann ab in die Praxis.

const greeting = (day) => [
  {
    who: 'Clara',
    face: '👩‍⚕️',
    pics: ['☀️', '🏡', '🐕'],
    text: day > 1 ? `Tag ${day}! Guten Morgen, Lela! Hast du Hunger?` : 'Guten Morgen, Lela! Hast du Hunger?',
  },
];
const FED = [{ who: 'Clara', face: '👩‍⚕️', pics: ['🥣', '😋'], text: 'Lecker, oder? Jetzt noch kuscheln!' }];
const PETTED_FIRST = [{ who: 'Clara', face: '👩‍⚕️', pics: ['🤚', '🐕', '💖'], text: 'Du bist die Beste, Lela!' }];
const READY = [
  { who: 'Clara', face: '👩‍⚕️', pics: ['🐕', '😊', '➡️', '🏥'], text: 'Lela ist satt und glücklich. Auf in die Praxis!' },
];

function makeGuide() {
  // Leuchtender Ring vor der Praxistür: hier geht's lang
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.3, 0.42, 32),
    new THREE.MeshBasicMaterial({ color: '#fff6e6', transparent: true, opacity: 0.9, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  ring.visible = false;
  return ring;
}

export class Morning {
  constructor({ scene, home, clara, lela, nav, guideAt }) {
    Object.assign(this, { home, clara, lela, nav });
    // Stand von heute (F-14): was schon erledigt ist, bleibt erledigt
    this.fed = game.today.fed;
    this.petted = game.today.petted;
    this.busy = false;
    this.done = this.fed && this.petted;
    this.time = 0;
    this.hearts = new Hearts(scene);
    this.guide = makeGuide();
    this.guide.position.x = guideAt.x;
    this.guide.position.z = guideAt.z;
    scene.add(this.guide);
    this.tasksEl = document.createElement('div');
    this.tasksEl.id = 'tasks';
    document.body.appendChild(this.tasksEl);
    this.renderTasks();
  }

  start() {
    if (this.done) {
      // Morgen schon erledigt: gleich weiter (Weg zur Praxis zeigt der Tagesablauf)
      return;
    }
    this.busy = true;
    this.lela.turnTowards(Math.atan2(this.clara.position.x - this.lela.position.x, this.clara.position.z - this.lela.position.z), 1);
    showDialog(greeting(game.day), () => {
      this.busy = false;
      this.tasksEl.classList.add('show');
    });
  }

  renderTasks() {
    const item = (icon, name, ok) => `<span class="task${ok ? ' ok' : ''}"><span class="icon">${icon}</span>${name}<span class="check">${ok ? '✓' : ''}</span></span>`;
    this.tasksEl.innerHTML = item('🥣', 'Füttern', this.fed) + item('🤚', 'Streicheln', this.petted);
  }

  /** Tippen zu Hause: Napf oder Lela? true = erledigt. */
  tap(point, raycaster) {
    if (this.done) return false;
    if (this.busy) return true;
    const hitBowl = raycaster.intersectObject(this.home.bowl, true).length > 0 || point.distanceTo(this.home.spots.bowl) < 0.45;
    if (hitBowl && !this.fed) {
      this.feed();
      return true;
    }
    const hitLela = raycaster.intersectObject(this.lela.root, true).length > 0 || point.distanceTo(this.lela.position) < 0.45;
    if (hitLela && !this.petted) {
      this.pet();
      return true;
    }
    return false;
  }

  walkTo(spot, done) {
    const path = this.nav.findPath(this.clara.position, spot);
    if (path) this.clara.walkPath(path, done);
    else done();
  }

  feed() {
    this.busy = true;
    const bowl = this.home.spots.bowl;
    this.walkTo(bowl.clone().add(new THREE.Vector3(-0.1, 0, 0.5)), () => {
      this.clara.lookAt(bowl);
      this.clara.act('pickUp'); // F-21: Clara bückt sich zum Napf
      this.home.kibble.visible = true;
      for (const k of this.home.kibble.children) k.visible = true;
      // Lela kommt zum Napf und frisst
      this.lela.goTo(bowl.clone().add(new THREE.Vector3(0.42, 0, 0)), () => {
        this.lela.heading = Math.atan2(bowl.x - this.lela.position.x, bowl.z - this.lela.position.z);
        this.lela.play('Eating', 0.2);
        const pieces = this.home.kibble.children;
        let i = 0;
        const nibble = setInterval(() => {
          if (i < pieces.length) pieces[pieces.length - 1 - i++].visible = false;
          else {
            clearInterval(nibble);
            this.home.kibble.visible = false;
            this.lela.play('Idle', 0.3);
            this.lela.stay = false;
            this.fed = true;
            game.today.fed = true;
            save();
            this.renderTasks();
            this.hearts.spawn(this.lela.position.clone().setY(0.8));
            this.afterTask(FED);
          }
        }, 250);
      });
    });
  }

  pet() {
    this.busy = true;
    this.lela.stay = true;
    this.lela.path = [];
    const l = this.lela.position;
    const dir = new THREE.Vector3().subVectors(this.clara.position, l).setY(0);
    if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
    const spot = l.clone().add(dir.normalize().multiplyScalar(0.55));
    this.walkTo(spot, () => {
      this.clara.lookAt(this.lela.position);
      this.clara.act('kneel'); // F-21: Clara kniet sich zu Lela
      this.lela.heading = Math.atan2(this.clara.position.x - l.x, this.clara.position.z - l.z);
      this.lela.play('Idle_2_HeadLow', 0.2);
      let n = 0;
      const love = setInterval(() => {
        this.hearts.spawn(this.lela.position.clone().setY(0.8));
        if (++n >= 5) {
          clearInterval(love);
          this.lela.play('Idle', 0.3);
          this.lela.stay = false;
          this.petted = true;
          game.today.petted = true;
          save();
          this.renderTasks();
          this.afterTask(this.fed ? null : PETTED_FIRST);
        }
      }, 450);
    });
  }

  afterTask(lines) {
    if (this.fed && this.petted) {
      showDialog(READY, () => {
        this.busy = false;
        this.done = true;
        this.guide.visible = true;
        setTimeout(() => this.tasksEl.classList.remove('show'), 1500);
      });
    } else if (lines) {
      showDialog(lines, () => (this.busy = false));
    } else {
      this.busy = false;
    }
  }

  /** Clara ist in der Praxis angekommen. */
  arrivedAtClinic() {
    this.guide.visible = false;
  }

  update(dt) {
    this.time += dt;
    this.hearts.update(dt);
    if (this.guide.visible) {
      const s = 1 + Math.sin(this.time * 4) * 0.12;
      this.guide.scale.set(s, s, s);
    }
  }
}
