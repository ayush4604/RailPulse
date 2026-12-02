# RailPulse – Dynamic Railway ETA Prediction System

RailPulse is a dual-portal railway information and operations web application designed for real-time train tracking, dynamic Estimated Time of Arrival (ETA) predictions, station telemetry, and corridor delay analytics.

---

## Tech Stack (Frontend)

- **Framework:** React 19 + Vite 6
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) with a custom railway theme (`#145A43` primary, `#287D70` secondary, `#F7F8F5` canvas, `#FFFFFF` cards, `#263238` text, `#E2E8E3` borders)
- **Animations:** Framer Motion (`framer-motion`) with accessible `MotionConfig reducedMotion="user"` support, shared-layout transitions, scroll-triggered reveals, count-up telemetry, and interactive visual feature demos
- **Routing:** React Router DOM v7
- **HTTP Client:** Axios (centralized client with configurable `VITE_API_BASE_URL`)
- **Charts:** Recharts
- **Maps:** Leaflet & React Leaflet
- **Icons:** Lucide React

---

## Implemented Features

### 1. Passenger Portal (`/`) — Free & Open, No Login Required
- **Home Dashboard (`/`):**
  - **Optional City & Geolocation Prioritization:** Detects nearest station (Haversine distance) or lets passengers tap their city to sort nearby trains first.
  - **Dual-Mode Train Finder:** Search **By Train Number** or **Between Two Stations** (with Journey Date picker, animated station swap, and popular route shortcuts).
  - **Pinned Live Train Status:** Animated live route track (`AnimatedTrainTrack` with moving locomotive & headlight cue), visual comparison between Timetable vs. Old Static Guess vs. Smart ETA Window, speed counter, and offline local cache status.
  - **10-Digit PNR Ticket Pinning:** Optional client-side PNR lookup to pin a passenger's train, coach, and seat number.
  - **Easy Visual Feature Guide:** 4 animated mini-demonstrations showing how live tracking, smart ETA recovery, platform boards, and offline caching work in plain English.
- **Search Trains (`/search`):**
  - Real-time train lookup by number, name, or station code with animated train-type filter pills (`All Trains`, `Rajdhani & Tejas`, `Vande Bharat`, `Shatabdi & Superfast`), journey date selector, and nearby-city prioritization.
- **Train Details & Interactive Coach Seat Map (`/trains/:trainNumber`):**
  - Summary KPI cards, animated route progress bar, **Station Stops & Timetable** (`Main Stops Only` / `Show All Stops` toggle), interactive **Coach Composition & Seat/Berth Map Modal**, helpline `139`, and plain-English delay/recovery explanations.
- **Live Train Map (`/map`):**
  - Interactive Leaflet polyline map showing covered vs. upcoming track segments, optional **Weather & Fog** radar overlay, trip link sharing, **Station Arrival Wake-Up Alarm**, delay-recovery badge, and a "Where is My Train" vertical live track timeline.
- **Station & Platform Board (`/stations`):**
  - Animated station switcher (`BRC`, `ST`, `NDLS`, `MMCT`), corridor arrivals filter table, live **Platform Occupancy Grid**, station weather/load telemetry, and **24-Hr Station Delay Trends** chart.
- **Delays & Service Alerts (`/alerts`):**
  - Passenger-facing ETA revisions, platform confirmations, weather advisories, and custom advisories published from the Admin Portal.
- **Mobile-First Navigation:** Sticky responsive sidebar + drawer and fixed 5-tab `MobileBottomNav` with animated active pill.

### 2. Admin Portal (`/admin`)
- **Operations Overview (`/admin`):**
  - Fleet KPI cards with count-up metrics, **ETA Prediction Accuracy Trend** area chart, **Delay Causes Breakdown** bar chart, and recent system event logs.
