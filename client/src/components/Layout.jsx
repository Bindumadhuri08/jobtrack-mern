import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="navbar__inner">
          <NavLink to="/dashboard" className="brand">
            <span className="brand__logo">J</span> JobTrack
          </NavLink>
          <nav className="navbar__links">
            <NavLink to="/dashboard">Dashboard</NavLink>
            <NavLink to="/applications" end>
              Applications
            </NavLink>
            <NavLink to="/applications/new" className="btn btn--primary btn--small">
              + Add
            </NavLink>
          </nav>
          <div className="navbar__user">
            <span className="muted hide-sm">Hi, {user?.name?.split(' ')[0]}</span>
            <button type="button" className="btn btn--ghost btn--small" onClick={handleLogout}>
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </div>
  );
}
