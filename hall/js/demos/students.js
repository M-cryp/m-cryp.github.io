// A plain search tree next to an AVL tree, both filled in ID order.
import { $ } from '../utils/dom.js';

const height = (n) => (n ? n.h : 0);
// A search tree that rotates itself back into balance after every insert.
class AVL {
  constructor() {
    this.root = null;
    this.size = 0;
  }
  fix(n) {
    n.h = 1 + Math.max(height(n.l), height(n.r));
    return n;
  }
  right(y) {
    const x = y.l;
    y.l = x.r;
    x.r = y;
    this.fix(y);
    return this.fix(x);
  }
  left(x) {
    const y = x.r;
    x.r = y.l;
    y.l = x;
    this.fix(x);
    return this.fix(y);
  }
  put(k, n = this.root, top = true) {
    let r;
    if (!n) {
      this.size++;
      r = { k, l: null, r: null, h: 1 };
    } else if (k === n.k) r = n;
    else {
      if (k < n.k) n.l = this.put(k, n.l, false);
      else n.r = this.put(k, n.r, false);
      this.fix(n);
      const b = height(n.l) - height(n.r);
      r = n;
      if (b > 1) {
        if (height(n.l.l) < height(n.l.r)) n.l = this.left(n.l);
        r = this.right(n);
      } else if (b < -1) {
        if (height(n.r.r) < height(n.r.l)) n.r = this.right(n.r);
        r = this.left(n);
      }
    }
    if (top) this.root = r;
    return r;
  }
  walk(f, n = this.root, d = 0, p = null) {
    if (!n) return;
    this.walk(f, n.l, d + 1, n);
    f(n, d, p);
    this.walk(f, n.r, d + 1, n);
  }
  path(k) {
    const a = [];
    let n = this.root;
    while (n) {
      a.push(n.k);
      if (k === n.k) break;
      n = k < n.k ? n.l : n.r;
    }
    return a;
  }
}

export function startStudents() {
  function trees() {
    const n = +$('n').value;
    const t = new AVL();
    for (let i = 1; i <= n; i++) t.put(i);
    $('nv').textContent = n;
    $('s1').textContent = n;
    $('s2').textContent = height(t.root);
    const a = $('t1');
    const w = a.clientWidth || 160;
    const h = a.clientHeight || 240;
    const r = Math.max(1.8, Math.min(4.5, 150 / n));
    const px = (i) => 10 + ((w - 20) * (i - 0.5)) / n;
    let o = '';
    const y = (i) => 12 + ((h - 24) * (i - 1)) / Math.max(n - 1, 1);
    for (let i = 1; i <= n; i++) {
      if (i > 1) o += `<line x1="${px(i - 1)}" y1="${y(i - 1)}" x2="${px(i)}" y2="${y(i)}"/>`;
      o += `<circle cx="${px(i)}" cy="${y(i)}" r="${r}"/>`;
    }
    a.innerHTML = o;
    o = '';
    const step = Math.min(64, (h - 24) / Math.max(height(t.root) - 1, 1));
    t.walk((v, d, p) => {
      if (p) o = `<line x1="${px(p.k)}" y1="${12 + (d - 1) * step}" x2="${px(v.k)}" y2="${12 + d * step}"/>` + o;
      o += `<circle cx="${px(v.k)}" cy="${12 + d * step}" r="${r}"/>`;
    });
    $('t2').innerHTML = '<g class="t">' + o + '</g>';
  }

  $('n').oninput = trees;
  const roT = new ResizeObserver(trees);
  roT.observe($('t1'));
}
