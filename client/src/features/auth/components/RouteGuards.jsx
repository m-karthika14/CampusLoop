import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { useCurrentUser } from '../auth.hooks.js';

function SessionCheck({ children }) {
  const { isPending, isError, refetch, data: user } = useCurrentUser();

  if (isPending) {
    return (
      <p role="status" className="p-8">
        Loading…
      </p>
    );
  }
  if (isError) {
    return (
      <div role="alert" className="p-8">
        <p>We could not check your session.</p>
        <button type="button" onClick={() => refetch()} className="mt-2 underline">
          Try again
        </button>
      </div>
    );
  }
  return children(user);
}

export function ProtectedRoute() {
  const location = useLocation();

  return (
    <SessionCheck>
      {(user) =>
        user ? <Outlet /> : <Navigate to="/login" replace state={{ from: location.pathname }} />
      }
    </SessionCheck>
  );
}

/** Login and register: a signed-in user is sent on to where they were heading. */
export function GuestRoute() {
  const location = useLocation();

  return (
    <SessionCheck>
      {(user) => (user ? <Navigate to={location.state?.from ?? '/home'} replace /> : <Outlet />)}
    </SessionCheck>
  );
}
