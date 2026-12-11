// Ladenmenü (F-15): Reiter für Futter, Spielzeug, Medizin; große Karten mit Preis.
// Reicht das Geld nicht, gibt es einen freundlichen Hinweis statt eines Fehlers.

let root = null;

function ensureRoot() {
  if (root) return root;
  root = document.createElement('div');
  root.id = 'shop';
  root.innerHTML = `
    <div class="panel">
      <div class="head">
        <span class="face">👩‍🌾</span>
        <span class="say"></span>
        <button class="close" type="button" aria-label="Laden verlassen">Tschüss 👋</button>
      </div>
      <div class="tabs"></div>
      <div class="items"></div>
    </div>`;
  document.body.appendChild(root);
  for (const ev of ['pointerdown', 'pointerup', 'wheel']) root.addEventListener(ev, (e) => e.stopPropagation());
  return root;
}

export function isShopOpen() {
  return !!root && root.classList.contains('open');
}

/**
 * @param {object} o
 * @param {{id,icon,name}[]} o.categories
 * @param {{id,cat,icon,name,price}[]} o.items
 * @param {(id) => number} o.owned       wie viele Clara schon hat (bei once: 1 = gekauft)
 * @param {(item) => boolean} o.onBuy    true = gekauft, false = zu wenig Münzen
 * @param {() => number} o.coins
 * @param {() => void} o.onClose
 */
export function showShop({ categories, items, owned, onBuy, coins, onClose, greeting }) {
  const el = ensureRoot();
  let cat = categories[0].id;
  const say = (text, mood = '') => {
    const s = el.querySelector('.say');
    s.textContent = text;
    s.className = `say ${mood}`;
  };
  say(greeting);

  const render = () => {
    const tabs = el.querySelector('.tabs');
    tabs.innerHTML = '';
    for (const c of categories) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tab' + (c.id === cat ? ' on' : '');
      b.innerHTML = `<span class="icon">${c.icon}</span><span class="name">${c.name}</span>`;
      b.addEventListener('click', () => {
        cat = c.id;
        render();
      });
      tabs.appendChild(b);
    }
    const list = el.querySelector('.items');
    list.innerHTML = '';
    for (const item of items.filter((i) => i.cat === cat)) {
      const b = document.createElement('button');
      b.type = 'button';
      const n = owned(item.id);
      const sold = item.once && n > 0;
      b.className = 'item' + (sold ? ' sold' : coins() < item.price ? ' dear' : '');
      b.innerHTML = `
        <span class="icon">${item.icon}</span>
        <span class="name">${item.name}</span>
        <span class="price">${sold ? 'gekauft' : `🪙 ${item.price}`}</span>
        ${n ? `<span class="have">${item.once ? '✓' : `×${n}`}</span>` : ''}`;
      b.addEventListener('click', () => {
        if (sold) {
          say(item.cat === 'furniture' ? `${item.icon} Steht schon bei dir zu Hause!` : `${item.icon} Hast du schon – zieh es beim Anziehen an!`);
          return;
        }
        if (onBuy(item)) {
          say(
            item.cat === 'furniture'
              ? `${item.icon} ${item.name} – wird gleich zu dir nach Hause gebracht!`
              : `${item.icon} ${item.name} – gute Wahl! Danke schön!`,
            'yes',
          );
        } else {
          const miss = item.price - coins();
          say(`Dafür fehlen noch ${miss} 🪙. Hilf mehr Tieren, dann reicht es bald!`, 'hint');
        }
        render();
      });
      list.appendChild(b);
    }
  };

  const close = el.querySelector('.close');
  const finish = () => {
    close.removeEventListener('click', finish);
    el.classList.remove('open');
    onClose?.();
  };
  close.addEventListener('click', finish);
  render();
  el.classList.add('open');
}
