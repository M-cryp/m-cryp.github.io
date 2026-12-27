// app.js: the pages of Linked list. The list itself is in src/list.h.
let last = null; // what the last command said, and how many nodes it visited
let doubly = false;
let walking;

const undone = [];
async function send(...words) {
  const line = command(...words);
  const [before, result] = await ask('show', line);
  last = { message: result.message, ok: result.ok, steps: Number(result.rows('STEPS')[0]?.[0] ?? 0), from: before.rows('NODE').map(([value]) => value) };
  if (result.ok && words[0] !== 'search') { app.log.push(line); undone.length = 0; save(); }
  await show();
  const visits = words[0] === 'before' || words[0] === 'delete' || words[0] === 'search' ? (result.ok ? last.steps : last.from.length) : 0;
  if (words[0] === 'search') walk(visits);
}
// Lights the nodes one after the other, the way the program visited them
function walk(count) {
  const nodes = [...document.querySelectorAll('#list b')];
  let i = 0;
  clearInterval(walking);
  walking = setInterval(() => {
    nodes.forEach((node, k) => node.classList.toggle('on', k === i));
    if (++i >= count) clearInterval(walking);
  }, 320);
}

async function listPage() {
  const [result] = await ask('show');
  const nodes = result.rows('NODE');
  const [[size, head, tail, sum]] = result.rows('INFO');
  const number = { min: -99999, max: 99999, step: 1 };
  const short = (address) => (/^(0|0x0|\(nil\))$/.test(address) ? 'null' : address);
  const list = h('ul', { className: 'chain', id: 'list' }, nodes.map(([value, , prev, next], i) =>
    h('li', {}, h('b', { className: 'pop', style: `animation-delay:${i * 25}ms` }, value, h('small', {}, doubly ? `${prev === '0' || i === 0 ? 'null' : nodes[i - 1][0]} ← → ${i === nodes.length - 1 ? 'null' : nodes[i + 1][0]}` : `next: ${i === nodes.length - 1 ? 'null' : nodes[i + 1][0]}`)))));
  const pair = (label, word) => form([numberField('Number', 'n', number)], label, ({ n }) => send(word, n));
  return [
    numbers(['Nodes', size], ['Head', head], ['Tail', tail], ['Sum', money(sum)]),
    card('The list', tabs(['Next only', 'Next and previous'], doubly ? 'Next and previous' : 'Next only', (name) => { doubly = name !== 'Next only'; show(); }),
      nodes.length ? list : hint('The list is empty.'),
      h('p', { className: 'answer' + (last?.ok === false ? ' bad' : ''), role: 'status' }, last ? last.message + (last.ok && last.steps ? ` ${last.steps} ${last.steps === 1 ? 'step' : 'steps'}.` : '') : ''),
      h('p'),
      actions(button('Reverse', () => send('reverse')), button('Sort', () => send('sort')), button('Delete duplicates', () => send('unique')), button('Clear', () => send('clear')),
        button('Undo', () => { if (!app.log.length) return message('Nothing to undo.', true); undone.push(app.log.pop()); last = null; save(); show(); }),
        button('Redo', () => { if (!undone.length) return message('Nothing to redo.', true); app.log.push(undone.pop()); last = null; save(); show(); }))),
    two(
      card('Add at the end', pair('Add', 'append')), card('Add at the start', pair('Add', 'prepend')),
      card('Insert before a number', form([numberField('New number', 'n', number), numberField('Before', 'item', number)], 'Insert', ({ n, item }) => send('before', item, n))),
      card('Find or delete', form([numberField('Number', 'n', number)], 'Search', ({ n }) => send('search', n), button('Delete', ({ target }) => { const input = target.form.n; if (input.reportValidity()) send('delete', input.value); })))),
    nodes.length > 0 && card('In memory', hint('Each node keeps the address of its neighbours. That is all a linked list is.'), table(['Value', 'Address', 'Previous', 'Next'], nodes.map(([value, at, prev, next]) => [value, at, short(prev), short(next)]), '')),
  ].filter(Boolean);
}

async function costPage() {
  const rows = [['Add at the start', 'O(1)', 'O(n), everything moves'], ['Add at the end', 'O(1), the tail is known', 'O(1) most of the time'], ['Insert before a value', 'O(n) to find it, then O(1)', 'O(n) to find it, then O(n)'], ['Delete a value', 'O(n) to find it, then O(1)', 'O(n) to find it, then O(n)'], ['Search', 'O(n)', 'O(n), or O(log n) when sorted'], ['Read item number i', 'O(n)', 'O(1)']];
  return [
    card('Linked list against array', table(['Operation', 'Linked list', 'Array'], rows, '')),
    card('When to use one', h('p', {}, 'Use a linked list when you add and remove at the ends all the time, such as a queue. Use an array when you need to jump to an item by its number.')),
  ];
}

startApp({
  id: 'linked-list', name: 'Linked list', portfolio: 'linked-list', icon: 'M3 9h6v6H3zM15 9h6v6h-6zM9 12h6', start: ['append|10', 'append|20', 'append|30', 'append|40'],
  pages: [{ id: 'list', name: 'Playground', icon: ICONS.play, draw: listPage }, { id: 'cost', name: 'Cost', icon: ICONS.chart, draw: costPage }],
});
