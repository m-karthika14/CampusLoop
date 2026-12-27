import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useMatches } from 'react-router-dom';

import { useCurrentUser, useLogout } from '../../features/auth/auth.hooks.js';
import { NotificationBell } from '../../features/notifications/components/NotificationBell.jsx';
import { EASE_OUT } from '../motion/primitives.jsx';
import { Avatar } from '../ui/Avatar.jsx';
import { LoopMark } from '../ui/LoopMark.jsx';

const NAV_ITEMS = [
  { to: '/explore', label: 'Explore', prefix: '/explore' },
  { to: '/match', label: 'Smart Match', prefix: '/match' },
  { to: '/students', label: 'Students', prefix: '/students' },
  { to: '/my-items', label: 'My items', prefix: '/my-items' },
  { to: '/requests/received', label: 'Requests', prefix: '/requests' },
];

function NavItem({ item, active, onNavigate }) {
  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={`relative rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
        active ? 'text-forest-deep' : 'text-cream/80 hover:text-cream'
      }`}
    >
      {active && (
        <motion.span
          layoutId="nav-active"
          className="absolute inset-0 rounded-full bg-cream"
          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        />
      )}
      <span className="relative">{item.label}</span>
    </Link>
  );
}

export function AppLayout() {
  const logout = useLogout();
  const { data: user } = useCurrentUser();
  const { pathname } = useLocation();
  const matches = useMatches();
  const [menuOpen, setMenuOpen] = useState(false);
  const wide = matches.some((match) => match.handle?.wide);

  useEffect(() => setMenuOpen(false), [pathname]);

  const isActive = (item) => pathname === item.prefix || pathname.startsWith(`${item.prefix}/`);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-white/5 bg-forest/95 text-cream backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link to="/home" className="group flex items-center gap-2.5 font-display text-xl font-semibold tracking-tight">
            <LoopMark size={30} className="text-cream transition-transform duration-700 group-hover:rotate-[200deg]" />
            CampusLoop
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-1 xl:flex">
            {NAV_ITEMS.map((item) => (
              <NavItem key={item.to} item={item} active={isActive(item)} />
            ))}
          </nav>

          <div className="hidden items-center gap-3 xl:flex">
            <Link
              to="/items/new"
              className="rounded-full bg-amber-accent px-4 py-2 text-sm font-bold text-forest-deep transition hover:-translate-y-0.5 hover:bg-[#f2a96a] active:translate-y-0"
            >
              Add an item
            </Link>
            <NotificationBell active={pathname.startsWith('/notifications')} />
            <Link
              to="/profile"
              title="Your profile"
              className="rounded-full ring-2 ring-transparent transition hover:ring-amber-accent"
            >
              <span className="sr-only">Your profile</span>
              <Avatar name={user?.name} seed={user?.id} src={user?.avatarUrl} size={38} />
            </Link>
            <button
              type="button"
              onClick={() => logout.mutate()}
              disabled={logout.isPending}
              className="rounded-full px-3 py-2 text-sm font-semibold text-cream/80 transition hover:text-cream"
            >
              Log out
            </button>
          </div>

          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-full bg-white/10 xl:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <motion.path animate={{ d: menuOpen ? 'M4 4 L14 14' : 'M3 5 L15 5' }} />
              <motion.path animate={{ opacity: menuOpen ? 0 : 1 }} d="M3 9 L15 9" />
              <motion.path animate={{ d: menuOpen ? 'M14 4 L4 14' : 'M3 13 L15 13' }} />
            </svg>
          </button>
        </div>

        <AnimatePresence initial={false}>
          {menuOpen && (
            <motion.div
              id="mobile-menu"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: EASE_OUT }}
              className="overflow-hidden xl:hidden"
            >
              <nav aria-label="Mobile" className="flex flex-col gap-1 px-4 pb-5 pt-1 sm:px-6">
                {[...NAV_ITEMS, { to: '/items/new', label: 'Add an item', prefix: '/items/new' }, { to: '/notifications', label: 'Notifications', prefix: '/notifications' }, { to: '/profile', label: 'Your profile', prefix: '/profile' }].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={isActive(item) ? 'page' : undefined}
                    className={`rounded-xl px-4 py-3 font-semibold ${isActive(item) ? 'bg-cream text-forest-deep' : 'text-cream/85'}`}
                  >
                    {item.label}
                  </Link>
                ))}
                <button
                  type="button"
                  onClick={() => logout.mutate()}
                  disabled={logout.isPending}
                  className="rounded-xl px-4 py-3 text-left font-semibold text-cream/85"
                >
                  Log out
                </button>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {logout.isError && (
        <p role="alert" className="bg-clay/10 px-4 py-2 text-center text-clay">
          {logout.error.message}
        </p>
      )}

      <main className={`mx-auto w-full flex-1 px-4 py-8 sm:px-6 sm:py-12 ${wide ? 'max-w-6xl' : 'max-w-3xl'}`}>
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_OUT }}
        >
          <Outlet />
        </motion.div>
      </main>

      <footer className="border-t border-forest/10 px-4 py-6 text-center text-sm text-ink-soft">
        Borrow it. Use it. Loop it back.
      </footer>
    </div>
  );
}
