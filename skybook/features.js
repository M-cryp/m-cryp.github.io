// features.js - booking page, tickets, saved flights, reviews, profile and the admin tools
// Loaded before app.js. It uses the helpers of app.js: $, api, safe, time, money, showPage...

const duration = (minutes) => `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
const day = (value) => new Date(value + "T00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
const stars = (rating) => `<span class="stars" role="img" aria-label="${rating} of 5">${"★".repeat(Math.round(rating))}${"☆".repeat(5 - Math.round(rating))}</span>`;
const isCustomer = () => session && session.role === "Customer";

// ---------------------------------------------------------------- Search: results, filter, near days, deals
let results = [];      // [{title, flights}]: one list, or two for a round trip

function renderResults() {
  if (results.length === 0) return;
  const { sort, departure, maxPrice } = formData($("resultsFilter"));
  const inPeriod = (f) => {
    const hour = Number(f.departureTime.slice(11, 13));
    return !departure || (departure === "morning" ? hour < 12 : departure === "afternoon" ? hour >= 12 && hour < 18 : hour >= 18);
  };
  const order = {
    price: (a, b) => a.price - b.price,
    early: (a, b) => a.departureTime.localeCompare(b.departureTime),
    fast: (a, b) => a.minutes - b.minutes,
  }[sort];
  $("results").innerHTML = results.map(({ title, flights }) => {
    const shown = flights.filter((f) => inPeriod(f) && (!maxPrice || f.price <= Number(maxPrice))).sort(order);
    const cheapest = Math.min(...flights.map((f) => f.price));
    return `<h2 class="section">${title}</h2>` + (shown.length === 0
      ? `<p class="card">${flights.length ? "No flights match these filters." : "No flights found. Try another date or country."}</p>`
      : shown.map((f) => flightCard(f, flights.length > 1 && f.price === cheapest)).join(""));
  }).join("");
}

const flightCard = (f, isCheapest) => `
  <div class="card item">
    <div>
      ${flightPath(f)}
      <div class="muted">${safe(f.flightNumber)}, ${time(f.departureTime)}, ${duration(f.minutes)}, ${f.availableSeats} seats left
        ${isCheapest ? `<span class="tag Cheapest">Cheapest</span>` : ""}</div>
    </div>
    <div class="side">
      ${availabilityTag(f)}
      <span class="price">${money(f.price)}</span>
      ${compareButton(f)}
      ${saveButton(f.flightId)}
      <button data-action="details" data-id="${f.flightId}">View details</button>
    </div>
  </div>`;

// The cheapest price of each day around the chosen date
async function showNearDays(search) {
  const days = await api("/calendar?" + new URLSearchParams({ origin: search.origin, destination: search.destination, date: search.date }));
  const lowest = Math.min(...days.map((d) => d.price));
  $("nearDays").innerHTML = days.map((d) => `
    <button data-action="pickDay" data-value="${d.day}" class="${d.day === search.date ? "active" : ""}">
      ${day(d.day)}<b class="${d.price === lowest ? "low" : ""}">${money(d.price)}</b></button>`).join("");
}

async function pickDay(id, button) {
  const form = $("searchForm").elements;
  form.date.value = button.dataset.value;
  if (form.returnDate.value && form.returnDate.value < form.date.value) form.returnDate.value = "";
  await searchFlights();
}

async function showDeals() {
  const origin = $("searchForm").elements.origin.value;
  const deals = await api("/deals?" + new URLSearchParams({ origin }));
  $("deals").innerHTML = deals.length === 0 ? "" : `
    <h2 class="section">Cheapest trips from ${safe(origin)}</h2>
    <div class="numbers three">${deals.map(dealCard).join("")}</div>`;
}

function swapCountries() {
  const { origin, destination } = $("searchForm").elements;
  [origin.value, destination.value] = [destination.value, origin.value];
}

// ---------------------------------------------------------------- Saved flights
let savedIds = new Set();

const saveButton = (id) => session && session.role === "Admin" ? "" :
  `<button class="save" data-action="save" data-id="${id}" aria-pressed="${savedIds.has(id)}">${savedIds.has(id) ? "Saved" : "Save"}</button>`;

async function loadSaved() {
  savedIds = new Set(isCustomer() ? (await api("/favorites")).map((f) => f.flightId) : []);
}

async function toggleSaved(id) {
  if (!session) throw new Error("Log in to save flights");
  await api("/favorites/" + id, savedIds.has(id) ? "DELETE" : "PUT");
  if (!savedIds.delete(id)) savedIds.add(id);
  document.querySelectorAll(`[data-action="save"][data-id="${id}"]`).forEach((b) => { b.outerHTML = saveButton(id); });
  if (currentPage === "saved") await viewSaved();
}

async function viewSaved() {
  const flights = await api("/favorites");
  $("savedList").innerHTML = flights.length === 0
    ? `<p class="card">You have no saved flights. Press Save on a flight to keep it here.</p>`
    : flights.map((f) => flightCard(f)).join("");
}

// ---------------------------------------------------------------- Booking page: passengers, seats, price
let extraPrices = {};  // {"Extra bag": 900, ...}
let quoteNumber = 0;
let draft = null;      // {flight, seats, cabin, names, chosen, promoCode}

async function openBooking(flightId) {
  const [flight, seats] = await Promise.all([api("/flights/" + flightId), api(`/flights/${flightId}/seats`)]);
  const count = Math.min(Number($("searchForm").elements.passengers.value), flight.availableSeats);
  draft = { flight, seats, cabin: "Economy", names: [session.name], chosen: [], promoCode: "" };
  showPage("booking");
  $("bookingRoute").innerHTML = flightPath(flight) + `<div class="muted">${safe(flight.flightNumber)}, ${time(flight.departureTime)}, ${duration(flight.minutes)}</div>`;
  const form = $("bookingForm").elements;
  form.count.innerHTML = Array.from({ length: Math.min(9, flight.availableSeats) }, (_, i) => `<option>${i + 1}</option>`).join("");
  form.count.value = count;
  form.cabin.value = "Economy";
  form.cabin.disabled = !flight.hasBusiness;
  $("promoForm").reset();
  extraPrices = await api("/extras");
  $("extras").innerHTML = Object.entries(extraPrices).map(([name, price]) => `
    <label class="check"><input type="checkbox" name="extras" value="${name}"> ${name}, ${money(price)}</label>`).join("");
  $("walletForm").reset();
  await changeBooking();
}

// Runs when the number of passengers or the cabin changes
async function changeBooking() {
  const form = $("bookingForm").elements;
  const count = Number(form.count.value);
  document.querySelectorAll(".passenger").forEach((input, i) => { draft.names[i] = input.value; });
  if (draft.cabin !== form.cabin.value) draft.chosen = [];
  draft.cabin = form.cabin.value;
  draft.chosen = draft.chosen.slice(0, count);
  $("passengers").innerHTML = Array.from({ length: count }, (_, i) => `
    <label>Passenger ${i + 1} full name
      <input class="passenger" maxlength="80" pattern=".*\\S.*" value="${safe(draft.names[i] || "")}" required></label>`).join("");
  showSeats();
  await showQuote();
}

function showSeats() {
  const count = Number($("bookingForm").elements.count.value);
  let html = "";
  for (let i = 0; i < draft.seats.length; i += 6) {
    const row = draft.seats.slice(i, i + 6);
    html += `<div class="seatRow"><span>${i / 6 + 1}</span>${row.map(({ seat, cabin, free }) => `
      <button type="button" class="seat ${cabin}" data-action="seat" data-value="${seat}" title="${seat}"
        aria-label="Seat ${seat}, ${cabin}${free ? "" : ", taken"}" aria-pressed="${draft.chosen.includes(seat)}"
        ${free && cabin === draft.cabin ? "" : "disabled"}>${free ? seat.slice(-1) : "×"}</button>`).join("")}</div>`;
  }
  $("seatMap").innerHTML = html;
  $("seatHint").textContent = draft.chosen.length === 0
    ? `Choose ${count === 1 ? "a seat" : count + " seats"}, or leave it and we will choose for you.`
    : `Chosen: ${draft.chosen.join(", ")} (${draft.chosen.length} of ${count})`;
}

function chooseSeat(id, button) {
  const seat = button.dataset.value;
  const count = Number($("bookingForm").elements.count.value);
  if (draft.chosen.includes(seat)) draft.chosen = draft.chosen.filter((s) => s !== seat);
  else draft.chosen = [...draft.chosen, seat].slice(-count);    // the oldest choice leaves first
  const scroll = $("seatMap").scrollTop;
  showSeats();
  $("seatMap").scrollTop = scroll;
  $("seatMap").querySelector(`[data-value="${seat}"]`).focus();
}

const chosenExtras = () => [...document.querySelectorAll('[name="extras"]:checked')].map((input) => input.value);

async function showQuote() {
  const count = $("bookingForm").elements.count.value;
  const query = new URLSearchParams({ cabin: draft.cabin, count, promoCode: draft.promoCode });
  chosenExtras().forEach((name) => query.append("extras", name));
  const number = ++quoteNumber;
  const q = await api(`/flights/${draft.flight.flightId}/quote?` + query);
  if (number !== quoteNumber) return;             // the choices changed while waiting
  const { useWallet } = $("walletForm").elements;
  $("walletForm").hidden = q.wallet <= 0;
  $("walletText").textContent = `Pay with my wallet (${money(q.wallet)})`;
  const fromWallet = useWallet.checked ? Math.min(q.wallet, q.total) : 0;
  const line = (label, value) => `<p><span>${label}</span><b>${value}</b></p>`;
  $("quote").innerHTML = line(`${count} × ${draft.cabin}`, money(q.subtotal))
    + (q.loyaltyPercent ? line(`Loyalty discount ${q.loyaltyPercent}%`, "−" + money(q.subtotal * q.loyaltyPercent / 100)) : "")
    + (q.promoPercent ? line(`${safe(draft.promoCode.toUpperCase())} ${q.promoPercent}%`, "−" + money(q.subtotal * q.promoPercent / 100)) : "")
    + chosenExtras().map((name) => line(`${count} × ${name}`, money(extraPrices[name] * count))).join("")
    + (fromWallet ? line("Total", money(q.total)) + line("From your wallet", "−" + money(fromWallet)) : "")
    + line(fromWallet ? "To pay" : "Total", money(q.total - fromWallet));
}

async function applyPromo() {
  draft.promoCode = $("promoForm").elements.promoCode.value.trim();
  showMessage("");
  try {
    await showQuote();
  } catch (error) {
    draft.promoCode = "";
    await showQuote();
    throw error;
  }
}

async function confirmBooking() {
  const { flight, chosen, cabin, promoCode } = draft;
  const passengers = [...document.querySelectorAll(".passenger")].map((input) => input.value);
  if (chosen.length && chosen.length !== passengers.length) throw new Error(`Choose ${passengers.length} seats, or clear your choice`);
  try {
    const booking = await api(`/flights/${flight.flightId}/book`, "POST", { passengers, seats: chosen, cabin, promoCode,
      extras: chosenExtras(), useWallet: $("walletForm").elements.useWallet.checked });
    await openPage("myBookings");
    showMessage(`Booking confirmed. Your reference number is ${booking.referenceNumber}`);
  } catch (error) {
    if (!session) return bookFlight(flight.flightId);     // the session had ended: ask for login
    draft.seats = await api(`/flights/${flight.flightId}/seats`).catch(() => draft.seats);
    draft.chosen = draft.chosen.filter((seat) => draft.seats.some((s) => s.seat === seat && s.free));
    showSeats();                                          // show the seats that were just taken
    throw error;
  }
}

// ---------------------------------------------------------------- Ticket and review
let myBookings = [];

function openTicket(id) {
  const b = myBookings.find((booking) => booking.bookingId === id);
  showPage("ticket");
  $("ticketTitle").textContent = b.checkedIn ? "Your boarding pass" : "Your ticket";
  $("ticketPaper").innerHTML = b.passengers.map((p) => `
    <div class="card ticket">
      <div>${flightPath(b.flight)}</div>
      <dl>
        <div><dt>Passenger</dt><dd>${safe(p.name)}</dd></div>
        <div><dt>Flight</dt><dd>${safe(b.flight.flightNumber)}</dd></div>
        <div><dt>Departure</dt><dd>${time(b.flight.departureTime)}</dd></div>
        <div><dt>Cabin</dt><dd>${b.cabin}</dd></div>
        <div><dt>Seat</dt><dd class="big">${p.seat || "At the airport"}</dd></div>
        <div><dt>Extras</dt><dd>${b.extras.join(", ") || "None"}</dd></div>
        <div><dt>Check-in</dt><dd>${b.checkedIn ? "Done" : "Opens 48 hours before departure"}</dd></div>
        <div><dt>Reference</dt><dd class="big">${b.referenceNumber}</dd></div>
      </dl>
    </div>`).join("");
}

function openReview(id) {
  $("reviewForm").reset();
  $("reviewForm").elements.bookingId.value = id;
  $("reviewDialog").showModal();
}

async function saveReview() {
  const { bookingId, rating, comment } = formData($("reviewForm"));
  $("reviewDialog").close();
  await api(`/bookings/${bookingId}/review`, "POST", { rating, comment });
  await viewMyBookings();
  showMessage("Thank you. Your review was saved");
}

async function showReviews(flight) {
  const reviews = await api("/reviews?" + new URLSearchParams({ origin: flight.origin, destination: flight.destination }));
  const average = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  $("routeReviews").innerHTML = `<h2 class="section">Reviews of this route</h2>` + (reviews.length === 0
    ? `<p class="card">No reviews yet. Customers can review a trip after it arrives.</p>`
    : `<div class="card"><p class="average"><strong>${average.toFixed(1)}</strong> ${stars(average)} <span class="muted">${reviews.length} review(s)</span></p>
      ${reviews.map((r) => `<div class="review">${stars(r.rating)} <b>${safe(r.name)}</b> <span class="muted">${day(r.reviewDate)}</span>
        ${r.comment ? `<p>${safe(r.comment)}</p>` : ""}</div>`).join("")}</div>`);
}

// ---------------------------------------------------------------- Profile
async function viewProfile() {
  const profile = await api("/profile");
  $("profileForm").elements.name.value = profile.name;
  $("profileForm").elements.email.value = profile.email;
  const loyalty = profile.loyalty;
  $("loyalty").innerHTML = !loyalty ? "" : `
    <div><p><span>Loyalty level</span><strong>Level ${loyalty.level} of 3</strong></p></div>
    <div><p><span>Your discount</span><strong>${loyalty.percent}%</strong></p></div>
    <div><p><span>Confirmed bookings</span><strong>${loyalty.bookings}</strong><br>
      <span class="muted">${loyalty.level === 3 ? "You have the highest level" : `Level ${loyalty.level + 1} starts at ${loyalty.level === 1 ? 2 : 5} bookings`}</span></p></div>`;
}

async function saveProfile() {
  const { name } = await api("/profile", "PUT", { name: $("profileForm").elements.name.value });
  setSession({ ...session, name });
  showMessage("Profile updated");
}

async function savePassword() {
  setSession(await api("/password", "POST", formData($("passwordForm"))));
  $("passwordForm").reset();
  showMessage("Password changed. Other devices were logged out");
}

// ---------------------------------------------------------------- Admin
const bars = (rows, label = (text) => safe(text)) => {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return rows.length === 0 ? `<p class="muted">No bookings yet.</p>` : rows.map((r) => `
    <div class="bar"><span>${label(r.label)}</span><span><i style="width:${100 * r.value / max}%"></i></span><b>${r.value}</b></div>`).join("");
};

async function viewDashboard() {
  const d = await api("/admin/dashboard");
  const box = (label, value) => `<div><p><span>${label}</span><strong>${value}</strong></p></div>`;
  $("dashboardNumbers").innerHTML = box("Revenue after refunds", money(d.revenue)) + box("Confirmed bookings", d.confirmed)
    + box("Cancelled bookings", d.cancelled) + box("Customers", d.customers)
    + box("Upcoming flights", d.upcomingFlights.toLocaleString("en-US")) + box("Average rating", d.rating ? `${d.rating} of 5` : "No reviews");
  $("bookingsByDay").innerHTML = bars(d.bookingsByDay, day);
  $("topRoutes").innerHTML = bars(d.topRoutes);
}

async function openPassengers(id) {
  const flight = adminFlights.find((f) => f.flightId === id);
  const passengers = await api(`/admin/flights/${id}/passengers`);
  $("passengersTitle").textContent = `Passengers of ${flight.flightNumber}`;
  $("passengersList").innerHTML = passengers.length === 0 ? `<p>No passengers on this flight yet.</p>`
    : `<div class="table"><table><tr><th>Seat</th><th>Name</th><th>Cabin</th><th>Reference</th></tr>
      ${passengers.map((p) => `<tr><td>${p.seat || "-"}</td><td>${safe(p.fullName)}</td><td>${p.cabin}</td><td>${p.referenceNumber}</td></tr>`).join("")}</table></div>`;
  $("passengersDialog").showModal();
}

async function cancelFlight(id) {
  const flight = adminFlights.find((f) => f.flightId === id);
  if (!confirm(`Cancel flight ${flight.flightNumber}? All its bookings will be cancelled with a full refund. This cannot be undone.`)) return;
  const { cancelledBookings } = await api(`/admin/flights/${id}/cancel`, "POST");
  await listFlights();
  showMessage(`Flight ${flight.flightNumber} was cancelled. Bookings refunded: ${cancelledBookings}`);
}

let allBookings = [];

function shownBookings() {
  const { text, status } = formData($("bookingsFilter"));
  const words = text.trim().toLowerCase();
  return allBookings.filter((b) => (!status || b.status === status)
    && [b.referenceNumber, b.customerName, b.flight.flightNumber, b.flight.origin, b.flight.destination]
      .some((value) => value.toLowerCase().includes(words)));
}

function downloadBookings() {
  // A value that starts with = + - @ would run as a formula in Excel, so it gets a ' first
  const cell = (value) => `"${String(value).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
  const rows = shownBookings().map((b) => [b.referenceNumber, b.customerName, b.flight.flightNumber, b.flight.origin,
    b.flight.destination, b.cabin, b.passengers.length, b.totalPrice, b.refund, b.bookingDate, b.status]);
  const header = ["Reference", "Customer", "Flight", "From", "To", "Cabin", "Passengers", "Total", "Refund", "Booked on", "Status"];
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
  link.download = "bookings.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function viewPromos() {
  const promos = await api("/admin/promos");
  $("promosList").innerHTML = promos.length === 0 ? `<p class="card">There are no promo codes yet.</p>`
    : `<div class="card table"><table><tr><th>Code</th><th>Discount</th><th>Expires on</th><th>Status</th><th></th></tr>
      ${promos.map((p) => `<tr><td>${safe(p.code)}</td><td>${p.percent}%</td><td>${day(p.expiresOn)} ${p.expiresOn.slice(0, 4)}</td>
        <td><span class="tag ${p.active ? "Available" : "Full"}">${p.active ? "On" : "Off"}</span></td>
        <td><button data-action="switchPromo" data-value="${safe(p.code)}">${p.active ? "Turn off" : "Turn on"}</button></td></tr>`).join("")}</table></div>`;
}

async function addPromo() {
  await api("/admin/promos", "POST", formData($("addPromoForm")));
  $("addPromoForm").reset();
  await viewPromos();
  showMessage("Promo code added");
}

async function switchPromo(id, button) {
  await api(`/admin/promos/${button.dataset.value}/switch`, "POST");
  await viewPromos();
}
