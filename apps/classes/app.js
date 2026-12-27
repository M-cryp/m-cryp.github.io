// app.js: the pages of Classes. The classes are in src/people.h.
const TYPES = { Student: ['Grade', { maxLength: 1, pattern: '.' }], Teacher: ['Subject', { maxLength: 30 }], Employee: ['Salary', { type: 'number' }] };
let refused = ''; // the last value a setter refused
const change = async (...words) => { const result = await act('set', ...words); refused = result.ok ? '' : result.message; };

async function objectsPage() {
  const [result] = await ask('objects');
  const list = result.rows('OBJECT');
  return [
    card('Create an object', form([pick('Class', 'type', Object.keys(TYPES)), field('Name', 'name', { maxLength: 30, pattern: '.*\\S.*' }), numberField('Age', 'age', { value: 20 })], 'Create', ({ type, name, age }) => act('create', type, name, age),
      button('Create a Person', () => act('create', 'Person', 'Someone', 20)))),
    two(list.map(([id, type, name, age, detail]) => card(name, hint(type),
      form([numberField('Age', 'age', { value: age })], 'setAge()', (d) => change(id, 'age', d.age)), h('p'),
      form([field(TYPES[type][0], 'detail', { ...TYPES[type][1], value: detail })], `set${TYPES[type][0]}()`, (d) => change(id, 'detail', d.detail)), h('p'),
      actions(button('Copy', () => act('copy', id)), button('Delete', () => act('delete', id), 'danger'))))),
    hint('Try an age of 200, or the grade X. The data is private, so only the setters can change it, and they refuse bad values.'),
  ];
}
async function lifePage() {
  const [result] = await ask('events');
  const events = result.rows('EVENT');
  return card('Constructors and destructors', hint('The base class is built first and destroyed last. Create, copy or delete an object to add lines.'),
    events.length ? h('ol', { className: 'events' }, events.map(([call, name]) => h('li', {}, h('span', { className: call[0] === '~' ? 'gone' : 'made' }, call), h('span', {}, name))).reverse()) : hint('Nothing has run yet.'));
}
async function callPage() {
  const [result] = await ask('call');
  return card('One loop, different answers', hint('The loop only knows Person pointers. Each object still answers with its own describe() and work().'),
    h('pre', {}, 'for (Person *p : people) {\n    cout << p->describe();\n    cout << p->work();\n}'), h('p'),
    table(['Class', 'describe()', 'work()'], result.rows('CALL'), 'Create an object first.'));
}
function familyPage() {
  const box = (x, y, name, lines, on) => s('g', { class: on ? 'on' : '' }, s('rect', { x, y, width: 200, height: 44 + lines.length * 22, rx: 10 }), s('text', { x: x + 100, y: y + 24 }, name),
    lines.map((line, i) => s('text', { x: x + 100, y: y + 52 + i * 22, style: 'font-weight:400;font-size:13px' }, line)));
  return [
    card('The family', s('svg', { class: 'tree', viewBox: '0 0 680 330', role: 'img', 'aria-label': 'Student, Teacher and Employee inherit from Person' },
      [110, 340, 570].map((x) => s('line', { x1: 340, y1: 120, x2: x, y2: 200 })),
      box(240, 10, 'Person (abstract)', ['name, age', 'setName(), setAge()', 'describe() = 0, work() = 0'], true), box(10, 200, 'Student', ['grade', 'describe(), work()']), box(240, 200, 'Teacher', ['subject', 'describe(), work()']), box(470, 200, 'Employee', ['salary', 'describe(), work()']))),
    card('The four ideas', totals([['Abstraction', 'Person can not be created'], ['Encapsulation', 'Private data, checked by setters'], ['Inheritance', 'Three classes share name and age'], ['Polymorphism', 'One call, three behaviours']])),
  ];
}

startApp({
  id: 'classes', name: 'Classes', portfolio: 'cpp-classes', icon: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  start: ['create|Student|Sara|20', 'set|1|detail|A', 'create|Teacher|Omar|41', 'set|2|detail|Databases', 'create|Employee|Mona|29'],
  pages: [
    { id: 'objects', name: 'Objects', icon: ICONS.people, draw: objectsPage }, { id: 'life', name: 'Life cycle', icon: ICONS.list, draw: lifePage },
    { id: 'calls', name: 'Polymorphism', icon: ICONS.play, draw: callPage }, { id: 'family', name: 'Family', icon: ICONS.tree, draw: familyPage },
  ],
});
