"use client";

import React, { useRef, useState } from "react";
import type { CalendarSource, ParsedCalendar } from "@/lib/types";
import { CloseIcon, SparkleIcon, UploadCloudIcon } from "./Icons";

interface UploadPanelProps {
  calA: ParsedCalendar | null;
  calB: ParsedCalendar | null;
  nameA: string;
  nameB: string;
  errorA: string | null;
  errorB: string | null;
  onNameChange: (source: CalendarSource, name: string) => void;
  onFilesSelected: (target: CalendarSource | "auto", files: FileList | File[]) => void;
  onClearCalendar: (source: CalendarSource) => void;
  onLoadSample: () => void;
}

interface DropSlotProps {
  source: CalendarSource;
  calendar: ParsedCalendar | null;
  displayName: string;
  error: string | null;
  accentLabel: string;
  placeholderName: string;
  onNameChange: (name: string) => void;
  onFileDrop: (files: FileList | File[]) => void;
  onClear: () => void;
}

function DropSlot({
  source,
  calendar,
  displayName,
  error,
  accentLabel,
  placeholderName,
  onNameChange,
  onFileDrop,
  onClear,
}: DropSlotProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const isA = source === "a";
  const dotClass = isA ? "bg-mineral-600" : "bg-copper-500";
  const ringClass = isA
    ? "border-mineral-600/40 bg-mineral-50/70"
    : "border-copper-500/45 bg-copper-50/70";
  const loadedBgClass = isA
    ? "border-mineral-600/25 bg-mineral-50/45"
    : "border-copper-500/25 bg-copper-50/45";
  const badgeClass = isA
    ? "bg-mineral-100 text-mineral-800 border-mineral-200"
    : "bg-copper-100 text-copper-700 border-copper-200";

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files?.length) {
          onFileDrop(e.dataTransfer.files);
        }
      }}
      className={`relative rounded-2xl border transition-all duration-200 p-4 sm:p-5 ${
        isDragging
          ? `${ringClass} border-dashed scale-[1.01] shadow-soft`
          : calendar
            ? `${loadedBgClass} shadow-soft`
            : "border-stone-300/90 bg-stone-50/90 hover:border-stone-400"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".ics,text/calendar"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            onFileDrop(e.target.files);
            e.target.value = "";
          }
        }}
      />

      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotClass}`} />
          <span className="truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-600">
            {displayName.trim() ? "Kalender von " + displayName.trim() : accentLabel}
          </span>
        </div>

        {calendar && (
          <button
            type="button"
            onClick={onClear}
            title="Kalender entfernen"
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-stone-600 hover:text-stone-800 hover:bg-stone-200/70 transition-colors"
          >
            <CloseIcon className="w-3.5 h-3.5" />
            Entfernen
          </button>
        )}
      </div>

      <div className="mb-3">
        <label className="block mb-1 text-sm font-medium text-mineral-950" htmlFor={`cal-name-${source}`}>
          Name der {isA ? "ersten" : "zweiten"} Person (optional)
        </label>
        <input
          id={`cal-name-${source}`}
          type="text"
          maxLength={40}
          autoComplete="off"
          value={displayName}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder={placeholderName}
          className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-base text-mineral-950 placeholder:text-stone-500 focus:outline-mineral-600"
        />
      </div>

      {calendar ? (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeClass}`}
            >
              {calendar.events.length} Termine im Zeitraum
            </span>
            <span className="text-xs text-stone-600 truncate max-w-[200px]" title={calendar.fileName}>
              {calendar.fileName}
            </span>
          </div>

          {calendar.warnings.length > 0 && (
            <p className="text-xs text-copper-700 bg-copper-100/70 rounded-lg px-2.5 py-1.5">
              {calendar.warnings[0]}
            </p>
          )}

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="text-xs font-medium text-mineral-700 hover:text-mineral-950 underline underline-offset-4 decoration-stone-300 hover:decoration-mineral-600 transition-colors"
          >
            Andere .ics-Datei wählen
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full rounded-xl border border-dashed border-stone-300 bg-stone-100/60 hover:bg-stone-100 hover:border-stone-400 transition-colors px-4 py-4 text-left flex items-center gap-3.5 group"
        >
          <span
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:-translate-y-0.5 ${
              isA ? "bg-mineral-100 text-mineral-700" : "bg-copper-100 text-copper-600"
            }`}
          >
            <UploadCloudIcon className="w-5 h-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-mineral-950">
              .ics-Datei hier ablegen
            </span>
            <span className="block text-xs text-stone-600 mt-0.5">
              oder klicken zum Auswählen (Apple, Google, Outlook)
            </span>
          </span>
        </button>
      )}

      {error && (
        <p className="mt-2.5 text-xs font-medium text-copper-700 bg-copper-100/80 border border-copper-200 rounded-lg px-3 py-2">
          {error}
        </p>
      )}
    </div>
  );
}

