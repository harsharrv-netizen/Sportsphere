// =========================================================
// SportSphere JavaScript
// Handles navigation, event filtering, ticket booking,
// My Bookings, Admin Dashboard, localStorage, and Backend API
// =========================================================

// Use current origin when served by Flask/production, or localhost when opened via file://
const BACKEND_URL =
  window.location.protocol === "file:" ? "http://127.0.0.1:5000" : window.location.origin;

const SPORT_EMOJIS = {
  cricket: "\u{1F3CF}",
  football: "\u26BD",
  kabaddi: "\u{1F93C}",
  badminton: "\u{1F3F8}",
  basketball: "\u{1F3C0}",
};

// 1. Grab elements from the HTML page
const menuToggle = document.getElementById("menu-toggle");
const navLinks = document.getElementById("nav-links");

const filterButtons = document.querySelectorAll(".filter-btn");
const eventsGridEl = document.getElementById("events-grid");

const bookingModal = document.getElementById("booking-modal");
const modalBackdrop = document.getElementById("modal-backdrop");
const closeModalBtn = document.getElementById("close-modal");
const doneBtn = document.getElementById("done-btn");

const bookingFormView = document.getElementById("booking-form-view");
const bookingSuccessView = document.getElementById("booking-success-view");
const bookingForm = document.getElementById("booking-form");

const modalSportBadge = document.getElementById("modal-sport-badge");
const modalTitle = document.getElementById("modal-title");
const modalEventDetails = document.getElementById("modal-event-details");

const bookingEventNameInput = document.getElementById("booking-event-name");
const customerNameInput = document.getElementById("customer-name");
const customerEmailInput = document.getElementById("customer-email");
const seatTierSelect = document.getElementById("seat-tier");
const ticketQtyInput = document.getElementById("ticket-qty");
const totalPriceEl = document.getElementById("total-price");

const ticketSummaryEl = document.getElementById("ticket-summary");
const bookingsListEl = document.getElementById("bookings-list");
const bookingCountEl = document.getElementById("booking-count");

// Admin Dashboard elements
const adminFormTitle = document.getElementById("admin-form-title");
const adminEventForm = document.getElementById("admin-event-form");
const adminEditIdInput = document.getElementById("admin-edit-id");
const adminEventNameInput = document.getElementById("admin-event-name");
const adminEventSportSelect = document.getElementById("admin-event-sport");
const adminEventPriceInput = document.getElementById("admin-event-price");
const adminEventDateInput = document.getElementById("admin-event-date");
const adminEventTimingInput = document.getElementById("admin-event-timing");
const adminEventVenueInput = document.getElementById("admin-event-venue");
const adminEventDescInput = document.getElementById("admin-event-desc");
const adminSubmitBtn = document.getElementById("admin-submit-btn");
const adminCancelBtn = document.getElementById("admin-cancel-btn");
const adminResetBtn = document.getElementById("admin-reset-btn");
const adminEventsListEl = document.getElementById("admin-events-list");
const adminEventCountEl = document.getElementById("admin-event-count");

// 2. Application State
const DEFAULT_EVENTS = extractDefaultEventsFromDOM();
let events = loadSavedData("sportsphere_events", DEFAULT_EVENTS);
let bookings = loadSavedData("sportsphere_bookings", []);
let activeFilter = "all";
let selectedEvent = null;

// Initial render from localStorage/DOM, then sync with Flask SQLite backend if running
renderEvents();
renderAdminEvents();
renderBookings();
syncFromBackend();

function extractDefaultEventsFromDOM() {
  const cards = Array.from(eventsGridEl.querySelectorAll(".event-card"));
  return cards.map((card, index) => {
    const btn = card.querySelector(".book-btn");
    const descEl = card.querySelector(".event-description");
    const rawDate = btn.dataset.date || "";
    const parts = rawDate.split(" • ");
    return {
      id: index + 1,
      name: btn.dataset.event,
      sport: btn.dataset.sport,
      date: parts[0] || rawDate,
      timing: parts[1] || "7:00 PM IST",
      venue: btn.dataset.venue,
      price: Number(btn.dataset.price),
      description: descEl ? descEl.textContent.trim() : "",
    };
  });
}

