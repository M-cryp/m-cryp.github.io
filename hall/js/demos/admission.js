// Checks age and grade, then shows which colleges the grade is enough for.
import { num } from './helpers.js';

export default function start(box) {
  const C = [
    ['Medicine', 380, 150000, 12],
    ['Physical Therapy', 370, 100000, 10],
    ['Engineering', 350, 55000, 10],
    ['Computer and AI', 320, 55000, 8],
    ['Languages and Translation', 310, 45000, 8],
    ['Business Management', 285, 40000, 8],
  ];
  box.innerHTML = `
    <div class="stack">
      <div>
        <label for="adA">Age: <b id="adAv">
          </b>
        </label>
        <input type="range" id="adA" min="14" max="25" value="18">
      </div>
      <div>
        <label for="adG">Grade: <b id="adGv">
          </b>
        </label>
        <input type="range" id="adG" min="150" max="410" value="334">
      </div>
      <p class="verdict" id="adM" aria-live="polite">
      </p>
      <ul class="bars" id="adC">
      </ul>
    </div>`;
  const $ = (s) => box.querySelector(s);
  const draw = () => {
    const a = +$('#adA').value;
    const g = +$('#adG').value;
    const ok = a >= 17 && g >= 205;
    const n = C.filter((c) => g >= c[1]).length;
    $('#adAv').textContent = a;
    $('#adGv').textContent = g;
    $('#adM').textContent =
      a < 17
        ? 'Sorry, you are under 17 years old.'
        : g < 205
          ? 'Sorry, you are not qualified. The minimum is 205.'
          : n
            ? `Eligible to apply. The grade meets the minimum of ${n} of 6 colleges.`
            : 'Eligible to apply, but the grade is below every college minimum.';
    $('#adM').className = 'verdict' + (ok ? '' : ' bad');
    $('#adC').innerHTML = C.map(([t, m, c, s]) => {
      const in_ = ok && g >= m;
      return `<li class="${in_ ? 'on' : ''}"><span><b>${t}</b><i>from ${m}</i></span><em style="width:${(m - 150) / 2.6}%"></em><small>${num(c)} a year, ${s} semesters</small></li>`;
    }).join('');
  };
  $('#adA').oninput = $('#adG').oninput = draw;
  draw();
}
