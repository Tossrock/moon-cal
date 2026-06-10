// Moon phase computation using Jean Meeus, "Astronomical Algorithms" (ch. 49).
// Computes the instant of New and Full moons. Accurate to ~a minute, which is
// plenty for a calendar — and it needs no network, library, or ephemeris file.

const RAD = Math.PI / 180;

// Times come out in Terrestrial Time (TT); for display we treat them as UTC.
// The TT−UT offset is ~70s right now, irrelevant at calendar resolution.

// Convert a Julian Ephemeris Day to a JS Date (UTC).
function jdeToDate(jde) {
  const z = Math.floor(jde + 0.5);
  const f = jde + 0.5 - z;
  let a = z;
  if (z >= 2299161) {
    const alpha = Math.floor((z - 1867216.25) / 36524.25);
    a = z + 1 + alpha - Math.floor(alpha / 4);
  }
  const b = a + 1524;
  const c = Math.floor((b - 122.1) / 365.25);
  const d = Math.floor(365.25 * c);
  const e = Math.floor((b - d) / 30.6001);

  const dayFrac = b - d - Math.floor(30.6001 * e) + f;
  const day = Math.floor(dayFrac);
  const month = e < 14 ? e - 1 : e - 13;
  const year = month > 2 ? c - 4716 : c - 4715;

  const hoursFrac = (dayFrac - day) * 24;
  const hours = Math.floor(hoursFrac);
  const minutesFrac = (hoursFrac - hours) * 60;
  const minutes = Math.floor(minutesFrac);
  const seconds = Math.round((minutesFrac - minutes) * 60);

  return new Date(Date.UTC(year, month - 1, day, hours, minutes, seconds));
}

