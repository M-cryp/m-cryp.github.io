// Adds up a hotel bill.
import { num, row, choose } from './helpers.js';

export default function start(box) {
  const I = [
    ['days', 'Days', 3, 1, 14],
    ['rooms', 'Rooms, 500 a day', 2, 0, 20],
    ['cars', 'Cars, 500 a day', 1, 0, 20],
    ['breakfast', 'Breakfasts, 50', 4, 0, 40],
    ['lunch', 'Lunches, 100', 2, 0, 40],
    ['dinner', 'Dinners, 120', 2, 0, 40],
  ];
  const v = Object.fromEntries(I.map((i) => [i[0], i[2]]));
  let spa = 1;
  const S = [
    ['No spa', 0],
    ['Body and mind', 100],
    ['Blossom spa', 200],
    ['Massage paradise', 300],
  ];
  box.innerHTML = `<div class="duo"><div class="stack">${I.map(([k, t]) => `<div class="step"><span>${t}</span><button type="button" data-k="${k}" data-d="-1" aria-label="Fewer: ${t}">−</button><output id="bl_${k}"></output><button type="button" data-k="${k}" data-d="1" aria-label="More: ${t}">+</button></div>`).join('')}${row(
    'blS',
    S.map((s) => s[0]),
    1,
  )}</div><dl class="facts bill" id="blO" aria-live="polite"></dl></div>`;
  const draw = () => {
    for (const i of I) box.querySelector('#bl_' + i[0]).textContent = v[i[0]];
    const L = [
      ['Rooms', v.rooms * 500 * v.days],
      ['Cars', v.cars * 500 * v.days],
      ['Meals', v.breakfast * 50 + v.lunch * 100 + v.dinner * 120],
      ['Spa', S[spa][1]],
    ];
    box.querySelector('#blO').innerHTML =
      L.map(([a, b]) => `<dt>${a}</dt><dd>${num(b)}</dd>`).join('') +
      `<dt>Total</dt><dd class="sum">${num(L.reduce((a, b) => a + b[1], 0))}</dd>`;
  };
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    const i = I.find((x) => x[0] === b.dataset.k);
    v[i[0]] = Math.min(i[4], Math.max(i[3], v[i[0]] + +b.dataset.d));
    draw();
  });
  choose(box, 'blS', (i) => {
    spa = i;
    draw();
  });
  draw();
}
