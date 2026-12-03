import { Link } from 'react-router-dom';

export const pageTitle = 'Product details | SecureLens';
export const bodyClass = 'storefront reference-home';

export default function ProductDetailPage() {
  return (
    <>
      {' '}
      <header className="reference-header">
        <div className="reference-header-inner">
          {' '}
          <Link className="reference-brand" to="/">
            <span className="reference-brand-mark" aria-hidden="true">
              ◉
            </span>
            <span>SecureLens</span>
          </Link>{' '}
          <nav className="reference-nav" aria-label="Main navigation">
            <Link to="/">Home</Link>
            <Link className="is-current" to="/pages/user/products.html">
              Shop
            </Link>
            <Link to="/pages/user/reviews.html">Reviews</Link>
            <Link to="/#why">About Us</Link>
            <Link to="/pages/user/contact.html">Contact Us</Link>
          </nav>{' '}
          <div className="reference-actions">
            <Link
              className="reference-icon-link"
              to="/pages/user/products.html"
              aria-label="Browse products"
            >
              <svg viewBox="0 0 24 24">
                <circle cx="10.8" cy="10.8" r="6.6"></circle>
                <path d="m16 16 4.5 4.5"></path>
              </svg>
            </Link>
            <Link
              className="reference-icon-link"
              to="/pages/user/wishlist.html"
              aria-label="Wishlist"
            >
              <svg viewBox="0 0 24 24">
                <path d="M20.8 8.8c0 5-8.8 10-8.8 10s-8.8-5-8.8-10A4.8 4.8 0 0 1 12 6.1a4.8 4.8 0 0 1 8.8 2.7Z"></path>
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
            <Link className="reference-account" to="/pages/user/login.html" aria-label="My account">
              <svg viewBox="0 0 24 24">
                <circle cx="12" cy="8" r="3.2"></circle>
                <path d="M5 20a7 7 0 0 1 14 0Z"></path>
              </svg>
            </Link>
          </div>{' '}
        </div>
      </header>{' '}
      <main className="catalog-page-width product-detail-page">
        <div id="product-detail" aria-live="polite">
          <p className="product-loading-state">Loading product details…</p>
        </div>
      </main>{' '}
      <section className="catalog-page-width related-products-section">
        <div className="reference-section-head">
          <h2>Recommended for you</h2>
          <Link to="/pages/user/products.html">Browse all products →</Link>
        </div>
        <div id="related-product-grid" className="reference-products catalog-product-grid"></div>
      </section>{' '}
    </>
  );
}

ProductDetailPage.pageTitle = pageTitle;
ProductDetailPage.bodyClass = bodyClass;
