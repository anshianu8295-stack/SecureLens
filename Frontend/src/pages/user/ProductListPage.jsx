import { Link } from 'react-router-dom';

export const pageTitle = 'Shop Security Cameras | SecureLens';
export const bodyClass = 'storefront reference-home';

export default function ProductListPage() {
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
            <Link to="/pages/user/offers.html">Offers</Link>
            <Link to="/pages/user/reviews.html">Reviews</Link>
            <Link to="/#why">About Us</Link>
            <Link to="/pages/user/contact.html">Contact Us</Link>
          </nav>{' '}
          <div className="reference-actions">
            <Link
              className="reference-icon-link"
              to="/pages/user/products.html"
              aria-label="Search products"
              title="Search"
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
              title="Wishlist"
            >
              <svg viewBox="0 0 24 24">
                <path d="M20.8 8.8c0 5-8.8 10-8.8 10s-8.8-5-8.8-10A4.8 4.8 0 0 1 12 6.1a4.8 4.8 0 0 1 8.8 2.7Z"></path>
              </svg>
            </Link>
            <Link
              className="reference-icon-link has-count"
              to="/pages/user/cart.html"
              aria-label="Shopping cart"
              title="Cart"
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
      <main>
        {' '}
        <section className="catalog-banner">
          <div className="catalog-page-width">
            <span className="reference-kicker">SECURELENS CAMERA SYSTEMS</span>
            <h1>Find the right security for your space.</h1>
            <p>Compare dependable cameras and equipment for homes, shops, and businesses.</p>
          </div>
        </section>{' '}
        <section className="catalog-page-width catalog-content">
          {' '}
          <div className="catalog-toolbar">
            {' '}
            <div className="catalog-search-group">
              <label htmlFor="product-search">Search the catalog</label>
              <div className="catalog-search">
                <input
                  id="product-search"
                  type="search"
                  maxLength="100"
                  placeholder="Search cameras, features, or SKU"
                />
                <button id="clear-product-search" className="catalog-clear" type="button">
                  Clear
                </button>
              </div>
            </div>{' '}
            <div className="catalog-filters">
              <label>
                Category
                <select id="product-category">
                  <option value="">All categories</option>
                </select>
              </label>
              <label>
                Price from
                <input
                  id="min-price"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="Any"
                />
              </label>
              <label>
                Price to
                <input
                  id="max-price"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="Any"
                />
              </label>
              <label>
                Sort by
                <select id="product-sort">
                  <option value="newest">Newest</option>
                  <option value="price-asc">Price: low to high</option>
                  <option value="price-desc">Price: high to low</option>
                  <option value="name-asc">Name: A to Z</option>
                  <option value="name-desc">Name: Z to A</option>
                </select>
              </label>
              <button id="clear-product-filters" className="button secondary" type="button">
                Reset filters
              </button>
            </div>{' '}
          </div>{' '}
          <div className="catalog-results-heading">
            <p id="product-result-count" aria-live="polite">
              Loading available products…
            </p>
          </div>{' '}
          <div
            id="product-grid"
            className="reference-products catalog-product-grid"
            aria-live="polite"
          ></div>{' '}
          <div className="catalog-pagination">
            <span id="product-page-label">Page 1</span>
            <div>
              <button id="product-prev" type="button" aria-label="Previous page" disabled>
                Previous
              </button>
              <button id="product-next" type="button" aria-label="Next page" disabled>
                Next
              </button>
            </div>
          </div>{' '}
        </section>{' '}
      </main>{' '}
      <footer className="reference-footer catalog-footer">
        <div className="reference-footer-bottom">
          <span>© 2025 SecureLens. Secure camera systems for every space.</span>
          <span>
            <Link to="/">Home</Link>
            <Link to="/pages/user/login.html">My Account</Link>
          </span>
        </div>
      </footer>{' '}
    </>
  );
}

ProductListPage.pageTitle = pageTitle;
ProductListPage.bodyClass = bodyClass;
