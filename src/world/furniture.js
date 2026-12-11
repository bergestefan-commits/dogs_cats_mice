import { spawn, layFlat } from '../core/assets.js';
import { game } from '../core/save.js';

// Möbel für Claras Zuhause (F-16): im Dorfladen kaufen, beim Einrichten aufstellen.
// Jedes Möbelstück hat seinen festen Platz im Haus (Koordinaten im Haus, x nach rechts, z nach vorn).

export const FURNITURE = [
  { id: 'bed', icon: '🛏️', name: 'Bett', price: 12, parts: [{ key: 'Bed_Single', at: [3.02, 1.0], rot: Math.PI / 2, height: 0.4 }] },
  { id: 'nightstand', icon: '🗄️', name: 'Nachttisch', price: 4, parts: [{ key: 'NightStand_1', at: [2.45, 0.78], rot: 0, height: 0.42 }] },
  { id: 'sofa', icon: '🛋️', name: 'Sofa', price: 10, parts: [{ key: 'Couch_Medium1', at: [0.92, 1.55], rot: Math.PI / 2, width: 1.1 }] },
  { id: 'carpet', icon: '🟫', name: 'Teppich', price: 5, parts: [{ key: 'Carpet_1', at: [1.9, 1.65], rot: 0, width: 1.4 }] },
  {
    id: 'table',
    icon: '🍽️',
    name: 'Tisch & Stuhl',
    price: 8,
    parts: [
      { key: 'Table_RoundSmall2', at: [2.55, 2.0], rot: 0, height: 0.5 },
      { key: 'Chair_1', at: [2.1, 2.05], rot: Math.PI / 2, height: 0.72 },
    ],
  },
  { id: 'bookshelf', icon: '📚', name: 'Bücherregal', price: 8, parts: [{ key: 'Bookshelf', at: [0.95, 0.78], rot: 0, height: 1.2 }] },
  { id: 'fireplace', icon: '🔥', name: 'Kamin', price: 12, parts: [{ key: 'Fireplace', at: [1.85, 0.75], rot: 0, width: 0.9 }] },
  { id: 'lamp', icon: '💡', name: 'Stehlampe', price: 5, parts: [{ key: 'Light_Floor1', at: [3.3, 2.25], rot: 0, height: 1.1 }] },
  { id: 'plant', icon: '🪴', name: 'Zimmerpflanze', price: 4, parts: [{ key: 'Houseplant_5', at: [0.8, 2.25], rot: 0, height: 0.55 }] },
];

export const FURNITURE_MODELS = [...new Set(FURNITURE.flatMap((f) => f.parts.map((p) => p.key)))].map((key) => ({
  key,
  file: `interior/${key}.glb`,
}));

const TINTS = {
  Red: '#f6b8c4',
  White: '#fbf5ea',
  Wood: '#d9b896',
  Marble: '#efe6dc',
  Couch_Blue: '#c4e6d6',
  Black: '#b8aaa0',
};

/** Ist das Möbelstück gerade aufgestellt? (gekauft = erst mal aufgestellt) */
export const isPlaced = (id) => game.owned.includes(id) && game.placed?.[id] !== false;

/** Möbel im Haus neu aufstellen, passend zum Spielstand. */
export function arrangeFurniture(home) {
  const group = home.furniture;
  group.clear();
  for (const f of FURNITURE) {
    if (!isPlaced(f.id)) continue;
    for (const p of f.parts) {
      const m = spawn(p.key, { height: p.height, width: p.width, tint: TINTS });
      m.position.set(p.at[0], home.interior.floorY, p.at[1]);
      m.rotation.y = p.rot;
      m.traverse((o) => {
        if (o.isMesh) o.castShadow = o.receiveShadow = true;
      });
      if (p.key.startsWith('Carpet')) layFlat(m); // gleiches Flackern wie im Wartezimmer vermeiden
      group.add(m);
    }
  }
}
