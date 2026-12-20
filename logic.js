/* QuietSeat pure logic — shared by the browser app and the Node tests. */
(function (global) {
  "use strict";

  function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }

  function freeSeats(space) {
    return Math.max(0, space.capacity - space.occupied);
  }

  function occupancyRate(space) {
    if (!space.capacity) return 1;
    return clamp(space.occupied / space.capacity, 0, 1);
  }

  /* How much to trust a crowd report: full trust for 30 min, then linear
     decay to a floor of 0.25 after 4 hours. */
  function reportConfidence(updatedAt, now) {
    var ageMin = Math.max(0, (now - updatedAt) / 60000);
    if (ageMin <= 30) return 1;
    return clamp(1 - ((ageMin - 30) / 210) * 0.75, 0.25, 1);
  }

  /* 0–100 recommendation score. Weights: seat availability 45,
     quietness 25, walking distance 20, report freshness 10. */
  function scoreSpace(space, now) {
    var availability = (1 - occupancyRate(space)) * 45;
    var quiet = ((5 - clamp(space.noise, 1, 5)) / 4) * 25;
    var walk = clamp(1 - space.walkMin / 25, 0, 1) * 20;
    var fresh = reportConfidence(space.updatedAt, now) * 10;
    return Math.round(availability + quiet + walk + fresh);
  }

  function isOpen(space, hour) {
    return hour >= space.opens && hour < space.closes;
  }

  function filterSpaces(spaces, opts, now) {
    var hour = new Date(now).getHours();
    return spaces.filter(function (s) {
      if (opts.openNow && !isOpen(s, hour)) return false;
      if (opts.quietOnly && s.noise > 2) return false;
      if (opts.outlets && !s.outlets) return false;
      if (opts.group && !s.group) return false;
      if (opts.hasSeats && freeSeats(s) === 0) return false;
      if (opts.query) {
        var q = opts.query.toLowerCase();
        var hay = (s.name + " " + s.building + " " + s.tags.join(" ")).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function sortSpaces(spaces, mode, now) {
    var arr = spaces.slice();
    if (mode === "emptiest") arr.sort(function (a, b) { return occupancyRate(a) - occupancyRate(b); });
    else if (mode === "quietest") arr.sort(function (a, b) { return a.noise - b.noise || scoreSpace(b, now) - scoreSpace(a, now); });
    else if (mode === "nearest") arr.sort(function (a, b) { return a.walkMin - b.walkMin; });
    else arr.sort(function (a, b) { return scoreSpace(b, now) - scoreSpace(a, now); });
    return arr;
  }

  /* Blend a new crowd report into the stored estimate instead of
     overwriting it, so one wrong report cannot flip a room. */
  function applyReport(space, report, now) {
    var w = 0.65;
    return Object.assign({}, space, {
      occupied: Math.round(clamp(space.occupied * (1 - w) + report.occupied * w, 0, space.capacity)),
      noise: Math.round(clamp(space.noise * (1 - w) + report.noise * w, 1, 5)),
      reports: (space.reports || 0) + 1,
      updatedAt: now
    });
  }

  /* Typical occupancy curve for a space: a smooth hump around its peak
     hour. peakRate is the usual fullness at the peak (0–1); mornings and
     late evenings fall off with a Gaussian shoulder (sigma 3.5 h), never
     below a 12% baseline while open. Spaces without peak data fall back
     to their current occupancy rate, so community-added rooms still work. */
  function forecastRate(space, hour) {
    if (!isOpen(space, hour)) return null;
    if (typeof space.peakHour !== "number" || typeof space.peakRate !== "number") {
      return occupancyRate(space);
    }
    var d = hour - space.peakHour;
    var hump = Math.exp(-(d * d) / (2 * 3.5 * 3.5));
    return clamp(0.12 + (clamp(space.peakRate, 0, 1) - 0.12) * hump, 0, 1);
  }

  /* The quietest upcoming hour today (from fromHour to closing), so a
     student can decide "go now or wait until 19:00". Returns
     { hour, rate } or null when the space is closed for the rest of
     the day. Ties go to the earlier hour. */
  function bestWindow(space, fromHour) {
    var best = null;
    for (var h = Math.max(fromHour, space.opens); h < space.closes; h++) {
      var rate = forecastRate(space, h);
      if (rate !== null && (best === null || rate < best.rate)) {
        best = { hour: h, rate: rate };
      }
    }
    return best;
  }

  var api = { clamp: clamp, freeSeats: freeSeats, occupancyRate: occupancyRate,
    reportConfidence: reportConfidence, scoreSpace: scoreSpace, isOpen: isOpen,
    filterSpaces: filterSpaces, sortSpaces: sortSpaces, applyReport: applyReport,
    forecastRate: forecastRate, bestWindow: bestWindow };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.QuietSeatLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
