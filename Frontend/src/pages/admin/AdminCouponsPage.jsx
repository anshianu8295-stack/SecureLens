import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminWorkspaceNav from '../../components/AdminWorkspaceNav.jsx';
import { formatDate, formatMoney, request } from '../../services/orderApi.js';
import { showCustomModal } from '../../services/customModal.js';
import '../../styles/coupons.css';

export const pageTitle = 'Coupons | SecureLens Admin';
export const bodyClass = 'admin-page';

const localDateTime = (value) => {
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

const newCouponForm = () => {
  const startsAt = new Date();
  const expiresAt = new Date(startsAt.getTime() + 30 * 24 * 60 * 60 * 1000);
  return {
    code: '',
    discountType: 'percentage',
    discountValue: '10',
    minimumOrderAmount: '0',
    maximumDiscountAmount: '',
    startsAt: localDateTime(startsAt),
    expiresAt: localDateTime(expiresAt),
    isActive: true,
  };
};

const couponStatus = (coupon) => {
  if (coupon.isDeleted) return { label: 'Deleted', className: 'is-deleted' };
  const now = Date.now();
  if (new Date(coupon.expiresAt).getTime() <= now)
    return { label: 'Expired', className: 'is-expired' };
  if (new Date(coupon.startsAt).getTime() > now)
    return { label: 'Scheduled', className: 'is-scheduled' };
  if (!coupon.isActive) return { label: 'Inactive', className: 'is-inactive' };
  return { label: 'Active', className: 'is-active' };
};

const discountLabel = (coupon) =>
  coupon.discountType === 'percentage'
    ? `${coupon.discountValue}% off${coupon.maximumDiscountAmount ? ` · Max ${formatMoney(coupon.maximumDiscountAmount)}` : ''}`
    : `${formatMoney(coupon.discountValue)} off`;

export default function AdminCouponsPage() {
  const [form, setForm] = useState(newCouponForm);
  const [editingId, setEditingId] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({
    coupons: [],
    total: 0,
    totalPages: 1,
    stats: { active: 0, scheduled: 0, expired: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ page: String(page), limit: '10', status });
    if (search.trim()) params.set('search', search.trim());

    try {
      const result = await request(`/admin/coupons?${params}`);
      setData(result);
    } catch (loadError) {
      setError(loadError.message || 'Could not load coupons.');
      setData((current) => ({ ...current, coupons: [], total: 0, totalPages: 1 }));
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    void loadCoupons();
  }, [loadCoupons]);

  const resetForm = () => {
    setEditingId('');
    setForm(newCouponForm());
    setNotice('');
  };

  const saveCoupon = async (event) => {
    event.preventDefault();
    setSaving(true);
    setNotice('');
    setError('');

    try {
      const payload = {
        ...form,
        code: form.code.trim().toUpperCase(),
        discountValue: Number(form.discountValue),
        minimumOrderAmount: Number(form.minimumOrderAmount || 0),
        maximumDiscountAmount:
          form.discountType === 'percentage' && form.maximumDiscountAmount
            ? Number(form.maximumDiscountAmount)
            : null,
        startsAt: new Date(form.startsAt).toISOString(),
        expiresAt: new Date(form.expiresAt).toISOString(),
      };
      const result = await request(
        `/admin/coupons${editingId ? `/${encodeURIComponent(editingId)}` : ''}`,
        {
          method: editingId ? 'PUT' : 'POST',
          body: JSON.stringify(payload),
        },
      );
      setNotice(result.message || (editingId ? 'Coupon updated.' : 'Coupon created.'));
      setEditingId('');
      setForm(newCouponForm());
      await loadCoupons();
    } catch (saveError) {
      setError(saveError.message || 'Could not save the coupon.');
    } finally {
      setSaving(false);
    }
  };

  const editCoupon = (coupon) => {
    setEditingId(coupon._id);
    setNotice('');
    setError('');
    setForm({
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: String(coupon.discountValue),
      minimumOrderAmount: String(coupon.minimumOrderAmount || 0),
      maximumDiscountAmount: coupon.maximumDiscountAmount
        ? String(coupon.maximumDiscountAmount)
        : '',
      startsAt: localDateTime(coupon.startsAt),
      expiresAt: localDateTime(coupon.expiresAt),
      isActive: coupon.isActive,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleStatus = async (coupon) => {
    const nextStatus = !coupon.isActive;
    const answer = await showCustomModal({
      title: nextStatus ? 'Activate this coupon?' : 'Deactivate this coupon?',
      message: `${coupon.code} will ${nextStatus ? 'be available' : 'stop being available'} at checkout.`,
      confirmText: nextStatus ? 'Activate coupon' : 'Deactivate coupon',
    });
    if (!answer.confirmed) return;

    try {
      await request(`/admin/coupons/${encodeURIComponent(coupon._id)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: nextStatus }),
      });
      setNotice(`${coupon.code} ${nextStatus ? 'activated' : 'deactivated'}.`);
      await loadCoupons();
    } catch (actionError) {
      setError(actionError.message || 'Could not update coupon status.');
    }
  };

  const deleteCoupon = async (coupon) => {
    const answer = await showCustomModal({
      title: 'Move coupon to deleted items?',
      message: `${coupon.code} will no longer be accepted at checkout. You can restore it later.`,
      confirmText: 'Delete coupon',
      danger: true,
    });
    if (!answer.confirmed) return;

    try {
      await request(`/admin/coupons/${encodeURIComponent(coupon._id)}`, { method: 'DELETE' });
      setNotice(`${coupon.code} moved to deleted items.`);
      await loadCoupons();
    } catch (actionError) {
      setError(actionError.message || 'Could not delete coupon.');
    }
  };

  const restoreCoupon = async (coupon) => {
    try {
      await request(`/admin/coupons/${encodeURIComponent(coupon._id)}/restore`, {
        method: 'PATCH',
      });
      setNotice(`${coupon.code} restored.`);
      await loadCoupons();
    } catch (actionError) {
      setError(actionError.message || 'Could not restore coupon.');
    }
  };

  const updateField = (event) => {
    const { name, value, checked, type } = event.target;
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="brand" to="/">
          <span className="brand-mark">◉</span>
          <span className="brand-name">SecureLens</span>
        </Link>
        <div>
          <small className="eyebrow admin-workspace-label">Workspace</small>
          <AdminWorkspaceNav />
        </div>
        <div className="admin-sidebar-bottom">
          <a id="admin-logout" href="#">
            ↪ Sign out
          </a>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <strong>Store promotions</strong>
          <span className="badge">Administrator</span>
        </header>

        <main className="admin-content coupon-admin-content">
          <div className="admin-title-row">
            <div>
              <span className="eyebrow">SecureLens workspace</span>
              <h1>Coupons</h1>
              <p>Create discounts customers can apply at checkout.</p>
            </div>
            <Link className="button secondary" to="/pages/admin/products.html">
              Manage products →
            </Link>
          </div>

          <section className="coupon-stat-grid" aria-label="Coupon summary">
            <article>
              <span>Active now</span>
              <strong>{data.stats?.active || 0}</strong>
            </article>
            <article>
              <span>Scheduled</span>
              <strong>{data.stats?.scheduled || 0}</strong>
            </article>
            <article>
              <span>Expired</span>
              <strong>{data.stats?.expired || 0}</strong>
            </article>
          </section>

          <section className="coupon-form-card">
            <header className="coupon-form-heading">
              <div>
                <span className="eyebrow">PROMOTION SETUP</span>
                <h2>{editingId ? `Edit ${form.code}` : 'Create a coupon'}</h2>
                <p>Coupons apply to the cart subtotal before shipping and taxes.</p>
              </div>
              <span className="coupon-form-icon" aria-hidden="true">
                %
              </span>
            </header>

            <form className="coupon-form" onSubmit={saveCoupon}>
              <div className="coupon-form-grid">
                <label>
                  Coupon code
                  <input
                    autoComplete="off"
                    maxLength={24}
                    minLength={3}
                    name="code"
                    onChange={(event) =>
                      setForm((current) => ({ ...current, code: event.target.value.toUpperCase() }))
                    }
                    placeholder="e.g. SECURE10"
                    pattern="[A-Za-z0-9][A-Za-z0-9_-]{2,23}"
                    required
                    value={form.code}
                  />
                </label>
                <label>
                  Discount type
                  <select name="discountType" onChange={updateField} value={form.discountType}>
                    <option value="percentage">Percentage off</option>
                    <option value="fixed">Fixed amount off</option>
                  </select>
                </label>
                <label>
                  Discount value {form.discountType === 'percentage' ? '(%)' : '(₹)'}
                  <input
                    max={form.discountType === 'percentage' ? 100 : 99999999.99}
                    min="0.01"
                    name="discountValue"
                    onChange={updateField}
                    required
                    step="0.01"
                    type="number"
                    value={form.discountValue}
                  />
                </label>
                <label>
                  Minimum order amount (₹)
                  <input
                    max="99999999.99"
                    min="0"
                    name="minimumOrderAmount"
                    onChange={updateField}
                    step="0.01"
                    type="number"
                    value={form.minimumOrderAmount}
                  />
                </label>
                {form.discountType === 'percentage' && (
                  <label>
                    Maximum discount (₹) <span>Optional cap</span>
                    <input
                      max="99999999.99"
                      min="0.01"
                      name="maximumDiscountAmount"
                      onChange={updateField}
                      placeholder="No cap"
                      step="0.01"
                      type="number"
                      value={form.maximumDiscountAmount}
                    />
                  </label>
                )}
                <label>
                  Starts at
                  <input
                    min={localDateTime(new Date())}
                    name="startsAt"
                    onChange={updateField}
                    required
                    type="datetime-local"
                    value={form.startsAt}
                  />
                </label>
                <label>
                  Expires at
                  <input
                    min={form.startsAt}
                    name="expiresAt"
                    onChange={updateField}
                    required
                    type="datetime-local"
                    value={form.expiresAt}
                  />
                </label>
              </div>

              <label className="coupon-active-toggle">
                <input
                  checked={form.isActive}
                  name="isActive"
                  onChange={updateField}
                  type="checkbox"
                />
                <span>
                  <strong>Enable coupon</strong>
                  <small>Customers can use it during its active date range.</small>
                </span>
              </label>

              {error && (
                <p className="coupon-form-message is-error" role="alert">
                  {error}
                </p>
              )}
              {notice && (
                <p className="coupon-form-message is-success" role="status">
                  {notice}
                </p>
              )}

              <div className="coupon-form-actions">
                <button className="button primary" disabled={saving} type="submit">
                  {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create coupon'}
                </button>
                {editingId && (
                  <button className="button secondary" onClick={resetForm} type="button">
                    Cancel edit
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="table-card coupon-table-card">
            <div className="coupon-table-toolbar">
              <div>
                <h2>Coupon list</h2>
                <p>Newest coupons first · {data.total} total</p>
              </div>
              <div className="coupon-filter-row">
                <label className="visually-hidden" htmlFor="coupon-search">
                  Search coupons
                </label>
                <input
                  id="coupon-search"
                  maxLength={100}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search coupon code"
                  type="search"
                  value={search}
                />
                <button
                  className="button secondary"
                  disabled={!search}
                  onClick={() => {
                    setSearch('');
                    setPage(1);
                  }}
                  type="button"
                >
                  Clear
                </button>
                <label className="visually-hidden" htmlFor="coupon-status">
                  Filter coupons
                </label>
                <select
                  id="coupon-status"
                  onChange={(event) => {
                    setStatus(event.target.value);
                    setPage(1);
                  }}
                  value={status}
                >
                  <option value="all">All coupons</option>
                  <option value="active">Active</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="inactive">Inactive</option>
                  <option value="expired">Expired</option>
                  <option value="deleted">Deleted</option>
                </select>
              </div>
            </div>

            {error && !notice && (
              <p className="coupon-table-error" role="alert">
                {error}
              </p>
            )}
            <div className="table-wrap">
              <table className="coupon-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Discount</th>
                    <th>Minimum order</th>
                    <th>Valid until</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td className="empty-state" colSpan="6">
                        Loading coupons…
                      </td>
                    </tr>
                  ) : data.coupons.length ? (
                    data.coupons.map((coupon) => {
                      const state = couponStatus(coupon);
                      return (
                        <tr key={coupon._id}>
                          <td>
                            <strong className="coupon-code-pill">{coupon.code}</strong>
                            <small>Starts {formatDate(coupon.startsAt)}</small>
                          </td>
                          <td>{discountLabel(coupon)}</td>
                          <td>{formatMoney(coupon.minimumOrderAmount || 0)}</td>
                          <td>{formatDate(coupon.expiresAt)}</td>
                          <td>
                            <span className={`coupon-status-pill ${state.className}`}>
                              {state.label}
                            </span>
                          </td>
                          <td>
                            <div className="coupon-row-actions">
                              {coupon.isDeleted ? (
                                <button
                                  className="button secondary"
                                  onClick={() => restoreCoupon(coupon)}
                                  type="button"
                                >
                                  Restore
                                </button>
                              ) : (
                                <>
                                  <button
                                    className="button secondary"
                                    onClick={() => editCoupon(coupon)}
                                    type="button"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    className="button secondary"
                                    onClick={() => toggleStatus(coupon)}
                                    type="button"
                                  >
                                    {coupon.isActive ? 'Deactivate' : 'Activate'}
                                  </button>
                                  <button
                                    className="button danger-outline"
                                    onClick={() => deleteCoupon(coupon)}
                                    type="button"
                                  >
                                    Delete
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td className="empty-state" colSpan="6">
                        {search ? 'No coupons match this search.' : 'No coupons to show yet.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="coupon-pagination">
              <span>
                Page {page} of {data.totalPages || 1}
              </span>
              <button
                className="button secondary"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
                type="button"
              >
                Previous
              </button>
              <button
                className="button secondary"
                disabled={page >= data.totalPages}
                onClick={() => setPage((value) => value + 1)}
                type="button"
              >
                Next
              </button>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

AdminCouponsPage.pageTitle = pageTitle;
AdminCouponsPage.bodyClass = bodyClass;
