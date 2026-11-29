import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  TrainFront,
  BarChart3,
  Sliders,
  ClipboardList,
} from 'lucide-react';
import { Sidebar, Navbar, Footer } from '../components';
import { railService } from '../services/railService';

const ADMIN_NAV_ITEMS = [
  { label: 'Operations Overview', to: '/admin', end: true, icon: LayoutDashboard },
  { label: 'Fleet & ETA Monitor', to: '/admin/trains', icon: TrainFront },
  { label: 'Model & Delay Analytics', to: '/admin/analytics', icon: BarChart3 },
  { label: 'ETA Simulator', to: '/admin/simulator', badge: 'SIM', icon: Sliders },
  { label: 'System Alerts & Logs', to: '/admin/logs', icon: ClipboardList },
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    railService
      .getNotifications('admin')
      .then(setNotifications)
      .catch(() => {});
  }, []);

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  };

  return (
    <div className="flex min-h-screen bg-rp-bg text-rp-text">
      <Sidebar
        items={ADMIN_NAV_ITEMS}
        portalTitle="Admin Portal"
        portalSubtitle="Railway Operations"
        statusLabel="Operations Engine Online"
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          portalLabel="Admin Portal"
          switchPortalTo="/"
          switchPortalLabel="Passenger Portal"
          onMenuClick={() => setSidebarOpen(true)}
          notifications={notifications}
          onMarkAllRead={handleMarkAllRead}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          <Outlet />
        </main>

        <Footer portalName="Railway Operations & Admin Portal" />
      </div>
    </div>
  );
}
