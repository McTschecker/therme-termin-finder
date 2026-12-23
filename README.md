# Therme-Termin-Finder

Eine schlanke, deutschsprachige Web-App, um zwei iCalendar-Dateien (`.ics`) abzugleichen und schnell gemeinsame freie Zeitfenster für den nächsten Thermenbesuch zu finden.

## Features

- **100 % lokal & privat**: Beide `.ics`-Dateien werden ausschließlich im Browser geparst (keine Server-Uploads, keine Datenbank).
- **Vollständige iCal-Unterstützung**: Verarbeitet Einzeltermine, ganztägige Termine, Zeitzonen (`TZID`, UTC) sowie wiederkehrende Serientermine (`RRULE`) inkl. Ausnahmen (`RECURRENCE-ID`).
- **Therme-spezifische Filter**: Presets (*Klassisch*, *Tagesausflug*, *Feierabend-Therme*, *Nur Wochenende*), Mindestaufenthalt, Öffnungszeiten, Anfahrtspuffer und Suchzeitraum (2 Wochen bis 3 Monate).
- **Monats- & Wochenansicht**: Übersichtlicher deutscher Kalender mit Tagesinspektor und direktem Vergleich beider Kalender.
- **`.ics`-Export**: Gefundene Therme-Termine lassen sich mit Titel und Ort direkt als `.ics`-Datei herunterladen.

## Lokal starten

```bash
npm install
npm run dev
```

Tests für Parser, Intervall-Matching und `.ics`-Export ausführen:

```bash
npm test
```

## Auf Vercel deployen

Das Projekt basiert auf Next.js (App Router) und benötigt keine Umgebungsvariablen:

1. Repository zu GitHub/GitLab/Bitbucket pushen.
2. Auf [vercel.com](https://vercel.com) **Add New Project** wählen und das Repository importieren.
3. Build-Einstellungen auf Standard belassen (`next build`) und **Deploy** klicken.
