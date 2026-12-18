import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { applicationsApi } from '../api/applicationsApi.js';
import { getErrorMessage } from '../api/http.js';
import { STATUSES, STATUS_LABEL, SORT_OPTIONS } from '../constants.js';
import { formatDate } from '../utils/dates.js';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

const PAGE_SIZE = 10;

export default function ApplicationsPage() {
  // Filters live in the URL (?status=interview&page=2), so they survive a refresh,
  // work with the back button and can be linked to from the dashboard.
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page')) || 1;

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const search = useDebouncedValue(searchInput.trim(), 300);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  /** Change some filters; any filter change goes back to page 1. */
  const updateParams = useCallback(
    (changes) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(changes)) {
            if (value === '' || value === undefined) next.delete(key);
            else next.set(key, String(value));
          }
          if (!('page' in changes)) next.delete('page');
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  // Copy the debounced search text into the URL.
  useEffect(() => {
    if (search !== (searchParams.get('search') || '')) updateParams({ search });
  }, [search, searchParams, updateParams]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { sort, page, limit: PAGE_SIZE };
      if (status) params.status = status;
      if (searchParams.get('search')) params.search = searchParams.get('search');
      setResult(await applicationsApi.list(params));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [status, sort, page, searchParams]);

  useEffect(() => {
    load();
  }, [load]);

  // If deleting the last row of the last page leaves the page empty, step back a page.
  useEffect(() => {
    if (result && result.data.length === 0 && page > 1) updateParams({ page: page - 1 });
  }, [result, page, updateParams]);

  const handleStatusChange = async (application, newStatus) => {
    setNotice('');
    try {
      const updated = await applicationsApi.update(application.id, { status: newStatus });
      // Update the row in place instead of reloading the whole list.
      setResult((r) => ({ ...r, data: r.data.map((a) => (a.id === updated.id ? updated : a)) }));
      setNotice(`${application.company} moved to ${STATUS_LABEL[newStatus]}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (application) => {
    if (!window.confirm(`Delete the application to ${application.company}? This cannot be undone.`)) return;
    setNotice('');
    try {
      await applicationsApi.remove(application.id);
      setNotice(`Deleted ${application.company}.`);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const hasFilters = Boolean(status || searchParams.get('search'));
  const meta = result?.meta;

  return (
    <section>
      <div className="page-head">
        <h1>Applications</h1>
        <Link to="/applications/new" className="btn btn--primary">
          + Add application
        </Link>
      </div>

      <div className="card toolbar">
        <input
          type="search"
          className="toolbar__search"
          placeholder="Search company or position..."
          aria-label="Search applications"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          maxLength={100}
        />
        <select aria-label="Filter by status" value={status} onChange={(e) => updateParams({ status: e.target.value })}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <select aria-label="Sort" value={sort} onChange={(e) => updateParams({ sort: e.target.value })}>
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      {notice && <Alert type="success">{notice}</Alert>}
      {error && <Alert onRetry={load}>{error}</Alert>}

      {loading && !result ? (
        <Spinner label="Loading applications" />
      ) : result && result.data.length === 0 ? (
        <div className="card empty">
          {hasFilters ? (
            <>
              <p>No applications match these filters.</p>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => {
                  setSearchInput('');
                  updateParams({ status: '', search: '' });
                }}
              >
                Clear filters
              </button>
            </>
          ) : (
            <>
              <p>No applications yet.</p>
              <Link to="/applications/new" className="btn btn--primary">
                + Add your first application
              </Link>
            </>
          )}
        </div>
      ) : (
        result && (
          <div className={`card table-wrap ${loading ? 'is-loading' : ''}`}>
            <table className="table">
              <thead>
                <tr>
                  <th>Company / Position</th>
                  <th>Status</th>
                  <th className="hide-sm">Salary</th>
                  <th className="hide-sm">Location</th>
                  <th className="hide-sm">Applied</th>
                  <th>Follow-up</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {result.data.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <div className="strong">
                        {a.jobUrl ? (
                          <a href={a.jobUrl} target="_blank" rel="noreferrer noopener">
                            {a.company} ↗
                          </a>
                        ) : (
                          a.company
                        )}
                      </div>
                      <div className="muted small">{a.position}</div>
                    </td>
                    <td>
                      <select
                        className={`status-select badge--${a.status}`}
                        aria-label={`Status for ${a.company}`}
                        value={a.status}
                        onChange={(e) => handleStatusChange(a, e.target.value)}
                      >
                        {STATUSES.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="hide-sm">{a.salary || '-'}</td>
                    <td className="hide-sm">
                      {a.location || '-'}
                      <div className="muted small">{a.workMode}</div>
                    </td>
                    <td className="hide-sm">{formatDate(a.appliedDate)}</td>
                    <td>{formatDate(a.followUpDate)}</td>
                    <td className="actions">
                      <Link to={`/applications/${a.id}/edit`} className="btn btn--ghost btn--small">
                        Edit
                      </Link>
                      <button type="button" className="btn btn--danger btn--small" onClick={() => handleDelete(a)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {meta && (
              <div className="pagination">
                <span className="muted small">
                  {meta.total} application{meta.total === 1 ? '' : 's'} · page {meta.page} of {meta.pages}
                </span>
                <div>
                  <button type="button" className="btn btn--ghost btn--small" disabled={page <= 1} onClick={() => updateParams({ page: page - 1 })}>
                    Previous
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--small"
                    disabled={page >= meta.pages}
                    onClick={() => updateParams({ page: page + 1 })}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )
      )}
    </section>
  );
}
