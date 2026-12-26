// Turns simple notes into a formatted page while you type.
import { esc } from '../utils/dom.js';

export default function start(box) {
  box.innerHTML = `
    <div class="duo">
      <div class="stack">
        <label for="gdIn">Notes: # for a heading, - for a point</label>
        <textarea id="gdIn" class="code" spellcheck="false">
        </textarea>
      </div>
      <div class="paper" id="gdOut" aria-live="polite">
      </div>
    </div>`;
  const a = box.querySelector('#gdIn');
  const out = box.querySelector('#gdOut');
  a.value =
    '# CPU scheduling\nThe scheduler picks which ready process runs next.\n- FCFS: first come, first served\n- SJF: the shortest job goes first\n- Round robin: everyone gets a time slice\n# What to compare\n- Waiting time\n- Turnaround time';
  const draw = () => {
    let list = false;
    let h = '';
    for (const l of a.value.split('\n')) {
      const li = /^-\s*/.test(l);
      if (li !== list) {
        h += li ? '<ul>' : '</ul>';
        list = li;
      }
      h += li
        ? `<li>${esc(l.replace(/^-\s*/, ''))}</li>`
        : /^#/.test(l)
          ? `<h4>${esc(l.replace(/^#+\s*/, ''))}</h4>`
          : l.trim()
            ? `<p>${esc(l)}</p>`
            : '';
    }
    out.innerHTML = h + (list ? '</ul>' : '');
  };
  a.oninput = draw;
  draw();
}
