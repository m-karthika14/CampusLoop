import { motion } from 'motion/react';
import { NavLink } from 'react-router-dom';

function Tab({ to, children }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `relative rounded-full px-5 py-2 text-sm font-bold transition-colors ${isActive ? 'text-cream' : 'text-forest hover:bg-forest/5'}`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="requests-tab"
              className="absolute inset-0 rounded-full bg-forest"
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            />
          )}
          <span className="relative">{children}</span>
        </>
      )}
    </NavLink>
  );
}

export function RequestsSubNav() {
  return (
    <nav aria-label="Requests" className="mt-8 inline-flex gap-1 rounded-full border border-forest/10 bg-white/70 p-1 shadow-card">
      <Tab to="/requests/received">Received</Tab>
      <Tab to="/requests/sent">Sent</Tab>
    </nav>
  );
}
