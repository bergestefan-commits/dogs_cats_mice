// Sprechblasen-Dialog: große Bilder, kurzer Text, antippen = weiter.

let root = null;

function ensureRoot() {
  if (root) return root;
  root = document.createElement('div');
  root.id = 'dialog';
  root.innerHTML = `
    <div class="bubble">
      <div class="face"></div>
      <div class="content">
        <div class="who"></div>
        <div class="pics"></div>
        <div class="text"></div>
      </div>
      <div class="next">▶</div>
    </div>`;
  document.body.appendChild(root);
  return root;
}

export function isDialogOpen() {
  return !!root && root.classList.contains('open');
}

/**
 * Zeigt nacheinander die Zeilen eines Gesprächs.
 * @param {{who:string, face:string, pics:string[], text:string}[]} lines
 * @param {() => void} onDone
 */
export function showDialog(lines, onDone) {
  const el = ensureRoot();
  let i = 0;
  const show = () => {
    const line = lines[i];
    el.querySelector('.face').textContent = line.face;
    el.querySelector('.who').textContent = line.who;
    el.querySelector('.pics').textContent = line.pics.join(' ');
    el.querySelector('.text').textContent = line.text;
    el.querySelector('.next').textContent = i < lines.length - 1 ? '▶' : '✓';
    el.classList.toggle('clara', line.who === 'Clara');
    // kleine Hüpf-Animation bei jeder neuen Zeile
    const bubble = el.querySelector('.bubble');
    bubble.classList.remove('pop');
    void bubble.offsetWidth;
    bubble.classList.add('pop');
  };
  const next = (e) => {
    e.preventDefault();
    e.stopPropagation();
    i++;
    if (i < lines.length) return show();
    el.classList.remove('open');
    el.removeEventListener('pointerup', next);
    onDone?.();
  };
  el.addEventListener('pointerup', next);
  el.classList.add('open');
  show();
}
