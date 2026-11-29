import { Link } from 'react-router-dom';
import { Menu, ArrowRightLeft } from 'lucide-react';
import NotificationDropdown from './NotificationDropdown';

export default function Navbar({
  portalLabel = 'Passenger Portal',
  switchPortalTo = '/admin',
  switchPortalLabel = 'Admin Portal',
  onMenuClick,
  notifications = [],
  onMarkAllRead,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-rp-border bg-rp-card/95 backdrop-blur-xs">
      <div className="flex h-15 items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open navigation menu"
            className="rounded-md border border-rp-border p-2 text-rp-text hover:bg-rp-bg lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-rp-text sm:text-base">
              RailPulse
            </span>
            <span className="hidden rounded-full border border-rp-border bg-rp-bg px-2.5 py-0.5 text-xs font-medium text-rp-primary sm:inline-block">
              {portalLabel}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={switchPortalTo}
            className="inline-flex items-center gap-1.5 rounded-md border border-rp-border bg-rp-bg px-2.5 py-1.5 text-xs font-medium text-rp-text transition-colors hover:border-rp-primary hover:text-rp-primary sm:px-3"
          >
            <ArrowRightLeft className="h-3.5 w-3.5" />
            <span className="sm:hidden">{switchPortalLabel.replace(' Portal', '')}</span>
            <span className="hidden sm:inline">Switch to {switchPortalLabel}</span>
          </Link>

          <NotificationDropdown
            notifications={notifications}
            onMarkAllRead={onMarkAllRead}
          />
        </div>
      </div>
    </header>
  );
}
