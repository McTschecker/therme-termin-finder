"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isSameWeek,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from "date-fns";
import { de } from "date-fns/locale";
import { formatDurationCompact, parseTimeOnDay, toDateKey } from "@/lib/availability";
import type { DaySummary, ThermeSettings } from "@/lib/types";
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "./Icons";

interface CalendarViewProps {
  daysByKey: Record<string, DaySummary>;
  rangeStart: Date;
  selectedDateKey: string;
  settings: ThermeSettings;
  nameA: string;
  nameB: string;
  onSelectDateKey: (dateKey: string) => void;
}

type ViewMode = "month" | "week";

const WEEKDAY_LABELS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

function parseHoursDecimal(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) + (m || 0) / 60;
}

function toHoursDecimal(date: Date): number {
  return date.getHours() + date.getMinutes() / 60;
}

export function CalendarView({
  daysByKey,
  rangeStart,
  selectedDateKey,
  settings,
  nameA,
  nameB,
  onSelectDateKey,
}: CalendarViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [cursorDate, setCursorDate] = useState<Date>(() => startOfMonth(rangeStart));

  const today = useMemo(() => new Date(), []);

  useEffect(() => {
    const selected = daysByKey[selectedDateKey];
    if (!selected) return;
    setCursorDate((prev) => {
      if (viewMode === "month" && !isSameMonth(selected.date, prev)) {
        return startOfMonth(selected.date);
      }
      if (viewMode === "week" && !isSameWeek(selected.date, prev, { weekStartsOn: 1 })) {
        return selected.date;
      }
      return prev;
    });
    // Only jump when the selected date itself changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDateKey]);

  const handleSelectDay = (date: Date) => {
    onSelectDateKey(toDateKey(date));
  };

  const monthGridDays = useMemo(() => {
    const mStart = startOfMonth(cursorDate);
    const mEnd = endOfMonth(cursorDate);
    const gridStart = startOfWeek(mStart, { weekStartsOn: 1 });
    const gridEnd = endOfWeek(mEnd, { weekStartsOn: 1 });
    const list: Date[] = [];
    let curr = gridStart;
    while (curr <= gridEnd) {
      list.push(curr);
      curr = addDays(curr, 1);
    }
    return list;
  }, [cursorDate]);

  const weekDays = useMemo(() => {
    const wStart = startOfWeek(cursorDate, { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, idx) => addDays(wStart, idx));
  }, [cursorDate]);

  const navigatePrev = () => {
    setCursorDate((prev) => (viewMode === "month" ? subMonths(prev, 1) : subWeeks(prev, 1)));
  };

  const navigateNext = () => {
    setCursorDate((prev) => (viewMode === "month" ? addMonths(prev, 1) : addWeeks(prev, 1)));
  };

  const jumpToday = () => {
    const base = new Date();
    setCursorDate(base);
    const key = toDateKey(base);
    if (daysByKey[key]) {
      onSelectDateKey(key);
    }
  };

  const timelineStartHour = Math.min(8, Math.floor(parseHoursDecimal(settings.openTime)));
  const timelineEndHour = Math.max(22, Math.ceil(parseHoursDecimal(settings.closeTime)));
  const totalTimelineHours = Math.max(1, timelineEndHour - timelineStartHour);
  const hourTicks = Array.from({ length: totalTimelineHours + 1 }, (_, i) => timelineStartHour + i);

  const periodHeading =
    viewMode === "month"
      ? format(cursorDate, "MMMM yyyy", { locale: de })
      : `KW ${format(weekDays[0], "I", { locale: de })} · ${format(weekDays[0], "dd. MMM", {
          locale: de,
        })} – ${format(weekDays[6], "dd. MMM yyyy", { locale: de })}`;

  return (
    <section className="rounded-2xl border border-stone-300/80 bg-stone-50/95 shadow-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-stone-200 bg-stone-50">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 rounded-xl border border-stone-300 bg-stone-100/80 p-1">
            <button
              type="button"
              onClick={() => setViewMode("month")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                viewMode === "month"
                  ? "bg-mineral-950 text-stone-50 shadow-sm"
                  : "text-stone-700 hover:text-mineral-950"
              }`}
            >
              Monatsansicht
            </button>
            <button
              type="button"
              onClick={() => {
                const selectedSummary = daysByKey[selectedDateKey];
                if (selectedSummary) {
                  setCursorDate(selectedSummary.date);
                }
                setViewMode("week");
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                viewMode === "week"
                  ? "bg-mineral-950 text-stone-50 shadow-sm"
                  : "text-stone-700 hover:text-mineral-950"
              }`}
            >
              Wochenansicht
            </button>
          </div>

          <h2 className="font-display text-lg sm:text-xl font-medium text-mineral-950 capitalize flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-mineral-600 hidden sm:inline-block" />
            <span>{periodHeading}</span>
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={jumpToday}
            className="rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 px-3 py-1.5 text-xs font-medium text-mineral-950 transition-colors"
          >
            Heute
          </button>
          <button
            type="button"
            onClick={navigatePrev}
            aria-label={viewMode === "month" ? "Vorheriger Monat" : "Vorherige Woche"}
            className="rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 p-1.5 text-mineral-950 transition-colors"
          >
            <ChevronLeftIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={navigateNext}
            aria-label={viewMode === "month" ? "Nächster Monat" : "Nächste Woche"}
            className="rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 p-1.5 text-mineral-950 transition-colors"
          >
            <ChevronRightIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 sm:px-6 py-2.5 bg-stone-100/60 border-b border-stone-200/80 text-[11px] font-medium text-stone-700">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-mineral-200 border border-mineral-600/40" />
          Therme möglich (beide frei)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-mineral-600" />
          Termine {nameA || "Kalender 1"}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-copper-500" />
          Termine {nameB || "Kalender 2"}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-mineral-hatch border border-stone-300" />
          Belegt / kein ausreichendes Fenster
        </span>
      </div>

      {viewMode === "month" && (
        <div className="p-3 sm:p-4">
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2 mb-1.5">
            {WEEKDAY_LABELS.map((wd, idx) => (
              <div
                key={wd}
                className={`text-center text-[11px] font-semibold uppercase tracking-[0.12em] py-1 ${
                  idx >= 5 ? "text-copper-600" : "text-stone-600"
                }`}
              >
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {monthGridDays.map((day) => {
              const key = toDateKey(day);
              const summary = daysByKey[key];
              const inCurrentMonth = isSameMonth(day, cursorDate);
              const isToday = isSameDay(day, today);
              const isSelected = key === selectedDateKey;
              const isWeekendDay = day.getDay() === 0 || day.getDay() === 6;

              let tileClasses =
                "border-stone-200/80 bg-stone-100/40 text-stone-400 cursor-default";
              if (summary) {
                if (summary.status === "therme-ideal") {
                  tileClasses =
                    "border-mineral-400/55 bg-gradient-to-b from-mineral-50 to-mineral-100/55 text-mineral-950 hover:border-mineral-600 cursor-pointer";
                } else if (summary.status === "therme-ok") {
                  tileClasses =
                    "border-mineral-200 bg-mineral-50/70 text-mineral-950 hover:border-mineral-500 cursor-pointer";
                } else if (summary.status === "busy") {
                  tileClasses =
                    "border-stone-300/75 bg-mineral-hatch text-stone-700 hover:border-stone-400 cursor-pointer";
                } else {
                  tileClasses =
                    "border-stone-200/80 bg-stone-100/60 text-stone-500 hover:border-stone-300 cursor-pointer";
                }
              }

              return (
                <button
                  key={key}
                  type="button"
                  disabled={!summary}
                  onClick={() => summary && handleSelectDay(day)}
                  className={`relative min-h-[76px] sm:min-h-[96px] rounded-xl border p-1.5 sm:p-2.5 text-left flex flex-col justify-between transition-all ${tileClasses} ${
                    !inCurrentMonth && summary ? "opacity-75" : ""
                  } ${
                    isSelected
                      ? "ring-2 ring-copper-500 border-copper-500 shadow-soft z-10"
                      : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-1 w-full">
                    <span
                      className={`inline-flex items-center justify-center text-xs sm:text-sm font-semibold tabular-nums ${
                        isToday
                          ? "w-6 h-6 rounded-full bg-mineral-950 text-stone-50"
                          : isWeekendDay && summary
                            ? "text-copper-700"
                            : ""
                      }`}
                    >
                      {format(day, "d")}
                    </span>

                    {summary && (summary.eventsA.length > 0 || summary.eventsB.length > 0) && (
                      <span className="flex items-center gap-1 pt-0.5">
                        {summary.eventsA.length > 0 && (
                          <span
                            className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-mineral-600"
                            title={`${summary.eventsA.length} Termin(e) ${nameA}`}
                          />
                        )}
                        {summary.eventsB.length > 0 && (
                          <span
                            className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-copper-500"
                            title={`${summary.eventsB.length} Termin(e) ${nameB}`}
                          />
                        )}
                      </span>
                    )}
                  </div>

                  {summary?.bestSlot ? (
                    <div className="mt-1 space-y-0.5 w-full">
                      <span
                        className={`inline-block rounded-md px-1.5 py-0.5 text-[10px] sm:text-[11px] font-semibold leading-tight ${
                          summary.status === "therme-ideal"
                            ? "bg-mineral-700 text-stone-50"
                            : "bg-mineral-200/90 text-mineral-950"
                        }`}
                      >
                        {formatDurationCompact(summary.bestSlot.durationMinutes)} frei
                      </span>
                      <p className="hidden sm:block font-mono text-[10px] text-mineral-800 truncate tabular-nums">
                        {format(summary.bestSlot.start, "HH:mm")}–
                        {format(summary.bestSlot.end, "HH:mm")}
                      </p>
                    </div>
                  ) : summary ? (
                    <span className="text-[10px] text-stone-500 hidden sm:inline">
                      {summary.status === "filtered" ? "Werktag" : "Belegt"}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {viewMode === "week" && (
        <div className="p-3 sm:p-4 overflow-x-auto">
          <div className="min-w-[680px]">
            <div className="grid grid-cols-[52px_repeat(7,minmax(0,1fr))] gap-1.5 mb-2">
              <div />
              {weekDays.map((day) => {
                const key = toDateKey(day);
                const summary = daysByKey[key];
                const isSelected = key === selectedDateKey;
                const isToday = isSameDay(day, today);
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={!summary}
                    onClick={() => summary && handleSelectDay(day)}
                    className={`rounded-xl border px-2 py-2 text-center transition-all ${
                      isSelected
                        ? "border-copper-500 bg-copper-50/70 ring-1 ring-copper-400"
                        : summary?.bestSlot
                          ? "border-mineral-200 bg-mineral-50/70 hover:border-mineral-400"
                          : "border-stone-200 bg-stone-100/50"
                    } ${!summary ? "opacity-50 cursor-default" : "cursor-pointer"}`}
                  >
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-stone-600">
                      {format(day, "EEE", { locale: de })}
                    </span>
                    <span
                      className={`inline-flex items-center justify-center mt-0.5 text-sm font-display font-semibold tabular-nums ${
                        isToday
                          ? "w-6 h-6 rounded-full bg-mineral-950 text-stone-50"
                          : "text-mineral-950"
                      }`}
                    >
                      {format(day, "dd.MM.")}
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              className="grid grid-cols-[52px_repeat(7,minmax(0,1fr))] gap-1.5 relative"
              style={{ height: `${totalTimelineHours * 38}px` }}
            >
              <div className="relative select-none">
                {hourTicks.map((hr, idx) => (
                  <div
                    key={hr}
                    style={{ top: `${(idx / totalTimelineHours) * 100}%` }}
                    className="absolute right-2 -translate-y-1/2 font-mono text-[10px] text-stone-500 tabular-nums"
                  >
                    {String(hr).padStart(2, "0")}:00
                  </div>
                ))}
              </div>

              {weekDays.map((day) => {
                const key = toDateKey(day);
                const summary = daysByKey[key];
                const isSelected = key === selectedDateKey;
                const openH = parseHoursDecimal(settings.openTime);
                const closeH = parseHoursDecimal(settings.closeTime);

                const clampPct = (date: Date) => {
                  const h = toHoursDecimal(date);
                  const pct = ((h - timelineStartHour) / totalTimelineHours) * 100;
                  return Math.max(0, Math.min(100, pct));
                };

                const windowTopPct = Math.max(
                  0,
                  ((openH - timelineStartHour) / totalTimelineHours) * 100
                );
                const windowBottomPct = Math.min(
                  100,
                  ((closeH - timelineStartHour) / totalTimelineHours) * 100
                );

                return (
                  <div
                    key={key}
                    onClick={() => summary && handleSelectDay(day)}
                    className={`relative rounded-xl border overflow-hidden ${
                      isSelected
                        ? "border-copper-500 bg-stone-50"
                        : "border-stone-200 bg-stone-100/45"
                    } ${summary ? "cursor-pointer" : "opacity-45"}`}
                  >
                    {hourTicks.slice(1, -1).map((hr) => (
                      <div
                        key={hr}
                        style={{
                          top: `${((hr - timelineStartHour) / totalTimelineHours) * 100}%`,
                        }}
                        className="absolute inset-x-0 border-t border-stone-200/70 pointer-events-none"
                      />
                    ))}

                    <div
                      style={{
                        top: `${windowTopPct}%`,
                        height: `${Math.max(0, windowBottomPct - windowTopPct)}%`,
                      }}
                      className="absolute inset-x-0 bg-stone-50/85 pointer-events-none"
                    />

                    {summary?.freeSlots.map((slot) => {
                      const top = clampPct(slot.start);
                      const bottom = clampPct(slot.end);
                      const height = Math.max(4, bottom - top);
                      return (
                        <div
                          key={slot.id}
                          style={{ top: `${top}%`, height: `${height}%` }}
                          title={`Therme frei: ${format(slot.start, "HH:mm")} – ${format(
                            slot.end,
                            "HH:mm"
                          )}`}
                          className="absolute inset-x-1 z-20 rounded-lg bg-mineral-600/20 border border-mineral-600/55 px-1.5 py-1 overflow-hidden flex flex-col justify-center"
                        >
                          <span className="text-[10px] font-semibold text-mineral-950 leading-tight truncate">
                            Therme · {formatDurationCompact(slot.durationMinutes)}
                          </span>
                          <span className="font-mono text-[9px] text-mineral-800 truncate">
                            {format(slot.start, "HH:mm")}–{format(slot.end, "HH:mm")}
                          </span>
                        </div>
                      );
                    })}

                    {summary?.eventsA.map((ev) => {
                      const dayStart = parseTimeOnDay(day, "00:00");
                      const dayEnd = addDays(dayStart, 1);
                      const s = ev.start < dayStart ? dayStart : ev.start;
                      const e = ev.end > dayEnd ? dayEnd : ev.end;
                      const top = clampPct(s);
                      const bottom = ev.end >= dayEnd ? 100 : clampPct(e);
                      const height = Math.max(3, bottom - top);
                      return (
                        <div
                          key={ev.id}
                          style={{ top: `${top}%`, height: `${height}%` }}
                          title={`${nameA}: ${ev.title}`}
                          className="absolute left-1 right-[51%] z-10 rounded-md bg-mineral-700/80 text-stone-50 px-1 py-0.5 overflow-hidden"
                        >
                          <span className="block text-[9px] font-medium leading-tight truncate">
                            {ev.title}
                          </span>
                        </div>
                      );
                    })}

                    {summary?.eventsB.map((ev) => {
                      const dayStart = parseTimeOnDay(day, "00:00");
                      const dayEnd = addDays(dayStart, 1);
                      const s = ev.start < dayStart ? dayStart : ev.start;
                      const e = ev.end > dayEnd ? dayEnd : ev.end;
                      const top = clampPct(s);
                      const bottom = ev.end >= dayEnd ? 100 : clampPct(e);
                      const height = Math.max(3, bottom - top);
                      return (
                        <div
                          key={ev.id}
                          style={{ top: `${top}%`, height: `${height}%` }}
                          title={`${nameB}: ${ev.title}`}
                          className="absolute left-[51%] right-1 z-10 rounded-md bg-copper-500/85 text-stone-50 px-1 py-0.5 overflow-hidden"
                        >
                          <span className="block text-[9px] font-medium leading-tight truncate">
                            {ev.title}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
