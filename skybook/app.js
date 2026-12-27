// app.js - the frontend: calls the backend API and shows the result (more pages in features.js and services.js)
const $ = (id) => document.getElementById(id);
const PAGES = ["search", "details", "login", "register", "myBookings", "adminFlights", "allBookings",
  "booking", "ticket", "saved", "profile", "dashboard", "promos",
  "explore", "status", "wallet", "change", "notifications", "help", "customers"];

let session = JSON.parse(localStorage.getItem("session")); // {token, name, role} or null
let flightToBook = null;  // the flight waiting for the customer to log in
let adminFlights = [];
let currentPage = "search";

// ---------------------------------------------------------------- Helpers
async function api(path, method = "GET", body) {
  const headers = { "Content-Type": "application/json" };
  if (session) headers.Authorization = "Bearer " + session.token;
  let response;
  try {
    response = await fetch("/api" + path, { method, headers, body: body && JSON.stringify(body) });
  } catch {
    throw new Error("Cannot reach the server. Is main.py running?");
  }
  const data = await response.json().catch(() => ({}));
  if (response.ok) return data;
  if (response.status === 401 && session) setSession(null);   // the session has ended
  const isText = typeof data.detail === "string";
  throw new Error(isText ? data.detail : "Please check the data you entered");
}

// Runs an action and shows its error message if it fails
async function run(action) {
  try { await action(); } catch (error) { showMessage(error.message, true); }
}

function showMessage(text, isError = false) {
  $("message").textContent = text;
  $("message").className = isError ? "error" : "";
  $("message").hidden = !text;
  if (text) window.scrollTo(0, 0);
}

function showPage(page) {
  showMessage("");
  PAGES.forEach((name) => { $(name).hidden = name !== page; });
  currentPage = page;
  markMenu();
}

// Highlights the open page in the sidebar (flight details belong to Search)
function markMenu() {
  const page = { details: "search", booking: "search", ticket: "myBookings", change: "myBookings" }[currentPage] || currentPage;
  $("nav").querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.page === page));
}

// The drawings of the sidebar icons and the plane
const ICONS = {
  search: '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>',
  login: '<path d="M14 4h5v16h-5M4 12h10M10 8l4 4-4 4"/>',
  register: '<circle cx="10" cy="8" r="4"/><path d="M3 20c0-4 3-6 7-6s7 2 7 6M19 7v6M16 10h6"/>',
  myBookings: '<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 7v10"/>',
  adminFlights: '<path d="M2 14l9-3V5.5a1.5 1.5 0 0 1 3 0V11l8 3v2l-8-2v4l2 1.5V21l-3.5-1L9 21v-1.5L11 18v-4l-9 2z"/>',
  allBookings: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  saved: '<path d="M6 4h12v16l-6-4-6 4z"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/>',
  dashboard: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
  explore: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  status: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  wallet: '<path d="M4 7h15v12H4zM4 7l11-3v3M15 13h.01"/>',
  notifications: '<path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 1h-15zM10 21h4"/>',
  help: '<path d="M4 5h16v11H11l-4 4v-4H4z"/>',
  customers: '<circle cx="9" cy="8" r="3.5"/><path d="M3 19c0-3 2.5-5 6-5s6 2 6 5M16 5a3.5 3.5 0 0 1 0 6M18 14c2 .8 3 2.6 3 5"/>',
  promos: '<path d="M4 12l8-8h7v7l-8 8zM15 8h.01"/>',
  logout: '<path d="M10 4H5v16h5M9 12h11M16 8l4 4-4 4"/>',
  plane: '<path transform="rotate(90 12 12)" d="M2 14l9-3V5.5a1.5 1.5 0 0 1 3 0V11l8 3v2l-8-2v4l2 1.5V21l-3.5-1L9 21v-1.5L11 18v-4l-9 2z"/>',
};

// Stops text from the database being read as HTML
const safe = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const time = (value) => new Date(value).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
const money = (value) => Number(value).toLocaleString("en-US") + " EGP";
const availability = (f) => f.status === "Cancelled" ? "Cancelled" : f.availableSeats === 0 ? "Full" : f.availableSeats <= 5 ? "Few seats" : "Available";
const availabilityTag = (f) => `<span class="tag ${availability(f).replace(" ", "")}">${availability(f)}</span>`;
const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
const clock = (value) => value.slice(11, 16);          // "2026-12-26T18:00:00" -> "18:00"
const formData = (form) => Object.fromEntries(new FormData(form));

