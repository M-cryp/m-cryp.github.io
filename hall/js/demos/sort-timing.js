// Runs two sorting algorithms on the same numbers and times them.
import { num, row, choose } from './helpers.js';

export default function start(box) {
  const N = [500, 1000, 2000, 4000];
  let n = 2;
  let o = 0;
  box.innerHTML = `
    <div class="stack">
      <p>How many numbers</p>${row('srN', N.map(num), 2)}<p>Their order before sorting</p>${row('srO', ['Shuffled', 'Already sorted', 'Backwards'], 0)}<div class="row">
        <button type="button" class="go" id="srG">Time both again</button>
      </div>
      <ul class="bars" id="srR" aria-live="polite">
      </ul>
    </div>`;
  const bubble = (a) => {
    let c = 0;
    for (let i = 0; i < a.length - 1; i++) {
      let s = false;
      for (let j = 0; j < a.length - i - 1; j++) {
        c++;
        if (a[j] > a[j + 1]) {
          const t = a[j];
          a[j] = a[j + 1];
          a[j + 1] = t;
          s = true;
        }
      }
      if (!s) break;
    }
    return c;
  };
  const insertion = (a) => {
    let c = 0;
    for (let i = 1; i < a.length; i++) {
      const k = a[i];
      let j = i - 1;
      while (j >= 0 && (c++, a[j] > k)) {
        a[j + 1] = a[j];
        j--;
      }
      a[j + 1] = k;
    }
    return c;
  };
  const go = () => {
    const m = N[n];
    const base = Array.from({ length: m }, (_, i) => (o === 2 ? m - i : i));
    if (!o)
      for (let i = m - 1; i; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [base[i], base[j]] = [base[j], base[i]];
      }
    const R = [
      ['Bubble sort', bubble],
      ['Insertion sort', insertion],
    ].map(([t, f]) => {
      let best = 1e9;
      let c;
      for (let r = 0; r < 3; r++) {
        const a = base.slice();
        const t0 = performance.now();
        c = f(a);
        best = Math.min(best, performance.now() - t0);
      }
      return [t, c, best];
    });
    const top = Math.max(...R.map((r) => r[1]));
    box.querySelector('#srR').innerHTML = R.map(
      ([t, c, ms]) =>
        `<li class="on"><span><b>${t}</b><i>${ms < 0.1 ? 'under 0.1' : ms.toFixed(1)} ms</i></span><em style="width:${Math.max(0.6, (c / top) * 100)}%"></em><small>${num(c)} comparisons</small></li>`,
    ).join('');
  };
  choose(box, 'srN', (i) => {
    n = i;
    go();
  });
  choose(box, 'srO', (i) => {
    o = i;
    go();
  });
  box.querySelector('#srG').onclick = go;
  go();
}
