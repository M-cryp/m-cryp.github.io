// Pictures of a project's interface: one at a time, projected line by line in the project's colour.
// Click the picture to see it large.
import { $ } from '../utils/dom.js';

function project(picture, [name, file], title) {
  picture.src = `assets/screens/${file}.webp`;
  picture.alt = `${title}: ${name}`;
  const frame = picture.parentElement;
  frame.classList.remove('scan');
  void frame.offsetWidth; // lets the scan play again
  picture.decode().then(
    () => frame.classList.add('scan'),
    () => frame.classList.add('scan'),
  );
}

export function startScreens(projects) {
  const viewer = $('viewer');
  const large = viewer.querySelector('img');
  viewer.onclick = () => viewer.close();

  for (const { id, name, screens } of projects) {
    if (!screens) continue;
    const box = $('p-' + id).querySelector('.screens');
    const picture = box.querySelector('img');
    const tabs = [...box.querySelectorAll('.tabs button')];

    const choose = (index) => {
      tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', i === index));
      project(picture, screens[index], name);
    };
    tabs.forEach((tab, i) => {
      tab.onclick = () => choose(i);
    });
    box.querySelector('.screen').onclick = () => {
      large.src = picture.src;
      large.alt = picture.alt;
      viewer.showModal();
    };
    // The first picture loads when its page opens.
    new IntersectionObserver((entries, observer) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      choose(0);
    }).observe(box);
  }
}
