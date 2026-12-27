// app.js: the pages of Data structures. The structures are in src/structures.h.
const notes = {}; // the last answer of each structure
const lit = {};
const number = { min: -9999, max: 9999, step: 1 };

async function send(name, ...words) {
  const line = command(name, ...words);
  const [result] = await ask(line);
  notes[name] = result;
  lit[name] = result.rows('PATH').map(([value]) => value);
  if (result.ok && words[0] !== 'search') { app.log.push(line); save(); }
  await show();
}
const note = (name) => h('p', { className: 'answer' + (notes[name]?.ok === false ? ' bad' : ''), role: 'status' }, notes[name]?.message ?? '');
const random = (name, word) => button('Random number', () => send(name, word, Math.floor(Math.random() * 99) + 1));

function linePage(name, about, addLabel, takeLabel, draw) {
  return async () => {
    const [result] = await ask(name + '|show');
    const items = result.rows('ITEM').map(([value]) => value);
    return [
      card('', hint(about), form([numberField('Number', 'n', number)], addLabel, ({ n }) => send(name, 'push', n), button(takeLabel, () => send(name, 'pop')), random(name, 'push')), note(name)),
      card(items.length + (items.length === 1 ? ' value' : ' values'), items.length ? draw(items) : hint('It is empty.')),
    ];
  };
}
const treePage = (name, about) => async () => {
  const [result] = await ask(name + '|show');
  const rows = result.rows('NODE');
  const control = form([numberField('Number', 'n', number)], 'Insert', ({ n }) => send(name, 'insert', n),
    ...['search', 'remove'].map((word) => button(word === 'search' ? 'Search' : 'Remove', ({ target }) => { const input = target.form.n; if (input.reportValidity()) send(name, word, input.value); })), random(name, 'insert'));
  return [
    card('', hint(about), control, note(name)),
    card('The tree', tree(rows, lit[name])),
    rows.length > 0 && card('Three ways to walk it', totals([...result.rows('WALK'), ['Height', result.rows('HEIGHT')[0][0]]])),
  ].filter(Boolean);
};
function heapTree(items) { // child i has parent (i - 1) / 2. Equal values are told apart by an invisible mark
  const mark = (i) => items[i] + '\u200b'.repeat(i);
  let order = 0;
  const rows = [];
  (function visit(i, depth) {
    if (i >= items.length) return;
    visit(2 * i + 1, depth + 1);
    rows.push([mark(i), String(depth), order++, i ? mark((i - 1) >> 1) : '']);
    visit(2 * i + 2, depth + 1);
  })(0, 0);
  const picture = tree(rows);
  return h('div', {}, picture, hint('As an array: ' + items.join(', ')));
}
async function hashPage() {
  const [result] = await ask('hash|show');
  return [
    card('', hint('The remainder after dividing by 7 chooses the bucket, so a search looks in one bucket only.'), form([numberField('Number', 'n', number)], 'Insert', ({ n }) => send('hash', 'insert', n),
      ...['search', 'remove'].map((word) => button(word === 'search' ? 'Search' : 'Remove', ({ target }) => { const input = target.form.n; if (input.reportValidity()) send('hash', word, input.value); })), random('hash', 'insert')), note('hash')),
    card('Seven buckets', result.rows('BUCKET').map(([bucket, ...values]) => h('div', { className: 'bucket' }, h('span', {}, bucket), values.length ? h('ul', { className: 'chain' }, values.map((value) => h('li', {}, h('b', {}, value)))) : hint('empty')))),
  ];
}
const row = (items) => h('ul', { className: 'chain' }, items.map((value) => h('li', {}, h('b', { className: 'pop' }, value))));

startApp({
  id: 'data-structures', name: 'Data structures', portfolio: 'data-structures', icon: ICONS.tree,
  start: ['stack|push|10', 'stack|push|20', 'stack|push|30', 'queue|push|5', 'queue|push|10', 'queue|push|15', 'queue|push|7', ...[1, 2, 3, 4, 5, 6, 7].flatMap((n) => [`bst|insert|${n * 10}`, `avl|insert|${n * 10}`]), ...[42, 15, 27, 8, 33, 19].map((n) => 'heap|push|' + n), ...[7, 14, 22, 30, 5, 41].map((n) => 'hash|insert|' + n)],
  pages: [
    { id: 'stack', name: 'Stack', icon: 'M4 6h16v4H4zM4 14h16v4H4z', draw: linePage('stack', 'Last in, first out, like a pile of plates.', 'Push', 'Pop', (items) => h('div', { className: 'stackview' }, items.map((value) => h('b', { className: 'pop' }, value)))) },
    { id: 'queue', name: 'Queue', icon: ICONS.people, draw: linePage('queue', 'First in, first out, like a line of people. The front is on the left.', 'Join', 'Leave', row) },
    { id: 'bst', name: 'Search tree', icon: ICONS.tree, draw: treePage('bst', 'Smaller goes left, bigger goes right. Numbers that arrive in order make it one long line.') },
    { id: 'avl', name: 'AVL tree', icon: ICONS.tree, draw: treePage('avl', 'A search tree that rotates to stay balanced. It has the same numbers as the search tree, so compare the two.') },
    { id: 'heap', name: 'Heap', icon: ICONS.chart, draw: linePage('heap', 'The smallest value is always at the top.', 'Add', 'Take the smallest', heapTree) },
    { id: 'hash', name: 'Hash table', icon: ICONS.list, draw: hashPage },
  ],
});
