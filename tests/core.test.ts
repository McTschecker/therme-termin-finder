import assert from "node:assert/strict";
import test from "node:test";
import { parseIcsContent } from "../lib/icsParser.ts";
import { computeAvailability, mergeIntervals, subtractIntervals } from "../lib/availability.ts";
import { buildThermeIcs } from "../lib/icsExport.ts";
import { generateSampleCalendars } from "../lib/sampleCalendars.ts";
import type { ThermeSettings } from "../lib/types.ts";

test("mergeIntervals merges overlapping and adjacent ranges", () => {
  const d = (h: number, m = 0) => new Date(2026, 11, 26, h, m, 0, 0);
  const merged = mergeIntervals([
    { start: d(12, 0), end: d(14, 0) },
    { start: d(9, 0), end: d(11, 0) },
    { start: d(11, 0), end: d(12, 30) },
  ]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].start.getHours(), 9);
  assert.equal(merged[0].end.getHours(), 14);
});

test("subtractIntervals finds free gaps accurately", () => {
  const d = (h: number, m = 0) => new Date(2026, 11, 26, h, m, 0, 0);
  const gaps = subtractIntervals(
    { start: d(9), end: d(22) },
    [
      { start: d(10), end: d(12) },
      { start: d(16, 30), end: d(18) },
    ]
  );
  assert.equal(gaps.length, 3);
  assert.equal(gaps[0].start.getHours(), 9);
  assert.equal(gaps[0].end.getHours(), 10);
  assert.equal(gaps[1].start.getHours(), 12);
  assert.equal(gaps[1].end.getHours(), 16);
  assert.equal(gaps[1].end.getMinutes(), 30);
  assert.equal(gaps[2].start.getHours(), 18);
  assert.equal(gaps[2].end.getHours(), 22);
});

test("parseIcsContent handles recurring events, exceptions, transparent, and cancelled events", () => {
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "X-WR-CALNAME:Testkalender",
    "BEGIN:VEVENT",
    "UID:rec-1",
    "DTSTART;TZID=Europe/Berlin:20261224T100000",
    "DTEND;TZID=Europe/Berlin:20261224T120000",
    "RRULE:FREQ=DAILY;COUNT=3",
    "SUMMARY:Arbeit",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:rec-1",
    "RECURRENCE-ID;TZID=Europe/Berlin:20261225T100000",
    "STATUS:CANCELLED",
    "SUMMARY:Arbeit",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:free-1",
    "DTSTART;VALUE=DATE:20261226",
    "DTEND;VALUE=DATE:20261227",
    "TRANSP:TRANSPARENT",
    "SUMMARY:Feiertag (als frei markiert)",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const parsed = parseIcsContent(ics, {
    source: "a",
    fileName: "test.ics",
    defaultName: "Kalender 1",
    windowStart: new Date(2026, 11, 24),
    windowEnd: new Date(2026, 11, 30),
  });

  assert.equal(parsed.name, "Testkalender");
  assert.equal(parsed.events.length, 2);
  assert.equal(parsed.events[0].start.getDate(), 24);
  assert.equal(parsed.events[1].start.getDate(), 26);
});

test("computeAvailability finds mutual openings with buffer and builds valid .ics export", () => {
  const base = new Date(2026, 11, 24, 8, 0, 0, 0);
  const { icsA, icsB } = generateSampleCalendars(base);

  const calA = parseIcsContent(icsA, {
    source: "a",
    fileName: "lisa.ics",
    defaultName: "Lisa",
    windowStart: base,
    windowEnd: new Date(2027, 0, 25),
  });
  const calB = parseIcsContent(icsB, {
    source: "b",
    fileName: "jonas.ics",
    defaultName: "Jonas",
    windowStart: base,
    windowEnd: new Date(2027, 0, 25),
  });

  const settings: ThermeSettings = {
    rangeDays: 28,
    minDurationMinutes: 240,
    openTime: "09:00",
    closeTime: "22:00",
    bufferMinutes: 30,
    onlyWeekends: false,
    preset: "klassisch",
  };

  const result = computeAvailability(calA.events, calB.events, base, settings, base);
  assert.equal(result.days.length, 28);
  assert.ok(result.allSlots.length > 0, "Should find overlapping Therme slots in sample data");
  assert.ok(result.topSlots.length > 0, "Should return top recommendations");

  const exported = buildThermeIcs(result.topSlots[0], {
    title: "Therme Erding",
    location: "Thermenallee 1, Erding",
    nameA: "Lisa",
    nameB: "Jonas",
  });
  assert.ok(exported.includes("BEGIN:VCALENDAR"));
  assert.ok(exported.includes("SUMMARY:Therme Erding"));
  assert.ok(exported.includes("LOCATION:Thermenallee 1\\, Erding"));
});
