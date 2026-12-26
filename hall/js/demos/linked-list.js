// Adds and removes nodes, and says which pointers changed.

export default function start(box) {
  const a = [10, 20, 30, 40];
  let hot = -1;
  let msg = '4 nodes. The last one points to nothing.';
  box.innerHTML = `
    <div class="stack">
      <div class="nodes" id="llN" aria-live="polite">
      </div>
      <p id="llM" class="dim">
      </p>
      <div class="row fields">
        <label for="llV">Number<input id="llV" type="number" inputmode="numeric" value="25">
        </label>
        <label for="llB">Before<input id="llB" type="number" inputmode="numeric" value="30">
        </label>
      </div>
      <div class="row">
        <button type="button" data-o="append">Append</button>
        <button type="button" data-o="insert">Insert before</button>
        <button type="button" data-o="delete">Delete number</button>
      </div>
    </div>`;
  const $ = (s) => box.querySelector(s);
  const draw = () => {
    $('#llN').innerHTML =
      a.map((x, i) => `<b class="${i === hot ? 'on' : ''}">${x}</b><i>→</i>`).join('') +
      '<span class="dim">null</span>';
    $('#llM').textContent = msg;
  };
  box.addEventListener('click', (e) => {
    const o = e.target.dataset.o;
    if (!o) return;
    const v = Math.trunc(+$('#llV').value);
    const b = Math.trunc(+$('#llB').value);
    hot = -1;
    if (o !== 'delete' && a.length >= 12) msg = 'Twelve nodes is enough for this page. Delete one first.';
    else if (o === 'append') {
      a.push(v);
      hot = a.length - 1;
      msg = `Walked ${a.length - 1} nodes to the end, then linked ${v}.`;
    } else {
      const t = o === 'insert' ? b : v;
      const i = a.indexOf(t);
      if (i < 0) msg = `${t} is not there.`;
      else if (o === 'insert') {
        a.splice(i, 0, v);
        hot = i;
        msg = i ? `${a[i - 1]} now points to ${v}, and ${v} points to ${t}.` : `${v} is the new head.`;
      } else {
        a.splice(i, 1);
        msg = !a.length
          ? 'The list is empty.'
          : i
            ? `${a[i - 1]} now skips over ${v}. ${a.length} left.`
            : `The head moved to ${a[0]}. ${a.length} left.`;
      }
    }
    draw();
  });
  draw();
}
