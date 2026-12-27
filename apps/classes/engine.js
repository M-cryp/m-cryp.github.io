// engine.js: runs the C++ program (compiled to WebAssembly) and gives the pages small helpers to draw with.

// ================================================================ The program
// The program takes one command per line. The page keeps the commands that changed something, in this browser,
// and the program replays them from the start each time. That list is the whole database.
const app = { log: [], options: null };

function save() {
  try { localStorage.setItem('cpp:' + app.options.id, JSON.stringify(app.log)); } catch { /* a private window: nothing is kept */ }
}
function loadLog() {
  try { app.log = JSON.parse(localStorage.getItem('cpp:' + app.options.id)); } catch { app.log = null; }
  if (!Array.isArray(app.log)) app.log = [...app.options.start];
}
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

async function run(lines) {
  const parts = [''];
  let problem;
  let next = 0;
  await program({
    quit: (code, error) => { if (error?.name !== 'ExitStatus') problem = error; },
    write: (text) => { parts[parts.length - 1] += text; },
    read: () => {
      if (next === lines.length) throw 'unwind'; // no more commands: stop here
      parts.push('');
      return lines[next++];
    },
  });
  if (problem) throw new Error('The program crashed: ' + problem);
  return parts.slice(1);
}

// An answer is lines such as  ROOM|3|Sara|1 . rows('ROOM') gives [['3', 'Sara', '1'], …]
function answer(text) {
  const lines = text.split('\n').filter(Boolean).map((line) => line.split('|'));
  const last = lines.findLast(([word]) => word === 'OK' || word === 'ERR');
  return {
    text,
    ok: last?.[0] !== 'ERR',
    message: last?.[1] ?? '',
    rows: (word) => lines.filter(([first]) => first === word).map((line) => line.slice(1)),
  };
}
const command = (...words) => words.map((word) => String(word ?? '').replace(/[|\n\r]/g, ' ').trim()).join('|');

// Asks without changing anything. Several questions share one run.
async function ask(...questions) {
  const before = app.options.dated ? ['today|' + today(), ...app.log] : app.log;
  const parts = await run([...before, ...questions]);
  return parts.slice(before.length).map(answer);
}
// Sends a command. If the program accepts it, it is kept and the page is drawn again.
async function act(...words) {
  const line = command(...words);
  const [result] = await ask(line);
  if (result.ok) { app.log.push(line); save(); await show(); }
  if (result.message) message(result.message, !result.ok);
  return result;
}

let messageTimer;
function message(text, isError = false) {
  const box = document.getElementById('message');
  box.textContent = text;
  box.classList.toggle('error', isError);
  box.hidden = false;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => { box.hidden = true; }, isError ? 7000 : 3500);
}

// ================================================================ Drawing
// Text is always added as text, never as HTML, so typed words can not run as code.
function h(tag, options = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(options)) {
    if (key in element) element[key] = value;
    else element.setAttribute(key, value);
  }
  element.append(...children.flat(Infinity).filter((child) => child != null && child !== false));
  return element;
}
function s(tag, options = {}, ...children) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(options)) element.setAttribute(key, value);
  element.append(...children.flat(Infinity));
  return element;
}
const icon = (path) => s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: path }));

const field = (label, name, options = {}) => h('label', {}, label, h('input', { name, required: true, ...options }));
const numberField = (label, name, options = {}) => field(label, name, { type: 'number', ...options });
const pick = (label, name, options, value) => {
  const select = h('select', { name }, options.map((option) => (Array.isArray(option) ? h('option', { value: option[0] }, option[1]) : h('option', {}, option))));
  if (value !== undefined) select.value = value;
  return h('label', {}, label, select);
};
const button = (text, onclick, className = '') => h('button', { type: 'button', className, onclick }, text);
const actions = (...buttons) => h('div', { className: 'actions' }, buttons);

function form(fields, label, onSave, ...more) {
  const element = h('form', { className: 'fields' }, fields, actions(h('button', { className: 'primary' }, label), ...more));
  element.onsubmit = (event) => {
    event.preventDefault();
    onSave(Object.fromEntries(new FormData(element)), element);
  };
  return element;
}
const card = (title, ...children) => h('div', { className: 'card' }, title && h('h2', {}, title), children);
const hint = (text) => h('p', { className: 'muted' }, text);
const two = (...children) => h('div', { className: 'two' }, children);
const split = (left, right) => h('div', { className: 'split' }, h('div', { className: 'stack' }, left), h('div', { className: 'stack' }, right));
const tag = (text, kind) => h('span', { className: 'tag ' + kind }, text);
const numbers = (...tiles) => h('div', { className: 'numbers' }, tiles.map(([label, value]) => h('div', {}, h('p', {}, h('span', {}, label), h('strong', {}, value)))));
const totals = (rows) => h('div', { className: 'totals' }, rows.map(([label, value]) => h('p', {}, label, h('b', {}, value))));
const money = (value) => Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 });

