import { addDays, format, isWeekend as dateFnsIsWeekend, startOfDay } from "date-fns";
import type {
  CalendarEvent,
  DayStatus,
  DaySummary,
  SlotQuality,
  ThermeSettings,
  ThermeSlot,
  TimeRange,
} from "./types";

export function toDateKey(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function parseTimeOnDay(day: Date, hhmm: string): Date {
  const [hStr, mStr] = hhmm.split(":");
  const hours = Number(hStr) || 0;
  const minutes = Number(mStr) || 0;
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hours, minutes, 0, 0);
}

export function formatDurationDe(totalMinutes: number): string {
  const rounded = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hours === 0) return `${mins} Min.`;
  if (mins === 0) return `${hours} Std.`;
  return `${hours} Std. ${mins} Min.`;
}

export function formatDurationCompact(totalMinutes: number): string {
  const rounded = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function mergeIntervals(intervals: TimeRange[]): TimeRange[] {
  if (intervals.length === 0) return [];
  const sorted = [...intervals].sort((a, b) => a.start.getTime() - b.start.getTime());
  const merged: TimeRange[] = [{ start: sorted[0].start, end: sorted[0].end }];

  for (let i = 1; i < sorted.length; i += 1) {
    const current = sorted[i];
    const last = merged[merged.length - 1];
    if (current.start.getTime() <= last.end.getTime()) {
      if (current.end.getTime() > last.end.getTime()) {
        last.end = current.end;
      }
    } else {
      merged.push({ start: current.start, end: current.end });
    }
  }
  return merged;
}

export function subtractIntervals(window: TimeRange, busy: TimeRange[]): TimeRange[] {
  if (window.end.getTime() <= window.start.getTime()) return [];
  const mergedBusy = mergeIntervals(busy);
  const free: TimeRange[] = [];
  let cursor = window.start.getTime();
  const windowEndMs = window.end.getTime();

  for (const block of mergedBusy) {
    const blockStart = block.start.getTime();
    const blockEnd = block.end.getTime();
    if (blockEnd <= cursor) continue;
    if (blockStart >= windowEndMs) break;
    if (blockStart > cursor) {
      free.push({ start: new Date(cursor), end: new Date(Math.min(blockStart, windowEndMs)) });
    }
    cursor = Math.max(cursor, blockEnd);
    if (cursor >= windowEndMs) break;
  }

  if (cursor < windowEndMs) {
    free.push({ start: new Date(cursor), end: new Date(windowEndMs) });
  }
  return free;
}

function classifySlot(
  start: Date,
  durationMinutes: number,
  isWeekend: boolean
): { quality: SlotQuality; label: string; score: number } {
  const startHour = start.getHours() + start.getMinutes() / 60;
  let quality: SlotQuality = "fenster";
  let label = "Freies Zeitfenster";

  if (durationMinutes >= 420) {
    quality = "ganztag";
    label = isWeekend ? "Wochenend-Auszeit" : "Ganztägig frei";
  } else if (startHour >= 16.5) {
    quality = "abend";
    label = "Abend-Therme";
  } else if (durationMinutes >= 270) {
    quality = "halbtag";
    label = isWeekend ? "Wochenend-Therme" : "Halbtages-Auszeit";
  }

  const weekendBonus = isWeekend ? 140 : 0;
  const durationBonus = Math.min(durationMinutes, 600) * 0.45;
  const primeTimeBonus = startHour >= 10 && startHour <= 17 ? 35 : 0;
  const score = weekendBonus + durationBonus + primeTimeBonus;

  return { quality, label, score };
}

function getClippedBusyIntervals(
  events: CalendarEvent[],
  dayWindow: TimeRange,
  bufferMinutes: number
): { dayEvents: CalendarEvent[]; busyRanges: TimeRange[] } {
  const dayStart = startOfDay(dayWindow.start);
  const nextDayStart = addDays(dayStart, 1);
  const bufferMs = bufferMinutes * 60 * 1000;

  const dayEvents: CalendarEvent[] = [];
  const rawBusy: TimeRange[] = [];

  for (const ev of events) {
    if (ev.end.getTime() > dayStart.getTime() && ev.start.getTime() < nextDayStart.getTime()) {
      dayEvents.push(ev);
    }

    const effectiveStartMs = ev.isAllDay ? ev.start.getTime() : ev.start.getTime() - bufferMs;
    const effectiveEndMs = ev.isAllDay ? ev.end.getTime() : ev.end.getTime() + bufferMs;

    const clippedStart = Math.max(effectiveStartMs, dayWindow.start.getTime());
    const clippedEnd = Math.min(effectiveEndMs, dayWindow.end.getTime());

    if (clippedEnd > clippedStart) {
      rawBusy.push({
        start: new Date(clippedStart),
        end: new Date(clippedEnd),
      });
    }
  }

  return {
    dayEvents,
    busyRanges: mergeIntervals(rawBusy),
  };
}

function roundUpTo15Minutes(date: Date): Date {
  const ms = 15 * 60 * 1000;
  return new Date(Math.ceil(date.getTime() / ms) * ms);
}

export interface AvailabilityResult {
  days: DaySummary[];
  daysByKey: Record<string, DaySummary>;
  allSlots: ThermeSlot[];
  topSlots: ThermeSlot[];
}

export function computeAvailability(
  eventsA: CalendarEvent[],
  eventsB: CalendarEvent[],
  rangeStartInput: Date,
  settings: ThermeSettings,
  now: Date = new Date()
): AvailabilityResult {
  const rangeStart = startOfDay(rangeStartInput);
  const todayKey = toDateKey(now);
  const days: DaySummary[] = [];
  const daysByKey: Record<string, DaySummary> = {};
  const allSlots: ThermeSlot[] = [];

  for (let i = 0; i < settings.rangeDays; i += 1) {
    const date = addDays(rangeStart, i);
    const dateKey = toDateKey(date);
    const isWeekend = dateFnsIsWeekend(date);

    const openDate = parseTimeOnDay(date, settings.openTime);
    let closeDate = parseTimeOnDay(date, settings.closeTime);
    if (closeDate.getTime() <= openDate.getTime()) {
      closeDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 0, 0);
    }

    const dayWindow: TimeRange = { start: openDate, end: closeDate };
    const { dayEvents: eventsOnDayA, busyRanges: busyA } = getClippedBusyIntervals(
      eventsA,
      dayWindow,
      settings.bufferMinutes
    );
    const { dayEvents: eventsOnDayB, busyRanges: busyB } = getClippedBusyIntervals(
      eventsB,
      dayWindow,
      settings.bufferMinutes
    );

    let effectiveStart = openDate;
    if (dateKey === todayKey) {
      const roundedNow = roundUpTo15Minutes(now);
      if (roundedNow.getTime() > effectiveStart.getTime()) {
        effectiveStart = roundedNow;
      }
    }

    const effectiveWindow: TimeRange = { start: effectiveStart, end: closeDate };
    const combinedBusy = mergeIntervals([...busyA, ...busyB]);
    const rawFree =
      settings.onlyWeekends && !isWeekend
        ? []
        : subtractIntervals(effectiveWindow, combinedBusy);

    const freeSlots: ThermeSlot[] = [];
    for (let sIdx = 0; sIdx < rawFree.length; sIdx += 1) {
      const gap = rawFree[sIdx];
      const durationMinutes = Math.round((gap.end.getTime() - gap.start.getTime()) / 60000);
      if (durationMinutes >= settings.minDurationMinutes) {
        const { quality, label, score } = classifySlot(gap.start, durationMinutes, isWeekend);
        const recencyPenalty = i * 1.6;
        const slot: ThermeSlot = {
          id: `${dateKey}-${sIdx}`,
          dateKey,
          start: gap.start,
          end: gap.end,
          durationMinutes,
          isWeekend,
          quality,
          label,
          score: score - recencyPenalty,
        };
        freeSlots.push(slot);
        allSlots.push(slot);
      }
    }

    const bestSlot =
      freeSlots.length > 0
        ? [...freeSlots].sort((a, b) => b.durationMinutes - a.durationMinutes)[0]
        : null;

    let status: DayStatus = "busy";
    if (settings.onlyWeekends && !isWeekend) {
      status = "filtered";
    } else if (bestSlot) {
      status =
        bestSlot.durationMinutes >= 360 || (bestSlot.isWeekend && bestSlot.durationMinutes >= 240)
          ? "therme-ideal"
          : "therme-ok";
    }

    const summary: DaySummary = {
      date,
      dateKey,
      isWeekend,
      eventsA: eventsOnDayA,
      eventsB: eventsOnDayB,
      busyA,
      busyB,
      freeSlots,
      bestSlot,
      status,
    };

    days.push(summary);
    daysByKey[dateKey] = summary;
  }

  const topSlots = [...allSlots].sort((a, b) => b.score - a.score).slice(0, 6);

  return {
    days,
    daysByKey,
    allSlots,
    topSlots,
  };
}
