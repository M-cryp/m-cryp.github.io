// projects.js: the interface of the five bigger programs. Prices, checks and answers all come from the C++ code.

// ================================================================ problemsolving.cpp
function bookingPage(page) {
  let days = 2;
  let lines = []; // everything chosen so far, as the program reads it
  const answer = answerBox();
  const bill = h('div', { className: 'totals' });
  const terminal = consoleView();

  async function refresh(asked) {
    const result = await run('problemsolving', [days, ...lines, 5]);
    if (asked) {
      // The first real line the program printed after the last value of this choice
      const text = result.parts[1 + lines.length - asked.after].split('\n').map((line) => line.trim()).find((line) => line && !/^\*+$/.test(line));
      say(answer, text, /no enough|please/.test(text));
    }
    const checkout = result.parts.at(-1);
    const amount = (word) => checkout.match(new RegExp(`(-?\\d+)\\s+${word}\\s+(-?\\d+)`)).slice(1);
    const row = (label, word) => {
      const [count, price] = amount(word);
      return h('p', {}, `${label} × ${count}`, h('b', {}, money(price)));
    };
    bill.replaceChildren(
      row('Rooms', 'rooms'), row('Meals', 'meals'), row('Spa sessions', 'spa'), row('Cars', 'cars'),
      h('p', { className: 'big' }, 'Total (EGP)', h('b', {}, money(checkout.match(/Total price is (-?\d+)/)[1]))),
    );
    terminal.show(result);
  }
  // after: how many lines of the choice come after the one that gets the answer
  const add = (choice, after = 0) => { lines.push(...choice); return refresh({ after }); };

  const count = (name, label) => h('input', { type: 'number', min: 1, max: 20, value: 1, name, ariaLabel: label, required: true });
  function service(title, text, controls, onAdd) {
    const row = h('form', { className: 'service' },
      h('div', {}, h('b', {}, title), h('div', { className: 'muted' }, text)),
      h('div', { className: 'row' }, ...controls, h('button', {}, 'Add')));
    row.onsubmit = (event) => { event.preventDefault(); onAdd(values(row)); };
    return row;
  }
  const choice = (name, label, options) => h('select', { name, ariaLabel: label }, ...options.map((text, i) => h('option', { value: i + 1 }, text)));

  const stay = h('input', { type: 'number', min: 1, max: 365, value: days, required: true });
  stay.onchange = () => { if (stay.reportValidity()) { days = stay.valueAsNumber; refresh(); } };

  page.append(
    h('div', { className: 'split' },
      h('div', {},
        card('Your stay',
          h('label', {}, 'How many days will you stay?', stay),
          service('Rooms', '500 a day, 20 rooms', [count('n', 'Number of rooms')], ({ n }) => add([1, n])),
          service('Meals', 'Breakfast 50, lunch 100, dinner 120', [choice('type', 'Meal', ['Breakfast', 'Lunch', 'Dinner']), count('n', 'Number of meals')], ({ type, n }) => add([2, type, n, 4], 1)),
          service('Spa', '100, 200 or 300 a session', [choice('type', 'Spa session', ['Body and mind', 'Blossom spa', 'Massage paradise'])], ({ type }) => add([3, type])),
          service('Cars', '500 a day, 20 cars', [count('n', 'Number of cars')], ({ n }) => add([4, n])),
          answer),
        terminal),
      card('Check out', bill, h('div', { className: 'actions' }, button('Start over', () => { lines = []; say(answer, ''); refresh(); })))),
  );
  return refresh();
}

