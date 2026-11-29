import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { RP_SPRING_SNAPPY } from './motion/MotionPrimitives';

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
                  <motion.div
                    whileTap={{ scale: 0.9 }}
                    className="flex flex-col items-center gap-0.5"
                  >
                    <span className="relative flex h-7 w-11 items-center justify-center">
                      {active && (
                        <motion.span
                          layoutId="mobileBottomNavPill"
                          transition={RP_SPRING_SNAPPY}
                          className="absolute inset-0 rounded-full bg-emerald-50"
                        />
                      )}
                      {Icon && (
                        <Icon
                          className={`relative z-10 h-4 w-4 ${
                            active ? 'text-rp-primary' : ''
                          }`}
                        />
                      )}
                    </span>
                    <span className="max-w-[68px] truncate">
                      {item.shortLabel || item.label}
                    </span>
                  </motion.div>
                );
              }}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
