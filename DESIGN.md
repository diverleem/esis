# DESIGN.md - E.S.I.S (Electronic Smoking Identification System)

## Product & Audience

Web application for campus laboratory administrators and field staff at Pusat Laboratorium Terpadu (PLT) to monitor CCTV streams, review smoking violation detections, and issue warning letters.

## Design Read & Dials

Reading this as: operational campus VMS dashboard for lab administrators and staff, in a clean academic-utility style, dial `ENERGY 1 / RHYTHM 2 / MOTION 1`.

- **ENERGY 1 (Calm)**: Prioritizes legibility, clear status signals, and low visual noise during continuous CCTV and incident monitoring.
- **RHYTHM 2 (Balanced)**: Consistent cards and borders with deliberate variation across video walls, operational metrics, and incident logs.
- **MOTION 1 (Minimal)**: Subtle hover and transition feedback only; no decorative loops, pulsing static indicators, or bouncing badges.

## Palette (R-29)

- **Light surfaces**: `#F8FAFC` (canvas), `#FFFFFF` (cards/surfaces), `#E2E8F0` (borders), `#0F172A` (primary text), `#475569` / `#64748B` (secondary text >= 4.5:1 contrast).
- **Dark surfaces**: `#0A0A0A` (canvas), `#171717` (cards/surfaces), `#262626` (borders), `#F8FAFC` (primary text), `#CBD5E1` (secondary text).
- **Single Brand Accent**: `#1D4ED8` (blue-700, hover `#1E40AF`) for primary CTAs, active navigation, and focus indicators.
- **Semantic Status Colors**: Used strictly for real system states (emerald for connected/verified, amber for pending review, rose for violation alerts and destructive confirmation).

## Typography (R-06)

- **UI Sans**: `Plus Jakarta Sans` - clear humanist proportions for Indonesian operational labels, tables, and mobile readability.
- **Technical Mono**: `IBM Plex Mono` - reserved strictly for camera IPs, NIM/file IDs, and timestamps.

## Layout & Mobile Principles (R-03)

- Desktop uses a collapsible left sidebar and top bar.
- Mobile (`< 1024px`) reflows to a compact top header, a fixed bottom navigation bar (`env(safe-area-inset-bottom)` aware) for primary routes, and card-list layouts instead of wide horizontal tables.
- Minimum interactive touch target size is `44x44px` on mobile controls.