function table(head, rows, empty) {
  if (!rows.length) return h('p', { className: 'empty' }, empty);
  const line = (cells, kind) => h('tr', {}, cells.map((cell) => h(kind, {}, cell)));
  return h('div', { className: 'table' }, h('table', {}, h('thead', {}, line(head, 'th')), h('tbody', {}, rows.map((row) => line(row, 'td')))));
}
function bars(rows, unit = '') { // rows: [label, number]
  const most = Math.max(...rows.map(([, value]) => value)) || 1;
  return h('div', {}, rows.map(([label, value]) =>
    h('div', { className: 'bar' }, h('span', {}, label), h('span', {}, h('i', { style: `width:${(value / most) * 100}%` })), h('b', {}, money(value) + unit))));
}
function tabs(names, chosen, onChoose) {
  return h('div', { className: 'tabs' }, names.map((name) => {
    const each = button(name, () => onChoose(name));
    each.setAttribute('aria-pressed', name === chosen);
    return each;
  }));
}
// rows: [value, depth, order from left to right, parent]. lit: the values to highlight
function tree(rows, lit = []) {
  if (!rows.length) return h('p', { className: 'empty' }, 'The tree is empty.');
  const wide = Math.max(...rows.map(([value]) => value.replace(/\u200b/g, '').length)) * 8.6 + 22;
  const place = new Map(rows.map(([value, depth, order]) => [value, [order * (wide + 8) + wide / 2 + 4, depth * 66 + 22]]));
  const width = Math.max(rows.length * (wide + 8), 420);
  const height = Math.max(...rows.map(([, depth]) => Number(depth))) * 66 + 46;
  const left = (width - rows.length * (wide + 8)) / 2;
  return s('svg', { class: 'tree', viewBox: `${-left} 0 ${width} ${height}`, role: 'img', 'aria-label': 'Tree: ' + rows.map(([value]) => value).join(', ') },
    rows.filter(([, depth]) => depth !== '0').map(([value, , , parent]) => {
      const [x1, y1] = place.get(parent), [x2, y2] = place.get(value);
      return s('line', { x1, y1, x2, y2 });
    }),
    rows.map(([value]) => {
      const [x, y] = place.get(value);
      return s('g', { class: lit.includes(value) ? 'on' : '' }, s('rect', { x: x - wide / 2, y: y - 18, width: wide, height: 36, rx: 9 }), s('text', { x, y }, value));
    }));
}

// ================================================================ The menu and the pages
let drawing = 0;
async function show() {
  const { pages, name } = app.options;
  const chosen = pages.find(({ id }) => id === location.hash.slice(1)) ?? pages[0];
  const mine = ++drawing;
  let content;
  try {
    content = await chosen.draw();
  } catch (error) {
    console.error(error);
    content = [h('p', { className: 'answer bad' }, error.message)];
  }
  if (mine !== drawing) return; // another page was opened meanwhile
  document.title = `${chosen.name}, ${name}`;
  for (const each of document.querySelectorAll('nav button')) each.classList.toggle('active', each.dataset.page === chosen.id);
  document.getElementById('page').replaceChildren(h('h1', {}, chosen.title ?? chosen.name), ...[content].flat());
}

function startApp(options) {
  app.options = options;
  loadLog();
  const go = (id) => () => { if (location.hash === '#' + id) show(); else location.hash = id; };
  document.body.append(
    h('div', { className: 'smoke', ariaHidden: 'true' }, h('i'), h('i'), h('i')),
    h('aside', { className: 'sidebar' },
      h('button', { className: 'logo', onclick: go(options.pages[0].id) }, icon(options.icon), options.name),
      h('nav', {}, options.pages.map(({ id, name, icon: path }) => h('button', { 'data-page': id, onclick: go(id) }, icon(path), name))),
      h('div', { className: 'foot' },
        options.start.length > 0 && button('Reset the data', () => { app.log = [...options.start]; save(); show(); message('Back to the sample data.'); }),
        location.protocol === 'https:' && h('a', { href: '../../hall/#' + options.portfolio }, 'Back to the portfolio'))),
    h('main', { id: 'page' }),
    h('p', { id: 'message', role: 'status', hidden: true }),
  );
  addEventListener('hashchange', () => { scrollTo(0, 0); show(); });
  show();
}
const ICONS = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', plus: 'M12 5v14M5 12h14', chart: 'M5 20v-7M12 20V5M19 20v-10',
  bill: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', people: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-8 14-8 14 0M16 4a4 4 0 0 1 0 7M18 14c3 1 4 3 4 7',
  search: 'M11 17a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM16 16l4 4', tree: 'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4', play: 'M7 4l12 8-12 8z', book: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14',
};