// ================================================================ project2.cpp
function pharmacyPage(page) {
  let lines = [1, 'Panadol', 40, 35, 1, 'Vitamin C', 25, 60.5, 1, 'Cough syrup', 12, 48, 4, 'Panadol', 4, 'Vitamin C'];
  const start = [...lines];
  const answer = answerBox();
  const body = h('div');
  const terminal = consoleView();
  let tab = 'Stock';

  // Asks the program to print something, without keeping the question
  const ask = async (...question) => (await run('project2', [...lines, ...question])).parts.at(-1).replace(/Enter your choice: $/, '');

  async function act(...choice) {
    lines.push(...choice);
    const text = (await run('project2', lines)).parts.at(-1).replace(/Enter your choice: $/, '').trim();
    await draw();
    say(answer, text || 'Customer added to the queue.', /not found|Not enough|must be/.test(text));
  }

  const views = {
    async Stock() {
      const text = await ask(3);
      const rows = [...text.matchAll(/^Medicine: (.*), Quantity: (-?\d+), Price: L\.E (.*)$/gm)].map(([, name, quantity, price]) => [
        name, quantity, price,
        button('Remove', () => act(9, name)),
      ]);
      const names = [...new Set(rows.map(([name]) => [name, name][0]))].map((name) => [name, name]);
      return [
        card('Inventory', rows.length ? table(['Medicine', 'Quantity', 'Price (EGP)', ''], rows) : h('p', { className: 'muted' }, 'The inventory is empty.')),
        h('div', { className: 'two' },
          card('Add a medicine', form([
            field('Name', 'name', { maxLength: 40, pattern: '.*\\S.*' }),
            field('Quantity', 'quantity', { type: 'number', min: 1, max: 99999 }),
            field('Price', 'price', { type: 'number', min: 0, step: 0.01 }),
          ], 'Add', ({ name, quantity, price }) => act(1, name.trim(), quantity, price))),
          names.length ? card('Sell', form([pick('Medicine', 'name', names), field('Quantity', 'quantity', { type: 'number', min: 1, value: 1 })], 'Sell', ({ name, quantity }) => act(2, name, quantity))) : null),
      ];
    },
    async Sales() {
      const sold = (await ask(8)).split('\n').map((line) => line.trim()).filter((line) => line && !/^=|No sales/.test(line));
      return [card('Sales history', h('p', { className: 'muted' }, 'A stack: the newest sale is on top.'), sold.length ? table(['Medicine'], sold.map((name) => [name])) : h('p', {}, 'Nothing sold yet.'))];
    },
    async Customers() {
      const text = await ask(7);
      const rows = [...text.matchAll(/^Medicine: (.*), Price: (.*), Rating: (-?\d+), Comment: (.*)$/gm)].map((match) => match.slice(1));
      const comment = field('Comment', 'comment', { maxLength: 120, pattern: '.*\\S.*' });
      const add = form([
        field('Medicine', 'name', { maxLength: 40, pattern: '.*\\S.*' }),
        field('Price', 'price', { type: 'number', min: 0, step: 0.01 }),
        field('Rating out of 100', 'rating', { type: 'number', min: 0, max: 100, value: 90 }),
        comment,
      ], 'Add to the queue', ({ name, price, rating, comment: words }) => act(6, name.trim(), price, rating, ...(rating < 50 ? [words.trim()] : [])));
      // The program asks for a comment only when the rating is under 50
      const check = () => { comment.hidden = comment.lastChild.disabled = !(add.rating.value !== '' && add.rating.value < 50); };
      add.rating.oninput = check;
      check();
      return [
        card('Customers', h('p', { className: 'muted' }, 'A queue: the first customer is first.'), rows.length ? table(['Medicine', 'Price', 'Rating', 'Comment'], rows) : h('p', {}, 'The queue is empty.')),
        card('Add a customer', add),
      ];
    },
    async Search() {
      return [card('Search tree', h('p', { className: 'muted' }, 'Names in a binary search tree. It starts with Panadol and Vitamin C.'),
        form([field('Medicine name', 'name', { maxLength: 40, pattern: '.*\\S.*' })], 'Search', ({ name }) => act(5, name.trim())),
        h('p'),
        form([field('Medicine name', 'name', { maxLength: 40, pattern: '.*\\S.*' })], 'Add to the tree', ({ name }) => act(4, name.trim())),
        h('p'),
        form([field('Medicine name', 'name', { maxLength: 40, pattern: '.*\\S.*' })], 'Remove from the tree', ({ name }) => act(10, name.trim())))];
    },
  };

  const tabs = h('div', { className: 'tabs' }, ...Object.keys(views).map((name) => button(name, () => { tab = name; say(answer, ''); draw(); })));
  async function draw() {
    for (const each of tabs.children) each.setAttribute('aria-pressed', each.textContent === tab);
    body.replaceChildren(h('div', { className: 'stack' }, ...(await views[tab]())));
    terminal.show(await run('project2', lines));
  }

  page.append(tabs, body, answer, terminal, h('div', { className: 'actions' }, button('Start over', () => { lines = [...start]; say(answer, ''); draw(); })));
  return draw();
}

