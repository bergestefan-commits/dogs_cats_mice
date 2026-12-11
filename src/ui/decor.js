// Einrichten (F-16): gekaufte Möbel aufstellen oder wegräumen.

let root = null;

function ensureRoot() {
  if (root) return root;
  root = document.createElement('div');
  root.id = 'decor';
  root.innerHTML = `
    <div class="panel">
      <div class="head">
        <span class="face">🏡</span>
        <span class="say">Zuhause einrichten</span>
        <button class="done" type="button">Fertig ✓</button>
      </div>
      <div class="items"></div>
    </div>`;
  document.body.appendChild(root);
  for (const ev of ['pointerdown', 'pointerup', 'wheel']) root.addEventListener(ev, (e) => e.stopPropagation());
  return root;
}

export function isDecorOpen() {
  return !!root && root.classList.contains('open');
}

/**
 * @param {object} o
 * @param {{id,icon,name}[]} o.items     gekaufte Möbel
 * @param {(id) => boolean} o.isPlaced
 * @param {(id, placed) => void} o.onToggle
 * @param {() => void} o.onDone
 */
export function showDecor({ items, isPlaced, onToggle, onDone }) {
  const el = ensureRoot();
  const render = () => {
    const list = el.querySelector('.items');
    list.innerHTML = '';
    if (!items.length) {
      list.innerHTML = '<div class="hint">Noch leer hier! Im Dorfladen gibt es Bett, Sofa, Kamin und mehr. 🛋️</div>';
      return;
    }
    for (const f of items) {
      const on = isPlaced(f.id);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'item' + (on ? ' on' : '');
      b.innerHTML = `<span class="icon">${f.icon}</span><span class="name">${f.name}</span>`;
      b.addEventListener('click', () => {
        onToggle(f.id, !on);
        render();
      });
      list.appendChild(b);
    }
  };
  const done = el.querySelector('.done');
  const finish = () => {
    done.removeEventListener('click', finish);
    el.classList.remove('open');
    onDone();
  };
  done.addEventListener('click', finish);
  render();
  el.classList.add('open');
}
