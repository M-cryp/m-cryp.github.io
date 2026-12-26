// The first screen: hold the button (or the space bar) to enter, or skip.
import { $ } from '../utils/dom.js';
import { touch } from '../utils/math.js';

export function startGate({ hall, isOpen, enterHall }) {
  let pressedAt = 0;

  const press = () => {
    pressedAt = performance.now();
    hall.hold(true);
  };
  const release = () => {
    if (!pressedAt) return;
    hall.hold(false);
    if (!isOpen() && performance.now() - pressedAt < 1400) $('holdText').textContent = 'Keep holding';
    pressedAt = 0;
  };

  $('holdText').textContent = 'Hold to enter';
  $('hint').textContent = touch ? '' : 'Or hold the space bar';
  $('skip').onclick = () => enterHall(true);
  hall.listen({
    hold: (amount) => {
      $('ring').style.strokeDashoffset = 1 - amount;
    },
  });

  $('gate').addEventListener('pointerdown', (event) => {
    if (!event.target.closest('#skip')) press();
  });
  for (const name of ['pointerup', 'pointercancel', 'blur']) addEventListener(name, release);
  $('gate').addEventListener('contextmenu', (event) => event.preventDefault()); // a long press on phones

  // Screen readers click instead of holding.
  $('hold').addEventListener('click', (event) => {
    if (!event.detail && !pressedAt && !isOpen() && event.pointerType === '') enterHall(true);
  });

  const isHoldKey = (event) => event.code === 'Space' || event.code === 'Enter';
  addEventListener('keydown', (event) => {
    if (isOpen() || !isHoldKey(event) || event.target === $('skip')) return;
    event.preventDefault();
    if (!event.repeat) press();
  });
  addEventListener('keyup', (event) => {
    if (isHoldKey(event)) release();
  });
}
