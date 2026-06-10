// Build and download .ics calendar files for moon events.

const LABEL = { new: "New Moon", full: "Full Moon" };
const EMOJI = { new: "\u{1F311}", full: "\u{1F315}" }; // 🌑 🌕

// Format a Date as an iCalendar UTC timestamp: 20260610T143000Z
function toICSDate(date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

// Format the *local* calendar date as YYYYMMDD — used for all-day events,
// so they land on the date shown in the list regardless of UTC offset.
function toDateStamp(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

// The exclusive end date for an all-day event: the following local day.
function nextDateStamp(date) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  return toDateStamp(next);
}

function fold(line) {
  // iCalendar lines should be <=75 octets; fold long ones with leading space.
  if (line.length <= 73) return line;
  const chunks = [];
  let rest = line;
  while (rest.length > 73) {
    chunks.push(rest.slice(0, 73));
    rest = " " + rest.slice(73);
  }
  chunks.push(rest);
  return chunks.join("\r\n");
}

function vevent(event, allDay) {
  const uid = `${toICSDate(event.date)}-${event.type}@moon-cal`;
  const title = `${EMOJI[event.type]} ${LABEL[event.type]}`;
  const when = allDay
    ? [
        `DTSTART;VALUE=DATE:${toDateStamp(event.date)}`,
        `DTEND;VALUE=DATE:${nextDateStamp(event.date)}`,
      ]
    : [
        `DTSTART:${toICSDate(event.date)}`,
        // Phase is an instant; give it a 1-hour block so it shows nicely.
        `DTEND:${toICSDate(new Date(event.date.getTime() + 60 * 60 * 1000))}`,
      ];
  return [
    "BEGIN:VEVENT",
    fold(`UID:${uid}`),
    `DTSTAMP:${toICSDate(new Date())}`,
    ...when,
    fold(`SUMMARY:${title}`),
    "END:VEVENT",
  ].join("\r\n");
}

// Build an "Add to Google Calendar" link for a single event.
export function googleCalendarUrl(event, { allDay = false } = {}) {
  const title = `${EMOJI[event.type]} ${LABEL[event.type]}`;
  const dates = allDay
    ? `${toDateStamp(event.date)}/${nextDateStamp(event.date)}`
    : `${toICSDate(event.date)}/${toICSDate(
        new Date(event.date.getTime() + 60 * 60 * 1000)
      )}`;
  const params = new URLSearchParams({ action: "TEMPLATE", text: title, dates });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildICS(events, { allDay = false } = {}) {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//moon-cal//EN",
    "CALSCALE:GREGORIAN",
    ...events.map((e) => vevent(e, allDay)),
    "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadICS(events, filename, { allDay = false } = {}) {
  const blob = new Blob([buildICS(events, { allDay })], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
