import { Link, Outlet } from 'react-router-dom';

import { useLogout } from '../../features/auth/auth.hooks.js';

export function AppLayout() {
  const logout = useLogout();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 bg-forest px-4 py-3 text-cream">
        <Link to="/home" className="text-lg font-semibold">
          CampusLoop
        </Link>
        <nav aria-label="Main" className="flex items-center gap-4">
          <Link to="/explore">Explore</Link>
          <Link to="/items/new">Add an item</Link>
          <Link to="/my-items">My items</Link>
          <Link to="/requests/received">Requests</Link>
          <button type="button" onClick={() => logout.mutate()} disabled={logout.isPending} className="underline">
            Log out
          </button>
        </nav>
      </header>
      {logout.isError && (
        <p role="alert" className="bg-red-50 px-4 py-2 text-red-800">
          {logout.error.message}
        </p>
      )}
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
