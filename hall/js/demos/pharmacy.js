// A pharmacy counter: stock in a list, sales on a stack, customers in a queue, names in a search tree.

export default function start(box) {
  const inv = [
    ['Paracetamol', 12, 25],
    ['Ibuprofen', 8, 40],
    ['Aspirin', 15, 18],
    ['Vitamin C', 20, 55],
    ['Cough syrup', 5, 62],
  ];
  const sales = ['Aspirin'];
  const q = [
    ['Ibuprofen', 90],
    ['Vitamin C', 40],
  ];
  const next = [
    ['Aspirin', 75],
    ['Cough syrup', 30],
    ['Paracetamol', 95],
  ];
  let look = '';
  let k = 0;
  box.innerHTML = `
    <div class="stack">
      <div class="scroll">
        <table class="grid">
          <thead>
            <tr>
              <th>Medicine</th>
              <th class="n">In stock</th>
              <th class="n">Price, EGP</th>
              <th>
              </th>
            </tr>
          </thead>
          <tbody id="phI">
          </tbody>
        </table>
      </div>
      <div class="trio">
        <div>
          <h4>Sales, a stack</h4>
          <p class="dim">Last sale on top</p>
          <ul class="pile" id="phS">
          </ul>
        </div>
        <div>
          <h4>Customers, a queue</h4>
          <p class="dim">First in, first served</p>
          <ul class="pile" id="phQ">
          </ul>
          <div class="row">
            <button type="button" id="phA">Add customer</button>
            <button type="button" id="phD">Serve next</button>
          </div>
        </div>
      </div>
      <div>
        <h4>Medicine names, a search tree</h4>
        <p class="dim" id="phM">Pick a medicine to see how the tree finds it.</p>
        <svg id="phT" class="net" viewBox="0 0 100 50" role="img" aria-label="Binary search tree of medicine names">
        </svg>
      </div>
    </div>`;
  const $ = (s) => box.querySelector(s);
  let root = null;
  const put = (n, v) => (!n ? { v } : (v < n.v ? (n.l = put(n.l, v)) : (n.r = put(n.r, v)), n));
  for (const [n] of inv) root = put(root, n);
  const path = (v) => {
    const a = [];
    let n = root;
    while (n) {
      a.push(n.v);
      if (n.v === v) break;
      n = v < n.v ? n.l : n.r;
    }
    return a;
  };
  const draw = () => {
    $('#phI').innerHTML = inv
      .map(
        ([n, c, p], i) =>
          `<tr><td><button type="button" class="plain" data-find="${n}">${n}</button></td><td class="n${c ? '' : ' bad'}">${c}</td><td class="n">${p}</td><td class="n"><button type="button" data-sell="${i}" ${c ? '' : 'disabled'}>Sell one</button></td></tr>`,
      )
      .join('');
    $('#phS').innerHTML =
      sales
        .slice(-5)
        .reverse()
        .map((s, i) => `<li${i ? '' : ' class="on"'}>${s}</li>`)
        .join('') || '<li class="dim">No sales yet</li>';
    $('#phQ').innerHTML =
      q
        .map(
          ([n, r], i) =>
            `<li${i ? '' : ' class="on"'}>${n}, rated ${r}${r < 50 ? '<span class="bad">asked for feedback</span>' : ''}</li>`,
        )
        .join('') || '<li class="dim">The queue is empty</li>';
    const on = look ? path(look) : [];
    let o = '';
    let t = '';
    const walk = (n, x, y, w, px, py) => {
      if (!n) return;
      const h = on.includes(n.v);
      if (px !== undefined) o += `<line class="${h ? 'on' : ''}" x1="${px}" y1="${py}" x2="${x}" y2="${y}"/>`;
      t += `<g class="${h ? 'on' : ''}" transform="translate(${x} ${y})"><circle r="2"/><text y="-3.6">${n.v}</text></g>`;
      walk(n.l, x - w, y + 13, w * 0.56, x, y);
      walk(n.r, x + w, y + 13, w * 0.56, x, y);
    };
    walk(root, 58, 8, 24);
    $('#phT').innerHTML = o + t;
    $('#phM').textContent = look
      ? `${look} found in ${on.length} ${on.length > 1 ? 'steps' : 'step'}: ${on.join(', then ')}.`
      : 'Pick a medicine to see how the tree finds it.';
  };
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.sell) {
      const m = inv[b.dataset.sell];
      if (m[1]) {
        m[1]--;
        sales.push(m[0]);
      }
    } else if (b.dataset.find) look = b.dataset.find;
    else if (b.id === 'phA') q.push(next[k++ % 3]);
    else if (b.id === 'phD') q.shift();
    const s = b.dataset.sell;
    const f = b.dataset.find;
    draw();
    const again = s ? box.querySelector(`[data-sell="${s}"]`) : f ? box.querySelector(`[data-find="${f}"]`) : null;
    again && again.focus({ preventScroll: true });
  });
  look = 'Cough syrup';
  draw();
}
