import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  TrainFront,
  Navigation,
  Building2,
  BellRing,
} from 'lucide-react';
import {
  Sidebar,
  Navbar,
  Footer,
  MobileBottomNav,
  PageTransition,
} from '../components';
import { railService } from '../services/railService';

const PASSENGER_NAV_ITEMS = [
  { label: 'Find & Track Train', shortLabel: 'Home', to: '/', end: true, icon: LayoutDashboard },
  { label: 'Live Train Map', shortLabel: 'Map', to: '/map', badge: 'LIVE', icon: Navigation },
  { label: 'Search All Trains', shortLabel: 'Search', to: '/search', icon: Search },
  { label: 'Station & Platforms', shortLabel: 'Stations', to: '/stations', icon: Building2 },
  {
    label: 'Train Stops & Seats',
    shortLabel: 'Stops',
    to: '/trains/12952',
    matchPrefix: '/trains',
    icon: TrainFront,
  },
  { label: 'Delays & Help', shortLabel: 'Alerts', to: '/alerts', icon: BellRing },
];

export default function PassengerLayout() {
  const location = useLocation();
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

        <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-4 pb-22 sm:px-6 sm:py-6 lg:pb-6">
          <PageTransition pageKey={location.pathname}>
            <Outlet />
          </PageTransition>
        </main>

        <div className="pb-16 lg:pb-0">
          <Footer portalName="Public Railway Guide • Free & Open" />
        </div>

        <MobileBottomNav items={PASSENGER_NAV_ITEMS} />
      </div>
    </div>
  );
}
