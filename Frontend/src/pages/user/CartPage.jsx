import { Link } from 'react-router-dom';

export const pageTitle = 'Your cart | SecureLens';
export const bodyClass = 'storefront reference-home';

export default function CartPage() {
  return (
    <>
      {' '}
      <header className="reference-header">
        <div className="reference-header-inner">
          <Link className="reference-brand" to="/">
            <span className="reference-brand-mark" aria-hidden="true">
              ◉
            </span>
            <span>SecureLens</span>
          </Link>
          <nav className="reference-nav">
            <Link to="/">Home</Link>
            <Link to="/pages/user/products.html">Shop</Link>
            <Link to="/pages/user/wishlist.html">Wishlist</Link>
            <Link to="/pages/user/contact.html">Contact Us</Link>
          </nav>
          <div className="reference-actions">
            <Link
              className="reference-icon-link"
              to="/pages/user/products.html"
              aria-label="Continue shopping"
            >
              <svg viewBox="0 0 24 24">
                <circle cx="10.8" cy="10.8" r="6.6"></circle>
                <path d="m16 16 4.5 4.5"></path>
              </svg>
            </Link>
            <Link
              className="reference-icon-link has-count"
              to="/pages/user/cart.html"
              aria-label="Shopping cart"
            >
              <svg viewBox="0 0 24 24">
                <path d="M4 6h2l2 11h10l2-8H7"></path>
                <circle cx="10" cy="20" r="1"></circle>
                <circle cx="18" cy="20" r="1"></circle>
              </svg>
              <span data-cart-count="">0</span>
            </Link>
          </div>
        </div>
      </header>{' '}
      <main className="catalog-page-width commerce-page">
        <div className="commerce-title">
          <span className="reference-kicker">YOUR SECURELENS SELECTION</span>
          <h1>Your cart</h1>
          <p>Review quantities and current availability before continuing.</p>
        </div>
        <div className="cart-layout">
          <section id="cart-items" className="cart-item-list" aria-live="polite">
            <p className="product-loading-state">Loading your cart…</p>
          </section>
          <aside className="cart-summary">
            <h2>Order summary</h2>
            <div className="cart-summary-row">
              <span>Items</span>
              <strong id="cart-item-count">0</strong>
            </div>
            <div className="cart-summary-row cart-summary-total">
              <span>Subtotal</span>
              <strong id="cart-subtotal">₹0.00</strong>
            </div>
            <p className="cart-summary-note">Shipping and taxes are calculated at the next step.</p>
            <button id="checkout-button" className="button primary" type="button" disabled>
              Continue to checkout
            </button>
            <p id="checkout-message" className="commerce-message" aria-live="polite"></p>
            <Link className="cart-continue-link" to="/pages/user/products.html">
              ← Continue shopping
            </Link>
          </aside>
        </div>
      </main>{' '}
    </>
  );
}

CartPage.pageTitle = pageTitle;
CartPage.bodyClass = bodyClass;
