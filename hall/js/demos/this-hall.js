// Live numbers from the 3D scene.
import { num } from './helpers.js';

export default function start(box, hall) {
  if (!hall) {
    box.innerHTML = '<p class="dim">3D is off on this device, so there is nothing to measure.</p>';
    return;
  }
  box.innerHTML = `
    <div class="stack">
      <dl class="facts" id="hlS">
      </dl>
      <div class="row">
        <button type="button" class="go" id="hlB">Watch it build itself again</button>
      </div>
    </div>`;
  const show = () => {
    if (!box.closest('.page').classList.contains('on')) return;
    const s = hall.stats();
    box.querySelector('#hlS').innerHTML = [
      ['Points', num(s.points) + ' in the hologram'],
      ['Columns', s.columns],
      ['Picture', s.pixels + ' pixels'],
      ['Speed', s.fps + ' frames a second'],
    ]
      .map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`)
      .join('');
  };
  show();
  setInterval(show, 1000);
  box.querySelector('#hlB').onclick = () => {
    location.hash = '';
    hall.rebuild();
  };
}
