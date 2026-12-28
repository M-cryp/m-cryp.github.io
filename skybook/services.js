// services.js - explore, flight status, compare, wallet, change flight, check-in, notifications, support, customers
// Loaded before app.js. It uses the helpers of app.js and features.js.

// ---------------------------------------------------------------- Explore: where can I go with this budget?
const dealCard = (f) => `
  <button class="deal" data-action="details" data-id="${f.flightId}">
    <span>${safe(f.destination)}</span><strong>${money(f.price)}</strong>
    <span>${time(f.departureTime)}, ${duration(f.minutes)}</span></button>`;

function openExplore() {
  const { origin } = $("exploreForm").elements;
  if (!origin.innerHTML) {
    origin.innerHTML = $("countries").innerHTML;
    origin.value = $("searchForm").elements.origin.value;
  }
  return explore();
}

async function explore() {
  const { origin, maxPrice } = formData($("exploreForm"));
  $("budget").textContent = money(maxPrice);
  const flights = await api("/deals?" + new URLSearchParams({ origin, maxPrice, limit: 100 }));
  if (maxPrice !== $("exploreForm").elements.maxPrice.value) return;     // the slider moved while waiting
  $("exploreList").innerHTML = flights.length === 0
    ? `<p class="card">No trips from ${safe(origin)} in this budget. Move the slider to a higher price.</p>`
    : `<h2 class="section">${flights.length} countries from ${safe(origin)}</h2><div class="numbers three">${flights.map(dealCard).join("")}</div>`;
}

// ---------------------------------------------------------------- Flight status
async function showStatus() {
  const f = await api("/status?" + new URLSearchParams(formData($("statusForm"))));
  const start = new Date(f.departureTime), end = new Date(f.arrivalTime);
  const percent = f.state === "Cancelled" ? 0 : Math.min(100, Math.max(0, 100 * (Date.now() - start) / (end - start)));
  const color = { Cancelled: "Full", Boarding: "Fewseats" }[f.state] || "Available";
  showMessage("");
  $("statusResult").innerHTML = `
    <div class="card">
      <div class="item"><div>${flightPath(f)}</div><span class="tag ${color}">${f.state}</span></div>
      <div class="progress" role="progressbar" aria-label="Flight progress" aria-valuenow="${Math.round(percent)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${percent}%"></i></div>
      <div class="muted">${safe(f.flightNumber)}, leaves ${time(f.departureTime)}, arrives ${time(f.arrivalTime)}</div>
    </div>`;
}

// ---------------------------------------------------------------- Compare up to 3 flights
let compared = [];      // flights

const compareButton = (f) => `<button data-action="compare" data-id="${f.flightId}" class="save" aria-pressed="${compared.some((c) => c.flightId === f.flightId)}">Compare</button>`;

async function toggleCompare(id) {
  if (compared.some((f) => f.flightId === id)) compared = compared.filter((f) => f.flightId !== id);
  else if (compared.length === 3) throw new Error("You can compare 3 flights. Remove one first");
  else compared.push(await api("/flights/" + id));
  showCompareBar();
}

function showCompareBar() {
  document.querySelectorAll('[data-action="compare"]').forEach((b) => {
    b.setAttribute("aria-pressed", compared.some((f) => f.flightId === Number(b.dataset.id)));
  });
  $("compareBar").hidden = compared.length === 0;
  $("compareCount").textContent = compared.length === 1 ? "1 flight. Add another one to compare" : `${compared.length} flights to compare`;
  $("compareOpen").hidden = compared.length < 2;
}

function clearCompare() {
  compared = [];
  showCompareBar();
}

function openCompare() {
  const best = (values, value) => value === Math.min(...values) ? ` class="low"` : "";
  const prices = compared.map((f) => f.price), minutes = compared.map((f) => f.minutes);
  const row = (label, cell) => `<tr><th scope="row">${label}</th>${compared.map(cell).join("")}</tr>`;
  $("compareTable").innerHTML = `<table>
    ${row("Flight", (f) => `<td><b>${safe(f.flightNumber)}</b></td>`)}
    ${row("Route", (f) => `<td>${safe(f.origin)} → ${safe(f.destination)}</td>`)}
    ${row("Price", (f) => `<td${best(prices, f.price)}>${money(f.price)}</td>`)}
    ${row("Duration", (f) => `<td${best(minutes, f.minutes)}>${duration(f.minutes)}</td>`)}
    ${row("Departure", (f) => `<td>${time(f.departureTime)}</td>`)}
    ${row("Arrival", (f) => `<td>${time(f.arrivalTime)}</td>`)}
    ${row("Business", (f) => `<td>${f.hasBusiness ? "Yes" : "No"}</td>`)}
    ${row("Seats left", (f) => `<td>${f.availableSeats}</td>`)}
    ${row("", (f) => `<td><button data-action="compareDetails" data-id="${f.flightId}">View details</button></td>`)}</table>`;
  $("compareDialog").showModal();
}

async function compareDetails(id) {
  $("compareDialog").close();
  await viewFlightDetails(id);
}

// ---------------------------------------------------------------- Wallet
async function viewWallet() {
  const wallet = await api("/wallet");
  $("walletBalance").innerHTML = `<div><p><span>Balance</span><strong>${money(wallet.balance)}</strong></p></div>`;
  $("walletMoves").innerHTML = wallet.moves.length === 0
    ? `<p class="card">Nothing here yet. Refunds are added to your wallet, and you can pay with it on your next booking.</p>`
    : `<div class="card table"><table><tr><th>Date</th><th>Details</th><th>Amount</th></tr>
      ${wallet.moves.map((m) => `<tr><td>${time(m.moveDate)}</td><td>${safe(m.reason)}</td>
        <td class="${m.amount > 0 ? "plus" : "minus"}">${m.amount > 0 ? "+" : "−"}${money(Math.abs(m.amount))}</td></tr>`).join("")}</table></div>`;
}