// 3. Mobile Navigation Menu Toggle
menuToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

// 4. Filter Event Cards by Sport
filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    filterButtons.forEach((btn) => btn.classList.remove("active"));
    button.classList.add("active");
    activeFilter = button.dataset.filter;
    applyEventFilter();
  });
});

function applyEventFilter() {
  eventsGridEl.querySelectorAll(".event-card").forEach((card) => {
    const matches = activeFilter === "all" || card.dataset.sport === activeFilter;
    card.classList.toggle("hidden-card", !matches);
  });
}

// 5. Render Event Cards & Handle "Book Ticket" Clicks
function renderEvents() {
  eventsGridEl.replaceChildren();

  events.forEach((ev) => {
    const sportLower = ev.sport.toLowerCase();
    const article = document.createElement("article");
    article.className = "event-card";
    article.dataset.sport = sportLower;

    // Banner
    const banner = document.createElement("div");
    banner.className = `card-banner banner-${sportLower}`;

    const badge = document.createElement("span");
    badge.className = "sport-badge";
    badge.textContent = ev.sport;

    const emoji = document.createElement("div");
    emoji.className = "sport-emoji";
    emoji.setAttribute("aria-hidden", "true");
    emoji.textContent = SPORT_EMOJIS[sportLower] || "\u{1F3C6}";

    banner.append(badge, emoji);

    // Body
    const body = document.createElement("div");
    body.className = "card-body";

    const title = document.createElement("h3");
    title.textContent = ev.name;

    const meta = document.createElement("p");
    meta.className = "event-meta";

    const dateSpan = document.createElement("span");
    dateSpan.textContent = `\u{1F4C5} ${ev.date}`;

    const timingSpan = document.createElement("span");
    timingSpan.textContent = `\u23F0 ${ev.timing}`;

    const venueSpan = document.createElement("span");
    venueSpan.textContent = `\u{1F4CD} ${ev.venue}`;

    meta.append(dateSpan, timingSpan, venueSpan);

    const desc = document.createElement("p");
    desc.className = "event-description";
    desc.textContent = ev.description;

    // Footer with price and Book Ticket button
    const footer = document.createElement("div");
    footer.className = "card-footer";

    const priceBox = document.createElement("div");
    priceBox.className = "price-box";

    const priceLabel = document.createElement("span");
    priceLabel.className = "price-label";
    priceLabel.textContent = "Starting from";

    const priceValue = document.createElement("strong");
    priceValue.className = "price-value";
    priceValue.textContent = `\u20B9${Number(ev.price).toLocaleString("en-IN")}`;

    priceBox.append(priceLabel, priceValue);

    const bookBtn = document.createElement("button");
    bookBtn.type = "button";
    bookBtn.className = "btn btn-primary book-btn";
    bookBtn.textContent = "Book Ticket";
    bookBtn.dataset.event = ev.name;
    bookBtn.dataset.sport = ev.sport;
    bookBtn.dataset.date = `${ev.date} • ${ev.timing}`;
    bookBtn.dataset.venue = ev.venue;
    bookBtn.dataset.price = String(ev.price);

    footer.append(priceBox, bookBtn);
    body.append(title, meta, desc, footer);
    article.append(banner, body);
    eventsGridEl.appendChild(article);
  });

  applyEventFilter();
}

// Event delegation for dynamically rendered "Book Ticket" buttons
eventsGridEl.addEventListener("click", (event) => {
  const button = event.target.closest(".book-btn");
  if (!button) return;

  selectedEvent = {
    title: button.dataset.event,
    sport: button.dataset.sport,
    date: button.dataset.date,
    venue: button.dataset.venue,
    basePrice: Number(button.dataset.price),
  };

  openBookingModal(selectedEvent);
});

