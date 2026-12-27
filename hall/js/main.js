// Starts everything and connects the page to the 3D hall.
//
//   gate   the first screen, where you hold to enter
//   hub    the hall, where you browse the holograms
//   page   one project, or the full list
//   about  the palm tree, the story and the contact details
//
// The address decides what is open: #pharmacy, #all, #about, #contact, or nothing for the hall.
import { GROUPS, PROJECTS } from './data/projects.js';
import { startSkybook } from './demos/skybook.js';
import { startHotel } from './demos/hotel.js';
import { startStudents } from './demos/students.js';
import { loadHall } from './scene/index.js';
import { buildPages } from './ui/build.js';
import { startControls } from './ui/controls.js';
import { startGate } from './ui/gate.js';
import { startScreens } from './ui/screens.js';
import { settleText } from './ui/settle-text.js';
import { $ } from './utils/dom.js';

const root = document.documentElement;
const smallScreen = matchMedia('(max-width:1020px),(max-aspect-ratio:102/100)');
const PALM_TINT = [0.62, 0.76, 1];
const PALM_ACCENT = '#a9c4ff';

let view = 'gate';
let current = 0; // position in PROJECTS

buildPages();
startScreens(PROJECTS);
startSkybook();
startHotel();
startStudents();
const pages = [...document.querySelectorAll('.page')];
const hall = await loadHall(); // null when the device has no WebGL

// ---------- choosing a project ----------
function selectProject(index, animateTitle = true) {
  const count = PROJECTS.length;
  current = (index + count) % count;
  const project = PROJECTS[current];

  PROJECTS.forEach((_, i) => {
    if (i === current) $('ix' + i).setAttribute('aria-current', 'true');
    else $('ix' + i).removeAttribute('aria-current');
  });
  GROUPS.forEach((_, i) => {
    $('ig' + i).setAttribute('aria-expanded', i === project.group);
    $('is' + i).classList.toggle('on', i === project.group);
  });

  $('count').textContent = `${current + 1} of ${count}`;
  $('cardText').textContent = project.text;
  $('open').href = '#' + project.id;
  $('site').hidden = !project.site;
  if (project.site) {
    $('site').firstElementChild.textContent = project.site[0];
    $('site').href = project.site[1];
  }
  $('cardTitle').style.setProperty('--n', project.name.length); // the title shrinks to fit phones
  if (animateTitle) settleText($('cardTitle'), project.name);
  else $('cardTitle').textContent = project.name;

  root.style.setProperty('--hi', project.accent);
  hall?.show(project.shape, project.tint);
  hall?.prepare([PROJECTS[(current + 1) % count].shape, PROJECTS[(current + count - 1) % count].shape]);
}

// In the hall this changes the hologram. On a page it opens the other project.
function visitProject(index) {
  if (view === 'hub') selectProject(index);
  else location.hash = PROJECTS[index].id;
}

// ---------- opening what the address asks for ----------
async function startDemos(page) {
  for (const box of page.querySelectorAll('[data-demo]')) {
    const name = box.dataset.demo;
    box.removeAttribute('data-demo'); // so it starts only once
    const { default: start } = await import(`./demos/${name}.js`);
    start(box, hall);
  }
}

function openAddress() {
  const address = location.hash.slice(1) === 'labs' ? 'soc-lab' : location.hash.slice(1);
  const index = PROJECTS.findIndex((project) => project.id === address);
  const isProject = index >= 0;
  const isAbout = address === 'about' || address === 'contact';
  const isList = address === 'all';

  if (view === 'gate') {
    if (isProject || isAbout || isList) enterHall(true);
    return;
  }

  const previous = view;
  view = isProject || isList ? 'page' : isAbout ? 'about' : 'hub';
  root.classList.toggle('at-hub', view === 'hub');
  root.classList.toggle('at-all', isList);

  let open = null;
  if (isProject) open = $('p-' + address);
  if (isList) open = $('p-all');
  if (isAbout) open = $('p-about');
  for (const page of pages) {
    page.classList.toggle('on', page === open);
    page.inert = page !== open; // closed pages cannot be reached with the keyboard
  }
  $('hub').inert = view !== 'hub';
  $('toAll').toggleAttribute('aria-current', isList);
  $('toAbout').toggleAttribute('aria-current', address === 'about');
  $('toContact').toggleAttribute('aria-current', address === 'contact');

  if (open) {
    startDemos(open);
    open.scrollTop = 0;
    open.focus({ preventScroll: true });
  }
  if (isAbout) {
    hall?.show('palm', PALM_TINT);
    root.style.setProperty('--hi', PALM_ACCENT);
    if (address === 'contact') $('copy').focus({ preventScroll: true });
  } else if (isProject) {
    selectProject(index, false);
  } else {
    selectProject(current, previous !== 'page');
  }
  hall?.setView(view);
}

function goHome() {
  if (location.hash) location.hash = '';
  else openAddress();
}

// ---------- entering ----------
function afterEntering() {
  if (view !== 'gate') return;
  view = 'hub';
  root.classList.add('in');
  $('gate').inert = true;
  openAddress();
  if (view === 'hub') settleText($('cardTitle'), PROJECTS[current].name);
}

function enterHall(skipIntro) {
  hall?.enter(skipIntro);
  afterEntering();
}

// ---------- the title card follows the hologram on wide screens ----------
let cardX = 0;
let cardY = 0;

function placeCard() {
  if (smallScreen.matches || view !== 'hub') return;
  const { x, y, metre } = hall.hologramOnScreen();
  const newX = Math.min(x + metre * 2.35, innerWidth - $('card').offsetWidth - innerWidth * 0.035);
  const newY = Math.max(96, y - metre * 1.5);
  if (Math.abs(newX - cardX) + Math.abs(newY - cardY) < 0.4) return;
  cardX = newX;
  cardY = newY;
  $('card').style.transform = `translate(${cardX.toFixed(1)}px, ${cardY.toFixed(1)}px)`;

  const lineY = cardY + $('cardTitle').offsetHeight * 0.5;
  const start = `M${(x + metre * 1.1).toFixed(1)} ${(y - metre * 0.35).toFixed(1)}`;
  $('leadPath').setAttribute('d', `${start}L${(cardX - 70).toFixed(1)} ${lineY.toFixed(1)}H${(cardX - 16).toFixed(1)}`);
}

// ---------- About page ----------
$('p-about').addEventListener(
  'scroll',
  (event) => {
    if (view !== 'about') return;
    hall?.setView('about', smallScreen.matches && event.target.scrollTop > innerHeight * 0.28);
  },
  { passive: true },
);

$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('mail').textContent);
    $('copy').textContent = 'Email copied';
  } catch {
    $('copy').textContent = 'Select the address to copy it';
  }
};

// ---------- start ----------
for (const page of pages) page.inert = true;
$('hub').inert = true;
addEventListener('hashchange', openAddress);
startControls({
  hall,
  getView: () => view,
  visitProject,
  step: (by) => selectProject(current + by),
  goHome,
});
selectProject(0, false);

if (hall) {
  hall.listen({ enter: afterEntering, frame: placeCard });
  startGate({ hall, isOpen: () => view !== 'gate', enterHall });
  if (location.hash.length > 1) openAddress();
} else {
  root.classList.add('nogl');
  enterHall(true);
}
