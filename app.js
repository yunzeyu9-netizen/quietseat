"use strict";
var L = window.QuietSeatLogic;
var KEY = "quietseat-v1";
var NOW = Date.now();

function seed() {
  var m = 60000;
  return [
    { id: "s1", name: "Silent Reading Room", building: "Main Library · 3F", capacity: 120, occupied: 84, noise: 1, outlets: true, group: false, walkMin: 6, opens: 7, closes: 23, tags: ["silent", "individual desks"], reports: 14, updatedAt: NOW - 9 * m, peakHour: 15, peakRate: 0.92 },
    { id: "s2", name: "Atrium Commons", building: "Student Center · 1F", capacity: 200, occupied: 151, noise: 4, outlets: true, group: true, walkMin: 3, opens: 7, closes: 24, tags: ["group tables", "coffee nearby"], reports: 22, updatedAt: NOW - 16 * m, peakHour: 12, peakRate: 0.95 },
    { id: "s3", name: "North Wing Carrels", building: "Main Library · 2F", capacity: 48, occupied: 19, noise: 1, outlets: true, group: false, walkMin: 8, opens: 7, closes: 23, tags: ["carrels", "window light"], reports: 6, updatedAt: NOW - 24 * m, peakHour: 16, peakRate: 0.80 },
    { id: "s4", name: "Engineering Study Hall", building: "Engineering Block · B1", capacity: 90, occupied: 88, noise: 3, outlets: true, group: true, walkMin: 11, opens: 6, closes: 24, tags: ["whiteboards", "late night"], reports: 18, updatedAt: NOW - 5 * m, peakHour: 20, peakRate: 0.97 },
    { id: "s5", name: "Garden Pavilion", building: "Central Green", capacity: 36, occupied: 9, noise: 2, outlets: false, group: true, walkMin: 5, opens: 6, closes: 21, tags: ["outdoor", "fresh air"], reports: 4, updatedAt: NOW - 41 * m, peakHour: 14, peakRate: 0.65 },
    { id: "s6", name: "Graduate Lounge", building: "Research Tower · 5F", capacity: 40, occupied: 22, noise: 2, outlets: true, group: false, walkMin: 13, opens: 7, closes: 22, tags: ["quiet", "sofas"], reports: 7, updatedAt: NOW - 33 * m, peakHour: 15, peakRate: 0.78 },
    { id: "s7", name: "Café Corner Tables", building: "Student Center · 2F", capacity: 28, occupied: 26, noise: 5, outlets: false, group: true, walkMin: 4, opens: 8, closes: 22, tags: ["social", "snacks"], reports: 11, updatedAt: NOW - 12 * m, peakHour: 12, peakRate: 0.96 },
    { id: "s8", name: "Community Hall Annex", building: "Neighborhood Center", capacity: 70, occupied: 18, noise: 2, outlets: true, group: true, walkMin: 16, opens: 8, closes: 21, tags: ["community", "big tables", "free wifi"], reports: 5, updatedAt: NOW - 58 * m, peakHour: 18, peakRate: 0.70 }
  ];
}

function load() {
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* storage unavailable: fall through to seed */ }
  return seed();
}
function save(spaces) {
  try { localStorage.setItem(KEY, JSON.stringify(spaces)); } catch (e) { /* ignore */ }
}

var spaces = load();
var $ = function (id) { return document.getElementById(id); };

