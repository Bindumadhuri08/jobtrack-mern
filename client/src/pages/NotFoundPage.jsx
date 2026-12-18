import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="auth">
      <div className="auth__panel card center">
        <h1>Page not found</h1>
        <p className="muted">The page you are looking for does not exist.</p>
        <Link to="/" className="btn btn--primary">
          Go to dashboard
        </Link>
      </div>
    </div>
  );
}
