"use client";

import React from "react";
import type { ThermePreset, ThermeSettings } from "@/lib/types";
import { ClockIcon } from "./Icons";

interface FilterBarProps {
  settings: ThermeSettings;
  onChange: (next: ThermeSettings) => void;
}

const PRESETS: { id: Exclude<ThermePreset, "custom">; label: string; apply: Partial<ThermeSettings> }[] = [
  {
    id: "klassisch",
    label: "Klassisch (ab 4 Std.)",
    apply: {
      minDurationMinutes: 240,
      openTime: "09:00",
      closeTime: "22:00",
      onlyWeekends: false,
      preset: "klassisch",
    },
  },
  {
    id: "ganztag",
    label: "Tagesausflug (ab 7 Std.)",
    apply: {
      minDurationMinutes: 420,
      openTime: "09:00",
      closeTime: "22:00",
      onlyWeekends: false,
      preset: "ganztag",
    },
  },
  {
    id: "feierabend",
    label: "Feierabend-Therme",
    apply: {
      minDurationMinutes: 180,
      openTime: "17:00",
      closeTime: "22:30",
      onlyWeekends: false,
      preset: "feierabend",
    },
  },
  {
    id: "wochenende",
    label: "Nur Wochenende",
    apply: {
      minDurationMinutes: 240,
      openTime: "09:00",
      closeTime: "22:00",
      onlyWeekends: true,
      preset: "wochenende",
    },
  },
];

const HOURS_OPTIONS = [
  "07:00",
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "14:00",
  "16:00",
  "17:00",
  "18:00",
  "19:00",
  "20:00",
  "21:00",
  "22:00",
  "22:30",
  "23:00",
  "23:30",
];

export function FilterBar({ settings, onChange }: FilterBarProps) {
  const updateCustom = (patch: Partial<ThermeSettings>) => {
    onChange({
      ...settings,
      ...patch,
      preset: "custom",
    });
  };

  return (
    <section className="animate-rise-delay-1 rounded-2xl border border-stone-300/80 bg-stone-50/90 shadow-soft p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.13em] text-stone-600">
          <ClockIcon className="w-4 h-4 text-mineral-600" />
          <span>Wunschrahmen für eure Therme</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((preset) => {
            const active = settings.preset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange({ ...settings, ...preset.apply })}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                  active
                    ? "bg-mineral-700 text-stone-50 shadow-xs"
                    : "bg-stone-100 text-stone-700 hover:bg-stone-200 border border-stone-300/70"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-1">
        <div>
          <label className="block text-[11px] font-medium text-stone-600 mb-1" htmlFor="rangeDays">
            Suchzeitraum
          </label>
          <select
            id="rangeDays"
            value={settings.rangeDays}
            onChange={(e) =>
              onChange({
                ...settings,
                rangeDays: Number(e.target.value) as ThermeSettings["rangeDays"],
              })
            }
            className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm text-mineral-950 focus:border-mineral-600 focus:outline-hidden"
          >
            <option value={14}>Nächste 2 Wochen</option>
            <option value={28}>Nächste 4 Wochen</option>
            <option value={56}>Nächste 8 Wochen</option>
            <option value={90}>Nächste 3 Monate</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-stone-600 mb-1" htmlFor="minDuration">
            Mindestaufenthalt
          </label>
          <select
            id="minDuration"
            value={settings.minDurationMinutes}
            onChange={(e) => updateCustom({ minDurationMinutes: Number(e.target.value) })}
            className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm text-mineral-950 focus:border-mineral-600 focus:outline-hidden"
          >
            <option value={120}>Mind. 2 Stunden</option>
            <option value={180}>Mind. 3 Stunden</option>
            <option value={240}>Mind. 4 Stunden</option>
            <option value={300}>Mind. 5 Stunden</option>
            <option value={360}>Mind. 6 Stunden</option>
            <option value={420}>Mind. 7 Stunden</option>
            <option value={480}>Mind. 8 Stunden</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-stone-600 mb-1" htmlFor="openTime">
            Frühester Start
          </label>
          <select
            id="openTime"
            value={settings.openTime}
            onChange={(e) => updateCustom({ openTime: e.target.value })}
            className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm font-mono text-mineral-950 focus:border-mineral-600 focus:outline-hidden"
          >
            {HOURS_OPTIONS.slice(0, 12).map((h) => (
              <option key={h} value={h}>
                {h} Uhr
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-stone-600 mb-1" htmlFor="closeTime">
            Spätestes Ende
          </label>
          <select
            id="closeTime"
            value={settings.closeTime}
            onChange={(e) => updateCustom({ closeTime: e.target.value })}
            className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm font-mono text-mineral-950 focus:border-mineral-600 focus:outline-hidden"
          >
            {HOURS_OPTIONS.slice(6).map((h) => (
              <option key={h} value={h}>
                {h} Uhr
              </option>
            ))}
          </select>
        </div>

        <div className="col-span-2 sm:col-span-1">
          <label className="block text-[11px] font-medium text-stone-600 mb-1" htmlFor="bufferMinutes">
            Anfahrtspuffer
          </label>
          <select
            id="bufferMinutes"
            value={settings.bufferMinutes}
            onChange={(e) => onChange({ ...settings, bufferMinutes: Number(e.target.value) })}
            className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm text-mineral-950 focus:border-mineral-600 focus:outline-hidden"
          >
            <option value={0}>Kein Puffer</option>
            <option value={15}>± 15 Min. Puffer</option>
            <option value={30}>± 30 Min. Puffer</option>
            <option value={60}>± 60 Min. Puffer</option>
          </select>
        </div>
      </div>

      <div className="flex items-center justify-between pt-1 border-t border-stone-200/80">
        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={settings.onlyWeekends}
            onChange={(e) => updateCustom({ onlyWeekends: e.target.checked })}
            className="h-4 w-4 rounded border-stone-300 text-mineral-700 focus:ring-mineral-600 accent-[#1E6459]"
          />
          <span className="text-xs font-medium text-stone-700">
            Nur Wochenenden (Samstag &amp; Sonntag) berücksichtigen
          </span>
        </label>
      </div>
    </section>
  );
}
