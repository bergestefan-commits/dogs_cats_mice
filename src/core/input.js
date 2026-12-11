import * as THREE from 'three';

const TAP_MAX_MOVE = 10; // Pixel
const TAP_MAX_TIME = 450; // Millisekunden

/**
 * Einheitliche Steuerung für Maus und Touch:
 * - Ziehen (ein Finger / Maus) verschiebt die Ansicht
 * - Zwei Finger zusammen/auseinander oder Mausrad zoomt
 * - Kurzes Tippen / Klicken meldet den Punkt auf dem Boden (onTap)
 */
export class PointerInput {
  constructor(element, isoCam, { onTap, onPan } = {}) {
    this.onPan = onPan;
    this.el = element;
    this.iso = isoCam;
    this.onTap = onTap;
    this.pointers = new Map();
    this.raycaster = new THREE.Raycaster();
    this.ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.lastPinchDist = 0;
    this.tapCandidate = null;

    element.addEventListener('pointerdown', (e) => this.down(e));
    element.addEventListener('pointermove', (e) => this.move(e));
    element.addEventListener('pointerup', (e) => this.up(e));
    element.addEventListener('pointercancel', (e) => this.up(e, true));
    element.addEventListener('wheel', (e) => this.wheel(e), { passive: false });
    element.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /** Bildschirmpunkt → Punkt auf dem Boden (y = 0). */
  groundPoint(clientX, clientY) {
    const rect = this.el.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.iso.camera);
    const hit = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this.ground, hit) ? hit : null;
  }

  down(e) {
    this.el.setPointerCapture(e.pointerId);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 1) {
      this.tapCandidate = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
    } else {
      this.tapCandidate = null;
      this.lastPinchDist = this.pinchDistance();
    }
  }

  move(e) {
    const prev = this.pointers.get(e.pointerId);
    if (!prev) return;
    const next = { x: e.clientX, y: e.clientY };

    if (this.pointers.size === 1) {
      const a = this.groundPoint(prev.x, prev.y);
      const b = this.groundPoint(next.x, next.y);
      const dragging = !this.tapCandidate || Math.hypot(next.x - this.tapCandidate.x, next.y - this.tapCandidate.y) > TAP_MAX_MOVE;
      if (dragging) {
        if (a && b) this.iso.panBy(a.x - b.x, a.z - b.z);
        this.tapCandidate = null;
        this.onPan?.();
      }
    }
    this.pointers.set(e.pointerId, next);

    if (this.pointers.size === 2) {
      const dist = this.pinchDistance();
      if (this.lastPinchDist > 0) this.iso.zoomBy(dist / this.lastPinchDist);
      this.lastPinchDist = dist;
    }
  }

  up(e, cancelled = false) {
    const tap = this.tapCandidate;
    this.pointers.delete(e.pointerId);
    if (this.pointers.size < 2) this.lastPinchDist = 0;
    if (!cancelled && tap && tap.id === e.pointerId && performance.now() - tap.t < TAP_MAX_TIME) {
      const p = this.groundPoint(e.clientX, e.clientY);
      if (p && this.onTap) this.onTap(p, this.raycaster); // raycaster zeigt noch auf den getippten Punkt
    }
    this.tapCandidate = null;
  }

  wheel(e) {
    e.preventDefault();
    this.iso.zoomBy(Math.exp(-e.deltaY * 0.0015));
  }

  pinchDistance() {
    const [a, b] = [...this.pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
}