export function UploadPanel({
  calA,
  calB,
  nameA,
  nameB,
  errorA,
  errorB,
  onNameChange,
  onFilesSelected,
  onClearCalendar,
  onLoadSample,
}: UploadPanelProps) {
  const [showHelp, setShowHelp] = useState(false);

  return (
    <section className="animate-rise space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <DropSlot
          source="a"
          calendar={calA}
          displayName={nameA}
          error={errorA}
          accentLabel="Erster Kalender"
          placeholderName="z. B. Lisa"
          onNameChange={(val) => onNameChange("a", val)}
          onFileDrop={(files) => onFilesSelected(files.length > 1 ? "auto" : "a", files)}
          onClear={() => onClearCalendar("a")}
        />
        <DropSlot
          source="b"
          calendar={calB}
          displayName={nameB}
          error={errorB}
          accentLabel="Zweiter Kalender"
          placeholderName="z. B. Jonas"
          onNameChange={(val) => onNameChange("b", val)}
          onFileDrop={(files) => onFilesSelected(files.length > 1 ? "auto" : "b", files)}
          onClear={() => onClearCalendar("b")}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-1.5 rounded-full bg-mineral-950 text-stone-50 hover:bg-mineral-800 px-3.5 py-1.5 text-xs font-medium shadow-xs transition-colors"
          >
            <SparkleIcon className="w-3.5 h-3.5 text-copper-400" />
            {calA || calB ? "Beispieldaten neu laden" : "Mit Beispieldaten testen"}
          </button>

          <button
            type="button"
            onClick={() => setShowHelp((v) => !v)}
            className="text-xs font-medium text-stone-600 hover:text-mineral-950 underline underline-offset-4 decoration-stone-300 transition-colors"
          >
            {showHelp ? "Anleitung ausblenden" : "Wie exportiere ich meine .ics-Datei?"}
          </button>
        </div>

        <p className="text-xs text-stone-600">
          Tipp: Du kannst auch zwei <code className="font-mono text-[11px]">.ics</code>-Dateien
          gleichzeitig per Drag &amp; Drop hineinziehen.
        </p>
      </div>

      {showHelp && (
        <div className="rounded-2xl border border-stone-300/80 bg-stone-50/90 p-4 text-xs text-stone-700 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <p className="font-semibold text-mineral-950 mb-1">Apple Kalender (Mac)</p>
            <p className="leading-relaxed">
              Kalender in der Seitenleiste auswählen → <strong>Ablage → Exportieren → Exportieren…</strong>{" "}
              und als <code className="font-mono">.ics</code> sichern.
            </p>
          </div>
          <div>
            <p className="font-semibold text-mineral-950 mb-1">Google Kalender</p>
            <p className="leading-relaxed">
              Zahnrad-Menü → <strong>Einstellungen → Importieren &amp; Exportieren → Exportieren</strong>.
              Aus der ZIP-Datei die gewünschte <code className="font-mono">.ics</code> nehmen.
            </p>
          </div>
          <div>
            <p className="font-semibold text-mineral-950 mb-1">Outlook / Webmail</p>
            <p className="leading-relaxed">
              Kalenderansicht öffnen → <strong>Kalender teilen / veröffentlichen</strong> → Link als{" "}
              <code className="font-mono">.ics</code> herunterladen.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
