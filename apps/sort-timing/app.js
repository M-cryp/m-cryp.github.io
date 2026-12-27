// app.js: the pages of Sort timing. The six algorithms are in src/sorting.h.
const NAMES = ['Bubble', 'Insertion', 'Selection', 'Merge', 'Quick', 'Heap'];
const COLORS = ['#f0a3a3', '#e3c07a', '#d9a0e8', '#8fc7b5', '#8cc6ff', '#f3f4f6'];
const ORDERS = [['random', 'Random'], ['sorted', 'Already sorted'], ['reversed', 'Reversed'], ['few', 'Only 5 different numbers']];
const milliseconds = (value) => (value < 10 ? Number(value).toFixed(1) : money(Math.round(value))) + ' ms';
let timer;

// Runs something slow: the button waits, and the page has time to show it
async function slowly(element, work) {
  const press = element.querySelector('.primary');
  press.disabled = true;
  await new Promise((resolve) => setTimeout(resolve, 60));
  try { await work(); } finally { press.disabled = false; }
}

function racePage() {
  const result = h('div', {}, hint('Press Start to race them on this device.'));
  return [
    card('The race', hint('All six get the same numbers.'), form([numberField('How many numbers', 'n', { min: 2, max: 20000, value: 5000 }), pick('Their order', 'order', ORDERS)], 'Start', (d, element) => slowly(element, async () => {
      const [race] = await ask(command('race', d.n, d.order));
      if (!race.ok) return message(race.message, true);
      const rows = race.rows('TIME').sort((a, b) => a[2] - b[2]);
      const most = Math.max(...rows.map((row) => row[2])) || 1;
      result.replaceChildren(
        h('div', {}, rows.map(([name, , time]) => h('div', { className: 'bar' }, h('span', {}, name), h('span', {}, h('i', { style: `width:${(time / most) * 100}%` })), h('b', {}, milliseconds(time))))),
        table(['Place', 'Algorithm', 'Time', 'Comparisons', 'Moves', 'Sorted correctly'], rows.map(([name, , time, comparisons, moves, good], i) => [i + 1, name, milliseconds(time), money(comparisons), money(moves), good === 'yes' ? 'Yes' : 'No']), ''));
    }))),
    card('Results', result),
  ];
}

function stepsPage() {
  const view = h('div', { className: 'columns' });
  const text = h('p', { className: 'answer', role: 'status' });
  const position = h('input', { type: 'range', min: 0, max: 0, value: 0, ariaLabel: 'Step' });
  let frames = [];
  let summary = '';
  const WORDS = { start: 'The start.', compare: 'Compare', swap: 'Swap', move: 'Move', place: 'Put in place', done: 'Sorted.' };
  function draw(k) {
    const [i, j, what, list] = frames[k];
    const values = list.split(',').map(Number);
    const low = Math.min(...values, 0), span = Math.max(...values) - low || 1;
    view.replaceChildren(...values.map((value, at) => h('div', { className: at === Number(i) || at === Number(j) ? 'on' : '', style: `height:${14 + ((value - low) / span) * 86}%` }, String(value))));
    view.classList.toggle('done', what === 'done');
    position.value = k;
    text.textContent = what === 'compare' || what === 'swap' ? `${WORDS[what]} ${values[i]} and ${values[j]}.` : what === 'done' ? `${WORDS.done} ${summary}` : WORDS[what] + (/\.$/.test(WORDS[what]) ? '' : '.');
  }
  const stop = () => { clearInterval(timer); play.textContent = 'Play'; };
  function start() {
    if (Number(position.value) >= frames.length - 1) position.value = 0;
    play.textContent = 'Pause';
    clearInterval(timer);
    timer = setInterval(() => {
      const next = Number(position.value) + 1;
      if (next >= frames.length || !view.isConnected) return stop();
      draw(next);
      if (next === frames.length - 1) stop();
    }, 420);
  }
  const play = button('Play', () => (play.textContent === 'Play' ? start() : stop()), 'primary');
  position.oninput = () => { stop(); draw(Number(position.value)); };
  async function load({ algorithm, list }) {
    stop();
    const [result] = await ask(command('steps', algorithm, list.trim().replace(/[\s,،]+/g, ',')));
    if (!result.ok) return message(result.message, true);
    frames = result.rows('FRAME');
    summary = result.message;
    position.max = frames.length - 1;
    draw(0);
  }
  const choose = form([pick('Algorithm', 'algorithm', NAMES.map((name, i) => [i, name])), field('Numbers, 2 to 16', 'list', { value: '7,3,9,1,8,2,6,4', maxLength: 120 })], 'Show', async (d) => { await load(d); if (frames.length) start(); });
  load({ algorithm: 0, list: '7,3,9,1,8,2,6,4' });
  return [card('', choose), card('Step by step', view, text, h('p'), position, h('p'), actions(play, button('Back', () => { stop(); draw(Math.max(0, position.value - 1)); }), button('Next', () => { stop(); draw(Math.min(frames.length - 1, Number(position.value) + 1)); })))];
}

