import { Link } from 'react-router-dom';

export const pageTitle = 'Your wishlist | SecureLens';
export const bodyClass = 'storefront reference-home';

export default function WishlistPage() {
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
            <Link className="is-current" to="/pages/user/wishlist.html">
              Wishlist
            </Link>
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
          <span className="reference-kicker">SAVED FOR LATER</span>
          <h1>Your wishlist</h1>
          <p>Keep the security systems you are considering in one place.</p>
        </div>
        <div
          id="wishlist-grid"
          className="reference-products catalog-product-grid wishlist-grid"
          aria-live="polite"
        >
          <p className="product-loading-state">Loading your wishlist…</p>
        </div>
        <Link className="cart-continue-link" to="/pages/user/products.html">
          ← Browse the catalog
        </Link>
      </main>{' '}
    </>
  );
}

WishlistPage.pageTitle = pageTitle;
WishlistPage.bodyClass = bodyClass;
