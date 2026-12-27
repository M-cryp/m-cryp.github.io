// practice.js: the short programs, one card each.
//   file     the name of the .cpp file
//   fields   what the program asks for, in order: [label, first value, options of the input]
//   show     turns what it printed into something to draw. Without it the text is shown as it is
const numbers = (text) => (text.match(/-?\d+/g) || []);
const facts = (rows) => h('div', { className: 'totals' }, ...rows.map(([name, value]) => h('p', {}, name, h('b', {}, value))));

const PRACTICE = [
  {
    id: 'calculators', name: 'Calculators', text: 'Age, grade and medicine details.', icon: 'M6 3h12v18H6zM9 7h6M9 12h1M14 12h1M9 16h1M14 16h1',
    programs: [
      { file: 'age', name: 'Age calculator', fields: [['Your age', 21, { type: 'number', min: 0, max: 150 }]],
        show: (text) => facts([...text.matchAll(/age in (\w+) is :(-?\d+)/g)].map(([, unit, n]) => [{ day: 'Days', hours: 'Hours', minutes: 'Minutes', second: 'Seconds' }[unit], money(n)])) },
      { file: 'example', name: 'Grade checker', fields: [['Your grade', 85, { type: 'number', min: 0, max: 200 }]] },
      { file: 'proj2', name: 'Medicine details', fields: [['Name', 'Panadol', { maxLength: 40 }], ['Price', 35.5, { type: 'number', min: 0, step: 0.01 }], ['Expires on', '1/6/2028', { maxLength: 20 }], ['Quantity', 40, { type: 'number', min: 0 }]],
        show: (text) => facts([...text.matchAll(/^(medicine name|price|expiration Date|the quantity available):\s*(.*)$/gm)].map(([, name, value]) => [name[0].toUpperCase() + name.slice(1).toLowerCase(), value])) },
    ],
  },
  {
    id: 'structures', name: 'Data structures', text: 'Lists and a tree, built from pointers.', icon: 'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4',
    programs: [
      { file: 'finl', name: 'Search tree', fields: [5, 3, 9, 1, 7].map((n, i) => [`Number ${i + 1}`, n, { type: 'number', step: 1 }]), show: (text) => chain(numbers(text.split('in order :')[1])) },
      { file: 'data', name: 'Add to a list', fields: [['A number', 42, { type: 'number', step: 1 }]], show: (text) => chain(numbers(text.split('Current linked list:')[1])) },
      { file: 'toti', name: 'Remove the first node', show: (text) => h('div', { className: 'steps' }, ...text.trim().split('\n').map((line) => h('div', {}, h('p', {}, line.split(':')[0]), chain(numbers(line.split(':')[1]))))) },
      { file: 'video', name: 'Four nodes', show: (text) => chain(numbers(text)) },
      { file: 'sec1', name: 'Two nodes', show: (text) => chain(numbers(text)) },
      { file: 'prof', name: 'First node', show: (text) => chain(numbers(text)) },
    ],
  },
  {
    id: 'classes', name: 'Classes', text: 'Objects, constructors and inheritance.', icon: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
    programs: [
      { file: 'programming', name: 'Constructors and destructors' },
      { file: 'inhertanc', name: 'Constructor order' },
      { file: 'functin', name: 'Company records' },
      { file: 'midterm', name: 'Two objects' },
      { file: 'oop', name: 'Private members' },
      { file: 'inhertance', name: 'Person record' },
      { file: 'final', name: 'An object as a parameter' },
    ],
  },
  {
    id: 'basics', name: 'Basics', text: 'Hello world, arrays and switch.', icon: 'M5 7l5 5-5 5M13 18h6',
    programs: [
      { file: 'Untitled-1', name: 'Hello, World' },
      { file: 'array', name: 'Arrays' },
      { file: 'Mooo', name: 'Switch' },
    ],
  },
];

function programCard({ file, name, fields = [], show }) {
  const output = h('div', { role: 'status' });
  const start = async (lines) => {
    const { text } = await run(file, lines);
    // Questions and first lines are dropped: the fields already ask them
    const answer = fields.length ? text.split('\n').slice(-(text.trimEnd().endsWith('\n') ? 2 : 3)).join('\n') : text;
    output.replaceChildren(show ? show(text) : fields.length ? h('p', { className: 'answer' }, answer.trim()) : h('pre', {}, text.trim()));
  };
  const controls = fields.length
    ? form(fields.map(([label, value, options], i) => field(label, 'f' + i, { value, ...options })), 'Run', (d) => start(Object.values(d)))
    : null;
  const box = card(name, h('p', { className: 'file' }, file + '.cpp'), controls, controls ? h('p') : null, output);
  box.ready = start(controls ? Object.values(values(controls)) : []);
  return box;
}

function practicePage(page, { programs }) {
  const cards = programs.map(programCard);
  page.append(h('div', { className: 'two' }, ...cards));
  return Promise.all(cards.map((each) => each.ready));
}
