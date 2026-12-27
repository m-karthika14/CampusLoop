import { Link, Outlet, useMatches } from 'react-router-dom';

import { btn } from '../ui/buttonStyles.js';
import { LoopMark } from '../ui/LoopMark.jsx';

export function PublicLayout() {
  const wide = useMatches().some((match) => match.handle?.wide);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-forest text-cream">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="group flex items-center gap-2.5 font-display text-xl font-semibold tracking-tight">
            <LoopMark size={30} className="text-cream transition-transform duration-700 group-hover:rotate-[200deg]" />
            CampusLoop
          </Link>
          <nav aria-label="Account" className="flex items-center gap-2 text-sm font-semibold">
            <Link to="/login" className="rounded-full px-4 py-2 text-cream/85 transition hover:text-cream">
              Log in
            </Link>
            <Link to="/register" className={btn('amber', 'sm')}>
              Register
            </Link>
          </nav>
        </div>
      </header>
      <main className={`mx-auto w-full flex-1 px-4 py-10 sm:px-6 sm:py-14 ${wide ? 'max-w-6xl' : 'max-w-3xl'}`}>
        <Outlet />
      </main>
      <footer className="border-t border-forest/10 px-4 py-6 text-center text-sm text-ink-soft">Borrow it. Use it. Loop it back.</footer>
    </div>
  );
}
