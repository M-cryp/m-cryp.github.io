// A picture of the office network.
import { net } from './helpers.js';

export default function start(box) {
  box.innerHTML =
    net(
      [
        [50, 8, 'Router', 'r', 'ISR4331'],
        [26, 30, 'Switch', 's', '2960'],
        [74, 30, 'Switch', 's', '2960'],
        [8, 54, 'PC', 'p'],
        [24, 54, 'PC', 'p'],
        [41, 54, 'Server', 'v'],
        [59, 54, 'PC', 'p'],
        [75, 54, 'PC', 'p'],
        [91, 54, 'PC', 'p'],
        [92, 12, 'Server', 'v'],
      ],
      [
        [0, 1],
        [0, 2],
        [1, 3],
        [1, 4],
        [1, 5],
        [2, 6],
        [2, 7],
        [2, 8],
        [2, 9],
      ],
      66,
      'Router, two switches, five PCs and two servers',
    ) +
    '<div class="labs"><div><h3>DHCP server</h3><p>Hands every PC an address in 192.168.33.0/24, so nobody types one in.</p></div><div><h3>Router</h3><p>The way out of the office, at 192.168.33.100.</p></div></div>';
}