// Origin, a line with a plane, destination. Used by search results, details and bookings
const flightPath = (f) => `
  <div class="path">
    <div><strong>${clock(f.departureTime)}</strong><span>${safe(f.origin)}</span></div>
    <div class="sky">${icon("plane")}</div>
    <div><strong>${clock(f.arrivalTime)}</strong><span>${safe(f.destination)}</span></div>
  </div>`;

// ---------------------------------------------------------------- Menu and session
function setSession(newSession) {
  session = newSession;
  if (session) localStorage.setItem("session", JSON.stringify(session));
  else localStorage.removeItem("session");
  showMenu();
}

function showMenu() {
  const link = (page, text) => `<button data-page="${page}">${icon(page)}${text}</button>`;
  let html = link("search", "Search");
  if (!session || session.role === "Customer") html += link("explore", "Explore");
  html += link("status", "Flight status");
  if (!session) html += link("login", "Log in") + link("register", "Register");
  else {
    html += session.role === "Admin"
      ? link("dashboard", "Dashboard") + link("adminFlights", "Flights") + link("allBookings", "All bookings") + link("customers", "Customers") + link("promos", "Promo codes")
      : link("myBookings", "My bookings") + link("saved", "Saved flights") + link("wallet", "Wallet")
        + link("notifications", `Notifications<span class="badge" hidden></span>`);
    html += link("help", "Support") + link("profile", "Profile");
    html += `<button data-action="logout">${icon("logout")}Log out</button>
      <div class="account"><b>${safe(session.name)}</b>${safe(session.role)}</div>`;
  }
  $("nav").innerHTML = html;
  markMenu();
  showUnread();
}

async function openPage(page) {
  showPage(page);
  if (page === "myBookings") await viewMyBookings();
  if (page === "adminFlights") await listFlights();
  if (page === "allBookings") await viewAllBookings();
  if (page === "saved") await viewSaved();
  if (page === "profile") await viewProfile();
  if (page === "dashboard") await viewDashboard();
  if (page === "promos") await viewPromos();
  if (page === "explore") await openExplore();
  if (page === "wallet") await viewWallet();
  if (page === "help") await viewSupport();
  if (page === "customers") await viewCustomers();
  if (page === "notifications") await viewNotifications();
  else if (isCustomer()) await loadUnread();
}

async function afterLogin(newSession) {
  setSession(newSession);
  await loadSaved();
  renderResults();                      // the Save buttons depend on the user
  const flightId = flightToBook;
  flightToBook = null;
  if (flightId && session.role === "Customer") await bookFlight(flightId);
  else await openPage(session.role === "Admin" ? "dashboard" : "search");
}

async function logout() {
  await api("/logout", "POST");
  setSession(null);
  await loadSaved();
  renderResults();
  showPage("login");
  showMessage("You are logged out");
}

// ---------------------------------------------------------------- Customer
// Fills the From / To lists with the countries in the database
async function loadCountries() {
  const options = (await api("/countries")).map((name) => `<option>${safe(name)}</option>`).join("");
  $("countries").innerHTML = options;
  const { origin, destination } = $("searchForm").elements;
  const selected = [origin.value || "Egypt", destination.value || "United Arab Emirates"];
  origin.innerHTML = destination.innerHTML = options;
  [origin.value, destination.value] = selected;
}

async function searchFlights() {
  const search = formData($("searchForm"));
  if (search.origin === search.destination) throw new Error("Choose two different countries");
  const { origin, destination, date, returnDate, passengers } = search;
  if (returnDate && returnDate < date) throw new Error("The return date must be after the departure date");
  const find = (from, to, on) => api("/flights?" + new URLSearchParams({ origin: from, destination: to, date: on, passengers }));
  results = [{ title: `${safe(origin)} → ${safe(destination)}, ${day(date)}`, flights: await find(origin, destination, date) }];
  if (returnDate) results.push({ title: `Return: ${safe(destination)} → ${safe(origin)}, ${day(returnDate)}`, flights: await find(destination, origin, returnDate) });
  showMessage("");
  $("resultsFilter").hidden = false;
  $("deals").innerHTML = "";
  renderResults();
  await showNearDays(search);
}

