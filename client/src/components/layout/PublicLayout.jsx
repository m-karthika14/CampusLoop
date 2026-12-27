import { Link, Outlet } from 'react-router-dom';

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-forest px-4 py-3 text-cream">
        <Link to="/" className="text-lg font-semibold">
          CampusLoop
        </Link>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
        <Outlet />
      </main>
    </div>
  );
}
