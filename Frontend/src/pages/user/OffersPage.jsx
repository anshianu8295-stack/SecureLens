import { useEffect, useMemo, useState } from 'react';
import '../../styles/offers.css';
import { Link } from 'react-router-dom';
import { formatMoney, request } from '../../services/orderApi.js';

export const pageTitle = 'Current Offers | SecureLens';
export const bodyClass = 'storefront reference-home offers-page';

const hasDiscount = (product) => Number(product.compareAtPrice) > Number(product.price);

const getProductImage = (product) => {
  const image = product.images?.[0];
  if (!image) return '';

  return image.startsWith('http') ? image : `/${image.replace(/^\/+/, '')}`;
};

function OfferCard({ product }) {
  const savings = Number(product.compareAtPrice) - Number(product.price);
  const image = getProductImage(product);
  const productUrl = `/pages/user/product.html?id=${encodeURIComponent(product.id)}`;

  return (
    <article className="offer-card">
      <div className="offer-card-visual">
        {image ? (
          <img src={image} alt={product.name} loading="lazy" />
        ) : (
          <div className="offer-image-placeholder" aria-hidden="true">
            SecureLens
          </div>
        )}
        <span className="offer-discount-badge">{product.discountPercent}% OFF</span>
      </div>

      <div className="offer-card-content">
        <span className="offer-category">{product.category?.name || 'Security camera'}</span>
        <h2>
          <Link to={productUrl}>{product.name}</Link>
        </h2>
        {product.sku && <p className="offer-sku">SKU {product.sku}</p>}
        <p className="offer-description">{product.description}</p>

        <div className="offer-price-row">
          <strong>{formatMoney(product.price)}</strong>
          <del>{formatMoney(product.compareAtPrice)}</del>
        </div>
        <p className="offer-saving">You save {formatMoney(savings)}</p>

        <Link className="offer-view-button" to={productUrl}>
          View offer <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}

export default function OffersPage() {
  const [offers, setOffers] = useState([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('discount');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError('');

    request('/products?limit=48&sort=newest')
      .then((result) => {
        if (active) {
          setOffers((result.products || []).filter(hasDiscount));
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message || 'Could not load current offers.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadCount]);

  const visibleOffers = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();
    const filtered = offers.filter((product) => {
      const searchableText = [product.name, product.sku, product.category?.name]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchableText.includes(searchTerm);
    });

    return filtered.sort((first, second) => {
      if (sort === 'price-low') return first.price - second.price;
      if (sort === 'price-high') return second.price - first.price;
      return second.discountPercent - first.discountPercent;
    });
  }, [offers, search, sort]);

  return (
    <>
      <header className="reference-header">
        <div className="reference-header-inner">
          <Link className="reference-brand" to="/" aria-label="SecureLens home">
            <span className="reference-brand-mark" aria-hidden="true">
              ◉
            </span>
            <span>SecureLens</span>
          </Link>

          <nav className="reference-nav" aria-label="Main navigation">
            <Link to="/">Home</Link>
            <Link to="/pages/user/products.html">Shop</Link>
            <Link className="is-current" to="/pages/user/offers.html">
              Offers
            </Link>
            <Link to="/pages/user/reviews.html">Reviews</Link>
            <Link to="/pages/user/contact.html">Contact Us</Link>
          </nav>

          <div className="reference-actions">
            <Link
              className="reference-account"
              to="/pages/user/profile.html"
              aria-label="My account"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="8" r="3.2" />
                <path d="M5 20a7 7 0 0 1 14 0Z" />
              </svg>
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="offers-hero">
          <div className="offers-hero-inner">
            <div className="offers-hero-copy">
              <span className="reference-kicker">SECURELENS SPECIALS</span>
              <h1>Good security. Better value.</h1>
              <p>
                Explore current price reductions on selected cameras and security systems. Every
                offer shown here comes from the live product catalog.
              </p>
              <Link className="reference-primary" to="/pages/user/products.html">
                Browse all cameras <span aria-hidden="true">→</span>
              </Link>
            </div>

            <aside className="offers-hero-note" aria-label="Offer information">
              <span className="offers-sparkle" aria-hidden="true">
                ✦
              </span>
              <strong>Live catalog offers</strong>
              <p>Prices and savings update from the current product listings.</p>
            </aside>
          </div>
        </section>

        <section className="offers-content catalog-page-width">
          <div className="offers-heading-row">
            <div>
              <span className="reference-kicker">CURRENT DEALS</span>
              <h2>Offers on cameras</h2>
              <p>Only products with an active catalog discount appear here.</p>
            </div>
            <div className="offers-count" aria-live="polite">
              <strong>{visibleOffers.length}</strong>
              <span>{visibleOffers.length === 1 ? 'offer' : 'offers'}</span>
            </div>
          </div>

          <div className="offers-toolbar">
            <label className="offers-search">
              Search offers
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by camera, category, or SKU"
              />
            </label>

            <label className="offers-sort">
              Sort offers
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="discount">Biggest discount</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
              </select>
            </label>
          </div>

          {loading && (
            <div className="offers-state" role="status">
              Loading current offers…
            </div>
          )}

          {!loading && error && (
            <div className="offers-state offers-state-error" role="alert">
              <h3>Offers could not be loaded</h3>
              <p>{error}</p>
              <button
                className="button secondary"
                type="button"
                onClick={() => setReloadCount((count) => count + 1)}
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && visibleOffers.length > 0 && (
            <div className="offers-grid">
              {visibleOffers.map((product) => (
                <OfferCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {!loading && !error && visibleOffers.length === 0 && (
            <div className="offers-state offers-empty-state">
              <span className="offers-empty-icon" aria-hidden="true">
                %
              </span>
              <h3>
                {offers.length ? 'No offers match that search' : 'No active offers right now'}
              </h3>
              <p>
                {offers.length
                  ? 'Try another camera name, category, or SKU.'
                  : 'When a product discount is added to the catalog, it will appear here automatically.'}
              </p>
              <Link className="button primary" to="/pages/user/products.html">
                Browse all cameras
              </Link>
            </div>
          )}
        </section>
      </main>

      <footer className="reference-footer offers-footer">
        <div className="reference-footer-bottom">
          <span>© 2025 SecureLens. Secure camera systems for every space.</span>
          <span>
            <Link to="/">Home</Link>
            <Link to="/pages/user/products.html">Shop cameras</Link>
          </span>
        </div>
      </footer>
    </>
  );
}

OffersPage.pageTitle = pageTitle;
OffersPage.bodyClass = bodyClass;