async function viewFlightDetails(flightId) {
  const f = await api("/flights/" + flightId);
  showPage("details");
  const isAdmin = session && session.role === "Admin";
  $("details").innerHTML = `
    <h1>${safe(f.origin)} → ${safe(f.destination)}</h1>
    <div class="card item"><div>${flightPath(f)}</div><div class="side"><span class="muted">Flight number</span><strong class="price">${safe(f.flightNumber)}</strong></div></div>
    <div class="numbers">
      <div><p><span>Departure</span><strong>${time(f.departureTime)}</strong></p></div>
      <div><p><span>Arrival</span><strong>${time(f.arrivalTime)}</strong></p></div>
      <div><p><span>Price</span><strong>${money(f.price)}</strong></p></div>
      <div>
        <p><span>Available seats</span><strong>${f.availableSeats} of ${f.totalSeats}</strong> ${availabilityTag(f)}</p>
        <svg class="ring" viewBox="0 0 66 66" aria-hidden="true"><circle cx="33" cy="33" r="29"/>${f.availableSeats === 0 ? ""
          : `<circle cx="33" cy="33" r="29" pathLength="100" stroke-dasharray="${100 * f.availableSeats / f.totalSeats} 100"/>`}</svg>
      </div>
    </div>
    ${f.availableSeats === 0 ? "<p>No seats left on this flight.</p>" : ""}
    ${f.isOpen ? "" : "<p>This flight can no longer be booked.</p>"}
    <div class="actions">
      ${isAdmin || f.availableSeats === 0 || !f.isOpen ? "" : `<button class="primary" data-action="book" data-id="${f.flightId}">Book this flight</button>`}
      ${saveButton(f.flightId)}
      ${compareButton(f)}
      <button data-page="search">Back to search</button>
    </div>
    <div id="routeReviews"></div>`;
  await showReviews(f);
}

async function bookFlight(flightId) {
  if (!session) {                       // not logged in: log in first, then continue booking
    flightToBook = flightId;
    showPage("login");
    showMessage("Log in to book this flight");
    return;
  }
  try {
    await openBooking(flightId);                 // choose passengers and seats
  } catch (error) {
    if (!session) return bookFlight(flightId);   // the session had ended: ask for login
    await viewFlightDetails(flightId);           // show the current number of seats
    throw error;
  }
}

async function viewMyBookings() {
  myBookings = await api("/bookings");
  showMyBookings();
}

// Upcoming, Finished or Cancelled bookings
function showMyBookings() {
  const tab = $("bookingTabs").elements.tab.value;
  const group = (b) => b.status === "Cancelled" ? "Cancelled" : b.canCancel ? "Upcoming" : "Finished";
  const bookings = myBookings.filter((b) => !tab || group(b) === tab);
  $("myBookingsList").innerHTML = bookings.length === 0
    ? `<p class="card">${myBookings.length ? "No bookings here." : "You have no bookings yet."}</p>`
    : bookings.map((b) => `
      <div class="card item">
        <div>
          ${flightPath(b.flight)}
          <div class="muted">${safe(b.flight.flightNumber)}, ${time(b.flight.departureTime)}</div>
          <div class="muted">Reference ${b.referenceNumber}, booked on ${time(b.bookingDate)}${b.checkedIn ? ", checked in" : ""}</div>
          <div class="muted">${b.passengers.map((p) => safe(p.name) + (p.seat ? ` (${p.seat})` : "")).join(", ")}, ${[b.cabin, ...b.extras].join(", ")}</div>
        </div>
        <div class="side">
          ${b.refund ? `<span class="muted">Refund ${money(b.refund)}</span>` : ""}
          <span class="price">${money(b.totalPrice)}</span>
          <span class="${b.status}">${b.status}</span>
          ${b.status === "Confirmed" ? `<button data-action="ticket" data-id="${b.bookingId}">${b.checkedIn ? "Boarding pass" : "Ticket"}</button>` : ""}
          ${b.canCheckIn ? `<button class="primary" data-action="checkIn" data-id="${b.bookingId}">Check in</button>` : ""}
          ${b.canChange ? `<button data-action="change" data-id="${b.bookingId}">Change flight</button>` : ""}
          ${b.rating ? stars(b.rating) : b.canReview ? `<button data-action="review" data-id="${b.bookingId}">Write a review</button>` : ""}
          ${b.canCancel ? `<button class="danger" data-action="cancel" data-id="${b.bookingId}">Cancel booking</button>` : ""}
        </div>
      </div>`).join("");
}

