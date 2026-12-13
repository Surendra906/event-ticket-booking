import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { btnGhost } from '../ui';

const link = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-1.5 text-sm font-medium ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-slate-900'}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link to="/" className="text-lg font-bold tracking-tight text-indigo-600">
          TicketHub
        </Link>
        <div className="flex flex-wrap items-center gap-1">
          {user ? (
            <>
              <NavLink to="/" end className={link}>Events</NavLink>
              <NavLink to="/bookings" className={link}>My Bookings</NavLink>
              {user.role === 'ADMIN' && <NavLink to="/admin" className={link}>Admin</NavLink>}
              <span className="hidden px-2 text-sm text-slate-500 sm:inline">{user.name}</span>
              <button className={btnGhost} onClick={() => { logout(); navigate('/login'); }}>
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={link}>Log in</NavLink>
              <NavLink to="/register" className={link}>Register</NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
