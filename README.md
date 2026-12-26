# RigRescue — Highway Truck Mechanic

> 24×7 highway truck breakdown assistance platform: request verified mechanics, evaluate e-way bill expiry risk, compare transparent repair estimates with booking commission, and explore 5+ highway services.

Built by **REEL2APP AUTOPILOT** (`r2a-20261226-008f7b3b`).

## Attribution & Note

Original clean-room implementation inspired by the **Truck Mechanic App** concept shared by **@kartikmittal0531** ([source Reel](https://www.instagram.com/reel/DhX0by3tOzT/)). See [PRD.md](./PRD.md) for verified observations, inferences, and unknowns.

> **Demo Directory Notice**: Mechanic listings, ratings, masked phone numbers, and dispatch status transitions run locally in your browser using sample demo data (`localStorage`). No live GPS dispatch backend or payment gateway is connected.

## Features

- **24×7 Emergency Request Flow**: Select truck axle type (`6-Whl` to `16-Whl Trailer` / `Container`), breakdown service, highway corridor + KM marker, and contact name/notes with strict input validation.
- **E-Way Bill Expiry Risk Calculator**: Enter hours remaining on the e-way bill to surface `CRITICAL`, `ELEVATED`, or `SAFE` dispatch priority warnings.
- **Verified Mechanics Directory**: Filter by service, corridor, 24×7 availability, and search query; sort by Nearest, Fastest ETA, Highest Rated, or Lowest Estimate; open full partner detail modal with itemized estimate + **8% booking commission** breakdown.
- **Live Dispatch Tracker**: Create requests, advance status (`Requested → Assigned → En Route → Arrived → Completed`), cancel, and export/import validated JSON backups.
- **5+ Highway Services Ecosystem**: Towing, Tyre Puncture, Battery Help, Electrician, Engine Breakdown, and Coolant & Fuel.
- **Hardened & Accessible**: Strict CSP (`default-src 'self'`, `object-src 'none'`), inline SVG favicon, zero `innerHTML`/`eval`, dark/light theme, keyboard focus rings, ARIA labels, and responsive layouts (`390px`–`1280px`).

## Commands

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run test
npm run build
```

## License

MIT