async function cancelBooking(bookingId) {
  const booking = myBookings.find((b) => b.bookingId === bookingId);
  if (!confirm(`Cancel booking ${booking.referenceNumber}? ${money(booking.refundIfCancelled)} of ${money(booking.totalPrice)} will be added to your wallet.`)) return;
  await api(`/bookings/${bookingId}/cancel`, "POST");
  await viewMyBookings();
  showMessage("Booking cancelled. The refund is in your wallet");
}

// ---------------------------------------------------------------- Admin
async function listFlights() {
  const filter = new URLSearchParams(formData($("filterForm"))).toString();
  const flights = await api("/admin/flights?" + filter);
  // Ignore an old answer if the filter changed while waiting
  if (filter !== new URLSearchParams(formData($("filterForm"))).toString()) return;
  adminFlights = flights;
  showAdminFlights();
}

// Shows the flights that the database returned for the filter
function showAdminFlights() {
  const flights = adminFlights;
  $("adminFlightsList").innerHTML = flights.length === 0
    ? `<p class="card">No flights match this filter.</p>`
    : `<div class="card table"><table>
      <tr><th>Flight</th><th>Route</th><th>Departure</th><th>Price</th><th>Seats left</th><th>Availability</th><th></th></tr>
      ${flights.map((f) => `<tr>
        <td>${safe(f.flightNumber)}</td><td>${safe(f.origin)} → ${safe(f.destination)}</td>
        <td>${time(f.departureTime)}</td><td>${money(f.price)}</td>
        <td>${f.availableSeats} of ${f.totalSeats}</td>
        <td>${availabilityTag(f)}</td>
        <td><button data-action="passengers" data-id="${f.flightId}">Passengers</button>
          <button data-action="edit" data-id="${f.flightId}">Edit</button>
          ${f.isOpen ? `<button class="danger" data-action="cancelFlight" data-id="${f.flightId}">Cancel</button>` : ""}</td></tr>`).join("")}
    </table></div>
    ${flights.length === 200 ? `<p class="muted">Showing the first 200 flights. Use the filter to find more.</p>` : ""}`;
}

function openFlightForm(flight) {
  const form = $("flightForm");
  form.reset();
  form.elements.flightId.value = flight ? flight.flightId : "";
  $("flightFormTitle").textContent = flight ? "Edit flight " + flight.flightNumber : "Add flight";
  if (flight) {
    ["flightNumber", "origin", "destination", "price", "totalSeats"]
      .forEach((name) => { form.elements[name].value = flight[name]; });
    form.elements.departureTime.value = flight.departureTime.slice(0, 16);
    form.elements.arrivalTime.value = flight.arrivalTime.slice(0, 16);
  }
  showMessage("");
  form.hidden = false;
  form.elements.flightNumber.focus();
  window.scrollTo(0, 0);
}

async function saveFlight() {
  const { flightId, ...flight } = formData($("flightForm"));
  if (flightId) await api("/admin/flights/" + flightId, "PUT", flight);
  else await api("/admin/flights", "POST", flight);
  $("flightForm").hidden = true;
  const filter = $("filterForm").elements;   // show the saved flight
  filter.text.value = flight.flightNumber.trim();
  filter.date.value = flight.departureTime.slice(0, 10);
  filter.availability.value = "";
  await listFlights();
  await loadCountries();                // a new country appears in the search list
  showMessage(flightId ? "Flight updated" : "Flight added");
}

async function viewAllBookings() {
  allBookings = await api("/admin/bookings");
  showAllBookings();
}

function showAllBookings() {
  const bookings = shownBookings();
  $("allBookingsList").innerHTML = bookings.length === 0
    ? `<p class="card">${allBookings.length ? "No bookings match this filter." : "There are no bookings yet."}</p>`
    : `<div class="card table"><table>
      <tr><th>Reference</th><th>Customer</th><th>Flight</th><th>Route</th><th>Passengers</th><th>Total</th><th>Booked on</th><th>Status</th></tr>
      ${bookings.map((b) => `<tr>
        <td>${b.referenceNumber}</td><td>${safe(b.customerName)}</td><td>${safe(b.flight.flightNumber)}</td>
        <td>${safe(b.flight.origin)} → ${safe(b.flight.destination)}</td>
        <td>${b.passengers.length} ${b.cabin}</td><td>${money(b.totalPrice)}</td>
        <td>${time(b.bookingDate)}</td><td><span class="${b.status}">${b.status}</span></td></tr>`).join("")}
    </table></div>`;
}

