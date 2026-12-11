// Münzen (F9): Zähler oben rechts, Münzen fliegen vom Tierbesitzer dorthin.

const KEY = 'hkm.coins';
let el = null;
let coins = 0;

function ensure() {
  if (el) return el;
  try {
    coins = Number(localStorage.getItem(KEY)) || 0;
  } catch {
    coins = 0;
  }
  el = document.createElement('div');
  el.id = 'coins';
  el.innerHTML = '<span class="icon">🪙</span><span class="count"></span>';
  el.querySelector('.count').textContent = coins;
  document.body.appendChild(el);
  return el;
}

export function initCoins() {
  ensure();
}

export function getCoins() {
  ensure();
  return coins;
}

function bump() {
  el.querySelector('.count').textContent = coins;
  el.classList.remove('bump');
  void el.offsetWidth;
  el.classList.add('bump');
}

/**
 * Gibt Clara Münzen. Die Münzen fliegen von `from` (Bildschirm-Punkt) zum Zähler.
 * @param {number} amount
 * @param {{x:number, y:number}} [from]
 * @param {() => void} [onDone]
 */
export function addCoins(amount, from, onDone) {
  ensure();
  const target = el.querySelector('.icon').getBoundingClientRect();
  const start = from ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  let landed = 0;
  for (let i = 0; i < amount; i++) {
    const c = document.createElement('div');
    c.className = 'flying-coin';
    c.textContent = '🪙';
    c.style.left = `${start.x + (Math.random() - 0.5) * 40}px`;
    c.style.top = `${start.y + (Math.random() - 0.5) * 30}px`;
    document.body.appendChild(c);
    setTimeout(() => {
      c.style.left = `${target.left + target.width / 2}px`;
      c.style.top = `${target.top + target.height / 2}px`;
      c.classList.add('go');
    }, 60 + i * 110);
    c.addEventListener('transitionend', function land(e) {
      if (e.propertyName !== 'left') return;
      c.removeEventListener('transitionend', land);
      c.remove();
      coins++;
      bump();
      landed++;
      if (landed === amount) {
        try {
          localStorage.setItem(KEY, String(coins));
        } catch {
          /* privates Surfen: dann eben nur für diese Runde */
        }
        onDone?.();
      }
    });
  }
}
