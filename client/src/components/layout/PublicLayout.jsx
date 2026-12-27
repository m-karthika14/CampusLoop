import { Link, Outlet } from 'react-router-dom';

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between bg-forest px-4 py-3 text-cream">
        <Link to="/" className="text-lg font-semibold">
          CampusLoop
        </Link>
        <nav aria-label="Account" className="flex gap-4">
          <Link to="/login">Log in</Link>
          <Link to="/register">Register</Link>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
        <Outlet />
      </main>
    </div>
  );
}
