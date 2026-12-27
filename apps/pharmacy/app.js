// app.js: the pages of Pharmacy. The data structures are in src/pharmacy.h.
const KINDS = { 'In stock': 'good', Low: 'warn', Out: 'bad', Expired: 'bad' };
const medicines = async () => (await ask('stock'))[0].rows('MED');
let path = [];

async function counterPage() {
  const [stock, queue, stats] = await ask('stock', 'queue', 'stats');
  const names = stock.rows('MED').map(([name]) => name);
  const waiting = queue.rows('CUSTOMER');
  const [[income, , , low]] = stats.rows('STATS');
  const [next] = waiting;
  return [
    numbers(['Income (EGP)', money(income)], ['Customers waiting', waiting.length], ['Low or out of stock', low]),
    two(
      card('Now serving', next ? [h('p', { className: 'big' }, next[0]), hint(`${next[2]} of ${next[1]}`), actions(button('Serve', () => act('serve'), 'primary'), button('Skip', () => act('skip')))] : hint('No one is waiting.')),
      card('Sell without the queue', form([pick('Medicine', 'name', names), numberField('Quantity', 'n', { min: 1, value: 1 })], 'Sell', ({ name, n }) => act('sell', name, n))),
      card('Join the queue', form([field('Customer', 'who', { maxLength: 40, pattern: '.*\\S.*' }), pick('Medicine', 'name', names), numberField('Quantity', 'n', { min: 1, value: 1 })], 'Join', ({ who, name, n }) => act('join', who, name, n))),
      card('The queue', table(['Customer', 'Medicine', 'Quantity'], waiting, 'The queue is empty.'))),
  ];
}

async function stockPage() {
  const list = await medicines();
  const restock = h('div', {});
  return [
    card('Stock', table(['Medicine', 'Category', 'Quantity', 'Price (EGP)', 'Expires', 'Status', ''], list.map(([name, category, quantity, price, expiry, status]) =>
      [name, category, quantity, money(price), expiry || 'Not set', tag(status, KINDS[status]), button('Remove', () => act('remove', name))]), 'The shelves are empty.'), restock),
    two(
      card('Add a medicine', form([field('Name', 'name', { maxLength: 40, pattern: '.*\\S.*' }), field('Category', 'category', { maxLength: 30, required: false }), numberField('Quantity', 'n', { min: 0 }), numberField('Price', 'price', { min: 0.01, step: 0.01 }), field('Expiry date', 'expiry', { type: 'date', required: false })],
        'Add', ({ name, category, n, price, expiry }) => act('add', name, category, n, price, expiry))),
      list.length > 0 && card('Restock', form([pick('Medicine', 'name', list.map(([name]) => name)), numberField('Quantity', 'n', { min: 1, value: 10 })], 'Restock', ({ name, n }) => act('restock', name, n)))),
  ];
}

async function salesPage() {
  const [sales, stats] = await ask('sales', 'stats');
  const [[income, count, value, , , served, rating]] = stats.rows('STATS');
  const list = sales.rows('SALE');
  const best = new Map();
  for (const [name, n] of list) best.set(name, (best.get(name) ?? 0) + Number(n));
  return [
    numbers(['Income (EGP)', money(income)], ['Sales', count], ['Stock value (EGP)', money(value)], ['Customers served', served], ['Rating', rating === '-1' ? 'None yet' : rating + '%']),
    two(
      card('Sales', hint('A stack: the newest sale is on top, so it is the one that can be undone.'), list.length > 0 && actions(button('Undo the last sale', () => act('undo'))),
        table(['Medicine', 'Quantity', 'Total (EGP)', 'Customer'], list.map(([name, n, total, who]) => [name, n, money(total), who || 'Counter']), 'Nothing sold yet.')),
      card('Most sold', best.size ? bars([...best].sort((a, b) => b[1] - a[1]).slice(0, 6)) : hint('Nothing sold yet.')),
      card('Rate the service', form([numberField('Rating out of 100', 'score', { min: 0, max: 100, value: 90 })], 'Send', ({ score }) => act('rate', score)))),
  ];
}

async function searchPage() {
  const [nodes] = await ask('tree');
  const rows = nodes.rows('NODE');
  const result = h('p', { className: 'answer', role: 'status' });
  const picture = h('div', {}, tree(rows));
  return [
    card('Search', hint('The names are in a binary search tree. Each step goes left or right, so most names are never looked at.'),
      form([field('Medicine', 'name', { maxLength: 40 })], 'Search', async ({ name }) => {
        const [found] = await ask(command('search', name));
        path = found.rows('PATH').map(([each]) => each);
        picture.replaceChildren(tree(rows, path));
        result.textContent = `${found.message} ${path.length} of ${rows.length} names checked.`;
        result.classList.toggle('bad', !found.ok);
      }), result),
    card('The tree', picture),
  ];
}

startApp({
  id: 'pharmacy', name: 'Pharmacy', portfolio: 'pharmacy', icon: 'M8 4l12 12a4 4 0 0 1-6 5L3 10a4 4 0 0 1 5-6zM14 10l-6 6', dated: true,
  start: ['add|Panadol|Pain relief|40|35|2028-06-01', 'add|Vitamin C|Vitamins|25|60.5|2027-11-15', 'add|Cough syrup|Cold and flu|6|48|2027-03-20', 'add|Antacid|Stomach|18|22|2028-01-10', 'add|Eye drops|Eyes|0|41.25|2027-09-05', 'add|Zinc|Vitamins|30|75|2028-04-12', 'add|Bandage|First aid|50|12|',
    'sell|Panadol|3', 'join|Sara|Vitamin C|2', 'serve', 'sell|Zinc|1', 'join|Omar|Panadol|1', 'join|Mona|Cough syrup|2', 'rate|92'],
  pages: [
    { id: 'counter', name: 'Counter', icon: ICONS.home, draw: counterPage },
    { id: 'stock', name: 'Stock', icon: ICONS.list, draw: stockPage },
    { id: 'sales', name: 'Sales', icon: ICONS.chart, draw: salesPage },
    { id: 'search', name: 'Search', icon: ICONS.search, draw: searchPage },
  ],
});
