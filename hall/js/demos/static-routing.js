// Follows a packet through three routers, using the routes from the lab.
import { row, choose, net } from './helpers.js';

export default function start(box) {
  const nodes = [
    [50, 12, 'Router 1', 'r', '192.168.1.1'],
    [18, 42, 'Router 2', 'r', '192.168.2.1'],
    [82, 42, 'Router 3', 'r', '192.168.3.1'],
    [82, 9, 'LAN 1', 'p', '192.168.1.0'],
    [18, 68, 'LAN 2', 'p', '192.168.2.0'],
    [82, 68, 'LAN 3', 'v', 'DNS 192.168.3.5'],
  ];
  const links = [
    [0, 1],
    [1, 2],
    [0, 2],
    [0, 3],
    [1, 4],
    [2, 5],
  ];
  const hop = {
    '0-1': ['10.0.0.2', 0],
    '0-2': ['10.0.0.10', 2],
    '1-0': ['10.0.0.1', 0],
    '1-2': ['10.0.0.6', 1],
    '2-0': ['10.0.0.9', 2],
    '2-1': ['10.0.0.5', 1],
  };
  const cut = [false, false, false];
  let from = 0;
  let to = 2;
  box.innerHTML = `
    <div class="stack">
      ${net(nodes, links, 82, 'Three routers in a triangle, each with its own local network')}
      <p>From</p>${row('rtF', ['LAN 1', 'LAN 2', 'LAN 3'], 0)}<p>To</p>${row('rtT', ['LAN 1', 'LAN 2', 'LAN 3'], 2)}<p>Cut a cable</p>
      <div class="row" id="rtC">
        ${['1 to 2', '2 to 3', '1 to 3'].map((t, i) => `<button type="button" data-c="${i}" aria-pressed="false">${t}</button>`).join('')}
    </div>
    <ol class="trace" id="rtO" aria-live="polite">
    </ol>
  </div>`;
  const draw = () => {
    const L = (i) => box.querySelector(`[data-l="${i}"]`);
    links.forEach((_, i) => L(i).setAttribute('class', i < 3 && cut[i] ? 'cut' : ''));
    let T;
    if (from === to) {
      T = [[`Both ends are in LAN ${from + 1}. The switch delivers it and the router never sees it.`, 1]];
      L(3 + from).classList.add('on');
    } else {
      const [ip, l] = hop[from + '-' + to];
      T = [
        [`The PC sends it to its gateway, 192.168.${from + 1}.1`, 1],
        [`Router ${from + 1} looks up 192.168.${to + 1}.0/24 and finds: via ${ip}`, 1],
      ];
      L(3 + from).classList.add('on');
      if (cut[l])
        T.push([
          'That cable is cut, so the packet is lost. The other way round still works, but a static route does not know that. RIP or OSPF would.',
          0,
        ]);
      else {
        L(l).classList.add('on');
        L(3 + to).classList.add('on');
        T.push([`Router ${to + 1} is directly connected and delivers it to LAN ${to + 1}`, 1]);
      }
    }
    box.querySelector('#rtO').innerHTML = T.map(([t, ok]) => `<li class="${ok ? '' : 'bad'}">${t}</li>`).join('');
  };
  choose(box, 'rtF', (i) => {
    from = i;
    draw();
  });
  choose(box, 'rtT', (i) => {
    to = i;
    draw();
  });
  box.querySelector('#rtC').onclick = (e) => {
    const c = e.target.dataset.c;
    if (c === undefined) return;
    cut[c] = !cut[c];
    e.target.setAttribute('aria-pressed', cut[c]);
    draw();
  };
  draw();
}
