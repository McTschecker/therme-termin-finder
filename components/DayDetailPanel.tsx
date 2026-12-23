"use client";

import React, { useState } from "react";
import { format } from "date-fns";
import { de } from "date-fns/locale";
import { formatDurationDe } from "@/lib/availability";
import { downloadThermeIcs } from "@/lib/icsExport";
import type { CalendarEvent, DaySummary } from "@/lib/types";
import { DownloadIcon, ThermalWavesIcon } from "./Icons";

interface DayDetailPanelProps {
  summary: DaySummary | null;
  nameA: string;
  nameB: string;
}

function EventRow({
  event,
  accent,
}: {
  event: CalendarEvent;
  accent: "a" | "b";
}) {
  const dot = accent === "a" ? "bg-mineral-600" : "bg-copper-500";
  return (
    <li className="flex items-start gap-2.5 text-xs py-1.5 border-b border-stone-200/70 last:border-b-0">
      <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${dot}`} />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-mineral-950 truncate">{event.title}</p>
        <p className="font-mono text-[11px] text-stone-600 tabular-nums">
          {event.isAllDay
            ? "Ganztägig"
            : `${format(event.start, "HH:mm")} – ${format(event.end, "HH:mm")} Uhr`}
          {event.location ? ` · ${event.location}` : ""}
        </p>
      </div>
    </li>
  );
}

export function DayDetailPanel({ summary, nameA, nameB }: DayDetailPanelProps) {
  const [customTitle, setCustomTitle] = useState("Gemeinsamer Thermenbesuch");
  const [customLocation, setCustomLocation] = useState("");

  if (!summary) {
    return (
      <aside className="rounded-2xl border border-stone-300/80 bg-stone-50/90 p-5 text-sm text-stone-600">
        Wähle einen Tag im Kalender aus, um freie Zeitfenster und bestehende Termine im Detail zu
        sehen.
      </aside>
    );
  }

  return (
    <aside className="rounded-2xl border border-stone-300/80 bg-stone-50/95 shadow-card p-5 space-y-5 lg:sticky lg:top-6">
      <div className="border-b border-stone-200 pb-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-copper-600">
          {format(summary.date, "EEEE", { locale: de })}
        </p>
        <h3 className="font-display text-2xl font-medium text-mineral-950 mt-0.5">
          {format(summary.date, "d. MMMM yyyy", { locale: de })}
        </h3>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-mineral-700">
          <ThermalWavesIcon className="w-4 h-4" />
          <span>Gemeinsame Therme-Fenster</span>
        </div>

        {summary.freeSlots.length > 0 ? (
          <div className="space-y-2.5">
            {summary.freeSlots.map((slot) => (
              <div
                key={slot.id}
                className="rounded-xl border border-mineral-300 bg-mineral-50/80 p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-base font-semibold text-mineral-950 tabular-nums">
                    {format(slot.start, "HH:mm")} – {format(slot.end, "HH:mm")} Uhr
                  </span>
                  <span className="rounded-full bg-mineral-700 text-stone-50 px-2.5 py-0.5 text-[11px] font-semibold">
                    {formatDurationDe(slot.durationMinutes)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    downloadThermeIcs(slot, {
                      title: customTitle,
                      location: customLocation,
                      nameA,
                      nameB,
                    })
                  }
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-mineral-950 hover:bg-mineral-800 text-stone-50 px-3 py-2 text-xs font-semibold transition-colors"
                >
                  <DownloadIcon className="w-3.5 h-3.5" />
                  <span>Als Termin (.ics) speichern</span>
                </button>
              </div>
            ))}

            <div className="rounded-xl border border-stone-200 bg-stone-100/60 p-3 space-y-2">
              <p className="text-[11px] font-medium text-stone-600">
                Optional für euren .ics-Kalenderexport:
              </p>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Titel (z. B. Thermenbesuch)"
                className="w-full rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1.5 text-xs text-mineral-950 focus:border-mineral-600 focus:outline-hidden"
              />
              <input
                type="text"
                value={customLocation}
                onChange={(e) => setCustomLocation(e.target.value)}
                placeholder="Ort / Therme (z. B. Therme Erding)"
                className="w-full rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1.5 text-xs text-mineral-950 focus:border-mineral-600 focus:outline-hidden"
              />
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-stone-200 bg-stone-100/70 p-3.5 text-xs text-stone-600 leading-relaxed">
            {summary.status === "filtered"
              ? "Dieser Werktag ist durch den Filter „Nur Wochenenden“ ausgeblendet."
              : "An diesem Tag gibt es leider kein ausreichend langes gemeinsames Zeitfenster."}
          </div>
        )}
      </div>

      <div className="space-y-4 pt-2 border-t border-stone-200">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-mineral-800">
              {nameA || "Kalender 1"}
            </span>
            <span className="text-[11px] text-stone-500">
              {summary.eventsA.length} Termine
            </span>
          </div>
          {summary.eventsA.length > 0 ? (
            <ul>
              {summary.eventsA.map((ev) => (
                <EventRow key={ev.id} event={ev} accent="a" />
              ))}
            </ul>
          ) : (
            <p className="text-xs text-stone-500 italic">Keine blockierenden Termine.</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-copper-700">
              {nameB || "Kalender 2"}
            </span>
            <span className="text-[11px] text-stone-500">
              {summary.eventsB.length} Termine
            </span>
          </div>
          {summary.eventsB.length > 0 ? (
            <ul>
              {summary.eventsB.map((ev) => (
                <EventRow key={ev.id} event={ev} accent="b" />
              ))}
            </ul>
          ) : (
            <p className="text-xs text-stone-500 italic">Keine blockierenden Termine.</p>
          )}
        </div>
      </div>
    </aside>
  );
}
