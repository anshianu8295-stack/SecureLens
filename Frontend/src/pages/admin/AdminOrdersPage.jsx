import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminWorkspaceNav from '../../components/AdminWorkspaceNav.jsx';
import { formatDate, formatMoney, orderStatusLabel, request } from '../../services/orderApi.js';
import { showCustomModal } from '../../services/customModal.js';

export const pageTitle = 'Orders | SecureLens Admin';
export const bodyClass = 'admin-page';
AdminOrdersPage.pageTitle = pageTitle;
AdminOrdersPage.bodyClass = bodyClass;

const statusOptions = [
  'pending',
  'confirmed',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
];
const paymentLabel = (status) =>
  ({
    cod_due: 'Cash due',
    refund_pending: 'Refund pending',
    refund_failed: 'Refund failed',
    refunded: 'Refunded',
  })[status] || orderStatusLabel(status);
const nextStatus = {
  confirmed: 'shipped',
  shipped: 'out_for_delivery',
  out_for_delivery: 'delivered',
};
const errorText = (error) => error?.message || 'Could not complete the request. Try again.';

export default function AdminOrdersPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [paymentStatus, setPaymentStatus] = useState('all');
  const [method, setMethod] = useState('all');
  const [returnStatus, setReturnStatus] = useState('all');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ orders: [], total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');

    const params = new URLSearchParams({
      page: String(page),
      limit: '10',
      sort,
    });

    if (search.trim()) params.set('search', search.trim());
    if (status !== 'all') params.set('status', status);
    if (paymentStatus !== 'all') params.set('paymentStatus', paymentStatus);
    if (method !== 'all') params.set('method', method);
    if (returnStatus !== 'all') params.set('returnStatus', returnStatus);

    try {
      const result = await request(`/admin/orders?${params}`);
      setData(result);
    } catch (loadError) {
      setError(errorText(loadError));
      setData({ orders: [], total: 0, totalPages: 1 });
    } finally {
      setLoading(false);
    }
  }, [page, search, status, paymentStatus, method, returnStatus, sort]);

  const loadDetail = useCallback(
    async (id = selectedId) => {
      if (!id) return;

      try {
        setDetail(await request(`/admin/orders/${encodeURIComponent(id)}`));
      } catch (loadError) {
        setNotice(errorText(loadError));
      }
    },
    [selectedId],
  );

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    if (selectedId) void loadDetail(selectedId);
    else setDetail(null);
  }, [selectedId, loadDetail]);

  const selected = detail?.order;
  const canCancel = selected && ['pending', 'confirmed'].includes(selected.orderStatus);
  const moveTo = selected && nextStatus[selected.orderStatus];
  const returnedProducts = useMemo(() => detail?.inventory || [], [detail]);
  const exportOrdersUrl = (format) => {
    const params = new URLSearchParams({ sort });
    if (search.trim()) params.set('search', search.trim());
    if (status !== 'all') params.set('status', status);
    if (paymentStatus !== 'all') params.set('paymentStatus', paymentStatus);
    if (method !== 'all') params.set('method', method);
    if (returnStatus !== 'all') params.set('returnStatus', returnStatus);
    return `/api/admin/orders/export/${format}?${params.toString()}`;
  };

  const runAction = async (path, options, successMessage) => {
    setActionBusy(true);
    setNotice('');

    try {
      await request(path, options);
      setNotice(successMessage);
      await Promise.all([loadOrders(), loadDetail()]);
    } catch (actionError) {
      setNotice(errorText(actionError));
    } finally {
      setActionBusy(false);
    }
  };

  const changeStatus = async () => {
    if (!moveTo || !selected) return;

    const label = orderStatusLabel(moveTo);
    const answer = await showCustomModal({
      title: 'Update order status?',
      message: `Move ${selected.orderNumber} to ${label}?`,
      confirmText: `Mark ${label}`,
      cancelText: 'Keep current status',
    });

    if (!answer.confirmed) return;

    void runAction(
      `/admin/orders/${selected._id}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status: moveTo }),
      },
      `Order moved to ${label}.`,
    );
  };

  const cancelSelected = async () => {
    if (!selected) return;

    const answer = await showCustomModal({
      title: 'Cancel order?',
      message:
        selected.paymentMethod === 'wallet'
          ? `Cancel ${selected.orderNumber}? The paid amount will be returned to the customer's wallet.`
          : `Cancel ${selected.orderNumber}? A captured Razorpay payment will be refunded.`,
      confirmText: 'Cancel order',
      cancelText: 'Keep order',
      danger: true,
      inputLabel: 'Cancellation reason (optional)',
      inputPlaceholder: 'Type a reason, if you want...',
    });

    if (!answer.confirmed) return;

    void runAction(
      `/admin/orders/${selected._id}/cancel`,
      {
        method: 'POST',
        body: JSON.stringify({ reason: answer.value }),
      },
      'Cancellation request recorded.',
    );
  };

  const reviewReturn = async (decision) => {
    if (!selected) return;

    const accepted = decision === 'accepted';
    const answer = await showCustomModal({
      title: accepted ? 'Accept return request?' : 'Reject return request?',
      message: `${accepted ? 'Accept' : 'Reject'} the return request for ${selected.orderNumber}?`,
      confirmText: accepted ? 'Accept return' : 'Reject return',
      cancelText: 'Go back',
      danger: !accepted,
      inputLabel: 'Note for the customer (optional)',
      inputPlaceholder: 'Type a note, if you want...',
    });

    if (!answer.confirmed) return;

    void runAction(
      `/admin/orders/${selected._id}/return/review`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          decision,
          note: answer.value,
        }),
      },
      `Return request ${decision}.`,
    );
  };

  const completeReturn = async () => {
    if (!selected) return;

    const isCash = selected.paymentMethod === 'cod';
    const message = isCash
      ? 'Confirm only after returning the cash to the customer. Complete this return?'
      : 'Complete this return and issue the Razorpay refund?';

    const answer = await showCustomModal({
      title: 'Complete return?',
      message,
      confirmText: 'Complete return',
      cancelText: 'Go back',
      danger: !isCash,
    });

    if (!answer.confirmed) return;

    void runAction(
      `/admin/orders/${selected._id}/return/complete`,
      {
        method: 'POST',
        body: JSON.stringify({
          reason: selected.returnRequest?.reason?.slice(0, 300) || '',
          confirmCashRefund: isCash,
        }),
      },
      'Return completion recorded.',
    );
  };

  const completeReturnToWallet = async () => {
    if (!selected) return;
    const answer = await showCustomModal({
      title: 'Refund this return to wallet?',
      message: `Credit ${formatMoney(selected.totalAmount)} to ${selected.user?.name || 'the customer'}'s wallet and restock the returned items?`,
      confirmText: 'Credit wallet',
      cancelText: 'Go back',
      danger: true,
    });
    if (!answer.confirmed) return;
    void runAction(
      `/admin/wallet/orders/${selected._id}/return-refund`,
      {
        method: 'POST',
        body: JSON.stringify({ reason: selected.returnRequest?.reason?.slice(0, 300) || '' }),
      },
      'Return completed and refund credited to the customer wallet.',
    );
  };

  const retryRefund = async () => {
    if (!selected) return;

    const answer = await showCustomModal({
      title: 'Retry refund?',
      message: 'Retry this refund with the same idempotency key?',
      confirmText: 'Retry refund',
      cancelText: 'Go back',
      danger: true,
    });

    if (!answer.confirmed) return;

    void runAction(
      `/admin/orders/${selected._id}/refund/retry`,
      {
        method: 'POST',
        body: JSON.stringify({}),
      },
      'Refund retry submitted.',
    );
  };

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
          <strong>Order management</strong>
          <span className="badge">Administrator</span>
        </header>

        <main className="admin-content admin-orders-content">
          <div className="admin-title-row">
            <div>
              <span className="eyebrow">SecureLens workspace</span>
              <h1>Orders</h1>
              <p>Review customer orders, update delivery status, and resolve returns.</p>
            </div>
            <div className="admin-order-export-actions" aria-label="Download order reports">
              <a className="button secondary" href={exportOrdersUrl('pdf')}>
                Download PDF
              </a>
              <a className="button secondary" href={exportOrdersUrl('xlsx')}>
                Download Excel
              </a>
            </div>
          </div>

          <section className="stats-grid admin-order-stats" aria-label="Order overview">
            <article className="stat-card">
              <small>Matching orders</small>
              <strong>{data.total}</strong>
            </article>
            <article className="stat-card">
              <small>Current page</small>
              <strong>
                {page} / {data.totalPages}
              </strong>
            </article>
            <article className="stat-card">
              <small>Newest first</small>
              <strong>↓</strong>
            </article>
          </section>

          <section className="table-card admin-orders-table-card">
            <div className="admin-orders-filters">
              <label className="admin-search-field">
                Search orders, customers, or products
                <input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Order ID, name, email, phone…"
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
                Status
                <select
                  value={status}
                  onChange={(event) => {
                    setStatus(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">All statuses</option>
                  {statusOptions.map((value) => (
                    <option key={value} value={value}>
                      {orderStatusLabel(value)}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Payment
                <select
                  value={paymentStatus}
                  onChange={(event) => {
                    setPaymentStatus(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">All payments</option>
                  {[
                    'cod_due',
                    'pending',
                    'failed',
                    'paid',
                    'refund_pending',
                    'refund_failed',
                    'refunded',
                  ].map((value) => (
                    <option key={value} value={value}>
                      {paymentLabel(value)}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Method
                <select
                  value={method}
                  onChange={(event) => {
                    setMethod(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">All methods</option>
                  <option value="cod">Cash on Delivery</option>
                  <option value="razorpay">Razorpay</option>
                </select>
              </label>

              <label>
                Return
                <select
                  value={returnStatus}
                  onChange={(event) => {
                    setReturnStatus(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">All returns</option>
                  <option value="none">No request</option>
                  {['requested', 'accepted', 'rejected', 'processing', 'completed'].map((value) => (
                    <option key={value} value={value}>
                      {orderStatusLabel(value)}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Sort
                <select
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="amount_high">Amount: high to low</option>
                  <option value="amount_low">Amount: low to high</option>
                </select>
              </label>
            </div>

            {error && (
              <p className="commerce-message is-error" role="alert">
                {error}
              </p>
            )}

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Total</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th>Return</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="8">Loading orders…</td>
                    </tr>
                  ) : data.orders.length ? (
                    data.orders.map((order) => (
                      <tr key={order._id}>
                        <td>
                          <strong>{order.orderNumber}</strong>
                          <small className="admin-cell-subtext">
                            {order.items?.length || 0} item(s)
                          </small>
                        </td>
                        <td>
                          {order.user?.name || order.address?.fullName || 'Customer'}
                          <small className="admin-cell-subtext">
                            {order.user?.email || order.user?.phone || order.address?.phone}
                          </small>
                        </td>
                        <td>{formatDate(order.createdAt)}</td>
                        <td>{formatMoney(order.totalAmount)}</td>
                        <td>
                          {order.paymentMethod === 'cod'
                            ? 'Cash'
                            : order.paymentMethod === 'wallet'
                              ? 'Wallet'
                              : 'Razorpay'}
                          <small className="admin-cell-subtext">
                            {paymentLabel(order.paymentStatus)}
                          </small>
                        </td>
                        <td>
                          <span className={`admin-state-pill state-${order.orderStatus}`}>
                            {orderStatusLabel(order.orderStatus)}
                          </span>
                        </td>
                        <td>
                          {order.returnRequest?.status
                            ? orderStatusLabel(order.returnRequest.status)
                            : '—'}
                        </td>
                        <td>
                          <button
                            className="button secondary button-small"
                            type="button"
                            onClick={() => {
                              setNotice('');
                              setSelectedId(order._id);
                            }}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="8" className="admin-orders-empty">
                        No orders match these filters.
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
                  : 'No orders'}
              </span>
              <div>
                <button
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  Previous
                </button>
                <strong>
                  Page {page} of {data.totalPages}
                </strong>
                <button
                  disabled={page >= data.totalPages || loading}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </section>
        </main>
      </div>

      {selectedId && (
        <div
          className="admin-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !actionBusy) setSelectedId('');
          }}
        >
          <section
            className="admin-order-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-order-heading"
          >
            <header>
              <div>
                <span className="eyebrow">Full order record</span>
                <h2 id="admin-order-heading">{selected?.orderNumber || 'Loading order…'}</h2>
              </div>
              <button
                className="admin-modal-close"
                type="button"
                onClick={() => setSelectedId('')}
                aria-label="Close"
              >
                ×
              </button>
            </header>

            {notice && (
              <p
                className={`commerce-message ${/could not|failed|error|not found/i.test(notice) ? 'is-error' : ''}`}
                role="status"
              >
                {notice}
              </p>
            )}

            {!selected ? (
              <p>Loading details…</p>
            ) : (
              <>
                <div className="admin-order-summary-grid">
                  <div>
                    <small>Customer</small>
                    <strong>{selected.user?.name || selected.address?.fullName}</strong>
                    <span>{selected.user?.email || 'Email unavailable'}</span>
                    <span>{selected.user?.phone || selected.address?.phone}</span>
                  </div>
                  <div>
                    <small>Placed</small>
                    <strong>{formatDate(selected.createdAt)}</strong>
                    <span>{selected.items.length} product(s)</span>
                  </div>
                  <div>
                    <small>Payment</small>
                    <strong>
                      {selected.paymentMethod === 'cod'
                        ? 'Cash on Delivery'
                        : selected.paymentMethod === 'wallet'
                          ? 'Wallet'
                          : 'Razorpay'}
                    </strong>
                    <span>{paymentLabel(selected.paymentStatus)}</span>
                  </div>
                  <div>
                    <small>Total payable</small>
                    <strong>{formatMoney(selected.totalAmount)}</strong>
                    <span>
                      Subtotal {formatMoney(selected.subtotal)} · Shipping{' '}
                      {formatMoney(selected.shippingAmount)} · Tax {formatMoney(selected.taxAmount)}
                    </span>
                    {selected.coupon?.discountAmount > 0 && (
                      <span>
                        Coupon {selected.coupon.code} · −{' '}
                        {formatMoney(selected.coupon.discountAmount)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="admin-order-address">
                  <strong>Delivery address</strong>
                  <p>
                    {selected.address.fullName} · {selected.address.phone}
                    <br />
                    {[
                      selected.address.line1,
                      selected.address.line2,
                      selected.address.landmark,
                      selected.address.city,
                      selected.address.state,
                      selected.address.pincode,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                </div>

                <h3>Products</h3>
                <div className="admin-order-items">
                  {selected.items.map((item) => (
                    <div key={`${item.product}-${item.name}`}>
                      <span>
                        {item.name}
                        <small>
                          Qty {item.quantity} × {formatMoney(item.unitPrice)}
                        </small>
                      </span>
                      <strong>{formatMoney(item.lineTotal)}</strong>
                    </div>
                  ))}
                </div>

                <div className="admin-order-actions">
                  {moveTo && (
                    <button className="button primary" disabled={actionBusy} onClick={changeStatus}>
                      Mark {orderStatusLabel(moveTo)}
                    </button>
                  )}
                  {selected.paymentMethod === 'razorpay' &&
                    ['pending', 'failed'].includes(selected.paymentStatus) && (
                      <button
                        className="button secondary"
                        disabled={actionBusy}
                        onClick={() =>
                          void runAction(
                            `/admin/orders/${selected._id}/payment/reconcile`,
                            { method: 'POST', body: JSON.stringify({}) },
                            'Payment status checked with Razorpay.',
                          )
                        }
                      >
                        Check payment status
                      </button>
                    )}
                  {canCancel && (
                    <button
                      className="button secondary danger-outline"
                      disabled={actionBusy}
                      onClick={cancelSelected}
                    >
                      Cancel order
                      {selected.paymentMethod === 'razorpay' && selected.paymentStatus === 'paid'
                        ? ' & refund'
                        : selected.paymentMethod === 'wallet' && selected.paymentStatus === 'paid'
                          ? ' & credit wallet'
                          : ''}
                    </button>
                  )}
                  {selected.returnRequest?.status === 'requested' && (
                    <>
                      <button
                        className="button primary"
                        disabled={actionBusy}
                        onClick={() => reviewReturn('accepted')}
                      >
                        Accept return
                      </button>
                      <button
                        className="button secondary danger-outline"
                        disabled={actionBusy}
                        onClick={() => reviewReturn('rejected')}
                      >
                        Reject return
                      </button>
                    </>
                  )}
                  {['accepted', 'processing'].includes(selected.returnRequest?.status) && (
                    <>
                      {selected.paymentMethod !== 'wallet' && (
                        <button
                          className="button primary"
                          disabled={actionBusy}
                          onClick={completeReturn}
                        >
                          Complete return{selected.paymentMethod === 'razorpay' ? ' & refund' : ''}
                        </button>
                      )}
                      <button
                        className="button secondary"
                        disabled={actionBusy}
                        onClick={completeReturnToWallet}
                      >
                        Complete & refund to wallet
                      </button>
                    </>
                  )}
                  {['refund_pending', 'refund_failed'].includes(selected.paymentStatus) && (
                    <button
                      className="button secondary"
                      disabled={actionBusy}
                      onClick={retryRefund}
                    >
                      Retry refund
                    </button>
                  )}
                </div>

                <div className="admin-order-history-columns">
                  <section>
                    <h3>Order history</h3>
                    {selected.orderHistory?.length ? (
                      [...selected.orderHistory].reverse().map((entry, index) => (
                        <p className="admin-history-entry" key={`${entry.event}-${index}`}>
                          <strong>{entry.event.replaceAll('_', ' ')}</strong>
                          <span>
                            {entry.from && `${orderStatusLabel(entry.from)} → `}
                            {orderStatusLabel(entry.to)}
                          </span>
                          <small>
                            {formatDate(entry.createdAt)}
                            {entry.note ? ` · ${entry.note}` : ''}
                          </small>
                        </p>
                      ))
                    ) : (
                      <p>No status changes recorded.</p>
                    )}
                  </section>
                  <section>
                    <h3>Payment history</h3>
                    {selected.paymentHistory?.length ? (
                      [...selected.paymentHistory].reverse().map((entry, index) => (
                        <p className="admin-history-entry" key={`${entry.event}-${index}`}>
                          <strong>{entry.event.replaceAll('_', ' ')}</strong>
                          <span>
                            {paymentLabel(entry.status)} · {formatMoney(entry.amount)}
                          </span>
                          <small>
                            {formatDate(entry.createdAt)}
                            {entry.reason ? ` · ${entry.reason}` : ''}
                          </small>
                        </p>
                      ))
                    ) : (
                      <p>No payment history recorded.</p>
                    )}
                  </section>
                </div>

                {selected.returnRequest?.status && (
                  <section className="admin-order-address">
                    <strong>
                      Return request · {orderStatusLabel(selected.returnRequest.status)}
                    </strong>
                    <p>{selected.returnRequest.reason}</p>
                    {selected.returnRequest.adminNote && (
                      <small>Admin note: {selected.returnRequest.adminNote}</small>
                    )}
                  </section>
                )}

                <details className="admin-inventory-audit">
                  <summary>Inventory adjustments ({returnedProducts.length})</summary>
                  {returnedProducts.length ? (
                    returnedProducts.map((entry) => (
                      <p key={entry._id}>
                        <strong>{entry.product?.name || 'Product removed'}</strong> ·{' '}
                        {entry.type.replaceAll('_', ' ')} · stock {entry.stockBefore} →{' '}
                        {entry.stockAfter}; reserved {entry.reservedBefore} → {entry.reservedAfter}
                        <small>
                          {formatDate(entry.createdAt)} · {entry.reason}
                        </small>
                      </p>
                    ))
                  ) : (
                    <p>No inventory changes recorded.</p>
                  )}
                </details>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