// ================================================================ project1.cpp, and the three versions before it
function admissionPage(page) {
  const versions = [['project1', 'Final version (project1.cpp)'], ['project', 'With school and address (project.cpp)'], ['section', 'With overloading (section.cpp)'], ['train', 'First version (train.cpp)']];
  const colleges = ['Engineering', 'Medicine', 'Computer and Artificial Intelligence', 'Business Management', 'Languages and Translation', 'Physical Therapy'];
  const result = h('div', { className: 'totals' }, h('p', { className: 'muted' }, 'Send the form to see the answer.'));
  const answer = answerBox();
  const terminal = consoleView();
  const word = { maxLength: 30, pattern: '\\S+', title: 'One word, without spaces' };
  const text = { maxLength: 60, pattern: '.*\\S.*' };

  const school = [field('High school', 'school', { ...text, value: 'October High School' }), field('Graduation year', 'year', { type: 'number', min: 1950, max: 2100, value: 2026 }),
    field('Street', 'street', { ...text, value: '12 Example Street' }), field('City', 'city', { ...text, value: 'Giza' }), field('State', 'state', { ...text, value: 'Egypt' })];
  const birth = [field('Date of birth', 'birth', { type: 'date', value: '2008-05-14' })];

  const apply = form([
    pick('Program', 'version', versions),
    field('First name', 'first', { ...word, value: 'Sara' }), field('Last name', 'last', { ...word, value: 'Ali' }),
    field('Age', 'age', { type: 'number', min: 1, max: 120, value: 18 }), field('Grade', 'grade', { type: 'number', min: 0, max: 410, step: 0.5, value: 365 }),
    field('Phone', 'phone', { type: 'tel', pattern: '[0-9+]{5,15}', title: 'Numbers only', value: '01000000000' }), field('Email', 'email', { type: 'email', value: 'sara@example.com' }),
    ...school, ...birth,
    pick('College', 'college', colleges.map((name, i) => [i + 1, name])),
  ], 'Apply', async (d) => {
    const lines = [d.first, d.last, d.age, d.grade, d.phone, d.email];
    if (d.version !== 'train') lines.push(d.school.trim(), d.year, d.street.trim(), d.city.trim(), d.state.trim());
    if (d.version === 'project1') lines.push(...d.birth.split('-').map(Number).reverse());
    const output = await run(d.version, [...lines, d.college]);
    terminal.show(output);
    const refused = output.text.match(/Sorry[^.\n)]*\.?/);
    const facts = [...output.text.matchAll(/^\s*(minimum grade|cost\/year|total semesters?|total hours)\s*:\s*(\d+)/gim)];
    result.replaceChildren(...(refused ? [h('p', {}, 'Not accepted')] : [
      h('p', {}, h('b', {}, colleges[d.college - 1])),
      ...facts.map(([, name, value]) => h('p', {}, name[0].toUpperCase() + name.slice(1).toLowerCase().replace('/year', ' a year (EGP)'), h('b', {}, money(value)))),
    ]));
    say(answer, refused ? refused[0] : output.text.match(/Congratulations.*!/)[0], !!refused);
  });
  const show = () => {
    const version = apply.version.value;
    for (const label of school) label.hidden = label.lastChild.disabled = version === 'train';
    for (const label of birth) label.hidden = label.lastChild.disabled = version !== 'project1';
  };
  apply.version.onchange = show;
  show();

  page.append(h('div', { className: 'split' }, h('div', {}, card('Your application', apply), terminal), card('The answer', result, answer)));
}

