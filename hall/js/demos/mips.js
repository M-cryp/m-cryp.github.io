// Steps through a MIPS program that adds the first five numbers of an array.
import { esc } from '../utils/dom.js';

export default function start(box) {
  const D = [37, 38, 40, 24, 29, 22, 11, 30];
  let r;
  let pc;
  let out;
  let done;
  const P = [
    ['      la   $t0, list', () => (r.t0 = 0), 'Point at the first number'],
    ['      li   $t1, 0', () => (r.t1 = 0), 'i = 0'],
    ['      li   $t2, 5', () => (r.t2 = 5), 'Stop after five, not eight'],
    ['      li   $s0, 0', () => (r.s0 = 0), 'sum = 0'],
    [
      'loop: bge  $t1, $t2, done',
      () => {
        if (r.t1 >= r.t2) pc = 10;
      },
      'Leave the loop once i reaches 5',
    ],
    ['      lw   $t3, 0($t0)', () => (r.t3 = D[r.t0 / 4]), 'Load the number the pointer is on'],
    ['      add  $s0, $s0, $t3', () => (r.s0 += r.t3), 'Add it to the sum'],
    ['      addi $t0, $t0, 4', () => (r.t0 += 4), 'Next word: four bytes on'],
    ['      addi $t1, $t1, 1', () => r.t1++, 'i = i + 1'],
    ['      j    loop', () => (pc = 4), 'Back to the test'],
    ['done: li   $v0, 1', () => {}, 'Get ready to print a number'],
    ['      move $a0, $s0', () => {}, 'The number is the sum'],
    [
      '      syscall',
      () => {
        out = 'result = ' + r.s0;
        done = true;
      },
      'Print it',
    ],
  ];
  box.innerHTML = `
    <div class="duo">
      <ol class="asm" id="mpC">
        ${P.map((p) => `<li>${esc(p[0])}</li>`).join('')}
    </ol>
    <div class="stack">
      <div class="cells" id="mpD">
      </div>
      <dl class="facts" id="mpR">
      </dl>
      <p id="mpM" class="verdict" aria-live="polite">
      </p>
    </div>
  </div>
  <div class="row" style="margin-top:16px">
    <button type="button" class="go" id="mpS">Next instruction</button>
    <button type="button" id="mpA">Run to the end</button>
    <button type="button" id="mpZ">Start again</button>
  </div>`;
  const $ = (s) => box.querySelector(s);
  const reset = () => {
    r = { t0: 0, t1: 0, t2: 0, t3: 0, s0: 0 };
    pc = 0;
    out = '';
    done = false;
  };
  const step = () => {
    if (done) return;
    const p = P[pc++];
    p[1]();
  };
  const draw = () => {
    [...$('#mpC').children].forEach((l, i) => (l.className = !done && i === pc ? 'on' : ''));
    $('#mpD').innerHTML = D.map(
      (d, i) => `<b class="${!done && pc > 0 && i === r.t0 / 4 ? 'on' : ''}${i >= 5 ? ' off' : ''}">${d}</b>`,
    ).join('');
    $('#mpR').innerHTML = [
      ['$t0', 'pointer', 'list + ' + r.t0],
      ['$t1', 'i', r.t1],
      ['$t2', 'limit', r.t2],
      ['$t3', 'loaded', r.t3],
      ['$s0', 'sum', r.s0],
    ]
      .map(([a, b, c]) => `<dt>${a} ${b}</dt><dd>${c}</dd>`)
      .join('');
    $('#mpM').textContent = done ? out : 'Next: ' + P[pc][2] + '.';
    $('#mpS').disabled = $('#mpA').disabled = done;
  };
  $('#mpS').onclick = () => {
    step();
    draw();
  };
  $('#mpA').onclick = () => {
    while (!done) step();
    draw();
  };
  $('#mpZ').onclick = () => {
    reset();
    draw();
  };
  reset();
  for (let i = 0; i < 6; i++) step();
  draw();
}
