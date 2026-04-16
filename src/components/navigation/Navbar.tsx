import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { logoutUser } from '../../services/auth';
import { formatRole } from '../../utils/format';

export function Navbar() {
  const { appUser } = useAuth();
  const navigate = useNavigate();

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium ${
      isActive ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'
    }`;

  async function handleLogout() {
    try {
      await logoutUser();
      navigate('/', { replace: true });
    } catch (error: unknown) {
      console.error(error);
    }
  }

  const canManageServices =
    appUser?.role === 'staff' || appUser?.role === 'admin';

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
        <Link to="/app/home" className="text-xl font-bold text-slate-900">
          Auto Service Queue
        </Link>

        <nav className="flex items-center gap-2">
          <NavLink to="/app/home" className={navClass}>
            Home
          </NavLink>

          {canManageServices ? (
            <NavLink to="/app/services" className={navClass}>
              Services
            </NavLink>
          ) : null}

          <NavLink to="/app/reservations/new" className={navClass}>
            New Reservation
          </NavLink>

          <NavLink to="/app/my-reservations" className={navClass}>
            My Reservations
          </NavLink>

          {appUser?.role === 'staff' || appUser?.role === 'admin' ? (
            <NavLink to="/app/staff" className={navClass}>
              Staff
            </NavLink>
          ) : null}

          {appUser?.role === 'admin' ? (
            <NavLink to="/app/audit-log" className={navClass}>
              Audit Log
            </NavLink>
          ) : null}
        </nav>

        <div className="flex items-center gap-3">
          {appUser ? (
            <>
              <div className="text-right">
                <p className="text-sm font-semibold text-slate-900">
                  {appUser.email}
                </p>
                <p className="text-xs text-slate-500">
                  {formatRole(appUser.role)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  void handleLogout();
                }}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                Logout
              </button>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}