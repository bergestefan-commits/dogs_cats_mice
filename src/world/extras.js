import * as THREE from 'three';

// Extras für Clara (F-16): im Dorfladen kaufen, beim Anziehen an- und ausziehen.
// Selbst gebaut und an den Kopf- bzw. Halsknochen gehängt.

export const EXTRAS = [
  { id: 'hat', icon: '👒', name: 'Sonnenhut', price: 8 },
  { id: 'bow', icon: '🎀', name: 'Haarschleife', price: 6 },
  { id: 'glasses', icon: '👓', name: 'Brille', price: 7 },
  { id: 'scarf', icon: '🧣', name: 'Halstuch', price: 6 },
];

const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.8 });

/**
 * @param {import('./clara.js').Person} person  in Grundhaltung, Blick nach +z
 * @param {string[]} ids
 */
export function buildExtras(person, ids) {
  const b = person.bones;
  const root = person.root;
  root.updateMatrixWorld(true);
  const local = (bone) => root.worldToLocal(bone.getWorldPosition(new THREE.Vector3()));
  const head = local(b.Head);
  const neck = local(b.Neck);
  const s = (head.y - local(b.Hips).y) / 0.41; // Maßstab passend zur Figur
  const add = (obj, bone) => {
    obj.traverse((o) => {
      if (o.isMesh) o.castShadow = true;
    });
    root.add(obj);
    obj.updateMatrixWorld(true);
    bone.attach(obj);
  };

  if (ids.includes('hat')) {
    const hat = new THREE.Group();
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.17 * s, 0.17 * s, 0.012 * s, 28), mat('#f3d9a4'));
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * s, 0.085 * s, 0.07 * s, 24), mat('#f3d9a4'));
    crown.position.y = 0.035 * s;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.087 * s, 0.087 * s, 0.022 * s, 24), mat('#f2a9c4'));
    band.position.y = 0.014 * s;
    hat.add(brim, crown, band);
    hat.position.set(head.x, head.y + 0.165 * s, head.z - 0.005 * s);
    hat.rotation.x = -0.12;
    add(hat, b.Head);
  }
  if (ids.includes('bow')) {
    const bow = new THREE.Group();
    const pink = mat('#f28b9b');
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.ConeGeometry(0.03 * s, 0.06 * s, 10), pink);
      loop.rotation.z = (side * Math.PI) / 2;
      loop.position.x = side * 0.03 * s;
      bow.add(loop);
    }
    bow.add(new THREE.Mesh(new THREE.SphereGeometry(0.016 * s, 10, 8), pink));
    bow.position.set(head.x + 0.04 * s, head.y + 0.16 * s, head.z - 0.04 * s);
    bow.rotation.y = 0.5;
    add(bow, b.Head);
  }
  if (ids.includes('glasses')) {
    const glasses = new THREE.Group();
    const frame = mat('#b07a63');
    for (const side of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.024 * s, 0.006 * s, 6, 18), frame);
      ring.position.x = side * 0.03 * s;
      glasses.add(ring);
    }
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.003 * s, 0.003 * s, 0.016 * s, 6), frame);
    bridge.rotation.z = Math.PI / 2;
    glasses.add(bridge);
    glasses.position.set(head.x, head.y + 0.08 * s, head.z + 0.095 * s);
    add(glasses, b.Head);
  }
  if (ids.includes('scarf')) {
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.05 * s, 0.018 * s, 8, 20), mat('#9fd3b8'));
    scarf.rotation.x = Math.PI / 2;
    scarf.scale.set(1, 0.85, 1);
    scarf.position.set(neck.x, neck.y + 0.005 * s, neck.z + 0.008 * s);
    add(scarf, b.Neck);
  }
}