// 6. Booking Modal Controls & Live Price Calculation
function openBookingModal(eventInfo) {
  bookingForm.reset();
  ticketQtyInput.value = 1;
  bookingFormView.hidden = false;
  bookingSuccessView.hidden = true;

  modalSportBadge.textContent = eventInfo.sport;
  modalTitle.textContent = eventInfo.title;
  modalEventDetails.textContent = `${eventInfo.date} | ${eventInfo.venue}`;
  bookingEventNameInput.value = `${eventInfo.title} (${eventInfo.sport})`;

  updateTotalPrice();
  bookingModal.hidden = false;
  customerNameInput.focus();
}

function closeBookingModal() {
  bookingModal.hidden = true;
}

closeModalBtn.addEventListener("click", closeBookingModal);
modalBackdrop.addEventListener("click", closeBookingModal);
doneBtn.addEventListener("click", closeBookingModal);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !bookingModal.hidden) {
    closeBookingModal();
  }
});

seatTierSelect.addEventListener("change", updateTotalPrice);
ticketQtyInput.addEventListener("input", updateTotalPrice);

function updateTotalPrice() {
  if (!selectedEvent) return;

  const tierExtra = Number(seatTierSelect.value) || 0;
  const quantity = Math.min(6, Math.max(1, Number(ticketQtyInput.value) || 1));
  const total = (selectedEvent.basePrice + tierExtra) * quantity;

  totalPriceEl.textContent = `\u20B9${total.toLocaleString("en-IN")}`;
}

// 7. Handle Demo Booking Submission
bookingForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!selectedEvent) return;

  const customerName = customerNameInput.value.trim();
  const customerEmail = customerEmailInput.value.trim();
  const quantity = Math.min(6, Math.max(1, Number(ticketQtyInput.value) || 1));
  const tierExtra = Number(seatTierSelect.value) || 0;
  const tierLabel = seatTierSelect.options[seatTierSelect.selectedIndex].text.split(" (")[0];
  const totalAmount = (selectedEvent.basePrice + tierExtra) * quantity;

  if (!customerName || !customerEmail) return;

  const newBooking = {
    id: `SS-${Math.floor(10000 + Math.random() * 90000)}`,
    eventTitle: selectedEvent.title,
    sport: selectedEvent.sport,
    date: selectedEvent.date,
    venue: selectedEvent.venue,
    name: customerName,
    email: customerEmail,
    tier: tierLabel,
    quantity,
    totalAmount,
  };

  bookings.unshift(newBooking);
  saveData("sportsphere_bookings", bookings);
  renderBookings();
  showSuccessSummary(newBooking);
  await sendRequest("/bookings", "POST", newBooking);
});

function showSuccessSummary(booking) {
  ticketSummaryEl.replaceChildren(
    createDetailLine("Booking ID", booking.id),
    createDetailLine("Event", `${booking.eventTitle} (${booking.sport})`),
    createDetailLine("Date & Venue", `${booking.date} | ${booking.venue}`),
    createDetailLine("Booked For", `${booking.name} (${booking.email})`),
    createDetailLine("Tickets", `${booking.quantity} x ${booking.tier}`),
    createDetailLine("Total (Demo)", `\u20B9${booking.totalAmount.toLocaleString("en-IN")}`)
  );

  bookingFormView.hidden = true;
  bookingSuccessView.hidden = false;
}

function createDetailLine(label, value) {
  const row = document.createElement("p");
  const strong = document.createElement("strong");
  strong.textContent = `${label}: `;
  row.appendChild(strong);
  row.appendChild(document.createTextNode(value));
  return row;
}

