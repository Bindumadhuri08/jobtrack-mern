import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Spinner from './Spinner.jsx';

/** Renders child routes only for logged-in users; others go to /login (and come back afterwards). */
export function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <Spinner fullPage label="Loading your session" />;
  if (status === 'anonymous') return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

/** Login/register pages: a logged-in user is sent to the dashboard instead. */
export function PublicOnlyRoute() {
  const { status } = useAuth();
  if (status === 'loading') return <Spinner fullPage label="Loading your session" />;
  if (status === 'authenticated') return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
