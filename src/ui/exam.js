// Untersuchen (F7): Werkzeugleiste mit großen Knöpfen, Ergebnis als Sprechblase mit Bild.

let root = null;

function ensureRoot() {
  if (root) return root;
  root = document.createElement('div');
  root.id = 'exam';
  root.innerHTML = `
    <div class="result"><div class="pics"></div><div class="text"></div></div>
    <div class="tools"></div>
    <button class="done" type="button">Fertig untersucht ✓</button>`;
  document.body.appendChild(root);
  return root;
}

export function isExamOpen() {
  return !!root && root.classList.contains('open');
}

/**
 * @param {{id:string, icon:string, name:string, pics:string[], text:string}[]} tools
 * @param {object} cb
 * @param {(tool) => void} [cb.onUse]   wenn ein Werkzeug benutzt wird
 * @param {() => void} cb.onDone        wenn Clara fertig ist
 */
export function showExam(tools, { onUse, onDone }) {
  const el = ensureRoot();
  const used = new Set();
  const toolsEl = el.querySelector('.tools');
  const result = el.querySelector('.result');
  const done = el.querySelector('.done');
  toolsEl.innerHTML = '';
  result.classList.remove('show');
  done.classList.remove('show');

  for (const tool of tools) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tool';
    b.innerHTML = `<span class="icon">${tool.icon}</span><span class="name">${tool.name}</span>`;
    b.addEventListener('pointerup', (e) => {
      e.stopPropagation();
      used.add(tool.id);
      b.classList.add('used');
      result.querySelector('.pics').textContent = tool.pics.join(' ');
      result.querySelector('.text').textContent = tool.text;
      result.classList.remove('show');
      void result.offsetWidth;
      result.classList.add('show');
      onUse?.(tool);
      // „Fertig“ erst, wenn alles ausprobiert wurde
      if (used.size === tools.length) done.classList.add('show');
    });
    toolsEl.appendChild(b);
  }

  const finish = (e) => {
    e.stopPropagation();
    done.removeEventListener('pointerup', finish);
    el.classList.remove('open');
    onDone?.();
  };
  done.addEventListener('pointerup', finish);
  // Klicks auf die Leiste sollen nicht zum Spielfeld durchgehen
  el.addEventListener('pointerdown', (e) => e.stopPropagation());
  el.classList.add('open');
}
