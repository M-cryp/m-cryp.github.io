// app.js: the pages of Hotel booking. The rules and the prices are in src/hotel.h.
let chosenRoom = 0;
let openBill = 0;

async function roomsPage() {
  const [rooms, stats] = await ask('rooms', 'stats');
  const [[guests, free, cars]] = stats.rows('STATS');
  const list = rooms.rows('ROOM');
  if (list[chosenRoom - 1]?.[1]) chosenRoom = 0;
  const grid = h('div', { className: 'rooms' }, list.map(([room, guest, booking]) => {
    const each = h('button', { type: 'button', className: guest ? 'taken' : '' }, h('b', {}, room), h('span', {}, guest || 'Free'));
    if (!guest) each.setAttribute('aria-pressed', chosenRoom === Number(room));
    each.onclick = () => {
      if (guest) { openBill = Number(booking); location.hash = 'bill'; } else { chosenRoom = Number(room); show(); }
    };
    return each;
  }));
  const freeRooms = list.filter(([, guest]) => !guest).map(([room]) => room);
  return [
    numbers(['Guests staying', guests], ['Free rooms', free], ['Free cars', cars]),
    split(card('Rooms', hint('Choose a free room to book it, or a taken one to open its bill.'), grid),
      card('New booking', freeRooms.length
        ? form([field('Guest', 'guest', { maxLength: 40, pattern: '.*\\S.*' }), pick('Room', 'room', freeRooms, chosenRoom || freeRooms[0]), numberField('Days', 'days', { min: 1, max: 365, value: 2 })],
          'Book', ({ guest, room, days }) => act('book', guest, room, days))
        : hint('Every room is taken.'), hint('A room is 500 EGP a day.'))),
  ];
}

async function bookingsPage() {
  const [result] = await ask('bookings');
  const kinds = { Staying: 'good', 'Checked out': 'plain', Cancelled: 'bad' };
  return card('', table(['No.', 'Guest', 'Room', 'Days', 'Status', 'Total (EGP)', ''],
    result.rows('BOOKING').reverse().map(([id, guest, room, days, status, total]) =>
      [id, guest, room, days, tag(status, kinds[status]), money(total), button('Open bill', () => { openBill = Number(id); location.hash = 'bill'; })]),
    'No bookings yet.'));
}

async function billPage() {
  const [all] = await ask('bookings');
  const list = all.rows('BOOKING');
  if (!list.length) return hint('Book a room first.');
  if (!list.some(([id]) => Number(id) === openBill)) openBill = Number((list.findLast(([, , , , status]) => status === 'Staying') ?? list.at(-1))[0]);
  const [bill] = await ask(command('bill', openBill));
  const [[guest, room, days, status]] = bill.rows('GUEST');
  const choose = pick('Booking', 'booking', list.map(([id, name, number]) => [id, `${id}. ${name}, room ${number}`]), openBill);
  choose.lastChild.onchange = ({ target }) => { openBill = Number(target.value); show(); };
  const count = numberField('How many', 'n', { min: 1, max: 100, value: 1 });
  const open = status === 'Staying';
  return [
    card('', choose),
    split(
      open
        ? [card('Meals', form([pick('Meal', 'type', [[1, 'Breakfast, 50'], [2, 'Lunch, 100'], [3, 'Dinner, 120']]), count], 'Add', ({ type, n }) => act('meal', openBill, type, n))),
          card('Spa', form([pick('Session', 'type', [[1, 'Body and mind, 100'], [2, 'Blossom spa, 200'], [3, 'Massage paradise, 300']])], 'Add', ({ type }) => act('spa', openBill, type))),
          card('Cars', form([numberField('Cars, 500 a day each', 'n', { min: 1, max: 20, value: 1 })], 'Add', ({ n }) => act('car', openBill, n)))]
        : card('', hint(`This booking is closed: ${status.toLowerCase()}.`)),
      card(`${guest}, room ${room}`, hint(days === '1' ? '1 day' : days + ' days'),
        totals([...bill.rows('ITEM').map(([name, amount, price]) => [`${name} × ${amount}`, money(price)]), ['Total (EGP)', money(bill.rows('TOTAL')[0][0])]]),
        open && h('p'), open && actions(button('Check out', () => act('checkout', openBill), 'primary'), button('Cancel booking', () => act('cancel', openBill), 'danger')))),
  ];
}

async function reportPage() {
  const [stats] = await ask('stats');
  const [[guests, free, cars, earned, expected]] = stats.rows('STATS');
  return [
    numbers(['Occupancy', `${Math.round((20 - free) * 5)}%`], ['Paid (EGP)', money(earned)], ['Still to be paid (EGP)', money(expected)], ['Cars out', 20 - cars]),
    card('Paid, by service (EGP)', bars(stats.rows('EARNED').map(([name, value]) => [name, Number(value)]))),
  ];
}

startApp({
  id: 'hotel-booking', name: 'Hotel booking', portfolio: 'booking-console', icon: 'M4 20V6h16v14M4 14h16M8 10h3M13 10h3M10 20v-6M14 20v-6',
  start: ['book|Sara Ali|3|4', 'meal|1|1|4', 'spa|1|2', 'book|Omar Nabil|8|2', 'car|2|1', 'book|Mona Adel|12|3', 'meal|3|2|3', 'checkout|3', 'book|Karim Fathy|15|5', 'meal|4|3|5'],
  pages: [
    { id: 'rooms', name: 'Rooms', icon: ICONS.home, draw: roomsPage },
    { id: 'bookings', name: 'Bookings', icon: ICONS.list, draw: bookingsPage },
    { id: 'bill', name: 'Bill', icon: ICONS.bill, draw: billPage },
    { id: 'report', name: 'Report', icon: ICONS.chart, draw: reportPage },
  ],
});
