import * as THREE from 'three';
import { showDialog, isDialogOpen } from '../ui/dialog.js';
import { game, nextDay } from '../core/save.js';

// Tagesablauf (F-14): morgens zu Hause, dann Praxis, nach dem Fall Feierabend.
// An der Haustür geht Clara schlafen, der Spielstand springt auf den nächsten Tag.

const EVENING = [
  { who: 'Clara', face: '👩‍⚕️', pics: ['🌇', '🏡'], text: 'Feierabend! Zeit, nach Hause zu gehen.' },
];
const SLEEP = [{ who: 'Clara', face: '👩‍⚕️', pics: ['🌙', '🐕', '💤'], text: 'Gute Nacht, Lela! Bis morgen!' }];

function ring() {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(0.3, 0.42, 32),
    new THREE.MeshBasicMaterial({ color: '#fff6e6', transparent: true, opacity: 0.9, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.03;
  m.visible = false;
  return m;
}

export class DayCycle {
  constructor({ scene, home, clara, firstCase, morning }) {
    Object.assign(this, { home, clara, firstCase, morning });
    this.evening = false;
    this.sleeping = false;
    this.time = 0;
    this.homeGuide = ring();
    this.homeGuide.position.set(home.spots.door.x, 0.03, home.spots.door.z);
    scene.add(this.homeGuide);
  }

  /** Nach dem Laden: dort weitermachen, wo der Tag stand. */
  start() {
    if (this.firstCase.state === 'done') {
      this.evening = true;
      this.homeGuide.visible = true;
      showDialog(EVENING);
    } else if (this.morning.done) {
      this.morning.guide.visible = true;
    }
  }

  update(dt) {
    this.time += dt;
    if (!this.evening && this.firstCase.state === 'done' && !isDialogOpen()) {
      this.evening = true;
      this.homeGuide.visible = true;
      showDialog(EVENING);
    }
    if (this.homeGuide.visible) {
      const s = 1 + Math.sin(this.time * 4) * 0.12;
      this.homeGuide.scale.set(s, s, s);
    }
    if (this.evening && !this.sleeping && !isDialogOpen() && this.clara.position.distanceTo(this.home.spots.door) < 0.7) {
      this.sleep();
    }
  }

  sleep() {
    this.sleeping = true;
    this.homeGuide.visible = false;
    this.clara.path = [];
    showDialog(SLEEP, () => {
      nextDay();
      const night = document.createElement('div');
      night.id = 'night';
      night.innerHTML = '<div class="moon">🌙</div><div class="text">Gute Nacht …</div>';
      document.body.appendChild(night);
      requestAnimationFrame(() => night.classList.add('show'));
      setTimeout(() => {
        night.querySelector('.moon').textContent = '☀️';
        night.querySelector('.text').textContent = `Tag ${game.day}`;
        night.classList.add('morning');
      }, 1800);
      // Neuer Tag: Spiel frisch starten, der Spielstand ist schon gespeichert
      setTimeout(() => location.reload(), 3400);
    });
  }
}
