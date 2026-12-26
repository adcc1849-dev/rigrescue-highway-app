# Product Requirements Document — RigRescue (Highway Truck Mechanic)

- **Project ID**: `r2a-20261226-008f7b3b`
- **Slug**: `rigrescue-highway-app`
- **Source Reel URL**: https://www.instagram.com/reel/DhX0by3tOzT/
- **Creator Attribution**: `@kartikmittal0531` (`𝗞𝗮𝗿𝘁𝗶𝗸 𝗠𝗶𝘁𝘁𝗮𝗹 ♥️`, published `2026-12-25T12:51:35.000Z`, caption `"comment for growth"`)
- **Target Account Discrepancy Note**: This Reel URL was supplied directly by the user. Its creator is **`@kartikmittal0531`**, NOT the previously configured target **`@uvichar_`** (which was only referenced in a viewer comment).
- **Licensing Notice**: Original clean-room implementation inspired by the highway truck breakdown concept demonstrated in the Reel. All code, copy, partner names, and design assets are independently authored and MIT-licensed.

## Observations (Directly Verified From Reel)

- **Host-verified screenshot (`final_step_14.png`)**:
  - Account `@kartikmittal0531`, caption `"comment for growth"`, `20h`, `643` likes, `44` comments.
  - Video slide explicitly shows `"Not just Mechanics only"` (struck through), `"In the future 5+ Services"`, tiles for **Towing**, **Tyre Puncture**, **Battery Help**, **Electrician**, an animating 5th tile, and `"One-stop highway ecosystem"`.
- **Sequential frame inspection (read-only sandbox playback)**:
  - Concept titled **`TRUCK MECHANIC APP`** (`Concept mock-up · sample details`).
  - Risk framing: e-way bill expiry risk and delivery delay risk (*"Sirf truck repair ki baat nahi hai"*).
  - Request flow: `REQUEST MECHANIC` (`24×7`), live location, truck problem selector (e.g., `Engine Breakdown · 12-Whl`), nearby verified mechanics.
  - Partner detail screen: verified partner badge, mechanic phone number (masked), distance away, verified rating & completed job count, estimated charge range (₹), arrival ETA (mins).
  - Business model: `01 Booking Commission` (fee per completed repair job).

## Inferences (Architecture & UX Decisions)

- Fleet managers and highway truck drivers need a high-contrast, mobile-first emergency flow that surfaces e-way bill risk, ETA, and transparent cost estimates immediately.
- Modeling an 8% booking commission transparently inside each estimate directly reflects the Reel's demonstrated monetization model.
- Pure client-side persistence (`localStorage` + validated JSON backup) delivers a fast, zero-cost, offline-resilient MVP without storing real driver phone numbers or incurring paid backend charges.

## Unknowns & Limitations

- Audio narration (`Original audio`) could not be transcribed automatically; any spoken-only requirements are excluded until a transcript is supplied.
- Live GPS tracking, real-time mechanic dispatch, SMS/OTP authentication, payment settlement, and verified mechanic KYC require a backend API, database, Auth provider, and Google Maps Platform key (not mocked as live).
- All highway partner records in this MVP are clearly labeled **Sample Demo Directory** entries.

## Screens & Navigation

1. **Request Help (24×7)** — Vehicle type, service/problem, highway corridor + KM marker, e-way bill expiry risk evaluator, and instant matched mechanic preview.
2. **Mechanics** — Search, service filter, 24×7 filter, sort by Distance / ETA / Rating / Estimate, and interactive Mechanic Detail & Booking drawer.
3. **Dispatches** — Active breakdown tracker (`Requested → Assigned → En Route → Arrived → Completed`), spend & commission KPIs, cancel/advance demo controls, and JSON backup export/import.
4. **Services (5+)** — Highway ecosystem hub (**Towing**, **Tyre Puncture**, **Battery Help**, **Electrician**, **Engine Breakdown**, **Coolant & Fuel**).

## Responsive Behaviour

- Mobile (`390×844`): single-column stack, touch targets ≥ 44px, zero horizontal overflow.
- Tablet (`768×1024`): balanced 2-column grids.
- Desktop (`1280×800`): centered max-width workspace (`1160px`) with side-by-side panels.
