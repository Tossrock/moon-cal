import "./style.css";
import { upcomingMoons, moonsBetween } from "./moon.js";
import { downloadICS, googleCalendarUrl } from "./calendar.js";

const LABEL = { new: "New Moon", full: "Full Moon" };
const EMOJI = { new: "\u{1F311}", full: "\u{1F315}" }; // 🌑 🌕

const dateFmt = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  year: "numeric",
  month: "long",
  day: "numeric",
});
const timeFmt = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});

// --- state -----------------------------------------------------------------

const today = new Date();
const in90 = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 90);

const state = {
  mode: "default", // "default" | "range"
  count: 6, // events shown in default mode (grows via "show more")
  rangeStart: isoDate(today),
  rangeEnd: isoDate(in90),
  allDay: false,
};

function isoDate(date) {
  // YYYY-MM-DD for <input type="date">, in local time.
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseLocal(value) {
  // Parse a YYYY-MM-DD input as local midnight.
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function currentEvents() {
  if (state.mode === "range") {
    const start = parseLocal(state.rangeStart);
    // Include the whole end day.
    const endDay = parseLocal(state.rangeEnd);
    const end = new Date(endDay.getFullYear(), endDay.getMonth(), endDay.getDate(), 23, 59, 59);
    return moonsBetween(start, end);
  }
  return upcomingMoons(new Date(), state.count);
}

function slug(event) {
  return `${LABEL[event.type].toLowerCase().replace(" ", "-")}-${event.date
    .toISOString()
    .slice(0, 10)}`;
}

// --- rendering -------------------------------------------------------------

function moonRow(event) {
  const li = document.createElement("li");
  li.className = `moon moon--${event.type}`;

  const info = document.createElement("div");
  info.className = "moon__info";
  info.innerHTML = `
    <span class="moon__icon">${EMOJI[event.type]}</span>
    <span class="moon__text">
      <span class="moon__phase">${LABEL[event.type]}</span>
      <span class="moon__date">${dateFmt.format(event.date)}</span>
      <span class="moon__time">${state.allDay ? "all day" : timeFmt.format(event.date)}</span>
    </span>
  `;

  const actions = document.createElement("div");
  actions.className = "moon__actions";

  const gcal = document.createElement("a");
  gcal.className = "moon__add moon__add--gcal";
  gcal.textContent = "Google Calendar";
  gcal.href = googleCalendarUrl(event, { allDay: state.allDay });
  gcal.target = "_blank";
  gcal.rel = "noopener";

  const btn = document.createElement("button");
  btn.className = "moon__add";
  btn.textContent = ".ics";
  btn.title = "Download .ics file";
  btn.addEventListener("click", () =>
    downloadICS([event], `${slug(event)}.ics`, { allDay: state.allDay })
  );

  actions.append(gcal, btn);
  li.append(info, actions);
  return li;
}

function renderList() {
  const events = currentEvents();

  const list = document.querySelector(".moons");
  list.replaceChildren(...events.map(moonRow));

  const empty = document.querySelector(".empty");
  empty.hidden = events.length > 0;

  // "Show more" only applies to the default (rolling) view.
  document.querySelector(".show-more").hidden = state.mode !== "default";

  const addAll = document.querySelector(".add-all");
  addAll.hidden = events.length === 0;
  addAll.onclick = () =>
    downloadICS(events, "moons.ics", { allDay: state.allDay });
}

function buildShell() {
  const app = document.querySelector("#app");
  app.innerHTML = `
    <header>
      <h1>\u{1F319} Moon Calendar</h1>
      <p>Upcoming new and full moons, in your local time zone.</p>
    </header>

    <div class="controls">
      <div class="modes">
        <button class="mode is-active" data-mode="default">Next moons</button>
        <button class="mode" data-mode="range">Date range</button>
      </div>
      <label class="allday">
        <input type="checkbox" class="allday__input" />
        All-day calendar events
      </label>
    </div>

    <div class="range" hidden>
      <label>From <input type="date" class="range__start" /></label>
      <label>To <input type="date" class="range__end" /></label>
    </div>

    <ul class="moons"></ul>
    <p class="empty" hidden>No moons in this range.</p>

    <button class="show-more">Show next cycle</button>
    <button class="add-all">Add all to calendar (.ics)</button>
  `;

  // Mode toggle
  app.querySelectorAll(".mode").forEach((b) =>
    b.addEventListener("click", () => {
      state.mode = b.dataset.mode;
      app.querySelectorAll(".mode").forEach((m) =>
        m.classList.toggle("is-active", m === b)
      );
      app.querySelector(".range").hidden = state.mode !== "range";
      renderList();
    })
  );

  // All-day toggle
  const allday = app.querySelector(".allday__input");
  allday.checked = state.allDay;
  allday.addEventListener("change", () => {
    state.allDay = allday.checked;
    renderList();
  });

  // Range inputs
  const start = app.querySelector(".range__start");
  const end = app.querySelector(".range__end");
  start.value = state.rangeStart;
  end.value = state.rangeEnd;
  start.addEventListener("change", () => {
    state.rangeStart = start.value;
    renderList();
  });
  end.addEventListener("change", () => {
    state.rangeEnd = end.value;
    renderList();
  });

  // Show more
  app.querySelector(".show-more").addEventListener("click", () => {
    state.count += 2; // one more new + full cycle
    renderList();
  });
}

buildShell();
renderList();
