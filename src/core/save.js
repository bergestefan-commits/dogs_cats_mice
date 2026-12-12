// Spielstand (F-14): alles an einer Stelle im Browser (localStorage), damit es am
// nächsten Tag weitergeht. Ältere Einzelwerte (Münzen, Aussehen) werden übernommen.

const KEY = 'hkm.save';
const VERSION = 1;

const freshDay = () => ({ fed: false, petted: false, cases: [], answered: false });

function defaults() {
  return { version: VERSION, day: 1, coins: 0, look: null, today: freshDay(), inventory: {}, owned: [], placed: {} };
}

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function load() {
  const base = defaults();
  const raw = read(KEY);
  if (raw) {
    try {
      const data = JSON.parse(raw);
      return { ...base, ...data, today: { ...freshDay(), ...data.today } };
    } catch {
      return base;
    }
  }
  // Übernahme aus der Zeit vor F-14
  base.coins = Number(read('hkm.coins')) || 0;
  try {
    base.look = JSON.parse(read('hkm.look'));
  } catch {
    base.look = null;
  }
  return base;
}

/** Der aktuelle Spielstand. Ändern, dann save() aufrufen. */
export const game = load();

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(game));
  } catch {
    /* privates Surfen: dann gilt der Stand nur für diese Runde */
  }
}

/** Neuer Tag: Tageszähler hoch, Morgenaufgaben und Fälle zurücksetzen. */
export function nextDay() {
  game.day += 1;
  game.today = freshDay();
  save();
}

/** Alles löschen (zum Testen oder für ein neues Spiel). */
export function resetGame() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem('hkm.coins');
    localStorage.removeItem('hkm.look');
  } catch {
    /* nichts zu tun */
  }
}