// ================================================================ quiz.cpp
function linkedListPage(page) {
  const steps = h('div', { className: 'steps' });
  const terminal = consoleView();
  const number = { type: 'number', min: -99999, max: 99999, step: 1 };
  const change = form([
    field('New number', 'item', { ...number, value: 15 }), field('Put it before', 'before', { ...number, value: 20 }), field('Then delete', 'remove', { ...number, value: 10 }),
  ], 'Run', draw);

  async function draw({ item, before, remove }) {
    const output = await run('quiz', [before, item, remove]);
    terminal.show(output);
    const list = (text) => text.match(/linked list is\n([-\d\n]*)/)[1].trim().split('\n').filter(Boolean);
    const missing = (text) => /it is not there/.test(text);
    const step = (title, numbers, isNew) => h('div', {}, h('p', {}, title), chain(numbers, isNew));
    steps.replaceChildren(
      step('At the start', list(output.parts[0])),
      step(missing(output.parts[2]) ? `${before} is not in the list, so nothing was added` : `${item} added before ${before}`, list(output.parts[2]), (n) => n === String(Number(item))),
      step(missing(output.parts[3]) ? `${remove} is not in the list, so nothing was deleted` : `${remove} deleted`, list(output.parts[3])),
    );
  }
  page.append(card('Change the list', change), card('The list', steps), terminal);
  return draw(values(change));
}

// ================================================================ Algo.cpp
function sortingPage(page) {
  const bars = h('div', {}, h('p', { className: 'muted' }, 'Press Sort to time them on this device.'));
  const answer = answerBox();
  const terminal = consoleView();
  const sort = form([
    field('How many numbers', 'n', { type: 'number', min: 1, max: 30000, value: 10000 }),
    pick('Their order', 'order', [[1, 'Random'], [2, 'Already sorted'], [3, 'Reversed']]),
  ], 'Sort', async ({ n, order }) => {
    const press = sort.querySelector('.primary');
    press.disabled = true;
    say(answer, 'Sorting…');
    await load('Algo');
    await new Promise((resolve) => setTimeout(resolve, 60)); // lets the page draw before the hard work
    const output = await run('Algo', [n, order]);
    const times = ['Bubble sort', 'Insertion sort'].map((name) => [name, Number(output.text.match(new RegExp(name + ': ([\\d.]+)'))[1])]);
    const longest = Math.max(...times.map(([, ms]) => ms)) || 1;
    bars.replaceChildren(...times.map(([name, ms]) => h('div', { className: 'bar' }, h('span', {}, name), h('span', {}, h('i', { style: `width:${(ms / longest) * 100}%` })), h('b', {}, `${ms < 10 ? ms.toFixed(1) : money(Math.round(ms))} ms`))));
    say(answer, /correctly: yes/.test(output.text) ? 'Both gave the same sorted list.' : 'The results do not match.', !/correctly: yes/.test(output.text));
    terminal.show(output);
    press.disabled = false;
  });
  page.append(card('The numbers', sort), card('Time', bars, answer), terminal);
}

const PROJECTS = [
  { id: 'booking', name: 'Hotel booking', text: 'Rooms, meals, spa and cars on one bill.', icon: 'M4 20V6h16v14M4 14h16M8 10h3M13 10h3M10 20v-6M14 20v-6', page: bookingPage },
  { id: 'pharmacy', name: 'Pharmacy', text: 'Stock, sales, customers and search.', icon: 'M8 4l12 12a4 4 0 0 1-6 5L3 10a4 4 0 0 1 5-6zM14 10l-6 6', page: pharmacyPage },
  { id: 'admission', name: 'Admission', text: 'An application, checked and answered.', icon: 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5', page: admissionPage },
  { id: 'linked-list', name: 'Linked list', text: 'Insert and delete, drawn as nodes.', icon: 'M3 9h6v6H3zM15 9h6v6h-6zM9 12h6', page: linkedListPage },
  { id: 'sorting', name: 'Sort timing', text: 'Bubble sort against insertion sort.', icon: 'M5 20v-5M10 20v-9M15 20V8M20 20V4', page: sortingPage },
];
