import * as THREE from 'three';

// Isometrische Ansicht: orthografische Kamera, 45° gedreht, ~35° von oben.
const AZIMUTH = THREE.MathUtils.degToRad(45);
const ELEVATION = Math.atan(1 / Math.SQRT2); // echte Isometrie ≈ 35,26°
const DISTANCE = 40;

export class IsoCamera {
  /**
   * @param {object} opts
   * @param {number} opts.viewSize   Wie viele Welt-Einheiten die kürzere Bildschirmseite zeigt (bei Zoom 1).
   * @param {number} opts.minZoom
   * @param {number} opts.maxZoom
   * @param {THREE.Box2} opts.bounds  Bereich (x/z), in dem der Blickpunkt bleiben darf.
   */
  constructor({ viewSize = 12, minZoom = 0.6, maxZoom = 2.5, bounds } = {}) {
    this.viewSize = viewSize;
    this.minZoom = minZoom;
    this.maxZoom = maxZoom;
    this.bounds = bounds;
    this.target = new THREE.Vector3(0, 0, 0);
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
    this.offset = new THREE.Vector3(
      Math.cos(ELEVATION) * Math.sin(AZIMUTH),
      Math.sin(ELEVATION),
      Math.cos(ELEVATION) * Math.cos(AZIMUTH),
    ).multiplyScalar(DISTANCE);
    this.update();
  }

  resize(width, height) {
    const aspect = width / height;
    // Die kürzere Seite zeigt immer viewSize Einheiten: Handy hochkant und Tablet quer sehen gleich viel.
    const halfH = aspect >= 1 ? this.viewSize / 2 : this.viewSize / 2 / aspect;
    const halfW = halfH * aspect;
    Object.assign(this.camera, { left: -halfW, right: halfW, top: halfH, bottom: -halfH });
    this.camera.updateProjectionMatrix();
  }

  setZoom(zoom) {
    this.camera.zoom = THREE.MathUtils.clamp(zoom, this.minZoom, this.maxZoom);
    this.camera.updateProjectionMatrix();
  }

  zoomBy(factor) {
    this.setZoom(this.camera.zoom * factor);
  }

  panBy(dx, dz) {
    this.target.x += dx;
    this.target.z += dz;
    this.update();
  }

  update() {
    if (this.bounds) {
      this.target.x = THREE.MathUtils.clamp(this.target.x, this.bounds.min.x, this.bounds.max.x);
      this.target.z = THREE.MathUtils.clamp(this.target.z, this.bounds.min.y, this.bounds.max.y);
    }
    this.camera.position.copy(this.target).add(this.offset);
    this.camera.lookAt(this.target);
  }
}
