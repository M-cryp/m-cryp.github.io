// Writes a title with its letters settling into place one after another.
import { calm } from '../utils/math.js';

const LETTERS = 'ABDEHKLMNRSTUXZ0123456789';
const MS_PER_LETTER = 34;
let latest = 0;

export function settleText(element, text) {
  const id = ++latest; // a newer title stops the older one
  element.setAttribute('aria-label', text);
  if (calm) {
    element.textContent = text;
    return;
  }
  const start = performance.now();
  const draw = (now) => {
    if (id !== latest) return;
    const progress = (now - start) / MS_PER_LETTER;
    element.textContent = [...text]
      .map((letter, i) => {
        if (letter === ' ' || i < progress - 5) return letter;
        if (i < progress) return LETTERS[Math.floor(Math.random() * LETTERS.length)];
        return '\u00a0';
      })
      .join('');
    if (progress < text.length + 6) requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}
