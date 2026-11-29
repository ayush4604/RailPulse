# RailPulse – Dynamic Railway ETA Prediction System

RailPulse is a dual-portal railway information and operations web application designed for real-time train tracking, dynamic Estimated Time of Arrival (ETA) predictions, station telemetry, and corridor delay analytics.

---

## Tech Stack (Frontend)

- **Framework:** React 19 + Vite 6
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) with a custom railway theme (`#145A43` primary, `#287D70` secondary, `#F7F8F5` canvas, `#FFFFFF` cards, `#263238` text, `#E2E8E3` borders)
- **Routing:** React Router DOM v7
- **HTTP Client:** Axios (centralized client with configurable `VITE_API_BASE_URL`)
- **Charts:** Recharts
- **Maps:** Leaflet & React Leaflet
- **Icons:** Lucide React

---

## Implemented Features

### 1. Passenger Portal (`/`)
- **Home Dashboard (`/`):**
  - Dual-mode search widget (**By Station Route** and **By Train Number**) with quick station swap and popular route shortcuts.
  - **Pinned Active Journey** card showing live speed, next station, predicted ETA, confidence record, and linear corridor progress.
  - **My Followed Trains** watchlist cards and route weather, station amenity, and emergency helpline (`139`) advisories.
- **Search Trains (`/search`):**
  - Real-time train lookup by number, name, or station code with train-type filter pills (`All Trains`, `Rajdhani & Tejas`, `Vande Bharat`, `Shatabdi & Superfast`).
- **Train Details & Interactive Coach Seat Map (`/trains/:trainNumber`):**
  - **Why this estimated arrival time?** breakdown (Weather & Visibility, Track Congestion, Historical Recovery).
  - **Journey Route & Timetable** with `Major Halts Only` / `Show All Stops` toggle.
  - **Coach Composition & Position** rake diagram and an **Interactive Coach Seat/Berth Map Modal** highlighting your seat, vacant berths, and occupied berths.
- **Live Network Map (`/map`):**
  - Interactive Leaflet map displaying live train positions and major railway stations, paired with speed/next-stop/ETA cards and an **Upcoming Stations** right rail.
- **Station Live Operations (`/stations`):**
  - Station switcher (`BRC`, `ST`, `NDLS`, `MMCT`), weather/yard-load/dwell metrics, **Corridor Arrival Telemetry** table, **Platform Occupancy Grid**, and **24-Hr Station Delay Trends** chart.
- **Service Alerts (`/alerts`):**
  - Passenger-facing ETA revisions, platform confirmations, and weather advisories.

### 2. Admin Portal (`/admin`)
- **Operations Overview (`/admin`):**
  - Fleet KPI cards, **ETA Prediction Accuracy Trend** area chart, **Delay Causes Breakdown** bar chart, and recent system event logs.
- **Fleet & ETA Monitor (`/admin/trains`):**
  - Live fleet telemetry table with search and a **Recalculate ETA** confirmation modal workflow.
- **Corridor Delay Analytics (`/admin/analytics`):**
  - Network-wide average delay progression chart.
- **System Alerts & Event Logs (`/admin/logs`):**
  - Audit trail of ETA engine runs, telemetry relays, and operator overrides.

### 3. Reusable Architecture
- **Layouts:** `PassengerLayout` and `AdminLayout` with sticky responsive `Sidebar`, aligned `Navbar` (with portal switcher and `NotificationDropdown`), and `Footer`.
- **Reusable UI Components:** `PageHeader`, `SearchBar`, `DataTable`, `StatCard`, `StatusBadge`, `LoadingSpinner`, `EmptyState`, `ErrorMessage`, `ConfirmationModal`, and `CoachSeatMapModal`.
- **API & Mock Layer:** Centralized Axios instance (`src/services/api.js`) and service wrapper (`src/services/railService.js`) with mock datasets in `src/data/` ready to switch to a live FastAPI backend via environment variables.

---

## Project Structure

```text
RailPulse/
├── .gitignore
├── README.md
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── components/
        │   ├── CoachSeatMapModal.jsx
        │   ├── ConfirmationModal.jsx
        │   ├── DataTable.jsx
        │   ├── EmptyState.jsx
        │   ├── ErrorMessage.jsx
        │   ├── Footer.jsx
        │   ├── LoadingSpinner.jsx
        │   ├── Navbar.jsx
        │   ├── NotificationDropdown.jsx
        │   ├── PageHeader.jsx
        │   ├── SearchBar.jsx
        │   ├── Sidebar.jsx
        │   ├── StatCard.jsx
        │   ├── StatusBadge.jsx
        │   └── index.js
        ├── data/
        │   ├── adminMock.js
        │   ├── notificationsMock.js
        │   ├── stationsMock.js
        │   └── trainsMock.js
        ├── layouts/
        │   ├── AdminLayout.jsx
        │   └── PassengerLayout.jsx
        ├── pages/
        │   ├── admin/
        │   │   ├── AdminAnalytics.jsx
        │   │   ├── AdminLogs.jsx
        │   │   ├── AdminOverview.jsx
        │   │   └── AdminTrains.jsx
        │   └── passenger/
        │       ├── AlertsPage.jsx
        │       ├── LiveMapPage.jsx
        │       ├── PassengerHome.jsx
        │       ├── SearchTrainsPage.jsx
        │       ├── StationsPage.jsx
        │       └── TrainDetailsPage.jsx
        └── services/
            ├── api.js
            └── railService.js
```

---

## Getting Started

### Prerequisites
- Node.js 18+ and npm

### Setup & Run
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

### Environment Variables (`frontend/.env`)
```env
VITE_API_BASE_URL=http://localhost:8000/api
VITE_USE_MOCK_DATA=true
```
Set `VITE_USE_MOCK_DATA=false` when connecting to the live FastAPI backend.

### Production Build
```bash
cd frontend
npm run build
```

---

## Planned / Next Features

- **FastAPI Backend Integration:** Connect `railService.js` endpoints (`/trains`, `/stations`, `/notifications`, `/admin/overview`) to live FastAPI routes and PostgreSQL/TimescaleDB storage.
- **ML-Based Dynamic ETA Engine:** Integrate trained regression/gradient-boosting models for real-time delay propagation and confidence scoring.
- **WebSocket Live Telemetry:** Stream sub-second locomotive GPS coordinates, speed, and platform updates without manual refresh.
- **User Watchlist & PNR Sync:** Persist followed trains, PNR coach/berth pins, and custom SMS/push alert preferences.
- **Admin Model & Dataset Management:** Add UI workflows for model version comparison, drift monitoring, dataset uploads, and manual schedule overrides.
