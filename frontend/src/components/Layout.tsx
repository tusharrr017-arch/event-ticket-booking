import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `border-b-2 py-1 text-sm font-medium transition ${
    isActive ? 'border-action text-ink' : 'border-transparent text-muted hover:text-ink'
  }`;

export function Layout() {
  const { user, isAdmin, logout } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-ground">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-10 gap-y-3 px-5 py-4">
          <NavLink to="/" className="font-display text-2xl font-extrabold tracking-tight">
            showtime
          </NavLink>
          <nav className="flex items-center gap-6">
            <NavLink to="/" end className={linkClass}>Events</NavLink>
            <NavLink to="/bookings" className={linkClass}>My bookings</NavLink>
            {isAdmin && <NavLink to="/admin" className={linkClass}>Manage events</NavLink>}
          </nav>
          <div className="ml-auto flex items-center gap-4 text-sm">
            <span className="hidden text-muted sm:inline">
              {user?.name}
              {isAdmin && ' (admin)'}
            </span>
            <button onClick={logout} className="font-medium text-ink underline-offset-4 hover:underline">
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-10">
        <Outlet />
      </main>
    </div>
  );
}
