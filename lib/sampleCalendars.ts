import { addDays, format, startOfDay } from "date-fns";

function ymd(date: Date): string {
  return format(date, "yyyyMMdd");
}

function eventBlock(
  uid: string,
  date: Date,
  startHHMM: string,
  endHHMM: string,
  summary: string,
  location?: string
): string {
  const d = ymd(date);
  const lines = [
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTART;TZID=Europe/Berlin:${d}T${startHHMM}00`,
    `DTEND;TZID=Europe/Berlin:${d}T${endHHMM}00`,
    `SUMMARY:${summary}`,
  ];
  if (location) lines.push(`LOCATION:${location}`);
  lines.push("END:VEVENT");
  return lines.join("\r\n");
}

function allDayBlock(uid: string, start: Date, endExclusive: Date, summary: string): string {
  return [
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTART;VALUE=DATE:${ymd(start)}`,
    `DTEND;VALUE=DATE:${ymd(endExclusive)}`,
    `SUMMARY:${summary}`,
    "END:VEVENT",
  ].join("\r\n");
}

export function generateSampleCalendars(baseDate: Date = new Date()): {
  icsA: string;
  icsB: string;
} {
  const today = startOfDay(baseDate);

  const eventsA: string[] = [];
  const eventsB: string[] = [];

  for (let i = 0; i < 28; i += 1) {
    const day = addDays(today, i);
    const dow = day.getDay();

    if (dow >= 1 && dow <= 5) {
      eventsA.push(eventBlock(`a-work-${i}`, day, "0900", "1700", "Büro & Projektarbeit"));
      eventsB.push(eventBlock(`b-work-${i}`, day, "0830", "1630", "Klinik-Dienst / Praxis"));
    }

    if (dow === 1) {
      eventsA.push(eventBlock(`a-yoga-${i}`, day, "1800", "1930", "Vinyasa Yoga", "Studio Mitte"));
    }
    if (dow === 3) {
      eventsA.push(eventBlock(`a-chor-${i}`, day, "1900", "2115", "Kino mit Freunden"));
    }
    if (dow === 2) {
      eventsB.push(eventBlock(`b-lauf-${i}`, day, "1730", "1900", "Lauftreff am Fluss"));
    }
    if (dow === 4) {
      eventsB.push(eventBlock(`b-koch-${i}`, day, "1830", "2100", "Kochabend"));
    }

    if (i >= 1 && i <= 6 && dow === 6) {
      eventsA.push(eventBlock(`a-sa1-${i}`, day, "0930", "1230", "Wochenmarkt & Einkauf"));
      eventsB.push(eventBlock(`b-sa1-${i}`, day, "1000", "1200", "Radtour"));
    }
    if (i >= 1 && i <= 7 && dow === 0) {
      eventsB.push(eventBlock(`b-so1-${i}`, day, "1130", "1530", "Familienbrunch"));
    }

    if (i >= 8 && i <= 14 && dow === 6) {
      eventsA.push(allDayBlock(`a-trip-${i}`, day, addDays(day, 1), "Tagesausflug mit Schwester"));
    }

    if (i >= 15 && i <= 21 && dow === 3) {
      eventsB.push(eventBlock(`b-dentist-${i}`, day, "1700", "1830", "Zahnarzttermin"));
    }
    if (i >= 15 && i <= 21 && dow === 0) {
      eventsA.push(eventBlock(`a-sport-${i}`, day, "1000", "1300", "Kletterhalle"));
      eventsB.push(eventBlock(`b-eltern-${i}`, day, "1500", "1900", "Besuch bei den Eltern"));
    }
  }

  const wrap = (calName: string, body: string[]) =>
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Therme-Termin-Finder//Sample//DE",
      `X-WR-CALNAME:${calName}`,
      ...body,
      "END:VCALENDAR",
    ].join("\r\n");

  return {
    icsA: wrap("Lisa (Privat)", eventsA),
    icsB: wrap("Jonas (Kalender)", eventsB),
  };
}
