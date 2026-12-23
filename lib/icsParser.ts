import ICAL from "ical.js";
import type { CalendarEvent, CalendarSource, ParsedCalendar } from "./types";

const WINDOWS_TO_IANA: Record<string, string> = {
  "W. Europe Standard Time": "Europe/Berlin",
  "Central Europe Standard Time": "Europe/Budapest",
  "Central European Standard Time": "Europe/Warsaw",
  "Romance Standard Time": "Europe/Paris",
  "GMT Standard Time": "Europe/London",
  UTC: "UTC",
  "Eastern Standard Time": "America/New_York",
  "Pacific Standard Time": "America/Los_Angeles",
};

const MAX_RECURRENCE_OCCURRENCES = 1500;

function resolveIanaZone(rawTzid: unknown): string | null {
  if (typeof rawTzid !== "string" || !rawTzid.trim()) return null;
  const cleaned = rawTzid.trim().replace(/^"|"$/g, "");
  const mapped = WINDOWS_TO_IANA[cleaned] ?? cleaned;
  try {
    Intl.DateTimeFormat("en-US", { timeZone: mapped });
    return mapped;
  } catch {
    return null;
  }
}

function zonedWallClockToDate(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeZone: string
): Date {
  const targetUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  let estimate = targetUtc;
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  for (let i = 0; i < 2; i += 1) {
    const parts = formatter.formatToParts(new Date(estimate));
    const lookup = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    const observedUtc = Date.UTC(
      Number(lookup.year),
      Number(lookup.month) - 1,
      Number(lookup.day),
      Number(lookup.hour),
      Number(lookup.minute),
      Number(lookup.second)
    );
    const delta = targetUtc - observedUtc;
    estimate += delta;
    if (delta === 0) break;
  }
  return new Date(estimate);
}

function icalTimeToDate(time: ICAL.Time, propTzid?: unknown): Date {
  if (time.isDate) {
    return new Date(time.year, time.month - 1, time.day, 0, 0, 0, 0);
  }
  if (time.zone?.tzid === "floating" && propTzid) {
    const iana = resolveIanaZone(propTzid);
    if (iana) {
      return zonedWallClockToDate(
        time.year,
        time.month,
        time.day,
        time.hour,
        time.minute,
        time.second,
        iana
      );
    }
  }
  return time.toJSDate();
}

function shouldIgnoreComponent(comp: ICAL.Component): boolean {
  const status = comp.getFirstPropertyValue("status");
  if (typeof status === "string" && status.toUpperCase() === "CANCELLED") {
    return true;
  }
  const transp = comp.getFirstPropertyValue("transp");
  if (typeof transp === "string" && transp.toUpperCase() === "TRANSPARENT") {
    return true;
  }
  return false;
}

function buildCalendarEvent(
  event: ICAL.Event,
  startTime: ICAL.Time,
  endTime: ICAL.Time,
  source: CalendarSource,
  suffix: string
): CalendarEvent | null {
  if (shouldIgnoreComponent(event.component)) {
    return null;
  }

  const dtStartProp = event.component.getFirstProperty("dtstart");
  const dtEndProp = event.component.getFirstProperty("dtend");
  const startTzid = dtStartProp?.getParameter("tzid");
  const endTzid = dtEndProp?.getParameter("tzid") ?? startTzid;

  const isAllDay = Boolean(startTime.isDate);
  const start = icalTimeToDate(startTime, startTzid);
  let end = icalTimeToDate(endTime, endTzid);

  if (isAllDay && end.getTime() <= start.getTime()) {
    end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1, 0, 0, 0, 0);
  } else if (!isAllDay && end.getTime() <= start.getTime()) {
    end = new Date(start.getTime() + 60 * 60 * 1000);
  }

  const summary = (event.summary || "").trim() || "Belegter Termin";
  const location = (event.location || "").trim() || undefined;
  const uid = event.uid || `${start.getTime()}`;

  return {
    id: `${source}-${uid}-${suffix}`,
    title: summary,
    start,
    end,
    isAllDay,
    source,
    location,
  };
}

export interface ParseIcsOptions {
  source: CalendarSource;
  fileName: string;
  defaultName: string;
  windowStart: Date;
  windowEnd: Date;
}

