import { Link, Outlet } from 'react-router-dom';

import { LoopMark } from '../ui/LoopMark.jsx';

export function PublicLayout() {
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
            <Link
              to="/register"
              className="rounded-full bg-amber-accent px-4 py-2 font-bold text-forest-deep transition hover:-translate-y-0.5"
            >
              Register
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