// ---------------------------------------------------------------- Events
const ACTIONS = {
  logout, details: viewFlightDetails, book: bookFlight, cancel: cancelBooking,
  add: () => openFlightForm(),
  edit: (id) => openFlightForm(adminFlights.find((f) => f.flightId === id)),
  pickDay, swap: swapCountries, save: toggleSaved, seat: chooseSeat, ticket: openTicket, review: openReview,
  compare: toggleCompare, clearCompare, openCompare, compareDetails, change: openChange, chooseChange, checkIn,
  chat: openChat, switchCustomer,
  print: () => window.print(), passengers: openPassengers, cancelFlight, switchPromo, download: downloadBookings,
  closeDialog: (id, button) => button.closest("dialog").close(),
  closeForm: () => { $("flightForm").hidden = true; },
};

document.addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const { page, action, id } = button.dataset;
  if (page) {
    if (page !== "login" && page !== "register") flightToBook = null;
    run(() => openPage(page));
  }
  if (action) {
    button.disabled = true;             // stops a double click from booking twice
    await run(() => ACTIONS[action](Number(id), button));
    button.disabled = false;
  }
});

function onSubmit(formId, action) {
  $(formId).addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = event.submitter || $(formId).querySelector(".primary");
    button.disabled = true;
    await run(action);
    button.disabled = false;
  });
}

async function sendAccount(path, formId) {
  const newSession = await api(path, "POST", formData($(formId)));
  $(formId).reset();
  await afterLogin(newSession);
}

onSubmit("searchForm", searchFlights);
onSubmit("loginForm", () => sendAccount("/login", "loginForm"));
onSubmit("registerForm", async () => {
  const booking = flightToBook;
  await sendAccount("/register", "registerForm");
  if (!booking) showMessage("Your account was created. You are logged in");
});
onSubmit("flightForm", saveFlight);
$("filterForm").addEventListener("submit", (event) => event.preventDefault());
$("filterForm").addEventListener("input", () => run(listFlights));
$("filterForm").addEventListener("reset", () => setTimeout(() => run(listFlights)));  // after the fields are cleared

onSubmit("bookingForm", confirmBooking);
onSubmit("promoForm", applyPromo);
onSubmit("reviewForm", saveReview);
onSubmit("profileForm", saveProfile);
onSubmit("passwordForm", savePassword);
onSubmit("addPromoForm", addPromo);
onSubmit("statusForm", showStatus);
onSubmit("messageForm", sendMessage);
$("exploreForm").addEventListener("submit", (event) => event.preventDefault());
$("exploreForm").addEventListener("input", () => run(explore));
$("extras").addEventListener("change", () => run(showQuote));
$("walletForm").addEventListener("change", () => run(showQuote));
$("bookingForm").elements.count.addEventListener("change", () => run(changeBooking));
$("bookingForm").elements.cabin.addEventListener("change", () => run(changeBooking));
$("resultsFilter").addEventListener("submit", (event) => event.preventDefault());
$("resultsFilter").addEventListener("input", renderResults);
$("bookingTabs").addEventListener("change", showMyBookings);
$("bookingsFilter").addEventListener("submit", (event) => event.preventDefault());
$("bookingsFilter").addEventListener("input", showAllBookings);
$("searchForm").elements.origin.addEventListener("change", () => { if (results.length === 0) run(showDeals); });

// ---------------------------------------------------------------- Start
const localDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const tomorrow = new Date();
$("searchForm").elements.date.min = $("searchForm").elements.returnDate.min = localDate(tomorrow);
$("addPromoForm").elements.expiresOn.min = localDate(tomorrow);
tomorrow.setDate(tomorrow.getDate() + 1);
$("searchForm").elements.date.value = localDate(tomorrow);
showMenu();
run(async () => {
  await loadCountries();
  await showDeals();
});
if (isCustomer()) loadSaved().then(loadUnread).catch(() => {});      // an old session just shows the log in button
