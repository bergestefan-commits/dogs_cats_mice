import * as THREE from 'three';
import { PALETTE } from '../core/palette.js';

// Orte als eigene Szenen (ab F-37): Dorf und Praxis-Innenraum sind getrennte Bühnen.
// Jede Bühne hat eigenes Licht, ein eigenes Laufgitter und einen eigenen Kamera-Bereich.

/** Warmes Licht: Himmel/Boden-Licht für Pastelltöne + tief stehende Sonne für weiche Schatten. */
export function addLights(scene, size) {
  scene.add(new THREE.HemisphereLight(PALETTE.hemiSky, PALETTE.hemiGround, 1.6));
  const sun = new THREE.DirectionalLight(PALETTE.sunLight, 2.2);
  sun.position.set(-8, 14, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const s = size / 2 + 2;
  Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 50 });
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  return sun;
}

/** Kurz weiß abblenden, umschalten, wieder aufblenden (Szenenwechsel an der Tür). */
export function fadeSwitch(onSwitch, onDone) {
  let el = document.getElementById('fade');
  if (!el) {
    el = document.createElement('div');
    el.id = 'fade';
    document.body.appendChild(el);
  }
  el.classList.add('show');
  setTimeout(() => {
    onSwitch();
    // Ein Bild zeichnen lassen, dann aufblenden
    requestAnimationFrame(() => {
      el.classList.remove('show');
      setTimeout(() => onDone?.(), 320);
    });
  }, 320);
}