function ago(ts) {
  var min = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (min < 1) return "just now";
  if (min < 60) return min + " min ago";
  return Math.round(min / 60) + " h ago";
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function noiseLabel(n) { return ["", "silent", "whispering", "chatter", "loud", "event-level"][n] || n; }

/* "Usually emptiest around 19:00 (~25% full)" from the typical-day curve,
   so students can time a trip instead of only reacting to right now. */
function bestWindowLine(s, now) {
  var bw = L.bestWindow(s, new Date(now).getHours());
  if (!bw) return '<p class="fresh">Closed for the rest of today.</p>';
  return '<p class="fresh">Usually emptiest around ' + bw.hour + ':00 (~' +
    Math.round(bw.rate * 100) + '% full)</p>';
}

function currentList() {
  var opts = {
    query: $("query").value.trim(),
    openNow: $("f-open").checked,
    hasSeats: $("f-seats").checked,
    quietOnly: $("f-quiet").checked,
    outlets: $("f-outlets").checked,
    group: $("f-group").checked
  };
  return L.sortSpaces(L.filterSpaces(spaces, opts, Date.now()), $("sort").value, Date.now());
}

function render() {
  var now = Date.now();
  var list = currentList();
  var totalFree = spaces.reduce(function (a, s) { return a + L.freeSeats(s); }, 0);
  var quietFree = spaces.filter(function (s) { return s.noise <= 2; })
    .reduce(function (a, s) { return a + L.freeSeats(s); }, 0);
  $("stats").innerHTML =
    '<div class="stat"><b>' + spaces.length + '</b><span>spaces tracked</span></div>' +
    '<div class="stat"><b>' + totalFree + '</b><span>free seats reported</span></div>' +
    '<div class="stat"><b>' + quietFree + '</b><span>free quiet seats</span></div>';

  var best = list[0];
  $("best").innerHTML = best
    ? '<div class="tag">Best pick right now</div><h2>' + esc(best.name) + '</h2><p>' +
      L.freeSeats(best) + ' of ' + best.capacity + ' seats free · ' + noiseLabel(best.noise) +
      ' · ' + best.walkMin + ' min walk · score ' + L.scoreSpace(best, now) + '/100 · reported ' + ago(best.updatedAt) + '</p>'
    : '<div class="tag">Best pick right now</div><h2>Nothing matches</h2><p>Widen the filters below.</p>';

  $("cards").innerHTML = list.map(function (s) {
    var rate = Math.round(L.occupancyRate(s) * 100);
    var cls = rate >= 95 ? "full" : rate >= 75 ? "mid" : "";
    var chips = s.tags.concat(s.outlets ? ["outlets"] : [], s.group ? ["group ok"] : ["solo focus"])
      .map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join("");
    return '<article class="card"><div class="row"><h3>' + esc(s.name) + '</h3>' +
      '<span class="score" title="Recommendation score">' + L.scoreSpace(s, now) + '</span></div>' +
      '<p class="where">' + esc(s.building) + ' · ' + s.walkMin + ' min walk · open ' +
      s.opens + ':00–' + s.closes + ':00</p>' +
      '<div class="meter"><i class="' + cls + '" style="width:' + rate + '%"></i></div>' +
      '<div class="row"><span>' + L.freeSeats(s) + ' free of ' + s.capacity + ' seats</span>' +
      '<span>' + rate + '% full · ' + noiseLabel(s.noise) + '</span></div>' +
      '<div class="chips">' + chips + '</div>' +
      bestWindowLine(s, now) +
      '<p class="fresh">Last report ' + ago(s.updatedAt) + ' · ' + (s.reports || 0) +
      ' reports · confidence ' + Math.round(L.reportConfidence(s.updatedAt, now) * 100) + '%</p></article>';
  }).join("");
  $("empty").hidden = list.length > 0;

  var sel = $("r-space");
  var keep = sel.value;
  sel.innerHTML = spaces.map(function (s) {
    return '<option value="' + s.id + '">' + esc(s.name) + ' (capacity ' + s.capacity + ')</option>';
  }).join("");
  if (keep) sel.value = keep;
  syncReportSlider();
}

var lastReportSpace = null;
function syncReportSlider() {
  var s = spaces.filter(function (x) { return x.id === $("r-space").value; })[0];
  if (!s) return;
  var slider = $("r-occ");
  slider.max = s.capacity;
  if (lastReportSpace !== s.id) { slider.value = s.occupied; lastReportSpace = s.id; }
  if (+slider.value > s.capacity) slider.value = s.occupied;
  $("r-occ-out").textContent = slider.value + " / " + s.capacity;
}

["query", "f-open", "f-seats", "f-quiet", "f-outlets", "f-group", "sort"].forEach(function (id) {
  $(id).addEventListener("input", render);
  $(id).addEventListener("change", render);
});
$("r-space").addEventListener("change", function () {
  var s = spaces.filter(function (x) { return x.id === $("r-space").value; })[0];
  if (s) { $("r-occ").value = s.occupied; $("r-noise").value = s.noise; }
  syncReportSlider();
});
$("r-occ").addEventListener("input", syncReportSlider);

$("report-form").addEventListener("submit", function (ev) {
  ev.preventDefault();
  var id = $("r-space").value;
  spaces = spaces.map(function (s) {
    return s.id === id
      ? L.applyReport(s, { occupied: +$("r-occ").value, noise: +$("r-noise").value }, Date.now())
      : s;
  });
  save(spaces);
  $("r-done").textContent = "Thanks — report blended in.";
  render();
});

$("add-form").addEventListener("submit", function (ev) {
  ev.preventDefault();
  spaces.push({
    id: "u" + Date.now(),
    name: $("a-name").value.trim(),
    building: $("a-building").value.trim(),
    capacity: Math.max(1, +$("a-cap").value || 1),
    occupied: 0, noise: 2,
    outlets: $("a-outlets").checked, group: $("a-group").checked,
    walkMin: Math.max(0, +$("a-walk").value || 0),
    opens: 7, closes: 23, tags: ["community added"], reports: 0, updatedAt: Date.now()
  });
  save(spaces);
  ev.target.reset();
  render();
});

$("reset").addEventListener("click", function () {
  spaces = seed();
  save(spaces);
  render();
});

render();
