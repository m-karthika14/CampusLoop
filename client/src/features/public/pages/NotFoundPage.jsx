import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <>
      <h1 className="text-2xl font-bold text-forest">Page not found</h1>
      <Link to="/" className="mt-4 inline-block underline">
        Back to the home page
      </Link>
    </>
  );
}