- **Fleet & ETA Monitor (`/admin/trains`):**
  - Live fleet telemetry table with search, **Recalculate ETA** confirmation modal, **Manual Delay Override** modal, and **Broadcast Disruption Advisory** form publishing directly to Passenger `/alerts`.
- **Model & Delay Analytics (`/admin/analytics`):**
  - Candidate regression model comparison table (Baseline, Linear Regression, Random Forest, Gradient Boosting), feature importance drivers, network delay trends, Season/Train-Type MAE breakdowns, downstream delay propagation chart, CSV export, and client-side CSV dataset schema & data-leakage validator.
- **Dynamic ETA Simulator (`/admin/simulator`):**
  - Interactive feature sliders (`Current_Delay_Minutes`, `Distance_Remaining_KM`, `Stops_Remaining`, `Route_Historical_Delay`, Weather, Congestion, Season) comparing Static Baseline vs. Dynamic ML ETA & confidence range, animated factor impact bars, and a **Historical Journey Replay Player** with Play/Pause controls.
- **System Alerts & Event Logs (`/admin/logs`):**
  - Audit trail of ETA engine runs, telemetry relays, and operator overrides with CSV export.

### 3. Reusable Architecture
- **Layouts:** `PassengerLayout` and `AdminLayout` with sticky responsive `Sidebar`, aligned `Navbar` (with portal switcher and `NotificationDropdown`), `PageTransition` wrapper, `Footer`, and `MobileBottomNav`.
- **Reusable UI & Motion Components:** `PageHeader`, `SearchBar`, `DataTable`, `StatCard`, `StatusBadge`, `LoadingSpinner`, `EmptyState`, `ErrorMessage`, `ConfirmationModal`, `CoachSeatMapModal`, `MotionPrimitives` (`PageTransition`, `ScrollReveal`, `StaggerContainer`, `StaggerItem`, `AnimatedCounter`, `SegmentedPillGroup`), and `RailwayExplainers` (`AnimatedTrainTrack`, `FeatureVisualExplainer`, `DelayRecoveryVisual`).
- **API & Mock Layer:** Centralized Axios instance (`src/services/api.js`) and service wrapper (`src/services/railService.js`) with mock datasets in `src/data/` and `src/utils/locationHelper.js`.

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
        │   ├── MobileBottomNav.jsx
        │   ├── Navbar.jsx
        │   ├── NotificationDropdown.jsx
        │   ├── PageHeader.jsx
        │   ├── SearchBar.jsx
        │   ├── Sidebar.jsx
        │   ├── StatCard.jsx
        │   ├── StatusBadge.jsx
        │   ├── index.js
        │   └── motion/
        │       ├── MotionPrimitives.jsx
        │       └── RailwayExplainers.jsx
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
        │   │   ├── AdminTrains.jsx
        │   │   └── EtaSimulator.jsx
        │   └── passenger/
        │       ├── AlertsPage.jsx
        │       ├── LiveMapPage.jsx
        │       ├── PassengerHome.jsx
        │       ├── SearchTrainsPage.jsx
        │       ├── StationsPage.jsx
        │       └── TrainDetailsPage.jsx
        ├── services/
        │   ├── api.js
        │   └── railService.js
        └── utils/
            └── locationHelper.js
```

---

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- Python 3.11+ (tested on Python 3.13)

### 1. Backend Setup & Run (`FastAPI + Scikit-Learn + SQLite`)
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```
On first startup, the backend automatically creates `railpulse.db`, seeds corridor trains/stations/PNRs/logs, and trains + evaluates the ML models (`Baseline`, `Linear Regression`, `Random Forest`, `Gradient Boosting`).

Run backend API tests:
```bash
cd backend
pytest -v
```

### 2. Frontend Setup & Run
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
- **Live ML Model Serving:** Serve trained gradient-boosting regression models from FastAPI instead of client-side simulation/mock data.
- **WebSocket Live Telemetry:** Stream real-time locomotive GPS coordinates, speed, and platform updates without manual refresh.