export function parseIcsContent(icsText: string, options: ParseIcsOptions): ParsedCalendar {
  const { source, fileName, defaultName, windowStart, windowEnd } = options;
  const warnings: string[] = [];

  if (!icsText || !icsText.includes("BEGIN:VCALENDAR")) {
    throw new Error(
      `Die Datei „${fileName}“ enthält keinen gültigen iCalendar-Aufbau (VCALENDAR fehlt).`
    );
  }

  let jcalData: ReturnType<typeof ICAL.parse>;
  try {
    jcalData = ICAL.parse(icsText);
  } catch {
    throw new Error(
      `Die Datei „${fileName}“ konnte nicht geparst werden. Bitte prüfe das .ics-Format.`
    );
  }

  const root = new ICAL.Component(jcalData);

  for (const vtz of root.getAllSubcomponents("vtimezone")) {
    const tzid = vtz.getFirstPropertyValue("tzid");
    if (typeof tzid === "string" && tzid && !ICAL.TimezoneService.has(tzid)) {
      try {
        ICAL.TimezoneService.register(new ICAL.Timezone({ component: vtz, tzid }));
      } catch {
        // Ignore malformed custom timezone and rely on IANA/local fallback
      }
    }
  }

  const calNameRaw = root.getFirstPropertyValue("x-wr-calname");
  const calendarName =
    typeof calNameRaw === "string" && calNameRaw.trim().length > 0
      ? calNameRaw.trim()
      : defaultName;

  const vevents = root.getAllSubcomponents("vevent");
  const icalEvents = vevents.map((comp) => new ICAL.Event(comp));

  const masterUids = new Set<string>();
  for (const ev of icalEvents) {
    if (!ev.isRecurrenceException() && ev.uid) {
      masterUids.add(ev.uid);
    }
  }

  const expandStartMs = windowStart.getTime() - 2 * 24 * 60 * 60 * 1000;
  const expandEndMs = windowEnd.getTime() + 2 * 24 * 60 * 60 * 1000;
  const expandEndTime = ICAL.Time.fromJSDate(new Date(expandEndMs), false);

  const parsedEvents: CalendarEvent[] = [];

  for (let idx = 0; idx < icalEvents.length; idx += 1) {
    const ev = icalEvents[idx];

    if (ev.isRecurrenceException()) {
      if (ev.uid && masterUids.has(ev.uid)) {
        continue;
      }
      const single = buildCalendarEvent(ev, ev.startDate, ev.endDate, source, `ex-${idx}`);
      if (single && single.end.getTime() >= expandStartMs && single.start.getTime() <= expandEndMs) {
        parsedEvents.push(single);
      }
      continue;
    }

    if (ev.isRecurring()) {
      try {
        const iterator = ev.iterator();
        let next: ICAL.Time | null;
        let count = 0;
        while ((next = iterator.next()) && count < MAX_RECURRENCE_OCCURRENCES) {
          count += 1;
          if (next.compare(expandEndTime) > 0) {
            break;
          }

          const exceptionsMap = ev.exceptions as unknown as
            | Record<string, ICAL.Event | undefined>
            | undefined;
          const directException = exceptionsMap?.[next.toString()];
          if (directException && shouldIgnoreComponent(directException.component)) {
            continue;
          }

          let occEvent = ev;
          let occStart = next;
          let occEnd: ICAL.Time;
          try {
            const details = ev.getOccurrenceDetails(next);
            occEvent = details.item ?? ev;
            occStart = details.startDate;
            occEnd = details.endDate;
          } catch {
            continue;
          }

          const built = buildCalendarEvent(occEvent, occStart, occEnd, source, `rec-${idx}-${count}`);
          if (
            built &&
            built.end.getTime() >= expandStartMs &&
            built.start.getTime() <= expandEndMs
          ) {
            parsedEvents.push(built);
          }
        }
        if (count >= MAX_RECURRENCE_OCCURRENCES) {
          warnings.push(
            `Serientermin „${ev.summary || "Unbenannt"}“ wurde nach ${MAX_RECURRENCE_OCCURRENCES} Wiederholungen begrenzt.`
          );
        }
      } catch {
        warnings.push(
          `Serientermin „${ev.summary || "Unbenannt"}“ konnte nicht vollständig expandiert werden.`
        );
      }
    } else {
      const built = buildCalendarEvent(ev, ev.startDate, ev.endDate, source, `single-${idx}`);
      if (
        built &&
        built.end.getTime() >= expandStartMs &&
        built.start.getTime() <= expandEndMs
      ) {
        parsedEvents.push(built);
      }
    }
  }

  parsedEvents.sort((a, b) => a.start.getTime() - b.start.getTime());

  return {
    name: calendarName,
    fileName,
    events: parsedEvents,
    rawEventCount: vevents.length,
    warnings,
  };
}