// 8. Display & Cancel Bookings in "My Demo Bookings"
function renderBookings() {
  bookingCountEl.textContent = String(bookings.length);
  bookingsListEl.replaceChildren();

  if (bookings.length === 0) {
    const emptyBox = document.createElement("div");
    emptyBox.className = "empty-bookings";
    emptyBox.textContent =
      'No tickets booked yet. Click "Book Ticket" on any event above to try the demo booking!';
    bookingsListEl.appendChild(emptyBox);
    return;
  }

  bookings.forEach((booking) => {
    const item = document.createElement("div");
    item.className = "booking-item";

    const left = document.createElement("div");
    const title = document.createElement("h4");
    title.textContent = `${booking.eventTitle} (${booking.sport})`;

    const meta = document.createElement("p");
    meta.textContent = `${booking.date} • ${booking.venue}`;

    const holder = document.createElement("p");
    holder.textContent = `Pass Holder: ${booking.name} • ${booking.quantity} x ${booking.tier}`;

    left.append(title, meta, holder);

    const right = document.createElement("div");
    right.className = "booking-right";

    const idBadge = document.createElement("div");
    idBadge.className = "booking-id";
    idBadge.textContent = booking.id;

    const price = document.createElement("p");
    const priceStrong = document.createElement("strong");
    priceStrong.textContent = `\u20B9${Number(booking.totalAmount).toLocaleString("en-IN")}`;
    price.appendChild(priceStrong);

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "cancel-btn";
    cancelBtn.textContent = "Cancel";
    cancelBtn.addEventListener("click", () => cancelBooking(booking.id));

    right.append(idBadge, price, cancelBtn);
    item.append(left, right);
    bookingsListEl.appendChild(item);
  });
}

async function cancelBooking(bookingId) {
  bookings = bookings.filter((item) => item.id !== bookingId);
  saveData("sportsphere_bookings", bookings);
  renderBookings();
  await sendRequest(`/bookings/${encodeURIComponent(bookingId)}`, "DELETE");
}

// 9. Admin Dashboard: Add, Edit, Delete, and Reset Events
function renderAdminEvents() {
  adminEventCountEl.textContent = String(events.length);
  adminEventsListEl.replaceChildren();

  if (events.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-bookings";
    empty.textContent = "No events available. Add a new event on the left or click Reset Defaults.";
    adminEventsListEl.appendChild(empty);
    return;
  }

  events.forEach((ev) => {
    const row = document.createElement("div");
    row.className = "admin-event-row";

    const info = document.createElement("div");
    info.className = "admin-event-info";

    const sportTag = document.createElement("span");
    sportTag.className = "admin-sport-tag";
    sportTag.textContent = `${ev.sport} • \u20B9${Number(ev.price).toLocaleString("en-IN")}`;

    const name = document.createElement("h4");
    name.textContent = ev.name;

    const details = document.createElement("p");
    details.textContent = `${ev.date} • ${ev.timing} • ${ev.venue}`;

    info.append(sportTag, name, details);

    const actions = document.createElement("div");
    actions.className = "admin-row-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "edit-btn";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => startEditEvent(ev));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "cancel-btn";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => deleteEvent(ev.id));

    actions.append(editBtn, deleteBtn);
    row.append(info, actions);
    adminEventsListEl.appendChild(row);
  });
}

function startEditEvent(ev) {
  adminEditIdInput.value = String(ev.id);
  adminEventNameInput.value = ev.name;
  adminEventSportSelect.value = ev.sport;
  adminEventPriceInput.value = String(ev.price);
  adminEventDateInput.value = ev.date;
  adminEventTimingInput.value = ev.timing;
  adminEventVenueInput.value = ev.venue;
  adminEventDescInput.value = ev.description;

  adminFormTitle.textContent = "Edit Sports Event";
  adminSubmitBtn.textContent = "Update Event";
  adminCancelBtn.hidden = false;
  adminEventNameInput.focus();
}

function resetAdminForm() {
  adminEventForm.reset();
  adminEditIdInput.value = "";
  adminFormTitle.textContent = "Add New Sports Event";
  adminSubmitBtn.textContent = "Add Event";
  adminCancelBtn.hidden = true;
}

adminCancelBtn.addEventListener("click", resetAdminForm);

adminEventForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const payload = {
    name: adminEventNameInput.value.trim(),
    sport: adminEventSportSelect.value,
    price: Number(adminEventPriceInput.value),
    date: adminEventDateInput.value.trim(),
    timing: adminEventTimingInput.value.trim(),
    venue: adminEventVenueInput.value.trim(),
    description: adminEventDescInput.value.trim(),
  };

  if (!payload.name || !payload.date || !payload.timing || !payload.venue || !payload.description) {
    return;
  }

  const editId = adminEditIdInput.value ? Number(adminEditIdInput.value) : null;

  if (editId !== null) {
    events = events.map((item) => (item.id === editId ? { ...payload, id: editId } : item));
    saveData("sportsphere_events", events);
    renderEvents();
    renderAdminEvents();
    resetAdminForm();
    await sendRequest(`/events/${editId}`, "PUT", payload);
    return;
  }

  // Generate local ID first so offline mode works instantly
  const nextId = events.reduce((maxId, item) => Math.max(maxId, Number(item.id) || 0), 0) + 1;
  const createdEvent = { id: nextId, ...payload };
  events.push(createdEvent);
  saveData("sportsphere_events", events);
  renderEvents();
  renderAdminEvents();
  resetAdminForm();

  // If backend is running, replace temporary ID with SQLite ID
  const savedFromServer = await sendRequest("/events", "POST", payload);
  if (savedFromServer && savedFromServer.id) {
    events = events.map((item) => (item === createdEvent ? savedFromServer : item));
    saveData("sportsphere_events", events);
    renderEvents();
    renderAdminEvents();
  }
});

async function deleteEvent(eventId) {
  events = events.filter((item) => item.id !== eventId);
  saveData("sportsphere_events", events);
  if (adminEditIdInput.value && Number(adminEditIdInput.value) === eventId) {
    resetAdminForm();
  }
  renderEvents();
  renderAdminEvents();
  await sendRequest(`/events/${eventId}`, "DELETE");
}

adminResetBtn.addEventListener("click", async () => {
  events = DEFAULT_EVENTS.map((item) => ({ ...item }));
  saveData("sportsphere_events", events);
  resetAdminForm();
  renderEvents();
  renderAdminEvents();

  const serverEvents = await sendRequest("/events/reset", "POST");
  if (Array.isArray(serverEvents)) {
    events = serverEvents;
    saveData("sportsphere_events", events);
    renderEvents();
    renderAdminEvents();
  }
});

// 10. Backend Sync & localStorage Helpers
async function syncFromBackend() {
  try {
    const [eventsRes, bookingsRes] = await Promise.all([
      fetch(`${BACKEND_URL}/events`),
      fetch(`${BACKEND_URL}/bookings`),
    ]);

    if (eventsRes.ok) {
      const serverEvents = await eventsRes.json();
      if (Array.isArray(serverEvents) && serverEvents.length > 0) {
        events = serverEvents;
        saveData("sportsphere_events", events);
        renderEvents();
        renderAdminEvents();
      }
    }

    if (bookingsRes.ok) {
      const serverBookings = await bookingsRes.json();
      if (Array.isArray(serverBookings)) {
        bookings = serverBookings;
        saveData("sportsphere_bookings", bookings);
        renderBookings();
      }
    }
  } catch (error) {
    // Offline/file:// mode without Flask running still uses localStorage cleanly
  }
}

async function sendRequest(path, method, body) {
  try {
    const options = {
      method,
      headers: { "Content-Type": "application/json" },
    };
    if (body !== undefined) {
      options.body = JSON.stringify(body);
    }
    const response = await fetch(`${BACKEND_URL}${path}`, options);
    if (response.ok) {
      return await response.json();
    }
  } catch (error) {
    // Ignore network errors when running frontend-only offline
  }
  return null;
}

function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // Ignore storage errors in restricted browser modes
  }
}

function loadSavedData(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback.map((item) => ({ ...item }));
  } catch (error) {
    return fallback.map((item) => ({ ...item }));
  }
}
