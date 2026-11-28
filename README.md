# MediGuide AI — Bengaluru

**Live demo:** https://mediguide.manus.space/

MediGuide AI is a healthcare-navigation web app for **Bengaluru, India**. It helps people describe symptoms to an AI assistant, understand which medical speciality may be relevant, and find nearby clinics, hospitals, diagnostic centres and pharmacies with Google Maps directions.

> **Not medical advice.** This demo is for information and portfolio purposes only. It does not diagnose, prescribe or replace a qualified clinician. **In an emergency call 112 (India).**
>
> **Data notice.** Bengaluru listings come from **OpenStreetMap** (© OpenStreetMap contributors, ODbL). They are community-sourced, **may be incomplete or outdated, and are not independently verified**. A speciality tag describes the facility in the source data; it does not confirm which doctors work there or their qualifications. MediGuide does not list individual doctors, ratings, availability or bookings.

## Screenshots

| Home | AI assistant |
|---|---|
| ![Home](docs/screenshots/home.png) | ![Assistant](docs/screenshots/assistant.png) |
| **Facility directory** | **Find a doctor (speciality + locality)** |
| ![Facilities](docs/screenshots/facilities.png) | ![Doctors](docs/screenshots/doctors.png) |
| **Emergency (Call 112)** | **Data sources & status** |
| ![Emergency](docs/screenshots/emergency.png) | ![Sources](docs/screenshots/sources.png) |

## Features

- **AI symptom assistant** – asks follow-up questions, flags emergency warning signs, gives cautious guidance and a "Suggested speciality"; never a diagnosis or medicine.
- **Live Bengaluru directory** – ~3,500 OSM listings (hospitals, clinics, diagnostics, pharmacies) with search, filters, pagination and a map; restricted to the Bengaluru Urban boundary by point-in-polygon check.
- **Find a Doctor** – choose a speciality and optional locality; shows matching OSM-tagged clinics/hospitals (name, address, phone if mapped, source) with Google Maps directions, plus an external Google Maps "doctors in <locality>" search and links to official registers (NMC/NMR).
- **Directions** – Google Maps directions to each listing's exact coordinates; name-based search fallback when coordinates are missing.
- **Emergency page** – prominent `tel:112`; no unverified hospitals, beds or distances.
- **Data governance** – scheduled/manual refresh with failure and staleness reporting, source registry page, user reports of incorrect listings.
- **Health summary** generator.
- **Demo mode** – fictional data isolated under `/demo/*` behind a clear banner.

## Tech stack

React 19, Vite, Tailwind CSS 4, shadcn/ui, wouter, framer-motion, TanStack Query, tRPC 11, Express, Drizzle ORM (MySQL), TypeScript, OpenStreetMap Overpass API, Playwright (testing).

## Setup

Requirements: Node 20+, pnpm, a MySQL database.

```bash
pnpm install
cp .env.example .env     # fill in your own values
pnpm db:push             # create tables
pnpm dev                 # http://localhost:3000
pnpm check               # type-check
pnpm build && pnpm start # production build
```

The directory is populated on first run by ingesting OpenStreetMap data via Overpass (refresh limited to once per ~20 hours). The AI assistant and sign-in rely on the Manus platform runtime (`MANUS_API_URL`/`MANUS_API_KEY`, OAuth); without those, the AI chat and login will not work locally, while the directory, doctor search and emergency pages do.

## Data sources

See [`SOURCES_RESEARCH.md`](SOURCES_RESEARCH.md). OpenStreetMap is connected. ABDM HFR, NMR/HPR and booking/bed data are blocked pending credentials/approval; NMC is manual-lookup only. Google Places API is **not** integrated; Google Maps is used only through plain external links, with no scraping.

## License / attribution

Map and listing data © OpenStreetMap contributors, available under the [ODbL](https://www.openstreetmap.org/copyright).
