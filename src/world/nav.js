import * as THREE from 'three';

/**
 * Laufgitter für die Wegfindung: das Spielfeld in kleine Zellen geteilt.
 * Hindernisse (Bäume, Wände, Möbel) sperren Zellen; A* sucht den Weg drumherum.
 */
export class NavGrid {
  constructor(size, cell = 0.5) {
    this.cell = cell;
    this.n = Math.round(size / cell);
    this.half = size / 2;
    this.blocked = new Uint8Array(this.n * this.n);
  }

  toCell(x, z) {
    return {
      cx: Math.floor((x + this.half) / this.cell),
      cz: Math.floor((z + this.half) / this.cell),
    };
  }

  toWorld(cx, cz) {
    return new THREE.Vector3(cx * this.cell - this.half + this.cell / 2, 0, cz * this.cell - this.half + this.cell / 2);
  }

  inside(cx, cz) {
    return cx >= 0 && cz >= 0 && cx < this.n && cz < this.n;
  }

  isFree(cx, cz) {
    return this.inside(cx, cz) && !this.blocked[cz * this.n + cx];
  }

  /** Sperrt alle Zellen, deren Mitte im Rechteck (x0…x1, z0…z1) liegt, plus Rand. */
  blockRect(x0, z0, x1, z1, pad = 0.15) {
    const a = this.toCell(x0 - pad, z0 - pad);
    const b = this.toCell(x1 + pad, z1 + pad);
    for (let cz = a.cz; cz <= b.cz; cz++) {
      for (let cx = a.cx; cx <= b.cx; cx++) {
        if (!this.inside(cx, cz)) continue;
        const c = this.toWorld(cx, cz);
        if (c.x >= x0 - pad && c.x <= x1 + pad && c.z >= z0 - pad && c.z <= z1 + pad) this.blocked[cz * this.n + cx] = 1;
      }
    }
  }

  /** Sperrt die Grundfläche eines 3D-Objekts. */
  blockObject(object, pad = 0.15) {
    object.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(object);
    this.blockRect(box.min.x, box.min.z, box.max.x, box.max.z, pad);
  }

  /** Nächste freie Zelle zu einem Punkt (falls jemand auf einen Baum tippt). */
  nearestFree(x, z, maxRadius = 6) {
    const { cx, cz } = this.toCell(x, z);
    if (this.isFree(cx, cz)) return { cx, cz };
    for (let r = 1; r <= maxRadius; r++) {
      let best = null;
      let bestD = Infinity;
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r || !this.isFree(cx + dx, cz + dz)) continue;
          const p = this.toWorld(cx + dx, cz + dz);
          const d = (p.x - x) ** 2 + (p.z - z) ** 2;
          if (d < bestD) [best, bestD] = [{ cx: cx + dx, cz: cz + dz }, d];
        }
      }
      if (best) return best;
    }
    return null;
  }

  /** A*-Suche. Gibt eine geglättete Liste von Weltpunkten zurück oder null. */
  findPath(from, to) {
    const start = this.nearestFree(from.x, from.z);
    const goal = this.nearestFree(to.x, to.z);
    if (!start || !goal) return null;
    const n = this.n;
    const idx = (cx, cz) => cz * n + cx;
    const g = new Float32Array(n * n).fill(Infinity);
    const came = new Int32Array(n * n).fill(-1);
    const closed = new Uint8Array(n * n);
    const open = [[0, idx(start.cx, start.cz)]];
    g[idx(start.cx, start.cz)] = 0;
    const h = (i) => {
      const dx = Math.abs((i % n) - goal.cx);
      const dz = Math.abs(Math.floor(i / n) - goal.cz);
      return Math.max(dx, dz) + 0.414 * Math.min(dx, dz);
    };
    const goalIdx = idx(goal.cx, goal.cz);
    while (open.length) {
      // kleine Felder: einfache Suche nach dem Minimum reicht
      let bi = 0;
      for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
      const [, cur] = open.splice(bi, 1)[0];
      if (cur === goalIdx) break;
      if (closed[cur]) continue;
      closed[cur] = 1;
      const cx = cur % n;
      const cz = Math.floor(cur / n);
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue;
          const nx = cx + dx;
          const nz = cz + dz;
          if (!this.isFree(nx, nz)) continue;
          if (dx && dz && (!this.isFree(cx + dx, cz) || !this.isFree(cx, cz + dz))) continue; // keine Ecken schneiden
          const ni = idx(nx, nz);
          const ng = g[cur] + (dx && dz ? 1.414 : 1);
          if (ng < g[ni]) {
            g[ni] = ng;
            came[ni] = cur;
            open.push([ng + h(ni), ni]);
          }
        }
      }
    }
    if (came[goalIdx] === -1 && goalIdx !== idx(start.cx, start.cz)) return null;
    const cells = [];
    for (let i = goalIdx; i !== -1; i = came[i]) cells.push(i);
    cells.reverse();
    const pts = cells.map((i) => this.toWorld(i % n, Math.floor(i / n)));
    // Zielpunkt genau dort, wo getippt wurde (wenn frei)
    const tc = this.toCell(to.x, to.z);
    if (this.isFree(tc.cx, tc.cz)) pts[pts.length - 1] = new THREE.Vector3(to.x, 0, to.z);
    pts[0] = new THREE.Vector3(from.x, 0, from.z);
    return this.smooth(pts);
  }

  /** Überflüssige Zwischenpunkte entfernen, wenn man direkt hinlaufen kann. */
  smooth(pts) {
    if (pts.length <= 2) return pts;
    const out = [pts[0]];
    let i = 0;
    while (i < pts.length - 1) {
      let j = pts.length - 1;
      while (j > i + 1 && !this.lineFree(pts[i], pts[j])) j--;
      out.push(pts[j]);
      i = j;
    }
    return out;
  }

  lineFree(a, b) {
    const steps = Math.ceil(a.distanceTo(b) / (this.cell * 0.25));
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      // etwas Abstand zu Hindernissen halten: auch Nachbarpunkte prüfen
      for (const [ox, oz] of [[0, 0], [0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]]) {
        const c = this.toCell(x + ox, z + oz);
        if (!this.isFree(c.cx, c.cz)) return false;
      }
    }
    return true;
  }
}
