// script.js — FRONTEND: calls the backend API and draws the result.
// This file never touches the database. It only talks to /api/...

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

// ================================================================ Talking to the backend
async function api(path, body) {
  const options = body === undefined ? {} : {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
  let response;
  try {
    response = await fetch("/api/" + path, options);
  } catch {
    throw new Error("The server is not running. Start the app again.");
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

let messageTimer;
function showMessage(text, isError = false) {
  const box = $("#message");
  box.textContent = text;
  box.classList.toggle("error", isError);
  box.hidden = false;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => { box.hidden = true; }, isError ? 9000 : 4000);
}

// Runs an action, disables its button meanwhile, and shows any error
async function attempt(action, button) {
  if (button) button.disabled = true;
  try {
    await action();
  } catch (error) {
    showMessage(error.message, true);
  } finally {
    if (button) button.disabled = false;
  }
}

// ================================================================ Drawing
// textContent is used everywhere (not innerHTML), so typed data can never run as code
function element(tag, text, className) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (className) e.className = className;
  return e;
}

const money = (n) => Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });

function drawTable(box, rows, withCount = false, emptyText = "NULL") {
  box.replaceChildren();
  if (rows.length === 0) {
    box.append(element("p", "No rows.", "count"));
    return;
  }
  if (withCount) box.append(element("p", `${rows.length} row(s)`, "count"));

  const columns = Object.keys(rows[0]);
  const isNumber = (c) => rows.some((r) => typeof r[c] === "number");
  const table = element("table");
  const head = table.createTHead().insertRow();
  columns.forEach((c) => {
    const th = element("th", c, isNumber(c) ? "number" : "");
    th.scope = "col";
    head.append(th);
  });

  const body = table.createTBody();
  rows.forEach((row) => {
    const tr = body.insertRow();
    columns.forEach((c) => {
      const value = row[c];
      if (value === null) tr.append(element("td", emptyText, "null"));
      else tr.append(element("td", value, isNumber(c) ? "number" : ""));
    });
  });
  box.append(table);
}

function drawBars(box, rows, labelColumn, valueColumn) {
  box.replaceChildren();
  const max = Math.max(...rows.map((r) => r[valueColumn]));
  rows.forEach((r) => {
    const line = element("div", undefined, "bar");
    const track = element("span");
    const bar = element("i");
    bar.style.width = (100 * r[valueColumn]) / max + "%";
    track.append(bar);
    line.append(element("span", r[labelColumn]), track, element("b", money(r[valueColumn])));
    box.append(line);
  });
}

function svg(tag, attributes, text) {
  const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
  Object.entries(attributes).forEach(([name, value]) => e.setAttribute(name, value));
  if (text !== undefined) e.textContent = text;
  return e;
}

function drawRing(percent) {
  const ring = svg("svg", { class: "ring", viewBox: "0 0 66 66", "aria-hidden": "true" });
  ring.append(svg("circle", { cx: 33, cy: 33, r: 29 }));
  // pathLength 100 means the dash length is the percentage itself
  if (percent > 0) ring.append(svg("circle", { cx: 33, cy: 33, r: 29, pathLength: 100, "stroke-dasharray": `${percent} 100` }));
  return ring;
}

