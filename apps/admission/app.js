// app.js: the pages of University admission. The rules are in src/admission.h.
const KINDS = { Accepted: 'good', Waiting: 'warn', Rejected: 'bad' };
let show_only = 'All';

async function applyPage() {
  const [result] = await ask('colleges');
  const colleges = result.rows('COLLEGE').map(([name, minimum], i) => [i + 1, `${name}, from ${minimum}`]);
  const text = { maxLength: 40, pattern: '.*\\S.*' };
  const answer = h('p', { className: 'answer', role: 'status' });
  return [
    card('Your application', form([
      field('First name', 'first', text), field('Last name', 'last', text), numberField('Age', 'age', { min: 1, max: 100 }), numberField('Grade out of 410', 'grade', { min: 0, max: 410, step: 0.5 }),
      field('Phone', 'phone', { type: 'tel', pattern: '[0-9+]{5,15}', title: 'Numbers only' }), field('Email', 'email', { type: 'email' }), field('High school', 'school', text),
      pick('First choice', 'one', colleges), pick('Second choice', 'two', [[0, 'None'], ...colleges]),
    ], 'Apply', async (d, element) => {
      const sent = await act('apply', d.first, d.last, d.age, d.grade, d.phone, d.email, d.school, d.one, d.two);
      if (sent.ok) { show_only = 'All'; location.hash = 'results'; } else { answer.textContent = sent.message; answer.classList.add('bad'); element.scrollIntoView({ block: 'nearest' }); }
    }), answer),
    hint('What you write stays in this browser. A made-up application is fine.'),
  ];
}

async function resultsPage() {
  const [results, stats] = await ask('results', 'stats');
  const [[count, accepted, waiting, rejected, average]] = stats.rows('STATS');
  const list = results.rows('APPLICANT').map((row, i) => [i + 1, ...row]).filter((row) => show_only === 'All' || row[4] === show_only);
  return [
    numbers(['Applicants', count], ['Accepted', accepted], ['Waiting', waiting], ['Rejected', rejected], ['Average grade', money(Math.round(average))]),
    tabs(['All', 'Accepted', 'Waiting', 'Rejected'], show_only, (name) => { show_only = name; show(); }),
    card('', hint('The highest grade chooses first. A new application can move everyone below it.'),
      table(['Rank', 'Name', 'Grade', 'Result', 'College', 'Choices', ''], list.map(([rank, id, name, grade, status, college, first, second]) =>
        [rank, name, grade, tag(status, KINDS[status]), status === 'Rejected' ? 'None' : college, second ? `${first}, ${second}` : first, button('Withdraw', () => act('withdraw', id))]), 'No one here.')),
  ];
}

async function collegesPage() {
  const [result] = await ask('colleges');
  return two(result.rows('COLLEGE').map(([name, minimum, cost, semesters, hours, seats, taken], i) => card(name,
    totals([['Minimum grade', minimum], ['Cost a year (EGP)', money(cost)], ['Semesters', semesters], ['Hours', hours], ['Seats taken', `${taken} of ${seats}`]]),
    h('div', { className: 'bar', style: 'grid-template-columns:1fr' }, h('span', {}, h('i', { style: `width:${seats > 0 ? (taken / seats) * 100 : 0}%` }))),
    form([numberField('Seats', 'seats', { min: 0, max: 500, value: seats })], 'Change seats', (d) => act('seats', i + 1, d.seats)))));
}

startApp({
  id: 'admission', name: 'Admission', portfolio: 'admission', icon: 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5',
  start: ['apply|Sara|Ali|18|396|01000000001|sara@example.com|October High School|2|6', 'apply|Omar|Nabil|18|388|01000000002|omar@example.com|Nile School|2|1', 'apply|Mona|Adel|17|383|01000000003|mona@example.com|Zayed School|2|6',
    'apply|Karim|Fathy|18|352|01000000004|karim@example.com|Giza School|1|3', 'apply|Laila|Samir|18|331|01000000005|laila@example.com|Nile School|3|5', 'apply|Youssef|Hany|19|325|01000000006|youssef@example.com|October High School|1|3', 'apply|Nour|Tarek|18|298|01000000007|nour@example.com|Zayed School|5|4', 'apply|Ziad|Emad|18|240|01000000008|ziad@example.com|Giza School|4|0'],
  pages: [
    { id: 'results', name: 'Results', icon: ICONS.chart, draw: resultsPage },
    { id: 'apply', name: 'Apply', title: 'Apply', icon: ICONS.plus, draw: applyPage },
    { id: 'colleges', name: 'Colleges', icon: ICONS.book, draw: collegesPage },
  ],
});
