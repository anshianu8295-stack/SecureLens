import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  formatDate,
  formatMoney,
  orderStatuses,
  orderStatusLabel,
  request,
} from '../../services/orderApi.js';

export const pageTitle = 'Order details | SecureLens';
export const bodyClass = 'storefront reference-home';

function Tracking({ order }) {
  const cancelled = order.orderStatus === 'cancelled';
  const activeIndex = orderStatuses.indexOf(order.orderStatus);
  return (
    <section className="order-tracking-card">
      <div className="order-section-heading">
        <div>
          <span className="reference-kicker">ORDER PROGRESS</span>
          <h2>{cancelled ? 'This order was cancelled' : 'Track your delivery'}</h2>
        </div>
        <span className={`order-status-pill status-${order.orderStatus}`}>
          {orderStatusLabel(order.orderStatus)}
        </span>
      </div>
      {cancelled ? (
        <div className="order-cancelled-note">
          {order.cancelReason
            ? `Reason: ${order.cancelReason}`
            : 'This order will not be delivered.'}
        </div>
      ) : (
        <ol className="order-tracking-steps">
          {orderStatuses.map((status, index) => {
            const completed = activeIndex >= index;
            return (
              <li
                key={status}
                className={`${completed ? 'is-complete' : ''} ${activeIndex === index ? 'is-current' : ''}`}
              >
                <span className="tracking-dot">{completed ? '✓' : index + 1}</span>
                <strong>{orderStatusLabel(status)}</strong>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export default function OrderDetailPage() {
  const [params] = useSearchParams();
  const id = params.get('id');
  const [order, setOrder] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [returnReason, setReturnReason] = useState('');
  const [busy, setBusy] = useState(false);
  const reload = () =>
    request(`/orders/${encodeURIComponent(id)}`).then((result) => setOrder(result.order));

  useEffect(() => {
    let active = true;
    if (!id) {
      setMessage('Order ID is missing.');
      setLoading(false);
      return undefined;
    }
    request(`/orders/${encodeURIComponent(id)}`)
      .then((result) => {
        if (active) {
          setOrder(result.order);
          setMessage('');
        }
      })
      .catch((error) => {
        if (active) setMessage(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const cancel = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await request(`/orders/${encodeURIComponent(id)}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify({ reason: cancelReason }),
      });
      await reload();
      setCancelOpen(false);
      setMessage('Your order has been cancelled.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  const submitReturn = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await request(`/orders/${encodeURIComponent(id)}/return`, {
        method: 'POST',
        body: JSON.stringify({ reason: returnReason }),
      });
      await reload();
      setMessage('Return request submitted. Our team will review it.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <header className="reference-header">
        <div className="reference-header-inner">
          <Link className="reference-brand" to="/">
            <span className="reference-brand-mark" aria-hidden="true">
              ◉
            </span>
            SecureLens
          </Link>
          <nav className="reference-nav">
            <Link to="/">Home</Link>
            <Link to="/pages/user/products.html">Shop</Link>
            <Link to="/pages/user/orders.html">My orders</Link>
            <Link to="/pages/user/contact.html">Contact Us</Link>
          </nav>
          <div className="reference-actions">
            <Link className="reference-account" to="/pages/user/profile.html">
              My account
            </Link>
          </div>
        </div>
      </header>
      <main className="catalog-page-width commerce-page order-detail-page">
        <nav className="order-breadcrumbs">
          <Link to="/pages/user/orders.html">My orders</Link>
          <span>›</span>
          <strong>Order details</strong>
        </nav>
        {loading ? (
          <div className="order-empty-state">Loading order details…</div>
        ) : message && !order ? (
          <div className="order-empty-state">
            <h2>We couldn't open this order</h2>
            <p>{message}</p>
            <Link className="button primary" to="/pages/user/orders.html">
              Back to my orders
            </Link>
          </div>
        ) : (
          order && (
            <>
              <div className="commerce-title order-detail-title">
                <div>
                  <span className="reference-kicker">
                    ORDER PLACED {formatDate(order.createdAt)}
                  </span>
                  <h1>Order {order.orderNumber}</h1>
                  <p>
                    {order.items.reduce((sum, item) => sum + item.quantity, 0)} items · Total{' '}
                    {formatMoney(order.totalAmount)}
                  </p>
                </div>
                <a
                  className="button secondary"
                  href={`/api/orders/${encodeURIComponent(order._id)}/invoice`}
                >
                  ↓ Download invoice
                </a>
              </div>
              {message && (
                <p
                  className={`order-alert ${message.toLowerCase().includes('cancel') && !message.toLowerCase().includes('cannot') ? '' : 'is-error'}`}
                  role="status"
                >
                  {message}
                </p>
              )}
              <Tracking order={order} />
              <div className="order-detail-grid">
                <section className="order-detail-card order-products-card">
                  <div className="order-section-heading">
                    <div>
                      <span className="reference-kicker">ORDER SUMMARY</span>
                      <h2>Products and totals</h2>
                    </div>
                  </div>
                  {order.items.map((item, index) => (
                    <article className="checkout-order-item" key={`${item.sku}-${index}`}>
                      <div className="checkout-order-image">
                        {item.image ? (
                          <img
                            src={
                              item.image.startsWith('http')
                                ? item.image
                                : `/${item.image.replace(/^\/+/, '')}`
                            }
                            alt=""
                          />
                        ) : (
                          <span>◉</span>
                        )}
                      </div>
                      <div>
                        <h3>{item.name}</h3>
                        {item.sku && <p>SKU {item.sku}</p>}
                        <p>
                          Quantity: {item.quantity} × {formatMoney(item.unitPrice)}
                        </p>
                      </div>
                      <strong>{formatMoney(item.lineTotal)}</strong>
                    </article>
                  ))}
                  <div className="order-total-breakdown">
                    <div>
                      <span>Subtotal</span>
                      <strong>{formatMoney(order.subtotal)}</strong>
                    </div>
                    {order.coupon?.discountAmount > 0 && (
                      <div className="order-coupon-discount">
                        <span>Coupon · {order.coupon.code}</span>
                        <strong>− {formatMoney(order.coupon.discountAmount)}</strong>
                      </div>
                    )}
                    <div>
                      <span>Shipping</span>
                      <strong>
                        {order.shippingAmount ? formatMoney(order.shippingAmount) : 'FREE'}
                      </strong>
                    </div>
                    <div>
                      <span>Taxes</span>
                      <strong>{order.taxAmount ? formatMoney(order.taxAmount) : 'Included'}</strong>
                    </div>
                    <div className="order-total-line">
                      <span>Payable total</span>
                      <strong>{formatMoney(order.totalAmount)}</strong>
                    </div>
                  </div>
                </section>
                <aside className="order-detail-side">
                  <section className="order-detail-card">
                    <div className="order-section-heading">
                      <div>
                        <span className="reference-kicker">DELIVERY ADDRESS</span>
                        <h2>{order.address.label || 'Address'}</h2>
                      </div>
                    </div>
                    <strong>{order.address.fullName}</strong>
                    <p>
                      {order.address.line1}
                      {order.address.line2 ? `, ${order.address.line2}` : ''}
                      {order.address.landmark ? `, ${order.address.landmark}` : ''}
                      <br />
                      {order.address.city}, {order.address.state} {order.address.pincode}
                    </p>
                    <p>+91 {order.address.phone}</p>
                  </section>
                  <section className="order-detail-card">
                    <div className="order-section-heading">
                      <div>
                        <span className="reference-kicker">PAYMENT</span>
                        <h2>
                          {order.paymentMethod === 'cod'
                            ? 'Cash on Delivery'
                            : order.paymentMethod === 'wallet'
                              ? 'SecureLens Wallet'
                              : 'Razorpay'}
                        </h2>
                      </div>
                    </div>
                    <p>
                      Status:{' '}
                      <strong>
                        {order.paymentStatus === 'cod_due'
                          ? 'Pay on delivery'
                          : order.paymentStatus}
                      </strong>
                    </p>
                    {order.razorpayPaymentId && (
                      <p>
                        Payment ID: <small>{order.razorpayPaymentId}</small>
                      </p>
                    )}
                  </section>
                </aside>
              </div>
              {['pending', 'confirmed'].includes(order.orderStatus) &&
                order.paymentStatus !== 'paid' && (
                  <section className="order-action-card">
                    <div>
                      <h2>Need to cancel this order?</h2>
                      <p>
                        You can cancel before it is shipped. Add an optional reason to help us
                        improve.
                      </p>
                    </div>
                    {cancelOpen ? (
                      <form className="order-reason-form" onSubmit={cancel}>
                        <label htmlFor="cancel-reason">
                          Cancellation reason <span>(optional)</span>
                        </label>
                        <textarea
                          id="cancel-reason"
                          value={cancelReason}
                          onChange={(event) => setCancelReason(event.target.value)}
                          maxLength="300"
                          rows="3"
                          placeholder="Tell us why you are cancelling"
                        />
                        <div className="order-actions">
                          <button
                            type="button"
                            className="button secondary"
                            onClick={() => setCancelOpen(false)}
                          >
                            Keep order
                          </button>
                          <button type="submit" className="button danger-outline" disabled={busy}>
                            {busy ? 'Cancelling…' : 'Confirm cancellation'}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        className="button danger-outline"
                        type="button"
                        onClick={() => setCancelOpen(true)}
                      >
                        Cancel order
                      </button>
                    )}
                  </section>
                )}
              {order.orderStatus === 'delivered' && !order.returnRequest?.status && (
                <section className="order-action-card">
                  <div>
                    <h2>Request a return</h2>
                    <p>Please describe why you want to return this delivered order.</p>
                  </div>
                  <form className="order-reason-form" onSubmit={submitReturn}>
                    <label htmlFor="return-reason">
                      Return reason <span>(required)</span>
                    </label>
                    <textarea
                      id="return-reason"
                      value={returnReason}
                      onChange={(event) => setReturnReason(event.target.value)}
                      minLength="5"
                      maxLength="500"
                      rows="3"
                      required
                      placeholder="Describe the issue or reason for the return"
                    />
                    <div className="order-actions">
                      <button
                        type="submit"
                        className="button primary"
                        disabled={busy || returnReason.trim().length < 5}
                      >
                        {busy ? 'Submitting…' : 'Submit return request'}
                      </button>
                    </div>
                  </form>
                </section>
              )}
              {order.returnRequest?.status && (
                <section className="order-return-note">
                  <strong>Return request {order.returnRequest.status}</strong>
                  <p>{order.returnRequest.reason}</p>
                </section>
              )}
              <Link className="cart-continue-link" to="/pages/user/orders.html">
                ← Back to my orders
              </Link>
            </>
          )
        )}
      </main>
    </>
  );
}

OrderDetailPage.pageTitle = pageTitle;
OrderDetailPage.bodyClass = bodyClass;
