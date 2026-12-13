import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { btnGhost } from '../ui';

const link = ({ isActive }: { isActive: boolean }) =>
  `relative rounded-xl px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-indigo-50 text-indigo-700 after:absolute after:inset-x-3 after:-bottom-1 after:h-0.5 after:rounded-full after:bg-indigo-500' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 border-b border-white/70 bg-white/75 shadow-sm shadow-slate-200/40 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="group flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-slate-900">
          <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-500 text-white shadow-md shadow-indigo-200 transition group-hover:-rotate-3">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
              <path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5v2a2.5 2.5 0 0 0 0 5v2a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5v-2a2.5 2.5 0 0 0 0-5v-2Z" stroke="currentColor" strokeWidth="1.7" />
              <path d="M14 7.5v2m0 2v2m0 2v2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </span>
          <span className="bg-gradient-to-r from-indigo-700 to-violet-600 bg-clip-text text-transparent">TicketHub</span>
        </Link>
        <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-2">
          {user ? (
            <>
              <NavLink to="/" end className={link}>Events</NavLink>
              <NavLink to="/bookings" className={link}>My Bookings</NavLink>
              {user.role === 'ADMIN' && <NavLink to="/admin" className={link}>Admin</NavLink>}
              <div className="ml-1 flex items-center gap-2 border-l border-slate-200 pl-3">
                <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-indigo-100 to-violet-100 text-sm font-bold text-indigo-700 ring-2 ring-white">
                  {user.name.trim().charAt(0).toUpperCase()}
                </span>
                <div className="leading-tight">
                  <p className="hidden max-w-28 truncate text-xs font-semibold text-slate-700 md:block">{user.name}</p>
                  <span className={`mt-1 inline-flex rounded-full px-1.5 py-0.5 text-[9px] font-bold tracking-wider ${user.role === 'ADMIN' ? 'bg-violet-100 text-violet-700' : 'bg-slate-100 text-slate-600'}`}>
                    {user.role}
                  </span>
                </div>
              </div>
              <button className={`${btnGhost} px-2.5 sm:px-3`} onClick={() => { logout(); navigate('/login'); }}>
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
