import { NavLink, useLocation } from 'react-router-dom';

export default function MobileBottomNav({ items = [] }) {
  const location = useLocation();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed right-0 bottom-0 left-0 z-40 border-t border-rp-border bg-rp-card/95 backdrop-blur-xs lg:hidden"
    >
      <div className="grid grid-cols-5">
        {items.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const prefixActive =
            item.matchPrefix && location.pathname.startsWith(item.matchPrefix);

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => {
                const active = isActive || prefixActive;
                return `flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium transition-colors ${
                  active ? 'text-rp-primary font-semibold' : 'text-rp-muted'
                }`;
              }}
            >
              {({ isActive }) => {
                const active = isActive || prefixActive;
                return (
                  <>
                    <span
                      className={`flex h-7 w-10 items-center justify-center rounded-full transition-colors ${
                        active ? 'bg-emerald-50 text-rp-primary' : ''
                      }`}
                    >
                      {Icon && <Icon className="h-4 w-4" />}
                    </span>
                    <span className="max-w-[68px] truncate">{item.shortLabel || item.label}</span>
                  </>
                );
              }}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
