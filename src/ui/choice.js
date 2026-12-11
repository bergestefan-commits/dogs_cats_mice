// Auswahl mit großen Bildkarten (F8): Diagnose und Behandlung.
// Kein Verlieren: ein falscher Tipp bekommt einen Hinweis, dann darf man nochmal.

let root = null;

function ensureRoot() {
  if (root) return root;
  root = document.createElement('div');
  root.id = 'choice';
  root.innerHTML = `
    <div class="ask"><div class="face">👩‍⚕️</div><div class="pics"></div><div class="text"></div></div>
    <div class="cards"></div>`;
  document.body.appendChild(root);
  // Klicks auf die Auswahl sollen nicht zum Spielfeld durchgehen
  root.addEventListener('pointerdown', (e) => e.stopPropagation());
  return root;
}

export function isChoiceOpen() {
  return !!root && root.classList.contains('open');
}

function say(el, { pics, text }, mood = '') {
  const ask = el.querySelector('.ask');
  ask.querySelector('.pics').textContent = pics.join(' ');
  ask.querySelector('.text').textContent = text;
  ask.className = `ask ${mood}`;
  void ask.offsetWidth;
  ask.classList.add('pop');
}

/**
 * @param {object} opts
 * @param {{pics:string[], text:string}} opts.question
 * @param {{id:string, icon:string, name:string, hint?:{pics:string[], text:string}}[]} opts.options
 *        icon darf ein Emoji oder ein kleines SVG sein
 * @param {string} opts.correct           id der richtigen Karte
 * @param {{pics:string[], text:string}} opts.success
 * @param {string[]} [opts.done]          Karten, die schon erledigt sind (grün, nicht antippbar)
 * @param {(option) => void} [opts.onWrong]
 * @param {() => void} opts.onCorrect
 */
export function showChoice({ question, options, correct, success, done = [], onWrong, onCorrect }) {
  const el = ensureRoot();
  const cards = el.querySelector('.cards');
  cards.innerHTML = '';
  say(el, question);
  let finished = false;

  for (const opt of options) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'card';
    b.dataset.id = opt.id;
    b.innerHTML = `<span class="icon">${opt.icon}</span><span class="name">${opt.name}</span>`;
    if (done.includes(opt.id)) {
      b.classList.add('right');
      b.disabled = true;
    }
    b.addEventListener('pointerup', (e) => {
      e.stopPropagation();
      if (finished || b.disabled) return;
      if (opt.id === correct) {
        finished = true;
        b.classList.add('right');
        say(el, success, 'yes');
        setTimeout(() => {
          el.classList.remove('open');
          onCorrect();
        }, 1400);
      } else {
        b.classList.remove('wrong');
        void b.offsetWidth;
        b.classList.add('wrong', 'tried');
        say(el, opt.hint ?? { pics: ['🤔'], text: 'Hmm, das passt nicht. Probier es nochmal!' }, 'hint');
        onWrong?.(opt);
      }
    });
    cards.appendChild(b);
  }
  el.classList.add('open');
}

/** Kleine Pinzette als Bild (dafür gibt es kein Emoji). */
export const TWEEZERS_SVG = `<svg viewBox="0 0 48 48" width="1em" height="1em" aria-hidden="true">
  <path d="M8 42 L36 6 L40 9 L15 43 Z" fill="#b9c3cf" stroke="#7d8896" stroke-width="2" stroke-linejoin="round"/>
  <path d="M8 42 L42 14 L44 18 L13 44 Z" fill="#d4dbe3" stroke="#7d8896" stroke-width="2" stroke-linejoin="round"/>
  <circle cx="10" cy="42" r="4" fill="#f2a9a2" stroke="#d9776d" stroke-width="2"/>
</svg>`;
