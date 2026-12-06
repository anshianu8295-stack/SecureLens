import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminWorkspaceNav from '../../components/AdminWorkspaceNav.jsx';
import { formatDate, request } from '../../services/orderApi.js';

export const pageTitle = 'Inventory | SecureLens Admin';
export const bodyClass = 'admin-page';
AdminInventoryPage.pageTitle = pageTitle;
AdminInventoryPage.bodyClass = bodyClass;
const message = (error) => error?.message || 'Could not complete the request.';

export default function AdminInventoryPage() {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ products: [], total: 0, totalPages: 1, summary: {} });
  const [values, setValues] = useState({});
  const [reasons, setReasons] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [history, setHistory] = useState(null);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ page: String(page), limit: '10', sort });
    if (search.trim()) params.set('search', search.trim());
    try {
      const result = await request(`/admin/inventory?${params}`);
      setData(result);
      setValues(
        Object.fromEntries(result.products.map((product) => [product._id, product.onHand])),
      );
    } catch (loadError) {
      setError(message(loadError));
    } finally {
      setLoading(false);
    }
  }, [page, search, sort]);

  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);

  const saveStock = async (event, product) => {
    event.preventDefault();
    const stock = Number(values[product._id]);
    const reason = String(reasons[product._id] || '').trim();
    if (!Number.isInteger(stock) || stock < 0 || stock > 999999) {
      setError('On-hand stock must be a whole number from 0 to 999999.');
      return;
    }
    if (reason.length < 5) {
      setError('Add a short reason (at least 5 characters) for every stock adjustment.');
      return;
    }
    setBusyId(product._id);
    setError('');
    setNotice('');
    try {
      const result = await request(`/admin/inventory/${product._id}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ stock, reason, idempotencyKey: crypto.randomUUID() }),
      });
      setNotice(result.message);
      setReasons((previous) => ({ ...previous, [product._id]: '' }));
      await loadInventory();
    } catch (saveError) {
      setError(message(saveError));
    } finally {
      setBusyId('');
    }
  };

  const showHistory = async (product) => {
    setHistory({ product, loading: true, adjustments: [] });
    try {
      setHistory({
        product,
        ...(await request(`/admin/inventory/${product._id}/history?limit=30`)),
        loading: false,
      });
    } catch (loadError) {
      setHistory({ product, loading: false, adjustments: [], error: message(loadError) });
    }
  };

  const summary = data.summary || {};
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="brand" to="/">
          <span className="brand-mark">◉</span>
          <span className="brand-name">SecureLens</span>
        </Link>
        <div>
          <small className="eyebrow" style={{ color: '#aeb2c6', padding: '0 14px' }}>
            Workspace
          </small>
          <AdminWorkspaceNav />
        </div>
        <div style={{ marginTop: 'auto' }}>
          <a id="admin-logout" href="#">
            ↪ Sign out
          </a>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <strong>Inventory management</strong>
          <span className="badge">Administrator</span>
        </header>
        <main className="admin-content admin-inventory-content">
          <div className="admin-title-row">
            <div>
              <span className="eyebrow">SecureLens workspace</span>
              <h1>Inventory</h1>
              <p>Set on-hand quantities and review every automatic or manual stock movement.</p>
            </div>
          </div>
          <section className="stats-grid admin-inventory-stats" aria-label="Inventory overview">
            <article className="stat-card">
              <small>Active products</small>
              <strong>{summary.skus ?? '—'}</strong>
            </article>
            <article className="stat-card">
              <small>Low stock (1–5 available)</small>
              <strong>{summary.lowStock ?? '—'}</strong>
            </article>
            <article className="stat-card">
              <small>Out of stock</small>
              <strong>{summary.outOfStock ?? '—'}</strong>
            </article>
            <article className="stat-card">
              <small>Units reserved for payment</small>
              <strong>{summary.unitsReserved ?? '—'}</strong>
            </article>
          </section>
          <section className="table-card admin-inventory-table-card">
            <div className="admin-inventory-toolbar">
              <label className="admin-search-field">
                Find product
                <input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Product name or SKU"
                />
              </label>
              <button
                className="button secondary"
                type="button"
                onClick={() => {
                  setSearch('');
                  setPage(1);
                }}
              >
                Clear
              </button>
              <label>
                Sort
                <select
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="newest">Recently updated</option>
                  <option value="name_asc">Name A–Z</option>
                  <option value="name_desc">Name Z–A</option>
                  <option value="stock_low">On hand: low first</option>
                  <option value="stock_high">On hand: high first</option>
                </select>
              </label>
            </div>
            {error && (
              <p className="commerce-message is-error" role="alert">
                {error}
              </p>
            )}
            {notice && (
              <p className="commerce-message" role="status">
                {notice}
              </p>
            )}
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>On hand</th>
                    <th>Reserved</th>
                    <th>Available</th>
                    <th>Publication</th>
                    <th>Stock adjustment</th>
                    <th>History</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="8">Loading inventory…</td>
                    </tr>
                  ) : data.products.length ? (
                    data.products.map((product) => (
                      <tr key={product._id}>
                        <td>
                          <strong>{product.name}</strong>
                          <small className="admin-cell-subtext">SKU {product.sku || '—'}</small>
                        </td>
                        <td>{product.category?.name || '—'}</td>
                        <td>{product.onHand}</td>
                        <td>{product.reserved}</td>
                        <td>
                          <strong className={product.available <= 5 ? 'admin-stock-low' : ''}>
                            {product.available}
                          </strong>
                        </td>
                        <td>
                          <span
                            className={`admin-state-pill ${product.status === 'published' ? 'state-delivered' : 'state-pending'}`}
                          >
                            {product.status}
                          </span>
                        </td>
                        <td>
                          <form
                            className="admin-stock-form"
                            onSubmit={(event) => saveStock(event, product)}
                          >
                            <label className="visually-hidden" htmlFor={`stock-${product._id}`}>
                              New on-hand stock for {product.name}
                            </label>
                            <input
                              id={`stock-${product._id}`}
                              type="number"
                              min="0"
                              max="999999"
                              step="1"
                              value={values[product._id] ?? product.onHand}
                              onChange={(event) =>
                                setValues((previous) => ({
                                  ...previous,
                                  [product._id]: event.target.value,
                                }))
                              }
                            />
                            <label className="visually-hidden" htmlFor={`reason-${product._id}`}>
                              Reason for stock adjustment
                            </label>
                            <input
                              id={`reason-${product._id}`}
                              value={reasons[product._id] || ''}
                              onChange={(event) =>
                                setReasons((previous) => ({
                                  ...previous,
                                  [product._id]: event.target.value,
                                }))
                              }
                              placeholder="Reason (required)"
                              minLength="5"
                              maxLength="300"
                            />
                            <button
                              className="button primary button-small"
                              type="submit"
                              disabled={busyId === product._id}
                            >
                              {busyId === product._id ? 'Saving…' : 'Save'}
                            </button>
                          </form>
                        </td>
                        <td>
                          <button
                            className="button secondary button-small"
                            type="button"
                            onClick={() => showHistory(product)}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="8" className="admin-orders-empty">
                        No products match this search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <span>
                {data.total
                  ? `Showing ${(page - 1) * 10 + 1}–${Math.min(page * 10, data.total)} of ${data.total}`
                  : 'No products'}
              </span>
              <div>
                <button
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                >
                  Previous
                </button>
                <strong>
                  Page {page} of {data.totalPages}
                </strong>
                <button
                  disabled={page >= data.totalPages || loading}
                  onClick={() => setPage((value) => value + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </section>
          <p className="admin-inventory-note">
            On-hand is physical stock. Reserved units are held for unpaid online checkouts and are
            not available to new carts.
          </p>
        </main>
      </div>
      {history && (
        <div
          className="admin-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setHistory(null);
          }}
        >
          <section
            className="admin-order-modal admin-inventory-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="inventory-history-title"
          >
            <header>
              <div>
                <span className="eyebrow">Stock movement log</span>
                <h2 id="inventory-history-title">{history.product.name}</h2>
              </div>
              <button
                className="admin-modal-close"
                type="button"
                onClick={() => setHistory(null)}
                aria-label="Close"
              >
                ×
              </button>
            </header>
            {history.loading ? (
              <p>Loading history…</p>
            ) : history.error ? (
              <p className="commerce-message is-error">{history.error}</p>
            ) : history.adjustments.length ? (
              history.adjustments.map((entry) => (
                <p className="admin-history-entry" key={entry._id}>
                  <strong>{entry.type.replaceAll('_', ' ')}</strong>
                  <span>
                    On hand {entry.stockBefore} → {entry.stockAfter} · reserved{' '}
                    {entry.reservedBefore} → {entry.reservedAfter}
                  </span>
                  <small>
                    {formatDate(entry.createdAt)} · {entry.actor?.name || 'System'}
                    {entry.reason ? ` · ${entry.reason}` : ''}
                  </small>
                </p>
              ))
            ) : (
              <p>No stock movements have been recorded.</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
