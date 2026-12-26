// An SQL console on a real SQLite database that runs inside the page (sql.js).
import { $, esc } from '../utils/dom.js';
import { BAD_QUERIES, COLUMNS, QUERIES, SAMPLE, SCHEMA } from './hotel-data.js';

export function startHotel() {
  const names = Object.keys(COLUMNS);
  const FK = [
    [0, 3],
    [1, 3],
    [2, 5],
    [3, 4],
    [4, 5],
    [3, 6],
    [3, 7],
    [7, 8],
  ];
  $('erd').innerHTML =
    '<svg aria-hidden="true"></svg>' +
    names.map((n, i) => `<button type="button" id="tb${i}">${n.replace('_', '_<wbr>')}</button>`).join('');
  let used = new Set();

  function erd() {
    const b = $('erd').getBoundingClientRect();
    const c = (i) => {
      const r = $('tb' + i).getBoundingClientRect();
      return [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2];
    };
    $('erd').firstChild.innerHTML = FK.map(([a, z]) => {
      const p = c(a);
      const q = c(z);
      return `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" class="${used.has(names[a]) && used.has(names[z]) ? 'on' : ''}"/>`;
    }).join('');
    names.forEach((n, i) => ($('tb' + i).className = used.has(n) ? 'on' : ''));
  }

  const roErd = new ResizeObserver(erd);
  roErd.observe($('erd'));

  function describe() {
    const u = names.filter((n) => used.has(n));
    $('cols').innerHTML =
      u.length === 1
        ? `<b>${u[0]}</b> holds ${COLUMNS[u[0]]}.`
        : u.length
          ? `This query joins or checks <b>${u.length} of 9</b> tables. Pick any table to see its columns and rows.`
          : 'Pick any table to see its columns and rows.';
  }

  let db;
  let loading;
  const boot = () =>
    (loading =
      loading ||
      new Promise((ok, no) => {
        const s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/sql-asm.js';
        s.onload = () =>
          initSqlJs()
            .then((S) => {
              db = new S.Database();
              db.run(SCHEMA + SAMPLE);
              ok();
            })
            .catch(no);
        s.onerror = () => {
          loading = null;
          no();
        };
        document.head.append(s);
      }));

  async function run() {
    const q = $('sql').value;
    const out = $('out');
    used = new Set(names.filter((n) => new RegExp('\\b' + n + '\\b', 'i').test(q)));
    erd();
    describe();
    try {
      if (!db) {
        out.innerHTML = '<p class="dim">Starting the database…</p>';
        await boot();
      }
    } catch {
      out.innerHTML =
        '<p class="bad">The database could not load. Check your connection, then press Run query again.</p>';
      return;
    }
    try {
      const r = db.exec(q).pop();
      if (!r) {
        out.innerHTML = /^\s*select/i.test(q)
          ? '<p class="dim">No rows match.</p>'
          : `<p class="hi">Saved. ${db.getRowsModified()} row(s) changed.</p>`;
        return;
      }
      const num = r.columns.map((_, i) => r.values.every((v) => v[i] === null || typeof v[i] === 'number'));
      out.innerHTML = `<table><thead><tr>${r.columns.map((c, i) => `<th class="${num[i] ? 'n' : ''}">${esc(c)}</th>`).join('')}</tr></thead><tbody>${r.values
        .slice(0, 50)
        .map(
          (v) =>
            `<tr>${v.map((x, i) => `<td class="${num[i] ? 'n' : ''}">${x === null ? '<span class="dim">NULL</span>' : esc(typeof x === 'number' && x > 999 ? x.toLocaleString('en') : x)}</td>`).join('')}</tr>`,
        )
        .join('')}</tbody></table>`;
    } catch (e) {
      out.innerHTML = `<p class="bad">Rejected by the database: ${esc(e.message)}</p>`;
    }
  }

  const load = (q) => {
    $('sql').value = q;
    run();
  };
  $('presets').innerHTML = QUERIES.map((q, i) => `<button type="button" id="q${i}">${q[0]}</button>`).join('');
  QUERIES.forEach((q, i) => ($('q' + i).onclick = () => load(q[1])));
  $('breaks').innerHTML = BAD_QUERIES.map((q, i) => `<button type="button" id="b${i}">${q[0]}</button>`).join('');
  BAD_QUERIES.forEach(
    (q, i) =>
      ($('b' + i).onclick = () => {
        load(q[1]);
        $('sql').scrollIntoView({ block: 'center' });
      }),
  );
  names.forEach((n, i) => ($('tb' + i).onclick = () => load(`SELECT * FROM ${n};`)));
  $('run').onclick = run;
  $('sql').onkeydown = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      run();
    }
  };
  $('sql').value = QUERIES[0][1];
  used = new Set(['Service_Usage', 'Hotel_Service']);
  describe();
  const ioDb = new IntersectionObserver(
    (e) => {
      if (e[0].isIntersecting) {
        ioDb.disconnect();
        run();
      }
    },
    { rootMargin: '900px' },
  );
  ioDb.observe($('p-hotel'));
}
