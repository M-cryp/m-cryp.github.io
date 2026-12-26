// Two customers race for one seat, and the API answers depending on who asks.
import { $, esc } from '../utils/dom.js';
import { calm, clamp, lerp } from '../utils/math.js';

export function startSkybook() {
  const RACE = {
    safe: {
      steps: [
        ['A', 'D', 'UPDATE if > 0'],
        ['B', 'D', 'UPDATE if > 0'],
        ['D', 'A', '1 row changed'],
        ['D', 'B', '0 rows changed'],
      ],
      seats: [
        [0, '1 seat'],
        [1, '0 seats'],
      ],
      end: ['200 Confirmed', '409 No seats left'],
      say: 'One seat, one ticket. The second customer gets a clear answer instead of a double booking.',
    },
    naive: {
      steps: [
        ['A', 'D', 'Read seats'],
        ['B', 'D', 'Read seats'],
        ['D', 'A', '1 left'],
        ['D', 'B', '1 left'],
        ['A', 'D', 'Write 0'],
        ['B', 'D', 'Write 0'],
      ],
      seats: [
        [0, '1 seat'],
        [5, '0 seats'],
      ],
      end: ['200 Confirmed', '200 Confirmed'],
      say: 'One seat, two tickets. Both customers were told yes, and one of them will be standing at the gate.',
    },
  };
  let mode = 'safe';
  let rt = 99;
  let raf;

  function seq() {
    const s = $('seq');
    const w = s.clientWidth || 320;
    const h = 430;
    const r = RACE[mode];
    const X = { A: Math.max(54, w * 0.13), D: w / 2, B: w - Math.max(54, w * 0.13) };
    const n = r.steps.length;
    const y0 = 74;
    const gap = (h - y0 - 62) / n;
    let o = `<text x="${X.A}" y="18">Customer A</text><text x="${X.B}" y="18">Customer B</text><text x="${X.D}" y="18">Database</text>`;
    for (const k of 'ADB')
      o += `<line x1="${X[k]}" x2="${X[k]}" y1="${k === 'D' ? 58 : 30}" y2="${h - 46}" stroke="var(--line)" stroke-width="1.5"/>`;
    r.steps.forEach(([a, b, l], i) => {
      const p = clamp(rt - i);
      if (!p) return;
      const y = y0 + i * gap + 18;
      const x1 = X[a];
      const x2 = lerp(X[a], X[b], p);
      const dir = Math.sign(X[b] - X[a]);
      const c = l[0] === '0' ? 'var(--bad)' : a === 'D' ? 'var(--hi)' : 'var(--ink)';
      o += `<line x1="${x1}" x2="${x2}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="1.8"/><path d="M${x2} ${y}l${-9 * dir} -5v10z" fill="${c}"/><text x="${(X[a] + X[b]) / 2}" y="${y - 9}" class="${l[0] === '0' ? 'b' : a === 'D' ? 'h' : ''}">${esc(l)}</text>`;
    });
    let seat = '';
    for (const [i, t] of r.seats) if (!i || rt >= i) seat = t;
    o += `<rect x="${X.D - 44}" y="28" width="88" height="30" fill="var(--ink)"/><text x="${X.D}" y="48" style="fill:var(--bg);font-weight:700">${seat}</text>`;
    if (rt >= n)
      r.end.forEach((t, i) => {
        const bad = t[0] === '4' || (mode === 'naive' && i);
        const x = i ? X.B : X.A;
        const [c, ...m] = t.split(' ');
        o += `<text x="${x}" y="${h - 24}" class="${bad ? 'b' : 'h'}" style="font-weight:700;font-size:17px">${c}</text><text x="${w < 520 ? (i ? w - 2 : X.A) : x}" y="${h - 4}" style="text-anchor:${w < 520 && i ? 'end' : 'middle'}" class="${bad ? 'b' : 'h'}">${m.join(' ')}</text>`;
      });
    s.innerHTML = o;
    $('verdict').textContent = rt >= n ? r.say : '';
  }

  function race() {
    cancelAnimationFrame(raf);
    if (calm) {
      rt = 99;
      return seq();
    }
    const t0 = performance.now();
    const f = (t) => {
      rt = (t - t0) / 520;
      seq();
      if (rt < RACE[mode].steps.length + 0.1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
  }

  const setMode = (m) => {
    mode = m;
    $('mSafe').ariaPressed = m === 'safe';
    $('mNaive').ariaPressed = m === 'naive';
    race();
  };
  $('mSafe').onclick = () => setMode('safe');
  $('mNaive').onclick = () => setMode('naive');
  $('send').onclick = race;
  const roSeq = new ResizeObserver(() => seq());
  roSeq.observe($('seq'));

  const G0 = [200, 200, 200];
  const LOG = [401, 200, 200];
  const CUS = [401, 200, 403];
  const ADM = [401, 403, 200];
  const API = [
    ['POST', '/api/register', G0],
    ['POST', '/api/login', G0],
    ['POST', '/api/logout', LOG],
    ['GET', '/api/flights', G0],
    ['GET', '/api/flights/{id}', G0],
    ['POST', '/api/flights/{id}/book', CUS],
    ['GET', '/api/bookings', CUS],
    ['POST', '/api/bookings/{id}/cancel', CUS],
    ['POST', '/api/admin/flights', ADM],
    ['PUT', '/api/admin/flights/{id}', ADM],
    ['GET', '/api/admin/bookings', ADM],
  ];
  const WHO = ['Guest', 'Customer', 'Admin'];

  function api(w) {
    $('who').innerHTML = WHO.map(
      (n, i) => `<button type="button" id="who${i}" aria-pressed="${i === w}">${n}</button>`,
    ).join('');
    WHO.forEach(
      (_, i) =>
        ($('who' + i).onclick = () => {
          api(i);
          $('who' + i).focus();
        }),
    );
    $('api').innerHTML = API.map(([m, p, c]) => {
      const s = c[w];
      const t =
        s === 200
          ? 'OK'
          : s === 401
            ? 'Please log in first'
            : c === CUS
              ? 'Only customers can do this'
              : 'Only admins can do this';
      return `<li><span class="dim">${m}</span><b>${p}</b><span class="${s === 200 ? 'hi' : 'bad'}">${s} ${t}</span></li>`;
    }).join('');
  }

  api(1);
  $('tests').innerHTML = [
    'User is abstract',
    'Register Account',
    'Same email is rejected',
    'Login with wrong password fails',
    'Login',
    'Logout',
    'Admin is loaded as Admin',
    'Add Flight',
    'Same flight number is rejected',
    'Edit Flight',
    'Search Flights',
    'Search with no results',
    'View Flight Details',
    'Book Flight',
    'Seat was reserved',
    'No seats left',
    "Last seat can't be booked twice",
    'View My Bookings',
    'View All Bookings',
    "Can't cancel another customer's booking",
    'Cancel Booking',
    'Seat was released',
    "Can't cancel twice",
    'More seats: 5 total, 4 available',
    "Total seats can't go below booked seats",
    'First 2 rows are Business',
    'Same promo code is rejected',
    'Wrong promo code is rejected',
    '2 Business seats with 20% off cost 3200',
    '2 seats were reserved',
    'A taken seat is rejected',
    'A seat of another cabin is rejected',
    'A rejected booking keeps the seats',
    'The first free seat is chosen automatically',
    'A promo code that is off is rejected',
    'Loyalty level 2 gives 5%',
    'The discount is in the price',
    'Save flight once',
    'Remove saved flight',
    'Half refund in the last 24 hours',
    'No review before the trip',
    "Can't cancel after departure",
    "Can't book after departure",
    "Another customer can't review",
    'Review the trip',
    'Only one review',
    'Reviews of the route',
    'Passenger list',
    'Cancel flight',
    'Everyone gets a full refund',
    'A cancelled flight is not in the search',
    "A cancelled flight can't be booked",
    'Dashboard',
    'Wrong old password',
    'Change password',
    'Refunds are in the wallet',
    'Extras are for each passenger',
    'Pay with the wallet',
    "Can't spend more than the balance",
    'Booking sends a notification',
    'Read notifications',
    'Change options',
    "Can't move to another route",
    "Another customer can't change it",
    'Booking moved with its seats',
    'Seats moved',
    'The difference is in the wallet',
    'Check-in is closed 6 days before',
    'Time change notification',
    'Price drop notification',
    'Flight status',
    "Can't change in the last 24 hours",
    'Check in once',
    "Can't reply to nobody",
    'Support chat',
    'Blocked customer is logged out',
    "Blocked customer can't log in",
    'Unblocked customer can log in',
  ]
    .map((t) => `<li>${esc(t)}</li>`)
    .join('');
}
