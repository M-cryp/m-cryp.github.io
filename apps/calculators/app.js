// app.js: the pages of Calculators. The sums are in src/calculators.h.
// Each answer is kept, so History can show it again.
function result(answer) {
  if (!answer) return hint('The answer shows here.');
  if (!answer.ok) return h('p', { className: 'answer bad' }, answer.message);
  const rows = [...answer.rows('FACT'), ...answer.rows('NUM').map(([name, value]) => [name, money(value)])];
  const courses = answer.rows('COURSE');
  return [h('p', { className: 'big' }, answer.rows('MAIN')[0][0]), rows.length > 0 && totals(rows),
    courses.length > 0 && table(['Course', 'Score', 'Hours', 'Grade', 'Points'], courses, '')].flat().filter(Boolean);
}
function calculator(make) { // make(send) returns the form
  const box = h('div', { role: 'status' });
  const draw = (answer) => box.replaceChildren(...[result(answer)].flat());
  draw();
  const send = async (...words) => {
    const line = command(...words);
    const [answer] = await ask(line);
    draw(answer);
    if (answer.ok && app.log.at(-1) !== line) { app.log = [...app.log, line].slice(-40); save(); }
  };
  return two(card('', make(send)), card('Answer', box));
}

const agePage = () => calculator((send) => form([field('Date of birth', 'birth', { type: 'date', value: '2005-01-01', max: today() })], 'Calculate', ({ birth }) => send('age', birth)));

function gpaPage() {
  const rows = h('div', { className: 'stack' });
  const add = (name = '', score = '', hours = 3) => {
    const row = h('div', { className: 'fields', style: 'display:grid;gap:12px' }, field('Course', 'name', { value: name, maxLength: 30 }), numberField('Score', 'score', { value: score, min: 0, max: 100 }), numberField('Hours', 'hours', { value: hours, min: 1, max: 12 }));
    const remove = button('Remove', () => { if (rows.children.length > 1) row.remove(); });
    row.append(remove);
    rows.append(row);
  };
  add('Databases', 85); add('Networks', 74); add('Statistics', 68, 2);
  return [calculator((send) => form([h('div', { style: 'grid-column:1/-1' }, rows)], 'Calculate', (d, element) => {
    const data = new FormData(element);
    const [names, scores, hours] = ['name', 'score', 'hours'].map((key) => data.getAll(key));
    send('gpa', names.map((name, i) => `${name.replace(/[,:]/g, ' ')}:${scores[i]}:${hours[i]}`).join(','));
  }, button('Add a course', () => add()))), hint('A simple 4 point scale: A over 90, B+ over 80, B over 70, C over 60, D from 50. Your university may use another one.')];
}

const medicinePage = () => [calculator((send) => form([
  field('Medicine', 'name', { value: 'Vitamin C', maxLength: 40 }), numberField('Price of a box', 'price', { value: 60.5, min: 0, step: 0.01 }), numberField('Boxes', 'boxes', { value: 2, min: 1 }),
  numberField('Pills in a box', 'pills', { value: 20, min: 1 }), numberField('Pills a day', 'day', { value: 1, min: 0.25, step: 0.25 }), field('Expiry date', 'expiry', { type: 'date', value: '2027-11-15' }),
], 'Calculate', (d) => send('medicine', d.name, d.price, d.boxes, d.pills, d.day, d.expiry))), hint('This only counts boxes and days. Take the dose from your doctor or the label.')];

async function convertPage() {
  const [units] = await ask('units');
  const all = units.rows('UNIT');
  const kinds = [...new Set(all.map(([kind]) => kind))];
  return calculator((send) => {
    const kind = pick('Kind', 'kind', kinds);
    const value = numberField('Value', 'value', { value: 1, step: 'any' });
    const from = pick('From', 'from', []), to = pick('To', 'to', []);
    const fill = () => {
      const names = all.filter(([each]) => each === kind.lastChild.value).map(([, name]) => name);
      for (const each of [from, to]) each.lastChild.replaceChildren(...names.map((name) => h('option', {}, name)));
      to.lastChild.selectedIndex = 1;
    };
    kind.lastChild.onchange = fill;
    fill();
    return form([kind, value, from, to], 'Convert', (d) => send('convert', d.value, d.from, d.to));
  });
}

async function historyPage() {
  if (!app.log.length) return hint('Nothing calculated yet.');
  const answers = await ask(...app.log);
  const NAMES = { age: 'Age', gpa: 'GPA', medicine: 'Medicine', convert: 'Units' };
  const shown = (line) => { const [name, ...rest] = line.split('|'); return name === 'convert' ? `${rest[0]} ${rest[1]}` : name === 'gpa' ? rest[0].split(',').map((each) => each.split(':')[0]).join(', ') : rest[0]; };
  return card('', table(['Calculator', 'For', 'Answer'], app.log.map((line, i) => [NAMES[line.split('|')[0]], shown(line), answers[i].rows('MAIN')[0]?.[0] ?? answers[i].message]).reverse(), ''), h('p'), actions(button('Clear the history', () => { app.log = []; save(); show(); })));
}

startApp({
  id: 'calculators', name: 'Calculators', portfolio: 'calculators', icon: 'M6 3h12v18H6zM9 7h6M9 12h1M14 12h1M9 16h1M14 16h1', dated: true, start: [],
  pages: [
    { id: 'age', name: 'Age', icon: 'M5 5h14v16H5zM5 10h14M9 3v4M15 3v4', draw: agePage }, { id: 'gpa', name: 'GPA', icon: ICONS.book, draw: gpaPage },
    { id: 'medicine', name: 'Medicine', icon: ICONS.plus, draw: medicinePage }, { id: 'convert', name: 'Units', icon: 'M4 8h14l-4-4M20 16H6l4 4', draw: convertPage },
    { id: 'history', name: 'History', icon: ICONS.list, draw: historyPage },
  ],
});
