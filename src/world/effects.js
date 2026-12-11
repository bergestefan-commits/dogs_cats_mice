import * as THREE from 'three';

// Kleine Effekte, die mehrere Stellen brauchen: aufsteigende Herzchen.

let heartTexture = null;

export function makeHeart() {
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

/** Herzchen, die über einer Stelle aufsteigen und verblassen. */
export class Hearts {
  constructor(scene) {
    this.scene = scene;
    this.list = [];
  }

  spawn(position) {
    const sprite = makeHeart();
    sprite.position.copy(position).add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0, (Math.random() - 0.5) * 0.2));
    this.scene.add(sprite);
    this.list.push({ sprite, t: 0 });
  }

  update(dt) {
    for (const h of this.list) {
      h.t += dt;
      h.sprite.position.y += dt * 0.6;
      h.sprite.material.opacity = Math.max(0, 1 - h.t / 1.6);
    }
    this.list = this.list.filter((h) => {
      if (h.t < 1.6) return true;
      this.scene.remove(h.sprite);
      h.sprite.material.dispose();
      return false;
    });
  }
}

/**
 * Sprechblase über dem Kopf: zeigt, dass jemand etwas erzählen möchte („!“)
 * oder dass das Telefon klingelt (F-11: „📞“).
 */
export function makeHint(symbol = '!') {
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
  g.font = symbol === '!' ? 'bold 64px "Trebuchet MS", sans-serif' : '52px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(symbol, 64, symbol === '!' ? 60 : 58);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sprite.scale.setScalar(0.55);
  sprite.renderOrder = 10;
  return sprite;
}
