import { NavLink } from 'react-router-dom';

const linkClass = ({ isActive }) => (isActive ? 'font-semibold underline' : 'underline');

export function RequestsSubNav() {
  return (
    <nav aria-label="Requests" className="mt-1 flex gap-4 text-sm">
      <NavLink to="/requests/received" className={linkClass}>
        Received
      </NavLink>
      <NavLink to="/requests/sent" className={linkClass}>
        Sent
      </NavLink>
    </nav>
  );
}
