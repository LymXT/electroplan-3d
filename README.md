# ElectroPlan 3D

Client-side single-page application for interactive 2D floor-plan drafting, 3D house & cable-route visualization, and deterministic electrical cable, breaker, RCD, and cost estimation (Ukrainian UI).

---

## Screenshots (Placeholders)

| 2D Floor Plan Editor | 3D House & Cable Routes | Bill of Materials & Estimate |
| :---: | :---: | :---: |
| `docs/screenshots/editor-2d.png` | `docs/screenshots/viewer-3d.png` | `docs/screenshots/estimate.png` |

---

## Quick Start

```bash
npm install
npm run dev
```

Additional commands:

```bash
npm run build     # Strict TypeScript check + production Vite bundle
npm run preview   # Serve the production build locally
npm test          # Run Vitest unit tests on geometry & calculation core
```

No backend, database, or external API keys are required — all project data and custom prices stay locally in the browser (`localStorage`) and can be exported/imported as JSON, CSV (UTF-8 with BOM for Excel), or PDF (`window.print()`).

---

## Tech Stack

- **Build & Core:** Vite 6, React 18, TypeScript (strict)
- **Styling & Icons:** Tailwind CSS 3, `lucide-react`
- **State Management:** `zustand` (single source of truth `Plan`, 30-step undo/redo history, debounced `localStorage` persistence)
- **3D Rendering:** `three`, `@react-three/fiber`, `@react-three/drei`
- **Testing:** `vitest` (pure TypeScript calculation & geometry verification)

---

## Project Structure

```text
electroplan-3d/
├─ public/
│  └─ demo-plan.json            # Ready-made ~51 m² demo apartment
├─ src/
│  ├─ i18n/uk.ts                # Single Ukrainian UI dictionary
│  ├─ types/plan.ts             # Domain types (Plan, Room, Wall, Opening, PlanElement)
│  ├─ config/
│  │  ├─ norms.ts               # Electrical constants, cable & breaker tables
│  │  └─ prices.ts              # Default editable UAH price catalog
│  ├─ store/usePlanStore.ts     # Zustand store, undo/redo history, autosave
│  ├─ core/                     # Pure deterministic calculation engine (no React/Three)
│  │  ├─ geometry.ts            # Distance, Manhattan, shoelace area, point-in-polygon, snap
│  │  ├─ grouping.ts            # Room-aware grouping into lighting, socket, wet & power lines
│  │  ├─ routing.ts             # Nearest-neighbor chain & 3D L-route polyline generation
│  │  ├─ cables.ts              # Horizontal/riser/drop lengths, allowances & +10% reserve
│  │  ├─ protection.ts          # Currents, circuit breakers, 30 mA RCDs, main breaker & panel size
│  │  ├─ estimate.ts            # Itemized BOM + optional labor & +5% contingency
│  │  ├─ calculate.ts           # Pure orchestrator: Plan -> CalcResult
│  │  └─ __tests__/             # Vitest unit tests (geometry & benchmark 17 m verification)
│  ├─ components/
│  │  ├─ layout/                # Header, Tabs, Sidebar
│  │  ├─ editor2d/              # SVG 2D editor, grid, underlay calibration, rooms/walls/elements
│  │  ├─ viewer3d/              # R3F 3D canvas, wall opening slicer, floors, elements, animated cables
│  │  ├─ results/               # SummaryCards, LinesTable (with formula breakdown), EstimateTable
│  │  └─ common/                # Button, NumberField, Modal, HowItWorksModal, ErrorBoundary
│  └─ utils/                    # ID helper, uk-UA formatters, localStorage/JSON persistence, CSV export
```

---

## Calculation Algorithm

All calculations in `src/core/` are pure, deterministic functions inspired by general principles of PUE and DBN V.2.5-23:2010:

1. **Line Grouping (`grouping.ts`):**
   - **Lighting (`3×1.5`):** Luminaires and switches are grouped greedily by room (sorted by Manhattan distance from the panel to room centroids), up to `8` light points per line.
   - **Sockets (`3×2.5`):** Bathroom sockets (`room.type === 'bathroom'`) are isolated into dedicated `wet` lines protected by a separate 30 mA RCD. Remaining dry-room sockets are grouped up to `6` sockets per line.
   - **Power Appliances (`3×4`):** Each high-power point (stove, boiler, washer, AC, dishwasher) receives a dedicated individual circuit.
2. **Routing (`routing.ts`):**
   - Points within each line are ordered via a deterministic greedy nearest-neighbor heuristic starting from the distribution panel using **Manhattan distance** (`|Δx| + |Δy|`).
   - Cables run orthogonally at `hr = H - 0.20 m` (20 cm below ceiling), rising from the panel (`hp = 1.50 m`) and dropping vertically to each point's mounting height.
3. **Cable Length (`cables.ts`):**
   - `L_raw = L_horizontal + L_riser + L_drops + (0.50 + 0.15 * n)` (intermediate points include drop down and return up; the final point includes a single drop).
   - `L_purchased = ceil(L_raw * 1.10)` (+10% reserve, rounded up to whole meters per line).
   - Verified against the manual benchmark (`calculate.test.ts`): ceiling `2.7 m`, panel `(0,0)`, two sockets at `(3,0)` and `(3,4)` -> `raw = 15.4 m`, `total = 16.94 m` -> **`17 m` of `3×2.5`, `16 A` breaker**.
4. **Protection & Panel Sizing (`protection.ts`):**
   - Line current `I = P / (230 * cosφ)`; breaker selected from standard ratings (`10 A` min for lighting, `16 A` min for sockets/power, overload warning if `I` exceeds cable limit).
   - 30 mA RCDs cover all socket and power lines (`ceil(n / 3)` plus dedicated RCD(s) for wet lines).
   - Main 2P breaker sized with `0.7` demand factor (`cosφ = 0.95`); modular enclosure selected from `[12, 18, 24, 36, 48]` modules with a `+25%` free-space factor.

---

## Limitations & Roadmap

### Current MVP Limitations
- Single-story, single-phase (`230 V`) residential layouts.
- Orthogonal Manhattan ceiling routing without A* obstacle avoidance around interior shafts.
- Engineering/educational estimate — does not replace certified electrical construction drawings.

### Roadmap
- **v1.1:** Automated wall-graph A* cable routing, AI/CV floor-plan wall detection from uploaded images, live supplier price catalogs.
- **v2.0:** Multi-floor buildings, three-phase (`400 V`) load balancing, branded PDF single-line diagram generation, optional cloud sync.