// ---------------------------------------------------------------- Change flight and check-in
async function openChange(id) {
  const booking = myBookings.find((b) => b.bookingId === id);
  const flights = await api(`/bookings/${id}/options`);
  showPage("change");
  $("changeNow").innerHTML = `${flightPath(booking.flight)}<div class="muted">Your flight now: ${safe(booking.flight.flightNumber)}, ${time(booking.flight.departureTime)}, ${money(booking.totalPrice)}</div>`;
  $("changeList").innerHTML = flights.length === 0 ? `<p class="card">There are no other flights on this route now.</p>` : flights.map((f) => {
    const difference = f.newTotal - booking.totalPrice;
    const text = difference > 0 ? `${money(difference)} from your wallet` : difference < 0 ? `${money(-difference)} back to your wallet` : "Same price";
    return `<div class="card item">
      <div>${flightPath(f)}<div class="muted">${safe(f.flightNumber)}, ${time(f.departureTime)}, ${duration(f.minutes)}</div></div>
      <div class="side"><span class="${difference > 0 ? "minus" : "plus"}">${text}</span>
        <button data-action="chooseChange" data-id="${f.flightId}" data-value="${id}" data-text="${text}">Move to this flight</button></div>
    </div>`;
  }).join("");
}

async function chooseChange(flightId, button) {
  if (!confirm(`Move your booking to this flight? ${button.dataset.text}. We will choose new seats for you.`)) return;
  await api(`/bookings/${button.dataset.value}/change`, "POST", { flightId });
  await openPage("myBookings");
  showMessage("Your flight was changed. Your new seats are below");
}

async function checkIn(id) {
  await api(`/bookings/${id}/checkin`, "POST");
  await viewMyBookings();
  openTicket(id);
  showMessage("You are checked in. This is your boarding pass");
}

// ---------------------------------------------------------------- Notifications
let unread = 0;

async function loadUnread() {
  unread = session ? (await api("/notifications")).filter((n) => !n.isRead).length : 0;
  showUnread();
}

function showUnread() {
  const badge = $("nav").querySelector(".badge");
  if (!badge) return;
  badge.textContent = unread;
  badge.hidden = unread === 0;
}

async function viewNotifications() {
  const notifications = await api("/notifications");
  $("notificationsList").innerHTML = notifications.length === 0
    ? `<p class="card">No notifications yet. We will tell you here about your bookings, time changes and lower prices on saved flights.</p>`
    : notifications.map((n) => `<div class="card note ${n.isRead ? "" : "new"}"><p>${safe(n.text)}</p><span class="muted">${time(n.sentAt)}</span></div>`).join("");
  await api("/notifications/read", "POST");
  unread = 0;
  showUnread();
}

// ---------------------------------------------------------------- Support chat: the customer and the admin use the same page
let chatWith = null;    // the customer that the admin is answering

const chatPath = () => session.role === "Admin" ? "/admin/messages/" + chatWith : "/messages";

async function viewSupport() {
  const isAdmin = session.role === "Admin";
  $("conversations").hidden = !isAdmin;
  $("support").classList.toggle("withList", isAdmin);
  if (isAdmin) {
    const people = await api("/admin/messages");
    if (!people.some((p) => p.userId === chatWith)) chatWith = people.length ? people[0].userId : null;
    $("conversations").innerHTML = people.length === 0 ? `<p>No customer has written yet.</p>` : people.map((p) => `
      <button data-action="chat" data-id="${p.userId}" class="${p.userId === chatWith ? "active" : ""}">
        <b>${safe(p.name)}</b>${p.fromAdmin ? "" : `<span class="tag Fewseats">Waiting</span>`}
        <span class="muted">${safe(p.text)}</span></button>`).join("");
  }
  $("messageForm").hidden = isAdmin && !chatWith;
  const messages = isAdmin && !chatWith ? [] : await api(chatPath());
  $("chat").innerHTML = messages.length === 0
    ? `<p class="muted">${isAdmin ? "Messages will appear here." : "Write your question and the SkyBook team will answer here."}</p>`
    : messages.map((m) => `<div class="bubble ${Boolean(m.fromAdmin) === isAdmin ? "mine" : ""}"><p>${safe(m.text)}</p><span>${time(m.sentAt)}</span></div>`).join("");
  $("chat").scrollTop = $("chat").scrollHeight;
}

async function openChat(id) {
  chatWith = id;
  await viewSupport();
}

async function sendMessage() {
  await api(chatPath(), "POST", formData($("messageForm")));
  $("messageForm").reset();
  await viewSupport();
}

// ---------------------------------------------------------------- Admin: customers
async function viewCustomers() {
  const customers = await api("/admin/customers");
  $("customersList").innerHTML = `<div class="card table"><table>
    <tr><th>Name</th><th>Email</th><th>Bookings</th><th>Spent</th><th>Status</th><th></th></tr>
    ${customers.map((c) => `<tr><td>${safe(c.name)}</td><td>${safe(c.email)}</td><td>${c.bookings}</td><td>${money(c.spent)}</td>
      <td><span class="tag ${c.blocked ? "Full" : "Available"}">${c.blocked ? "Blocked" : "Active"}</span></td>
      <td><button data-action="switchCustomer" data-id="${c.userId}">${c.blocked ? "Unblock" : "Block"}</button></td></tr>`).join("")}</table></div>`;
}

async function switchCustomer(id, button) {
  if (button.textContent === "Block" && !confirm("Block this customer? They will be logged out and can't log in until you unblock them.")) return;
  await api(`/admin/customers/${id}/switch`, "POST");
  await viewCustomers();
}
