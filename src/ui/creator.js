// Charakter erstellen (F-17): Reiter mit großen Farbtupfern, Änderungen sieht man sofort an Clara.
import { CLOTH_COLORS, COAT_COLORS, HAIR_COLORS, OUTFITS, SKIN_TONES } from '../world/look.js';
import { EXTRAS } from '../world/extras.js';
import { game } from '../core/save.js';

let root = null;

const TABS = [
  { id: 'hair', icon: '💇‍♀️', name: 'Haare' },
  { id: 'skin', icon: '✋', name: 'Haut' },
  { id: 'clothes', icon: '👕', name: 'Kleidung' },
  { id: 'coat', icon: '🥼', name: 'Kittel' },
  { id: 'extras', icon: '🎀', name: 'Extras' },
];

function ensureRoot() {
  if (root) return root;
  root = document.createElement('div');
  root.id = 'creator';
  root.innerHTML = `
    <div class="panel">
      <div class="head">
        <span class="face">👩‍⚕️</span>
        <span class="ask">Wie sieht deine Tierärztin aus?</span>
        <button class="done" type="button">Fertig ✓</button>
      </div>
      <div class="tabs"></div>
      <div class="options"></div>
    </div>`;
  document.body.appendChild(root);
  // Klicks auf das Menü sollen nicht zum Spielfeld durchgehen
  for (const ev of ['pointerdown', 'pointerup', 'wheel']) root.addEventListener(ev, (e) => e.stopPropagation());
  return root;
}

export function isCreatorOpen() {
  return !!root && root.classList.contains('open');
}

/**
 * @param {object} look            aktuelles Aussehen
 * @param {object} cb
 * @param {(look) => void} cb.onChange
 * @param {(look) => void} cb.onDone
 */
export function showCreator(look, { onChange, onDone }) {
  const el = ensureRoot();
  const state = { ...look };
  let tab = 'hair';

  const change = (patch) => {
    Object.assign(state, patch);
    onChange(state);
    render();
  };

  const swatches = (title, colors, key, extra = []) => {
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = `<div class="label">${title}</div><div class="swatches"></div>`;
    const box = row.querySelector('.swatches');
    for (const item of extra) box.appendChild(item);
    for (const c of colors) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch';
      b.style.background = c;
      b.setAttribute('aria-label', c);
      if (state[key] === c && (key !== 'coatColor' || state.coat)) b.classList.add('on');
      b.addEventListener('click', () => change(key === 'coatColor' ? { coat: true, coatColor: c } : { [key]: c }));
      box.appendChild(b);
    }
    return row;
  };

  const render = () => {
    const tabs = el.querySelector('.tabs');
    tabs.innerHTML = '';
    for (const t of TABS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tab' + (t.id === tab ? ' on' : '');
      b.innerHTML = `<span class="icon">${t.icon}</span><span class="name">${t.name}</span>`;
      b.addEventListener('click', () => {
        tab = t.id;
        render();
      });
      tabs.appendChild(b);
    }
    const opts = el.querySelector('.options');
    opts.innerHTML = '';
    if (tab === 'hair') {
      opts.appendChild(swatches('Haarfarbe', HAIR_COLORS, 'hair'));
      const hint = document.createElement('div');
      hint.className = 'hint';
      hint.textContent = 'Die Frisur kommt mit der Kleidung: Schau mal bei 👕!';
      opts.appendChild(hint);
    }
    if (tab === 'skin') opts.appendChild(swatches('Hautfarbe', SKIN_TONES, 'skin'));
    if (tab === 'clothes') {
      const row = document.createElement('div');
      row.className = 'row';
      row.innerHTML = '<div class="label">Was ziehst du an?</div><div class="cards"></div>';
      for (const [id, o] of Object.entries(OUTFITS)) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'card' + (state.outfit === id ? ' on' : '');
        b.innerHTML = `<span class="icon">${o.icon}</span><span class="name">${o.name}</span>`;
        b.addEventListener('click', () => change({ outfit: id }));
        row.querySelector('.cards').appendChild(b);
      }
      opts.appendChild(row);
      const o = OUTFITS[state.outfit];
      opts.appendChild(swatches(o.parts.bottom.length ? 'Oberteil' : 'Farbe', CLOTH_COLORS, 'top'));
      if (o.parts.bottom.length) opts.appendChild(swatches('Hose', CLOTH_COLORS, 'bottom'));
      if (o.parts.shoes.length) opts.appendChild(swatches('Schuhe', CLOTH_COLORS, 'shoes'));
    }
    if (tab === 'extras') {
      // Extras aus dem Dorfladen (F-16): antippen = an- oder ausziehen
      const mine = EXTRAS.filter((e) => game.owned.includes(e.id));
      const row = document.createElement('div');
      row.className = 'row';
      row.innerHTML = '<div class="label">Deine Extras</div><div class="cards"></div>';
      for (const e of mine) {
        const on = (state.extras ?? []).includes(e.id);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'card' + (on ? ' on' : '');
        b.innerHTML = `<span class="icon">${e.icon}</span><span class="name">${e.name}</span>`;
        b.addEventListener('click', () => {
          const list = new Set(state.extras ?? []);
          if (on) list.delete(e.id);
          else list.add(e.id);
          change({ extras: [...list] });
        });
        row.querySelector('.cards').appendChild(b);
      }
      opts.appendChild(row);
      if (!mine.length) {
        const hint = document.createElement('div');
        hint.className = 'hint';
        hint.textContent = 'Noch keine Extras. Im Dorfladen gibt es Hut, Schleife, Brille und Halstuch!';
        opts.appendChild(hint);
      }
    }
    if (tab === 'coat') {
      const none = document.createElement('button');
      none.type = 'button';
      none.className = 'swatch none' + (state.coat ? '' : ' on');
      none.textContent = '✕';
      none.setAttribute('aria-label', 'ohne Kittel');
      none.addEventListener('click', () => change({ coat: false }));
      opts.appendChild(swatches('Kittelfarbe', COAT_COLORS, 'coatColor', [none]));
    }
  };

  const done = el.querySelector('.done');
  const finish = () => {
    done.removeEventListener('click', finish);
    el.classList.remove('open');
    onDone(state);
  };
  done.addEventListener('click', finish);
  render();
  el.classList.add('open');
}
