"use client";

import React, { useEffect, useMemo, useState } from "react";
import { addDays, startOfDay } from "date-fns";
import { computeAvailability, toDateKey } from "@/lib/availability";
import { parseIcsContent } from "@/lib/icsParser";
import { generateSampleCalendars } from "@/lib/sampleCalendars";
import type { CalendarSource, ParsedCalendar, ThermeSettings } from "@/lib/types";
import { CalendarView } from "./CalendarView";
import { DayDetailPanel } from "./DayDetailPanel";
import { FilterBar } from "./FilterBar";
import { ShieldCheckIcon, SparkleIcon, ThermalWavesIcon } from "./Icons";
import { RecommendationsStrip } from "./RecommendationsStrip";
import { UploadPanel } from "./UploadPanel";

const DEFAULT_SETTINGS: ThermeSettings = {
  rangeDays: 28,
  minDurationMinutes: 240,
  openTime: "09:00",
  closeTime: "22:00",
  bufferMinutes: 30,
  onlyWeekends: false,
  preset: "klassisch",
};

interface RawCalendarState {
  text: string;
  fileName: string;
}

export function ThermeFinderApp() {
  const [rangeStart] = useState<Date>(() => startOfDay(new Date()));
  const [settings, setSettings] = useState<ThermeSettings>(DEFAULT_SETTINGS);

  const [rawA, setRawA] = useState<RawCalendarState | null>(null);
  const [rawB, setRawB] = useState<RawCalendarState | null>(null);
  const [inputA, setNameA] = useState("");
  const [inputB, setNameB] = useState("");
  const nameA = inputA.trim() || "Person 1";
  const nameB = inputB.trim() || "Person 2";
  const [errorA, setErrorA] = useState<string | null>(null);
  const [errorB, setErrorB] = useState<string | null>(null);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => toDateKey(new Date()));

  const windowEnd = useMemo(
    () => addDays(rangeStart, settings.rangeDays + 1),
    [rangeStart, settings.rangeDays]
  );

  const calA: ParsedCalendar | null = useMemo(() => {
    if (!rawA) return null;
    try {
      return parseIcsContent(rawA.text, {
        source: "a",
        fileName: rawA.fileName,
        defaultName: "Kalender 1",
        windowStart: rangeStart,
        windowEnd,
      });
    } catch {
      return null;
    }
  }, [rawA, rangeStart, windowEnd]);

  const calB: ParsedCalendar | null = useMemo(() => {
    if (!rawB) return null;
    try {
      return parseIcsContent(rawB.text, {
        source: "b",
        fileName: rawB.fileName,
        defaultName: "Kalender 2",
        windowStart: rangeStart,
        windowEnd,
      });
    } catch {
      return null;
    }
  }, [rawB, rangeStart, windowEnd]);

  const availability = useMemo(() => {
    if (!calA || !calB) return null;
    return computeAvailability(calA.events, calB.events, rangeStart, settings);
  }, [calA, calB, rangeStart, settings]);

  useEffect(() => {
    if (!availability) return;
    const currentValid = Boolean(availability.daysByKey[selectedDateKey]);
    if (
      !currentValid ||
      (availability.topSlots.length > 0 && !availability.daysByKey[selectedDateKey]?.bestSlot)
    ) {
      if (availability.topSlots.length > 0) {
        setSelectedDateKey(availability.topSlots[0].dateKey);
      } else if (availability.days.length > 0) {
        setSelectedDateKey(availability.days[0].dateKey);
      }
    }
  }, [availability, selectedDateKey]);

  const readFileAndLoad = async (source: CalendarSource, file: File) => {
    const setErr = source === "a" ? setErrorA : setErrorB;
    setErr(null);

    try {
      const text = await file.text();
      parseIcsContent(text, {
        source,
        fileName: file.name,
        defaultName: source === "a" ? "Kalender 1" : "Kalender 2",
        windowStart: rangeStart,
        windowEnd,
      });

      if (source === "a") {
        setRawA({ text, fileName: file.name });
      } else {
        setRawB({ text, fileName: file.name });
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Die Datei konnte nicht gelesen werden.";
      setErr(msg);
    }
  };

  const handleFilesSelected = async (
    target: CalendarSource | "auto",
    files: FileList | File[]
  ) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    if (target === "auto" && fileArray.length >= 2) {
      await Promise.all([
        readFileAndLoad("a", fileArray[0]),
        readFileAndLoad("b", fileArray[1]),
      ]);
      return;
    }

    const resolvedTarget: CalendarSource = target === "auto" ? "a" : target;
    await readFileAndLoad(resolvedTarget, fileArray[0]);
  };

  const handleClear = (source: CalendarSource) => {
    if (source === "a") {
      setRawA(null);
      setErrorA(null);
      setNameA("");
    } else {
      setRawB(null);
      setErrorB(null);
      setNameB("");
    }
  };

  const handleLoadSample = () => {
    const { icsA, icsB } = generateSampleCalendars(rangeStart);
    setErrorA(null);
    setErrorB(null);
    setRawA({ text: icsA, fileName: "beispiel-lisa.ics" });
    setRawB({ text: icsB, fileName: "beispiel-jonas.ics" });
    setNameA("Lisa");
    setNameB("Jonas");
  };

  const bothLoaded = Boolean(calA && calB && availability);
  const selectedSummary = availability?.daysByKey[selectedDateKey] ?? null;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-stone-300/70 bg-stone-50/75 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-mineral-950 text-stone-50 flex items-center justify-center shrink-0 shadow-soft">
              <ThermalWavesIcon className="w-6 h-6 text-copper-400" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-copper-600">
                Gemeinsame Auszeit planen
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-mineral-950">
                Therme-Termin-Finder
              </h1>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 self-start sm:self-auto rounded-full border border-mineral-200 bg-mineral-50/80 px-3.5 py-1.5 text-xs font-medium text-mineral-800">
            <ShieldCheckIcon className="w-4 h-4 text-mineral-600 shrink-0" />
            <span>100 % privat · Verarbeitung nur in deinem Browser</span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <div className="max-w-2xl">
          <p className="text-sm sm:text-base text-stone-700 leading-relaxed">
            Ladet eure beiden{" "}
            <code className="font-mono text-xs bg-stone-200/70 px-1.5 py-0.5 rounded">.ics</code>
            -Kalender hoch. Die App vergleicht alle Termine inklusive Serientermine &amp;
            Pufferzeiten und zeigt euch auf einen Blick, wann ihr gemeinsam in die Therme könnt.
          </p>
        </div>

        <UploadPanel
          calA={calA}
          calB={calB}
          nameA={inputA}
          nameB={inputB}
          errorA={errorA}
          errorB={errorB}
          onNameChange={(src, val) => (src === "a" ? setNameA(val) : setNameB(val))}
          onFilesSelected={handleFilesSelected}
          onClearCalendar={handleClear}
          onLoadSample={handleLoadSample}
        />

        {!bothLoaded && (
          <section className="rounded-2xl border border-stone-300/80 bg-stone-50/85 p-8 sm:p-12 text-center shadow-soft space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-mineral-100 text-mineral-700 flex items-center justify-center">
              <ThermalWavesIcon className="w-6 h-6" />
            </div>
            <div className="max-w-md mx-auto space-y-1.5">
              <h2 className="font-display text-xl sm:text-2xl font-medium text-mineral-950">
                {calA || calB
                  ? "Noch ein zweiter Kalender fehlt"
                  : "Bereit für euren nächsten Thermenbesuch"}
              </h2>
              <p className="text-sm text-stone-600 leading-relaxed">
                {calA || calB
                  ? "Ladet jetzt noch die zweite .ics-Datei hoch, damit wir eure freien Zeitfenster abgleichen können."
                  : "Zieht oben zwei .ics-Dateien hinein – oder probiert den Ablauf sofort mit realistischen Beispieldaten aus."}
              </p>
            </div>
            {!calA && !calB && (
              <div>
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="inline-flex items-center gap-2 rounded-full bg-mineral-950 hover:bg-mineral-800 text-stone-50 px-5 py-2.5 text-sm font-medium shadow-soft transition-colors"
                >
                  <SparkleIcon className="w-4 h-4 text-copper-400" />
                  Beispieldaten laden &amp; Kalenderansicht ansehen
                </button>
              </div>
            )}
          </section>
        )}

        {bothLoaded && availability && (
          <div className="space-y-6">
            <h2 className="font-display text-2xl break-words">Gemeinsame Termine für {nameA} und {nameB}</h2>
            <FilterBar settings={settings} onChange={setSettings} />

            <RecommendationsStrip
              slots={availability.topSlots}
              totalCount={availability.allSlots.length}
              selectedDateKey={selectedDateKey}
              nameA={nameA}
              nameB={nameB}
              onSelectDay={setSelectedDateKey}
            />

            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-5 items-start">
              <CalendarView
                daysByKey={availability.daysByKey}
                rangeStart={rangeStart}
                selectedDateKey={selectedDateKey}
                settings={settings}
                nameA={nameA}
                nameB={nameB}
                onSelectDateKey={setSelectedDateKey}
              />

              <DayDetailPanel summary={selectedSummary} nameA={nameA} nameB={nameB} />
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-stone-300/60 mt-12 py-6 px-4 sm:px-6 lg:px-8 text-center text-xs text-stone-600">
        Therme-Termin-Finder · Läuft vollständig lokal im Browser ohne Server-Upload · Bereit für
        Vercel
      </footer>
    </div>
  );
}