function growthPage() {
  const result = h('div', {}, hint('Press Measure. It takes a few seconds.'));
  return [
    card('', hint('The same race with 500, 1,000, 2,000, 4,000 and 8,000 numbers.'), form([pick('Their order', 'order', ORDERS)], 'Measure', (d, element) => slowly(element, async () => {
      const [growth] = await ask(command('growth', d.order));
      const rows = growth.rows('TIME');
      const most = Math.max(...rows.map((row) => row[2])) || 1;
      const x = (n) => 50 + (n / 8000) * 620, y = (time) => 270 - (time / most) * 240;
      const lines = s('svg', { class: 'lines', viewBox: '0 0 700 310', role: 'img', 'aria-label': 'Time against how many numbers' },
        s('path', { class: 'axis', d: 'M50 20V270H680' }), s('text', { x: 50, y: 14 }, milliseconds(most)),
        [2000, 4000, 8000].map((n) => s('text', { x: x(n), y: 292, 'text-anchor': 'middle' }, money(n))),
        NAMES.map((name, i) => s('path', { style: `color:${COLORS[i]}`, d: 'M50 270' + rows.filter((row) => row[0] === name).map(([, n, time]) => `L${x(n)} ${y(time)}`).join('') })));
      result.replaceChildren(lines, h('p', { className: 'key' }, NAMES.map((name, i) => h('span', {}, h('i', { style: `background:${COLORS[i]}` }), name))),
        table(['Algorithm', '500', '1,000', '2,000', '4,000', '8,000'], NAMES.map((name) => [name, ...rows.filter((row) => row[0] === name).map((row) => milliseconds(row[2]))]), ''));
    }))),
    card('How the time grows', result),
  ];
}

const aboutPage = () => card('The six algorithms', table(['Algorithm', 'Usual time', 'Worst time', 'The idea'], [
  ['Bubble', 'O(n²)', 'O(n²)', 'Swap neighbours until a pass changes nothing.'], ['Insertion', 'O(n²)', 'O(n²)', 'Slide each number back to its place. Fast when nearly sorted.'],
  ['Selection', 'O(n²)', 'O(n²)', 'Find the smallest, put it first, repeat.'], ['Merge', 'O(n log n)', 'O(n log n)', 'Split in half, sort both, merge them.'],
  ['Quick', 'O(n log n)', 'O(n²)', 'Smaller than the pivot to the left, bigger to the right.'], ['Heap', 'O(n log n)', 'O(n log n)', 'Build a heap, then take the biggest each time.']], ''));

startApp({
  id: 'sort-timing', name: 'Sort timing', portfolio: 'sort-timing', icon: 'M5 20v-5M10 20v-9M15 20V8M20 20V4', start: [],
  pages: [
    { id: 'race', name: 'Race', icon: ICONS.play, draw: racePage }, { id: 'steps', name: 'Step by step', icon: ICONS.list, draw: stepsPage },
    { id: 'growth', name: 'Growth', icon: ICONS.chart, draw: growthPage }, { id: 'about', name: 'Algorithms', icon: ICONS.book, draw: aboutPage },
  ],
});
