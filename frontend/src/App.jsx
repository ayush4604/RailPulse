import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import PassengerLayout from './layouts/PassengerLayout';
import AdminLayout from './layouts/AdminLayout';
import PassengerHome from './pages/passenger/PassengerHome';
import SearchTrainsPage from './pages/passenger/SearchTrainsPage';
import TrainDetailsPage from './pages/passenger/TrainDetailsPage';
import LiveMapPage from './pages/passenger/LiveMapPage';
import StationsPage from './pages/passenger/StationsPage';
import AlertsPage from './pages/passenger/AlertsPage';
import AdminOverview from './pages/admin/AdminOverview';
import AdminTrains from './pages/admin/AdminTrains';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import EtaSimulator from './pages/admin/EtaSimulator';
import AdminLogs from './pages/admin/AdminLogs';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Routes>
          {/* Passenger Portal */}
          <Route path="/" element={<PassengerLayout />}>
            <Route index element={<PassengerHome />} />
            <Route path="search" element={<SearchTrainsPage />} />
            <Route path="trains" element={<Navigate to="/trains/12952" replace />} />
            <Route path="trains/:trainNumber" element={<TrainDetailsPage />} />
            <Route path="map" element={<LiveMapPage />} />
            <Route path="stations" element={<StationsPage />} />
            <Route path="alerts" element={<AlertsPage />} />
          </Route>

          {/* Admin Portal */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverview />} />
            <Route path="trains" element={<AdminTrains />} />
            <Route path="analytics" element={<AdminAnalytics />} />
            <Route path="simulator" element={<EtaSimulator />} />
            <Route path="logs" element={<AdminLogs />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  );
}
