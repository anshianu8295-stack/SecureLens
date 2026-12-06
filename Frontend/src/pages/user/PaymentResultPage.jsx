import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { formatDate, formatMoney, launchRazorpay, request } from '../../services/orderApi.js';

export const bodyClass = 'storefront reference-home';

export default function PaymentResultPage({ failed = false }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const id = params.get('order');
  const queryMessage = params.get('message');
  const [order, setOrder] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(queryMessage || '');

  useEffect(() => {
    let active = true;
    if (!id) {
      setMessage('Order details are missing.');
      setLoading(false);
      return undefined;
    }
    Promise.all([request(`/orders/${encodeURIComponent(id)}`), request('/auth/me')])
      .then(([orderResult, session]) => {
        if (active) {
          setOrder(orderResult.order);
          setUser(session.user);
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

  const retry = async () => {
    setBusy(true);
    setMessage('');
    try {
      const result = await request(`/orders/${encodeURIComponent(id)}/payment/retry`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      const paid = await launchRazorpay(result.payment, result.order, user);
      if (paid)
        navigate(`/pages/user/payment-success.html?order=${encodeURIComponent(id)}`, {
          replace: true,
        });
      else {
        const refreshed = await request(`/orders/${encodeURIComponent(id)}`);
        setOrder(refreshed.order);
        setMessage('Payment did not complete. Your order remains saved, and you can retry again.');
      }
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
      <main className="catalog-page-width commerce-page payment-result-page">
        {loading ? (
          <div className="order-empty-state">Loading payment details…</div>
        ) : order ? (
          <section className={`payment-result-card ${failed ? 'is-failed' : 'is-success'}`}>
            <span className="payment-result-icon" aria-hidden="true">
              {failed ? '!' : '✓'}
            </span>
            <span className="reference-kicker">
              {failed ? 'PAYMENT NOT COMPLETED' : 'ORDER CONFIRMED'}
            </span>
            <h1>{failed ? 'Payment was not completed' : 'Thank you for your order'}</h1>
            <p>
              {failed
                ? 'Your order is safely saved. You can retry payment without creating a second order.'
                : order.paymentMethod === 'cod'
                  ? 'Your Cash on Delivery order has been placed.'
                  : order.paymentMethod === 'wallet'
                    ? 'Your SecureLens wallet payment was applied and your order is confirmed.'
                    : 'Your payment was verified securely and your order is confirmed.'}
            </p>
            {message && failed && <p className="order-alert is-error">{message}</p>}
            <div className="payment-result-summary">
              <div>
                <span>Order ID</span>
                <strong>{order.orderNumber}</strong>
              </div>
              <div>
                <span>Placed</span>
                <strong>{formatDate(order.createdAt)}</strong>
              </div>
              <div>
                <span>Payable total</span>
                <strong>{formatMoney(order.totalAmount)}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{order.orderStatus.replaceAll('_', ' ')}</strong>
              </div>
            </div>
            <div className="payment-result-actions">
              {failed &&
                order.paymentMethod === 'razorpay' &&
                order.paymentStatus !== 'paid' &&
                order.orderStatus === 'pending' && (
                  <button className="button primary" type="button" onClick={retry} disabled={busy}>
                    {busy ? 'Opening secure payment…' : 'Retry payment'}
                  </button>
                )}
              <Link
                className={`button ${failed ? 'secondary' : 'primary'}`}
                to={`/pages/user/order.html?id=${encodeURIComponent(order._id)}`}
              >
                View order details
              </Link>
              <a
                className="button secondary"
                href={`/api/orders/${encodeURIComponent(order._id)}/invoice`}
              >
                Download invoice
              </a>
            </div>
            <Link className="cart-continue-link" to="/pages/user/orders.html">
              My orders
            </Link>
          </section>
        ) : (
          <div className="order-empty-state">
            <h1>{failed ? 'Payment not completed' : 'Order placed'}</h1>
            <p>{message || 'We could not load the order information.'}</p>
            <Link className="button primary" to="/pages/user/orders.html">
              Open my orders
            </Link>
          </div>
        )}
      </main>
    </>
  );
}

PaymentResultPage.bodyClass = bodyClass;
