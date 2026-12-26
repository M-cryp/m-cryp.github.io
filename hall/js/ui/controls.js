// Ways to move around: the list, the arrows, the keyboard, the wheel, and swiping on a phone.
import { GROUPS, PROJECTS } from '../data/projects.js';
import { $ } from '../utils/dom.js';

const WHEEL_PAUSE = 750; // ms between two steps, so one spin does not skip projects
const QUICK = 450; // ms; anything slower is stirring the hologram, not a tap or a swipe

export function startControls({ hall, getView, visitProject, step, goHome }) {
  const inHall = () => getView() === 'hub';

  // ---------- buttons ----------
  PROJECTS.forEach((_, i) => {
    $('ix' + i).onclick = () => visitProject(i);
  });
  GROUPS.forEach((_, group) => {
    $('ig' + group).onclick = () => visitProject(PROJECTS.findIndex((project) => project.group === group));
  });
  $('prev').onclick = () => step(-1);
  $('next').onclick = () => step(1);
  $('me').onclick = (event) => {
    event.preventDefault();
    goHome();
  };

  // ---------- keyboard ----------
  addEventListener('keydown', (event) => {
    if (event.target.matches?.('input, textarea') || $('viewer').open) return;
    if (event.key === 'Escape' && !inHall() && getView() !== 'gate') goHome();
    if (!inHall()) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') step(1);
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') step(-1);
  });

  // ---------- wheel ----------
  let lastWheel = -WHEEL_PAUSE;
  addEventListener(
    'wheel',
    (event) => {
      if (!inHall() || Math.abs(event.deltaY) < 12 || performance.now() - lastWheel < WHEEL_PAUSE) return;
      lastWheel = performance.now();
      step(Math.sign(event.deltaY));
    },
    { passive: true },
  );

  if (!hall) return;

  // ---------- swipe, tap and stir ----------
  let start = { x: 0, y: 0, time: 0 };
  $('gl').addEventListener('pointerdown', (event) => {
    start = { x: event.clientX, y: event.clientY, time: performance.now() };
  });
  $('gl').addEventListener('pointerup', (event) => {
    if (!inHall() || performance.now() - start.time > QUICK) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.3) step(dx < 0 ? 1 : -1);
    else if (Math.hypot(dx, dy) < 8) hall.pulse();
  });
  addEventListener('pointermove', (event) => hall.movePointer(event.clientX, event.clientY), { passive: true });
  addEventListener('pointerup', (event) => {
    if (event.pointerType === 'touch') hall.releasePointer();
  });
  document.addEventListener('pointerleave', () => hall.releasePointer());

  // ---------- pointing at a name on the All projects page shows its hologram ----------
  $('allList').addEventListener('pointerover', (event) => {
    const link = event.target.closest('[data-id]');
    if (!link || event.pointerType === 'touch') return;
    const project = PROJECTS.find(({ id }) => id === link.dataset.id);
    hall.show(project.shape, project.tint);
  });
}
