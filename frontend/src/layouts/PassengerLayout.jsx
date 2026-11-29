import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  TrainFront,
  Navigation,
  Building2,
  BellRing,
} from 'lucide-react';
import { Sidebar, Navbar, Footer } from '../components';
import { railService } from '../services/railService';

const PASSENGER_NAV_ITEMS = [
  { label: 'Find & Track Train', to: '/', end: true, icon: LayoutDashboard },
  { label: 'Live Train Map', to: '/map', badge: 'LIVE', icon: Navigation },
  { label: 'Search All Trains', to: '/search', icon: Search },
  { label: 'Station & Platforms', to: '/stations', icon: Building2 },
  {
    label: 'Train Stops & Seats',
    to: '/trains/12952',
    matchPrefix: '/trains',
    icon: TrainFront,
  },
  { label: 'Delays & Help', to: '/alerts', icon: BellRing },
];

export default function PassengerLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    railService
      .getNotifications('passenger')
      .then(setNotifications)
      .catch(() => {});
  }, []);

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  };

  return (
    <div className="flex min-h-screen bg-rp-bg text-rp-text">
      <Sidebar
        items={PASSENGER_NAV_ITEMS}
        portalTitle="Public Train Guide"
        portalSubtitle="Start Here"
        statusLabel="Free & Open • No Login Needed"
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          portalLabel="Passenger Portal"
          switchPortalTo="/admin"
          switchPortalLabel="Admin Portal"
          onMenuClick={() => setSidebarOpen(true)}
          notifications={notifications}
          onMarkAllRead={handleMarkAllRead}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          <Outlet />
        </main>

        <Footer portalName="Passenger Information Portal" />
      </div>
    </div>
  );
}
