"use client";

import React from "react";
import { format } from "date-fns";
import { de } from "date-fns/locale";
import { formatDurationDe } from "@/lib/availability";
import { downloadThermeIcs } from "@/lib/icsExport";
import type { ThermeSlot } from "@/lib/types";
import { DownloadIcon, ThermalWavesIcon } from "./Icons";

interface RecommendationsStripProps {
  slots: ThermeSlot[];
  totalCount: number;
  selectedDateKey: string;
  nameA: string;
  nameB: string;
  onSelectDay: (dateKey: string) => void;
}

export function RecommendationsStrip({
  slots,
  totalCount,
  selectedDateKey,
  nameA,
  nameB,
  onSelectDay,
}: RecommendationsStripProps) {
  if (slots.length === 0) {
    return (
      <section className="animate-rise-delay-2 rounded-2xl border border-copper-200 bg-copper-50/70 p-6 text-center">
        <p className="font-display text-xl text-mineral-950">
          Keine passenden Therme-Zeitfenster im gewählten Zeitraum gefunden
        </p>
        <p className="text-sm text-stone-600 mt-1.5 max-w-xl mx-auto">
          Probiert einen kürzeren Mindestaufenthalt (z. B. 3 Stunden), schaltet „Nur
          Wochenenden“ aus oder erweitert den Suchzeitraum auf 8 Wochen.
        </p>
      </section>
    );
  }

  return (
    <section className="animate-rise-delay-2 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-mineral-700 text-stone-50">
            <ThermalWavesIcon className="w-4 h-4" />
          </span>
          <h2 className="font-display text-xl sm:text-2xl font-medium text-mineral-950">
            Beste Therme-Termine für euch
          </h2>
        </div>
        <span className="text-xs font-medium text-stone-600">
          Insgesamt <strong className="text-mineral-950">{totalCount}</strong> freie Zeitfenster
          gefunden
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {slots.map((slot, index) => {
          const isSelected = slot.dateKey === selectedDateKey;
          const isTopPick = index === 0;

          return (
            <div
              key={slot.id}
              onClick={() => onSelectDay(slot.dateKey)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectDay(slot.dateKey);
                }
              }}
              className={`group text-left rounded-2xl border p-4 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                isSelected
                  ? "border-copper-500 bg-stone-50 ring-2 ring-copper-400/40 shadow-card"
                  : isTopPick
                    ? "border-mineral-400/60 bg-gradient-to-br from-mineral-50/90 via-stone-50 to-copper-50/50 hover:border-mineral-600/60 shadow-soft"
                    : "border-stone-300/80 bg-stone-50/90 hover:border-mineral-400 shadow-soft"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-display text-3xl font-semibold leading-none text-mineral-950 tabular-nums">
                    {format(slot.start, "dd.", { locale: de })}
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-mineral-700">
                      {format(slot.start, "EEEE", { locale: de })}
                    </p>
                    <p className="text-xs text-stone-600">
                      {format(slot.start, "MMMM yyyy", { locale: de })}
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                    slot.isWeekend
                      ? "bg-copper-100/90 text-copper-700 border-copper-200"
                      : "bg-mineral-100/90 text-mineral-800 border-mineral-200"
                  }`}
                >
                  {isTopPick ? "Favorit · " : ""}
                  {slot.label}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-200/80">
                <div>
                  <p className="font-mono text-sm font-medium text-mineral-950 tabular-nums">
                    {format(slot.start, "HH:mm")} – {format(slot.end, "HH:mm")} Uhr
                  </p>
                  <p className="text-xs text-stone-600 mt-0.5">
                    {formatDurationDe(slot.durationMinutes)} gemeinsam frei
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    downloadThermeIcs(slot, {
                      title: "Gemeinsamer Thermenbesuch",
                      nameA,
                      nameB,
                    });
                  }}
                  title="Als Kalendereintrag (.ics) herunterladen"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-stone-50 hover:bg-mineral-700 hover:text-stone-50 hover:border-mineral-700 px-2.5 py-1.5 text-xs font-medium text-mineral-950 transition-colors shrink-0"
                >
                  <DownloadIcon className="w-3.5 h-3.5" />
                  <span>.ics</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
