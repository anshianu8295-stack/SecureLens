import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import '../../styles/reviews.css';
import { formatDate, request } from '../../services/orderApi.js';

export const pageTitle = 'Customer Reviews | SecureLens';
export const bodyClass = 'storefront reference-home reviews-page';

function ReviewStars({ rating }) {
  const roundedRating = Math.round(Number(rating) || 0);

  return (
    <span className="review-stars" aria-label={`${rating} out of 5 stars`}>
      {'★'.repeat(roundedRating)}
      {'☆'.repeat(5 - roundedRating)}
    </span>
  );
}

function ReviewCard({ review }) {
  const image = review.productImage
    ? review.productImage.startsWith('http')
      ? review.productImage
      : `/${review.productImage.replace(/^\/+/, '')}`
    : '';

  return (
    <article className="customer-review-card">
      <div className="customer-review-rating">
        <ReviewStars rating={review.rating} />
        <span>{review.rating}.0 / 5</span>
      </div>
      {review.title && <h2>{review.title}</h2>}
      <p className="customer-review-comment">{review.comment}</p>
      <div className="customer-review-product">
        {image ? (
          <img src={image} alt="" loading="lazy" />
        ) : (
          <span className="customer-review-product-mark" aria-hidden="true">
            ◉
          </span>
        )}
        <span>{review.productName}</span>
      </div>
      <footer className="customer-review-meta">
        <strong>{review.reviewerName}</strong>
        <span className="verified-review">Verified purchase</span>
        <time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>
      </footer>
    </article>
  );
}

export default function ReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({ averageRating: 0, totalReviews: 0 });
  const [search, setSearch] = useState('');
  const [productId, setProductId] = useState(
    () => new URLSearchParams(window.location.search).get('productId') || '',
  );
  const [rating, setRating] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: String(page), limit: '9', sort });
    if (productId) params.set('productId', productId);
    if (search.trim()) params.set('search', search.trim());
    if (rating) params.set('rating', rating);

    setLoading(true);
    setError('');

    request(`/reviews?${params}`)
      .then((result) => {
        if (!active) return;
        setReviews(result.reviews || []);
        setSummary(result.summary || { averageRating: 0, totalReviews: 0 });
        setTotalPages(result.totalPages || 1);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Customer reviews could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, productId, rating, reloadCount, search, sort]);

  const updateSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  const updateRating = (value) => {
    setRating(value);
    setPage(1);
  };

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
            <Link to="/pages/user/offers.html">Offers</Link>
            <Link className="is-current" to="/pages/user/reviews.html">
              Reviews
            </Link>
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
        <section className="reviews-hero">
          <div className="reviews-hero-inner">
            <div>
              <span className="reference-kicker">SECURELENS CUSTOMER REVIEWS</span>
              <h1>Real feedback. Verified orders.</h1>
              <p>Read reviews shared by customers after their SecureLens order was delivered.</p>
              <Link className="reference-primary" to="/pages/user/products.html">
                Explore cameras <span aria-hidden="true">→</span>
              </Link>
            </div>
            <aside className="reviews-summary-card" aria-live="polite">
              <span className="reference-kicker">CUSTOMER RATING</span>
              <strong>{summary.totalReviews ? summary.averageRating.toFixed(1) : '—'}</strong>
              {summary.totalReviews > 0 && <ReviewStars rating={summary.averageRating} />}
              <span>
                {summary.totalReviews}{' '}
                {summary.totalReviews === 1 ? 'verified review' : 'verified reviews'}
              </span>
            </aside>
          </div>
        </section>

        <section className="reviews-content catalog-page-width">
          <div className="reviews-section-heading">
            <div>
              <span className="reference-kicker">CUSTOMER EXPERIENCES</span>
              <h2>What customers are saying</h2>
              <p>Each review is linked to a delivered order.</p>
            </div>
          </div>

          <div className="reviews-toolbar">
            <label>
              Search reviews
              <input
                type="search"
                value={search}
                onChange={(event) => updateSearch(event.target.value)}
                placeholder="Search a product or review"
              />
            </label>
            <label>
              Rating
              <select value={rating} onChange={(event) => updateRating(event.target.value)}>
                <option value="">All ratings</option>
                <option value="5">5 stars</option>
                <option value="4">4 stars</option>
                <option value="3">3 stars</option>
                <option value="2">2 stars</option>
                <option value="1">1 star</option>
              </select>
            </label>
            <label>
              Sort by
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="highest">Highest rating</option>
                <option value="lowest">Lowest rating</option>
              </select>
            </label>
            <button
              className="reviews-clear-button"
              type="button"
              disabled={!search && !productId && !rating && sort === 'newest'}
              onClick={() => {
                updateSearch('');
                updateRating('');
                setProductId('');
                setSort('newest');
                window.history.replaceState(null, '', window.location.pathname);
              }}
            >
              Clear filters
            </button>
          </div>

          {loading && (
            <div className="reviews-state" role="status">
              Loading verified reviews…
            </div>
          )}

          {!loading && error && (
            <div className="reviews-state reviews-state-error" role="alert">
              <h3>Reviews could not be loaded</h3>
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

          {!loading && !error && reviews.length > 0 && (
            <div className="customer-reviews-grid">
              {reviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </div>
          )}

          {!loading && !error && reviews.length === 0 && (
            <div className="reviews-state reviews-empty-state">
              <span className="reviews-empty-mark" aria-hidden="true">
                ★
              </span>
              <h3>
                {search || rating ? 'No reviews match these filters' : 'No customer reviews yet'}
              </h3>
              <p>
                {search || rating
                  ? 'Clear the filters or try another product name, review, or rating.'
                  : 'After your order is delivered, you can share your experience from that product’s details page.'}
              </p>
              <Link className="button primary" to="/pages/user/products.html">
                Browse cameras
              </Link>
            </div>
          )}

          {!loading && !error && reviews.length > 0 && (
            <div className="reviews-pagination" aria-label="Review pages">
              <button
                type="button"
                className="button secondary"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                Previous
              </button>
              <span>
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                className="button secondary"
                disabled={page >= totalPages}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </button>
            </div>
          )}
        </section>
      </main>

      <footer className="reference-footer reviews-footer">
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

ReviewsPage.pageTitle = pageTitle;
ReviewsPage.bodyClass = bodyClass;