function drawLine(box, rows, labelColumn, valueColumn) {
  const width = 560, height = 210, bottom = 170, side = 45;
  const max = Math.max(...rows.map((r) => r[valueColumn]));
  const step = rows.length > 1 ? (width - 2 * side) / (rows.length - 1) : 0;
  const points = rows.map((r, i) => [side + i * step, bottom - (130 * r[valueColumn]) / max]);
  const path = points.map((p) => p.join(",")).join(" L");

  const chart = svg("svg", { class: "line", viewBox: `0 0 ${width} ${height}`, role: "img",
    "aria-label": rows.map((r) => `${r[labelColumn]}: ${money(r[valueColumn])}`).join(", ") });
  const fade = svg("linearGradient", { id: "fade", x1: 0, y1: 0, x2: 0, y2: 1 });
  fade.append(svg("stop", { offset: 0, "stop-color": "#aeb6cc", "stop-opacity": 0.42 }),
              svg("stop", { offset: 1, "stop-color": "#aeb6cc", "stop-opacity": 0 }));
  if (rows.length) {
    chart.append(fade,
      svg("path", { class: "area", d: `M${side},${bottom} L${path} L${points.at(-1)[0]},${bottom} Z` }),
      svg("path", { class: "path", d: "M" + path }));
  }
  points.forEach(([x, y], i) => chart.append(
    svg("circle", { cx: x, cy: y, r: 4 }),
    svg("text", { class: "value", x, y: y - 13 }, money(rows[i][valueColumn])),
    svg("text", { x, y: 198 }, rows[i][labelColumn])));
  box.replaceChildren(chart);
}

function fillSelect(select, items) {      // items = [[value, text], ...]
  const old = select.value;
  select.replaceChildren(...items.map(([value, text]) => new Option(text, value)));
  if (items.some(([value]) => String(value) === old)) select.value = old;
}

function downloadCsv(rows, fileName) {
  // Text that starts with = + - @ would run as a formula in Excel, so it gets a ' first
  const safe = (v) => typeof v === "string" ? v.replace(/^[=+\-@]/, "'$&") : v ?? "";
  const cell = (v) => `"${String(safe(v)).replaceAll('"', '""')}"`;
  const lines = [Object.keys(rows[0]), ...rows.map(Object.values)].map((r) => r.map(cell).join(","));
  const link = element("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv" }));
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

// ================================================================ Menu
const loaders = { home: loadHome, entry: loadEntry, queries: loadQueries, free: loadFree,
                  reports: loadReports, dictionary: loadDictionary, invoice: loadInvoice };

function openPage(name) {
  $$(".page").forEach((p) => { p.hidden = p.id !== name; });
  $$("#menu button").forEach((b) => b.classList.toggle("active", b.dataset.page === name));
  attempt(loaders[name]);
}
$$("#menu button").forEach((b) => { b.onclick = () => openPage(b.dataset.page); });

// ================================================================ 1) Home
async function loadHome() {
  const data = await api("dashboard");
  const n = data.numbers;
  const cards = [
    ["Guests", n.guests], ["Rooms", n.rooms], ["Occupancy today", n.occupancy + "%"],
    ["Active reservations", n.active], ["Completed payments", money(n.revenue) + " EGP"],
    ["Services revenue", money(n.services) + " EGP"],
  ];
  $("#numbers").replaceChildren(...cards.map(([label, value]) => {
    const card = element("div");
    const info = element("p");
    info.append(element("span", label), element("strong", value));
    card.append(info);
    if (label === "Occupancy today") card.append(drawRing(n.occupancy));
    return card;
  }));
  drawBars($("#chart-type"), data.revenue_by_type, "Type", "EGP");
  drawLine($("#chart-month"), data.revenue_by_month, "Month", "EGP");
  drawTable($("#status-reservations"), data.reservations_by_status);
  drawTable($("#status-rooms"), data.rooms_by_status);
}

// ================================================================ 2) Data Entry
let rooms = [];
const person = (r) => `${r.First_Name} ${r.Last_Name}`;

// How each dropdown list is written: [value, text]
const optionText = {
  guests: (r) => [r.Guest_ID, `${person(r)} (#${r.Guest_ID})`],
  employees: (r) => [r.Employee_ID, `${person(r)}, ${r.Job_Title}`],
  rooms: (r) => [r.Room_ID, `${r.Room_Number}: ${r.Type_Name}, max ${r.Capacity}, ${money(r.Base_Price)} EGP`],
  open_reservations: (r) => [r.Reservation_ID, `#${r.Reservation_ID} ${person(r)}, ${r.Check_In_Date} to ${r.Check_Out_Date}`],
  payable_reservations: (r) => [r.Reservation_ID, `#${r.Reservation_ID} ${person(r)}`],
  service_reservations: (r) => [r.Reservation_ID, `#${r.Reservation_ID} ${person(r)}`],
  services: (r) => [r.Service_ID, `${r.Service_Name} (${money(r.Unit_Price)} EGP)`],
  room_types: (r) => [r.Room_Type_ID, r.Type_Name],
};

