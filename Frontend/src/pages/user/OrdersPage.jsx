import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDate, formatMoney, orderStatusLabel, request } from '../../services/orderApi.js';

export const pageTitle = 'My orders | SecureLens';
export const bodyClass = 'storefront reference-home';

export default function OrdersPage() {
  const [search, setSearch] = useState('');
  const [data, setData] = useState({ orders: [], page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '8' });
    if (search.trim()) params.set('search', search.trim());
    request(`/orders?${params}`)
      .then((result) => {
        if (active) {
          setData(result);
          setMessage('');
        }
      })
      .catch((error) => {
        if (active)
          setMessage(error.status === 401 ? 'Sign in to see your orders.' : error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, search]);

  const clear = () => {
    setSearch('');
    setPage(1);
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
            <Link to="/pages/user/wishlist.html">Wishlist</Link>
            <Link to="/pages/user/contact.html">Contact Us</Link>
          </nav>
          <div className="reference-actions">
            <Link className="reference-account" to="/pages/user/profile.html">
              My account
            </Link>
          </div>
        </div>
      </header>
      <main className="catalog-page-width commerce-page order-list-page">
        <div className="commerce-title">
          <span className="reference-kicker">YOUR SECURELENS ACCOUNT</span>
          <h1>My orders</h1>
          <p>Search your orders, follow delivery progress and download invoices.</p>
        </div>
        <div className="orders-toolbar">
          <form className="orders-search" onSubmit={(event) => event.preventDefault()}>
            <label htmlFor="orders-search">Search orders</label>
            <div>
              <input
                id="orders-search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Order ID or product name"
                maxLength="80"
              />
              <button className="button secondary" type="button" onClick={clear} disabled={!search}>
                Clear
              </button>
            </div>
          </form>
          <span>
            {data.total} {data.total === 1 ? 'order' : 'orders'}
          </span>
        </div>
        {message && (
          <p className="order-alert is-error">
            {message}{' '}
            {message.includes('Sign in') && <Link to="/pages/user/login.html">Sign in</Link>}
          </p>
        )}
        {loading ? (
          <div className="order-empty-state">Loading your orders…</div>
        ) : data.orders.length ? (
          <div className="orders-list">
            {data.orders.map((order) => (
              <article className="order-card" key={order._id}>
                <div className="order-card-heading">
                  <div>
                    <span className="reference-kicker">ORDER ID</span>
                    <strong>{order.orderNumber}</strong>
                  </div>
                  <span className={`order-status-pill status-${order.orderStatus}`}>
                    {orderStatusLabel(order.orderStatus)}
                  </span>
                </div>
                <div className="order-card-meta">
                  <span>Placed {formatDate(order.createdAt)}</span>
                  <span>{order.items.reduce((sum, item) => sum + item.quantity, 0)} items</span>
                  <strong>{formatMoney(order.totalAmount)}</strong>
                </div>
                <div className="order-card-products">
                  {order.items.slice(0, 3).map((item, index) => (
                    <span key={`${item.sku}-${index}`}>
                      {item.name} <small>× {item.quantity}</small>
                    </span>
                  ))}
                  {order.items.length > 3 && <small>+ {order.items.length - 3} more</small>}
                </div>
                <div className="order-card-footer">
                  <span>
                    {order.paymentMethod === 'cod'
                      ? 'Cash on Delivery'
                      : order.paymentMethod === 'wallet'
                        ? 'Wallet'
                        : 'Razorpay'}{' '}
                    · {order.paymentStatus === 'cod_due' ? 'Pay on delivery' : order.paymentStatus}
                  </span>
                  <div>
                    <a
                      className="button secondary"
                      href={`/api/orders/${encodeURIComponent(order._id)}/invoice`}
                    >
                      Download invoice
                    </a>
                    <Link
                      className="button primary"
                      to={`/pages/user/order.html?id=${encodeURIComponent(order._id)}`}
                    >
                      View order
                    </Link>
                  </div>
                </div>
              </article>
            ))}
            <div className="catalog-pagination">
              <span>
                Page {data.page} of {data.totalPages}
              </span>
              <div>
                <button
                  type="button"
                  disabled={data.page <= 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={data.page >= data.totalPages}
                  onClick={() => setPage((value) => value + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="order-empty-state">
            <span>◉</span>
            <h2>{search ? 'No matching orders' : 'No orders yet'}</h2>
            <p>
              {search
                ? 'Try another order ID or product name.'
                : 'When you place an order, its delivery progress will appear here.'}
            </p>
            {search ? (
              <button className="button secondary" type="button" onClick={clear}>
                Clear search
              </button>
            ) : (
              <Link className="button primary" to="/pages/user/products.html">
                Browse products
              </Link>
            )}
          </div>
        )}
      </main>
    </>
  );
}

OrdersPage.pageTitle = pageTitle;
OrdersPage.bodyClass = bodyClass;
