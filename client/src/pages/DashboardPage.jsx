import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { applicationsApi } from '../api/applicationsApi.js';
import { getErrorMessage } from '../api/http.js';
import { useAuth } from '../context/AuthContext.jsx';
import { STATUSES } from '../constants.js';
import { daysUntil, formatDate } from '../utils/dates.js';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

function dueLabel(date) {
  const days = daysUntil(date);
  if (days < 0) return { text: `${-days} day${days === -1 ? '' : 's'} overdue`, overdue: true };
  if (days === 0) return { text: 'Due today', overdue: true };
  return { text: `In ${days} day${days === 1 ? '' : 's'}`, overdue: false };
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    applicationsApi
      .stats()
      .then(setStats)
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  useEffect(load, [load]);

  if (error) return <Alert onRetry={load}>{error}</Alert>;
  if (!stats) return <Spinner label="Loading dashboard" />;

  const { total, byStatus, responseRate, followUps, recent } = stats;

  if (total === 0) {
    return (
      <section className="card empty">
        <h1>Welcome, {user.name.split(' ')[0]}!</h1>
        <p className="muted">You have not added any applications yet. Add your first one to start tracking.</p>
        <Link to="/applications/new" className="btn btn--primary">
          + Add your first application
        </Link>
      </section>
    );
  }

  return (
    <section>
      <div className="page-head">
        <h1>Dashboard</h1>
        <Link to="/applications/new" className="btn btn--primary">
          + Add application
        </Link>
      </div>

      <div className="stats-grid">
        <StatCard label="Total applications" value={total} />
        <StatCard label="Interviews" value={byStatus.interview} />
        <StatCard label="Offers" value={byStatus.offer} />
        <StatCard label="Response rate" value={`${responseRate}%`} hint="Interview, offer or rejection" />
      </div>

      <div className="dash-grid">
        <div className="card">
          <h2>Pipeline</h2>
          <ul className="pipeline">
            {STATUSES.map(({ value, label }) => (
              <li key={value}>
                <Link to={`/applications?status=${value}`} className="pipeline__row">
                  <span className="pipeline__label">{label}</span>
                  <span className="pipeline__bar">
                    <span
                      className={`pipeline__fill pipeline__fill--${value}`}
                      style={{ width: `${total ? (byStatus[value] / total) * 100 : 0}%` }}
                    />
                  </span>
                  <span className="pipeline__count">{byStatus[value]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="card">
          <h2>Follow-ups due</h2>
          {followUps.length === 0 ? (
            <p className="muted">Nothing due in the next 7 days.</p>
          ) : (
            <ul className="list">
              {followUps.map((a) => {
                const due = dueLabel(a.followUpDate);
                return (
                  <li key={a.id} className="list__item">
                    <div>
                      <Link to={`/applications/${a.id}/edit`} className="strong">
                        {a.company}
                      </Link>
                      <div className="muted small">{a.position}</div>
                    </div>
                    <span className={due.overdue ? 'pill pill--danger' : 'pill'}>{due.text}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <div className="card">
        <div className="page-head">
          <h2>Recently added</h2>
          <Link to="/applications">View all</Link>
        </div>
        <ul className="list">
          {recent.map((a) => (
            <li key={a.id} className="list__item">
              <div>
                <Link to={`/applications/${a.id}/edit`} className="strong">
                  {a.company}
                </Link>
                <div className="muted small">
                  {a.position} · applied {formatDate(a.appliedDate)}
                </div>
              </div>
              <StatusBadge status={a.status} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function StatCard({ label, value, hint }) {
  return (
    <div className="card stat">
      <span className="stat__value">{value}</span>
      <span className="stat__label">{label}</span>
      {hint && <span className="muted small">{hint}</span>}
    </div>
  );
}