// Compute the JDE of a phase. `k` integer => New moon, k + 0.5 => Full moon.
function phaseJDE(k) {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const T4 = T3 * T;

  let jde =
    2451550.09766 +
    29.530588861 * k +
    0.00015437 * T2 -
    0.00000015 * T3 +
    0.00000000073 * T4;

  const E = 1 - 0.002516 * T - 0.0000074 * T2;

  const M = (2.5534 + 29.1053567 * k - 0.0000014 * T2 - 0.00000011 * T3) * RAD;
  const Mp =
    (201.5643 +
      385.81693528 * k +
      0.0107582 * T2 +
      0.00001238 * T3 -
      0.000000058 * T4) *
    RAD;
  const F =
    (160.7108 +
      390.67050284 * k -
      0.0016118 * T2 -
      0.00000227 * T3 +
      0.000000011 * T4) *
    RAD;
  const Omega =
    (124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3) * RAD;

  const isNew = Math.abs(k - Math.round(k)) < 0.01;

  let corr;
  if (isNew) {
    corr =
      -0.4072 * Math.sin(Mp) +
      0.17241 * E * Math.sin(M) +
      0.01608 * Math.sin(2 * Mp) +
      0.01039 * Math.sin(2 * F) +
      0.00739 * E * Math.sin(Mp - M) -
      0.00514 * E * Math.sin(Mp + M) +
      0.00208 * E * E * Math.sin(2 * M) -
      0.00111 * Math.sin(Mp - 2 * F) -
      0.00057 * Math.sin(Mp + 2 * F) +
      0.00056 * E * Math.sin(2 * Mp + M) -
      0.00042 * Math.sin(3 * Mp) +
      0.00042 * E * Math.sin(M + 2 * F) +
      0.00038 * E * Math.sin(M - 2 * F) -
      0.00024 * E * Math.sin(2 * Mp - M) -
      0.00017 * Math.sin(Omega) -
      0.00007 * Math.sin(Mp + 2 * M) +
      0.00004 * Math.sin(2 * Mp - 2 * F) +
      0.00004 * Math.sin(3 * M) +
      0.00003 * Math.sin(Mp + M - 2 * F) +
      0.00003 * Math.sin(2 * Mp + 2 * F) -
      0.00003 * Math.sin(Mp + M + 2 * F) +
      0.00003 * Math.sin(Mp - M + 2 * F) -
      0.00002 * Math.sin(Mp - M - 2 * F) -
      0.00002 * Math.sin(3 * Mp + M) +
      0.00002 * Math.sin(4 * Mp);
  } else {
    // Full moon uses the same correction series as New moon.
    corr =
      -0.40614 * Math.sin(Mp) +
      0.17302 * E * Math.sin(M) +
      0.01614 * Math.sin(2 * Mp) +
      0.01043 * Math.sin(2 * F) +
      0.00734 * E * Math.sin(Mp - M) -
      0.00515 * E * Math.sin(Mp + M) +
      0.00209 * E * E * Math.sin(2 * M) -
      0.00111 * Math.sin(Mp - 2 * F) -
      0.00057 * Math.sin(Mp + 2 * F) +
      0.00056 * E * Math.sin(2 * Mp + M) -
      0.00042 * Math.sin(3 * Mp) +
      0.00042 * E * Math.sin(M + 2 * F) +
      0.00038 * E * Math.sin(M - 2 * F) -
      0.00024 * E * Math.sin(2 * Mp - M) -
      0.00017 * Math.sin(Omega) -
      0.00007 * Math.sin(Mp + 2 * M) +
      0.00004 * Math.sin(2 * Mp - 2 * F) +
      0.00004 * Math.sin(3 * M) +
      0.00003 * Math.sin(Mp + M - 2 * F) +
      0.00003 * Math.sin(2 * Mp + 2 * F) -
      0.00003 * Math.sin(Mp + M + 2 * F) +
      0.00003 * Math.sin(Mp - M + 2 * F) -
      0.00002 * Math.sin(Mp - M - 2 * F) -
      0.00002 * Math.sin(3 * Mp + M) +
      0.00002 * Math.sin(4 * Mp);
  }

  // Planetary arguments (A1..A14) — small additional corrections.
  const A1 = (299.77 + 0.107408 * k - 0.009173 * T2) * RAD;
  const A2 = (251.88 + 0.016321 * k) * RAD;
  const A3 = (251.83 + 26.651886 * k) * RAD;
  const A4 = (349.42 + 36.412478 * k) * RAD;
  const A5 = (84.66 + 18.206239 * k) * RAD;
  const A6 = (141.74 + 53.303771 * k) * RAD;
  const A7 = (207.14 + 2.453732 * k) * RAD;
  const A8 = (154.84 + 7.30686 * k) * RAD;
  const A9 = (34.52 + 27.261239 * k) * RAD;
  const A10 = (207.19 + 0.121824 * k) * RAD;
  const A11 = (291.34 + 1.844379 * k) * RAD;
  const A12 = (161.72 + 24.198154 * k) * RAD;
  const A13 = (239.56 + 25.513099 * k) * RAD;
  const A14 = (331.55 + 3.592518 * k) * RAD;

  const planetary =
    0.000325 * Math.sin(A1) +
    0.000165 * Math.sin(A2) +
    0.000164 * Math.sin(A3) +
    0.000126 * Math.sin(A4) +
    0.00011 * Math.sin(A5) +
    0.000062 * Math.sin(A6) +
    0.00006 * Math.sin(A7) +
    0.000056 * Math.sin(A8) +
    0.000047 * Math.sin(A9) +
    0.000042 * Math.sin(A10) +
    0.00004 * Math.sin(A11) +
    0.000037 * Math.sin(A12) +
    0.000035 * Math.sin(A13) +
    0.000023 * Math.sin(A14);

  return jde + corr + planetary;
}

// Approximate k for a date (Meeus eq. 49.2).
function approxK(date) {
  const yearFrac =
    date.getUTCFullYear() +
    (date.getUTCMonth() + 1) / 12 +
    date.getUTCDate() / 365.25;
  return (yearFrac - 2000) * 12.3685;
}

// Yield {type, date} events for integer lunation indices k0..k1 (inclusive),
// sorted by time.
function moonsForRange(k0, k1) {
  const events = [];
  for (let k = k0; k <= k1; k++) {
    for (const phase of [0, 0.5]) {
      const date = jdeToDate(phaseJDE(k + phase));
      events.push({ type: phase === 0 ? "new" : "full", date });
    }
  }
  return events.sort((a, b) => a.date - b.date);
}

// Return upcoming moon events from `fromDate`, sorted by time.
// `count` is the total number of events to return.
export function upcomingMoons(fromDate = new Date(), count = 6) {
  // Back up a couple lunations so we never miss an event about to happen,
  // and generate generously to cover whatever count is asked for.
  const k0 = Math.floor(approxK(fromDate)) - 2;
  const k1 = k0 + Math.ceil(count / 2) + 4;
  return moonsForRange(k0, k1)
    .filter((e) => e.date >= fromDate)
    .slice(0, count);
}

// Return all moon events between `start` and `end` (inclusive), sorted by time.
export function moonsBetween(start, end) {
  if (end < start) [start, end] = [end, start];
  const k0 = Math.floor(approxK(start)) - 2;
  const k1 = Math.ceil(approxK(end)) + 2;
  return moonsForRange(k0, k1).filter((e) => e.date >= start && e.date <= end);
}
