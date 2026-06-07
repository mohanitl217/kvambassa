import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { UsersIcon, LogoutIcon, HomeIcon } from './Icons.jsx';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const onAdmin = location.pathname.startsWith('/admin');

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-700 text-white shadow-sm">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
              <path d="M4 17l5-6 3 3.5L15 11l5 6z" stroke="#ff9933" strokeWidth="2" strokeLinejoin="round" />
              <circle cx="8" cy="8" r="2" fill="#fff" />
            </svg>
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-extrabold text-slate-900">KV Ambassa</span>
            <span className="block text-[11px] font-medium text-slate-500">Photo &amp; Video Gallery</span>
          </span>
        </Link>

        <nav className="ml-auto flex items-center gap-1.5">
          {onAdmin ? (
            <Link to="/" className="btn-ghost !px-3">
              <HomeIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Gallery</span>
            </Link>
          ) : (
            isAdmin && (
              <Link to="/admin" className="btn-ghost !px-3">
                <UsersIcon className="h-4 w-4" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            )
          )}

          <div className="ml-1 hidden items-center gap-2 rounded-xl bg-slate-100 px-3 py-1.5 sm:flex">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-600 text-xs font-bold text-white">
              {(user?.name || '?').slice(0, 1).toUpperCase()}
            </span>
            <span className="text-xs font-semibold text-slate-700">{user?.name}</span>
            {isAdmin && (
              <span className="rounded-md bg-saffron/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700">
                Admin
              </span>
            )}
          </div>

          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="btn-ghost !px-3"
            title="Sign out"
          >
            <LogoutIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
