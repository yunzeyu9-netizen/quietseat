"use strict";
const test = require("node:test");
const assert = require("node:assert");
const L = require("../logic.js");

const now = Date.UTC(2026, 11, 20, 12, 0, 0);
const base = { id: "x", name: "Room", building: "Lib", capacity: 100, occupied: 40,
  noise: 2, outlets: true, group: false, walkMin: 5, opens: 7, closes: 23,
  tags: ["quiet"], reports: 3, updatedAt: now };

test("free seats and occupancy", () => {
  assert.strictEqual(L.freeSeats(base), 60);
  assert.strictEqual(L.occupancyRate(base), 0.4);
  assert.strictEqual(L.freeSeats({ ...base, occupied: 140 }), 0);
});

test("report confidence decays after 30 minutes", () => {
  assert.strictEqual(L.reportConfidence(now - 10 * 60000, now), 1);
  assert.ok(L.reportConfidence(now - 120 * 60000, now) < 1);
  assert.strictEqual(L.reportConfidence(now - 1000 * 60000, now), 0.25);
});

test("emptier, quieter, nearer rooms score higher", () => {
  const good = { ...base, occupied: 10, noise: 1, walkMin: 2 };
  const bad = { ...base, occupied: 98, noise: 5, walkMin: 24 };
  assert.ok(L.scoreSpace(good, now) > L.scoreSpace(bad, now));
  assert.ok(L.scoreSpace(good, now) <= 100);
});

test("filters combine", () => {
  const rooms = [base, { ...base, id: "y", name: "Cafe", noise: 5, outlets: false, tags: ["social"] }];
  const out = L.filterSpaces(rooms, { quietOnly: true, outlets: true }, now);
  assert.deepStrictEqual(out.map(r => r.id), ["x"]);
  assert.strictEqual(L.filterSpaces(rooms, { query: "social" }, now).length, 1);
});

test("a single report is blended, not blindly trusted", () => {
  const after = L.applyReport(base, { occupied: 100, noise: 5 }, now);
  assert.ok(after.occupied > base.occupied && after.occupied < 100);
  assert.strictEqual(after.reports, 4);
  assert.strictEqual(after.updatedAt, now);
});

test("forecast peaks at the peak hour and is null when closed", () => {
  const room = { ...base, peakHour: 15, peakRate: 0.92 };
  assert.ok(Math.abs(L.forecastRate(room, 15) - 0.92) < 0.001);
  assert.ok(L.forecastRate(room, 9) < L.forecastRate(room, 15));
  assert.strictEqual(L.forecastRate(room, 23), null);
  // No peak data: falls back to the current occupancy rate.
  assert.strictEqual(L.forecastRate(base, 12), 0.4);
});

test("best window finds the quietest upcoming hour", () => {
  const room = { ...base, peakHour: 15, peakRate: 0.92 };
  const bw = L.bestWindow(room, 10);
  assert.ok(bw && bw.hour >= 10 && bw.hour < room.closes);
  assert.ok(bw.rate <= L.forecastRate(room, 15));
  // After closing there is no window left today.
  assert.strictEqual(L.bestWindow(room, 23), null);
});
