// Pieces the demos share.
// num: 12000 becomes 12,000.  row: a group of buttons where one is chosen.  choose: tells you which.
// net: draws a network from nodes [x, y, label, kind, note] and links [from, to, label].
//      Kinds: r router, s switch, p PC, v server.
export const num = (n) => n.toLocaleString('en');
export const row = (id, opts, on) =>
  `<div class="row" role="group" id="${id}">` +
  opts.map((o, i) => `<button type="button" data-i="${i}" aria-pressed="${i === on}">${o}</button>`).join('') +
  '</div>';
export const choose = (box, id, f) =>
  box.querySelector('#' + id).addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b);
    f(+b.dataset.i);
  });
const icon = {
  r: '<circle r="4.2"/><path d="M-2 0H2M0-2V2"/>',
  s: '<rect x="-5" y="-2.2" width="10" height="4.4"/><path d="M-3 0H3"/>',
  p: '<rect x="-3.4" y="-2.6" width="6.8" height="4.4"/><path d="M-2 3.2H2"/>',
  v: '<rect x="-2.4" y="-3.6" width="4.8" height="7.2"/><path d="M-1.2-1.8H1.2M-1.2 0H1.2"/>',
};
export const net = (nodes, links, h, label) =>
  `<svg class="net" viewBox="0 0 100 ${h}" role="img" aria-label="${label}">` +
  links
    .map(([a, b, t], i) => {
      const p = nodes[a];
      const q = nodes[b];
      return (
        `<line data-l="${i}" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>` +
        (t ? `<text class="d" x="${(p[0] + q[0]) / 2}" y="${(p[1] + q[1]) / 2 - 1.6}">${t}</text>` : '')
      );
    })
    .join('') +
  nodes
    .map(
      ([x, y, t, k, n], i) =>
        `<g data-n="${i}" transform="translate(${x} ${y})">${icon[k]}<text y="${k === 'v' ? 7.4 : 7}">${t}</text>${n ? `<text class="d" y="${k === 'v' ? 10.6 : 10.2}">${n}</text>` : ''}</g>`,
    )
    .join('') +
  '</svg>';
