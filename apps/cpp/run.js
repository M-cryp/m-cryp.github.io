// run.js: runs the real C++ programs, compiled to WebAssembly, and small helpers to draw the page.

// ================================================================ Running a program
const scripts = {};

function load(name) {
  scripts[name] ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `programs/${name}.js`;
    script.onload = () => resolve(window['cpp_' + name.replace(/\W/g, '_')]);
    script.onerror = () => reject(new Error(`programs/${name}.js is missing.`));
    document.head.append(script);
  });
  return scripts[name];
}

// Gives the program these lines as if they were typed.
// The answer: parts[0] is what it printed before the first line, parts[1] after the first line, and so on.
// The program starts from the beginning every time, so a page keeps the list of lines and adds to it.
async function run(name, lines = []) {
  const start = await load(name);
  const parts = [''];
  const typed = [];
  let problem;
  await start({
    quit: (code, error) => { if (error?.name !== 'ExitStatus') problem = error; }, // a crash inside the program
    write: (text) => { parts[parts.length - 1] += text; },
    read: () => {
      if (typed.length === lines.length) throw 'unwind'; // no more lines: stop here
      typed.push(String(lines[typed.length]));
      parts.push('');
      return typed.at(-1);
    },
  });
  if (problem) throw new Error('The program crashed: ' + problem);
  return { parts, typed, text: parts.join('\n') };
}

// ================================================================ Drawing
// Text is always added as text, never as HTML, so typed values can not run as code.
function h(tag, options = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(options)) {
    if (key in element && key !== 'list') element[key] = value;
    else element.setAttribute(key, value);
  }
  element.append(...children.filter((child) => child != null));
  return element;
}

function icon(path) {
  const box = h('span');
  box.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
  return box.firstChild;
}

const field = (label, name, options = {}) => h('label', {}, label, h('input', { name, required: true, ...options }));
const pick = (label, name, options) =>
  h('label', {}, label, h('select', { name }, ...options.map(([value, text]) => h('option', { value }, text))));
const button = (text, onclick, className = '') => h('button', { type: 'button', className, onclick }, text);
const values = (form) => Object.fromEntries(new FormData(form));

function form(fields, label, onSave) {
  const element = h('form', { className: 'fields' }, ...fields, h('div', { className: 'actions' }, h('button', { className: 'primary' }, label)));
  element.onsubmit = (event) => {
    event.preventDefault();
    onSave(values(element), element);
  };
  return element;
}

const card = (title, ...children) => h('div', { className: 'card' }, title ? h('h2', {}, title) : null, ...children);
const say = (box, text, bad = false) => {
  box.textContent = text;
  box.classList.toggle('bad', bad);
};
const answerBox = () => h('p', { className: 'answer', role: 'status' });

function chain(numbers, isNew = () => false) {
  return h('ul', { className: 'chain' }, ...numbers.map((n) => h('li', {}, h('b', { className: isNew(n) ? 'new' : '' }, n))));
}

function table(head, rows) {
  const line = (cells, tag) => h('tr', {}, ...cells.map((cell) => h(tag, {}, cell)));
  return h('div', { className: 'table' }, h('table', {}, h('thead', {}, line(head, 'th')), h('tbody', {}, ...rows.map((row) => line(row, 'td')))));
}

const money = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });

// "What the program printed": the same run as it looks in a terminal, typed lines in gold
function consoleView() {
  const screen = h('pre', { tabIndex: 0 });
  const box = h('details', {}, h('summary', {}, 'See it in the terminal'), screen);
  box.show = ({ parts, typed }) => {
    screen.replaceChildren(...parts.flatMap((text, i) => (i ? [h('i', {}, typed[i - 1] + '\n'), text] : [text])));
  };
  return box;
}
