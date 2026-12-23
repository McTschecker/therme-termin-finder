import { format } from "date-fns";
import type { ThermeSlot } from "./types";

function formatIcsUtc(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    date.getUTCFullYear().toString() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    "T" +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    "Z"
  );
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

export interface ExportThermeOptions {
  title?: string;
  location?: string;
  nameA?: string;
  nameB?: string;
}

export function buildThermeIcs(slot: ThermeSlot, options: ExportThermeOptions = {}): string {
  const title = (options.title || "").trim() || "Gemeinsamer Thermenbesuch";
  const location = (options.location || "").trim();
  const names = [options.nameA, options.nameB].filter(Boolean).join(" & ");
  const description = names
    ? `Gemeinsame Auszeit in der Therme (${names}), gefunden mit dem Therme-Termin-Finder.`
    : "Gemeinsame Auszeit in der Therme, gefunden mit dem Therme-Termin-Finder.";

  const nowStamp = formatIcsUtc(new Date());
  const uid = `therme-${slot.dateKey}-${slot.start.getTime()}@therme-termin-finder`;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Therme-Termin-Finder//DE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${formatIcsUtc(slot.start)}`,
    `DTEND:${formatIcsUtc(slot.end)}`,
    `SUMMARY:${escapeIcsText(title)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
  ];

  if (location) {
    lines.push(`LOCATION:${escapeIcsText(location)}`);
  }

  lines.push("STATUS:CONFIRMED", "TRANSP:OPAQUE", "END:VEVENT", "END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadThermeIcs(slot: ThermeSlot, options: ExportThermeOptions = {}): void {
  const content = buildThermeIcs(slot, options);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `therme-termin-${format(slot.start, "yyyy-MM-dd")}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
