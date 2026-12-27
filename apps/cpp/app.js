// app.js: the menu and the pages. The address after # says which page is open, such as #pharmacy.
const PAGES = [...PROJECTS, ...PRACTICE.map((group) => ({ ...group, page: practicePage }))];
const page = document.getElementById('page');
const nav = document.getElementById('nav');

const menuButton = ({ id, name, icon: path }) => h('button', { 'data-page': id }, icon(path), name);
nav.append(
  h('h2', {}, 'Projects'), ...PROJECTS.map(menuButton),
  h('h2', {}, 'Practice'), ...PRACTICE.map(menuButton),
);
// Online only: the way back to the portfolio
if (location.protocol === 'https:') nav.append(h('a', { className: 'back', href: '../../hall/#all' }, 'Back to the portfolio'));

function home() {
  const open = ({ id, name, text, icon: path }) => h('a', { className: 'card open', href: '#' + id }, icon(path), h('b', {}, name), h('span', {}, text));
  page.append(
    h('h1', {}, 'C++ projects'),
    h('p', { className: 'lead' }, 'My C++ programs, each with a simple interface. The C++ code runs in this page, and nothing you type leaves it.'),
    h('div', { className: 'two' }, ...PROJECTS.map(open)),
    h('h1', { style: 'margin-top:44px' }, 'Practice'),
    h('div', { className: 'two' }, ...PRACTICE.map(open)),
  );
}

async function show() {
  const chosen = PAGES.find(({ id }) => id === location.hash.slice(1));
  page.replaceChildren();
  scrollTo(0, 0);
  document.title = chosen ? `${chosen.name}, C++ projects` : 'C++ projects';
  for (const each of nav.querySelectorAll('button')) each.classList.toggle('active', each.dataset.page === chosen?.id);
  if (!chosen) return home();
  page.append(h('h1', {}, chosen.name));
  try {
    await chosen.page(page, chosen);
  } catch (error) {
    console.error(error);
    page.append(h('p', { className: 'answer bad' }, `This program could not start. ${error.message || error}`));
  }
}

document.querySelector('.sidebar').addEventListener('click', ({ target }) => {
  const chosen = target.closest('[data-page]');
  if (chosen) location.hash = chosen.dataset.page;
});
addEventListener('hashchange', show);
show();
