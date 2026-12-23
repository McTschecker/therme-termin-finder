export type CalendarSource = "a" | "b";

export interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  isAllDay: boolean;
  source: CalendarSource;
  location?: string;
}

export interface ParsedCalendar {
  name: string;
  fileName: string;
  events: CalendarEvent[];
  rawEventCount: number;
  warnings: string[];
}

export type ThermePreset = "klassisch" | "ganztag" | "feierabend" | "wochenende" | "custom";

export interface ThermeSettings {
  rangeDays: 14 | 28 | 56 | 90;
  minDurationMinutes: number;
  openTime: string; // "HH:MM"
  closeTime: string; // "HH:MM"
  bufferMinutes: number;
  onlyWeekends: boolean;
  preset: ThermePreset;
}

export interface TimeRange {
  start: Date;
  end: Date;
}

export type SlotQuality = "ganztag" | "halbtag" | "abend" | "fenster";

export interface ThermeSlot {
  id: string;
  dateKey: string; // "YYYY-MM-DD"
  start: Date;
  end: Date;
  durationMinutes: number;
  isWeekend: boolean;
  quality: SlotQuality;
  label: string;
  score: number;
}

export type DayStatus = "therme-ideal" | "therme-ok" | "busy" | "filtered";

export interface DaySummary {
  date: Date;
  dateKey: string;
  isWeekend: boolean;
  eventsA: CalendarEvent[];
  eventsB: CalendarEvent[];
  busyA: TimeRange[];
  busyB: TimeRange[];
  freeSlots: ThermeSlot[];
  bestSlot: ThermeSlot | null;
  status: DayStatus;
}