function dateAfter(days) {                 // today + days, as YYYY-MM-DD
  const d = new Date();
  d.setDate(d.getDate() + days);
  const two = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

function setDefaults(form) {
  form.querySelectorAll("[data-day]").forEach((i) => { i.value = dateAfter(Number(i.dataset.day)); });
  if (form.id === "reservation-form") {
    setBasePrice();
    form.elements.employee_id.disabled = form.elements.online.checked;
  }
}

function setBasePrice() {
  const form = $("#reservation-form");
  const room = rooms.find((r) => r.Room_ID === Number(form.elements.room_id.value));
  if (room) form.elements.price_per_night.value = room.Base_Price;
}

async function loadLists() {
  const options = await api("options");
  rooms = options.rooms;
  $$("[data-options]").forEach((s) => fillSelect(s, options[s.dataset.options].map(optionText[s.dataset.options])));
  await Promise.all([...$$("[data-list]")].map(async (box) => drawTable(box, await api("lists/" + box.dataset.list), false, "-")));
}

async function loadEntry() {
  await loadLists();
  $$("form").forEach((form) => { if (!form.dataset.ready) { setDefaults(form); form.dataset.ready = "yes"; } });
}

function openTab(id) {
  $$(".tab").forEach((t) => { t.hidden = t.id !== id; });
  $$("#tabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === id));
}
$$("#tabs button").forEach((b) => { b.onclick = () => openTab(b.dataset.tab); });
openTab("tab-guest");

$("#reservation-form").elements.room_id.onchange = setBasePrice;
$("#reservation-form").elements.online.onchange = (e) => {
  $("#reservation-form").elements.employee_id.disabled = e.target.checked;
};

// One function saves every form: it sends the inputs to the address in data-api
$$("form").forEach((form) => {
  form.onsubmit = (event) => {
    event.preventDefault();
    attempt(async () => {
      const result = await api(form.dataset.api, Object.fromEntries(new FormData(form)));
      showMessage(result.message);
      form.reset();
      await loadLists();
      setDefaults(form);
    }, form.querySelector("button"));
  };
});

// ================================================================ 3) Ready Queries
let queries = [];
let queryRows = [];

async function loadQueries() {
  if (queries.length) return;
  queries = await api("queries");
  fillSelect($("#query-select"), queries.map((q, i) => [i, `${i + 1}. ${q.title} [${q.category}]`]));
  showQuery();
}

const currentQuery = () => queries[$("#query-select").value];

function showQuery() {
  const q = currentQuery();
  $("#query-description").textContent = q.description;
  $("#query-sql").textContent = q.sql;
  $("#query-note").textContent = "Note: " + q.note;
  $("#query-note").hidden = true;
  $("#query-csv").hidden = true;
  $("#query-result").replaceChildren();
}
$("#query-select").onchange = showQuery;

$("#query-run").onclick = (e) => attempt(async () => {
  const q = currentQuery();
  const rows = await api("run", { sql: q.sql });
  if (q !== currentQuery()) return;        // another query was chosen meanwhile
  queryRows = rows;
  drawTable($("#query-result"), rows, true);
  $("#query-note").hidden = false;
  $("#query-csv").hidden = rows.length === 0;
}, e.target);
$("#query-csv").onclick = () => downloadCsv(queryRows, currentQuery().id + ".csv");

// ================================================================ 4) Free Query
const examples = {
  "All guests": "SELECT * FROM Guest;",
  "All rooms": "SELECT * FROM Room;",
  "Latest reservations": "SELECT * FROM Reservation ORDER BY Reservation_ID DESC;",
  "Rooms of one reservation": "SELECT rm.Room_Number, rr.Price_Per_Night\nFROM Reservation_Room rr JOIN Room rm ON rm.Room_ID = rr.Room_ID\nWHERE rr.Reservation_ID = 2;",
};

async function loadFree() {
  if ($("#free-sql").value) return;
  fillSelect($("#free-example"), Object.keys(examples).map((k) => [k, k]));
  $("#free-sql").value = examples["All guests"];
}
$("#free-example").onchange = (e) => { $("#free-sql").value = examples[e.target.value]; };

$("#free-run").onclick = (e) => attempt(async () => {
  $("#free-result").replaceChildren();
  drawTable($("#free-result"), await api("run", { sql: $("#free-sql").value }), true);
}, e.target);

// ================================================================ 5) Reports
let reportRows = [];

async function loadReports() {
  if ($("#report-select").options.length) return;
  fillSelect($("#report-select"), (await api("reports")).map((name, i) => [i, name]));
}
function clearReport() {
  $("#report-result").replaceChildren();
  $("#report-csv").hidden = $("#report-excel").hidden = true;
}
$("#report-select").onchange = clearReport;

$("#report-run").onclick = (e) => attempt(async () => {
  const number = $("#report-select").value;
  const rows = await api("reports/" + number);
  if (number !== $("#report-select").value) return;
  reportRows = rows;
  drawTable($("#report-result"), rows, true);
  $("#report-csv").hidden = $("#report-excel").hidden = rows.length === 0;
}, e.target);
$("#report-csv").onclick = () => downloadCsv(reportRows, "report.csv");
$("#report-excel").onclick = () => { saveFile(`/api/reports/${$("#report-select").value}/excel`, "report.xlsx"); };

// ================================================================ 6) Data Dictionary
async function loadDictionary() {
  const counts = await api("tables");
  drawTable($("#table-counts"), counts);
  fillSelect($("#table-select"), counts.map((t) => [t.Table, t.Table]));
  await showTable();
}
async function showTable() {
  drawTable($("#table-columns"), await api("tables/" + $("#table-select").value));
}
$("#table-select").onchange = () => attempt(showTable);

// ================================================================ 7) Invoice
async function loadInvoice() {
  const options = await api("options");
  fillSelect($("#invoice-select"), options.payable_reservations.map(optionText.payable_reservations));
  await showInvoice();
}

async function showInvoice() {
  const id = $("#invoice-select").value;
  $("#invoice-paper").hidden = $("#invoice-print").disabled = true;
  if (!id) return;                         // there are no reservations yet
  const data = await api("invoice/" + id);
  if (id !== $("#invoice-select").value) return;   // another reservation was chosen meanwhile
  const h = data.header;
  const lines = [
    ["Reservation", "#" + h.Reservation_ID], ["Status", h.Reservation_Status],
    ["Guest", h.Guest], ["Phone", h.Phone || "-"], ["Email", h.Email || "-"],
    ["Stay", `${h.Check_In_Date} to ${h.Check_Out_Date} (${h.Nights} nights)`],
  ];
  $("#invoice-header").replaceChildren(...lines.map(([label, value]) => {
    const line = element("p");
    line.append(element("span", label), element("b", value));
    return line;
  }));
  drawTable($("#invoice-rooms"), data.rooms, false, "-");
  drawTable($("#invoice-services"), data.services, false, "-");
  drawTable($("#invoice-payments"), data.payments, false, "-");
  $("#invoice-totals").replaceChildren(...Object.entries(data.totals).map(([label, value]) => {
    const line = element("p");
    line.append(element("span", label), element("b", money(value)));
    return line;
  }));
  $("#invoice-paper").hidden = $("#invoice-print").disabled = false;
}
$("#invoice-select").onchange = () => attempt(showInvoice);
$("#invoice-print").onclick = () => window.print();

// ================================================================ Start
openPage("home");
