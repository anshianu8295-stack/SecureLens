import { Link } from 'react-router-dom';

export const pageTitle = 'SecureLens | CCTV and Security Systems';
export const bodyClass = 'storefront reference-home';

export default function HomePage() {
  return (
    <>
      <header className="reference-header">
        <div className="reference-header-inner">
          <Link className="reference-brand" to="/" aria-label="SecureLens home">
            <span className="reference-brand-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32">
                <path d="M5 11h14a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z" />
                <path d="m23 15 6-3v11l-6-3M9 11l2-3h5l2 3" />
              </svg>
            </span>
            <span>SecureLens</span>
          </Link>

          <nav className="reference-nav" aria-label="Main navigation">
            <Link className="is-current" to="/">
              Home
            </Link>
            <Link to="/pages/user/products.html">Shop</Link>
            <Link to="/pages/user/offers.html">Offers</Link>
            <Link to="/pages/user/reviews.html">Reviews</Link>
            <a href="#why">About Us</a>
            <Link to="/pages/user/contact.html">Contact Us</Link>
          </nav>

          <div className="reference-actions">
            <Link
              className="reference-icon-link"
              to="/pages/user/products.html"
              aria-label="Search cameras"
              title="Search cameras"
            >
              <svg viewBox="0 0 24 24">
                <circle cx="10.8" cy="10.8" r="6.6" />
                <path d="m16 16 4.5 4.5" />
              </svg>
            </Link>
            <Link
              className="reference-icon-link"
              to="/pages/user/wishlist.html"
              aria-label="Wishlist"
              title="Wishlist"
            >
              <svg viewBox="0 0 24 24">
                <path d="M20.8 8.8c0 5-8.8 10-8.8 10s-8.8-5-8.8-10A4.8 4.8 0 0 1 12 6.1a4.8 4.8 0 0 1 8.8 2.7Z" />
              </svg>
            </Link>
            <Link
              className="reference-icon-link has-count"
              to="/pages/user/cart.html"
              aria-label="Shopping cart"
              title="Shopping cart"
            >
              <svg viewBox="0 0 24 24">
                <path d="M4 6h2l2 11h10l2-8H7" />
                <circle cx="10" cy="20" r="1" />
                <circle cx="18" cy="20" r="1" />
              </svg>
              <span data-cart-count>0</span>
            </Link>
            <Link
              className="reference-icon-link wallet-icon"
              to="/pages/user/wallet.html"
              aria-label="My wallet"
              title="My wallet"
            >
              <svg viewBox="0 0 24 24">
                <rect x="3" y="6" width="18" height="14" rx="2" />
                <path d="M16 14h5M7 6V4h11v2" />
                <circle cx="16.5" cy="14" r=".8" />
              </svg>
            </Link>
            <span className="reference-divider" aria-hidden="true" />
            <a
              id="home-account-link"
              className="reference-account"
              href="/pages/user/login.html"
              aria-label="Sign in to your account"
              title="My account"
            >
              <svg viewBox="0 0 24 24">
                <circle cx="12" cy="8" r="3.2" />
                <path d="M5 20a7 7 0 0 1 14 0Z" />
              </svg>
            </a>
          </div>
        </div>
      </header>

      <main>
        <section className="reference-hero">
          <div className="reference-hero-inner">
            <div className="reference-hero-copy">
              <span className="reference-kicker">
                <i /> SECURITY CAMERAS FOR EVERY SPACE
              </span>
              <h1>Protect What Matters Most</h1>
              <p>Find the right security cameras for your home, shop, office, or business.</p>
              <Link className="reference-primary" to="/pages/user/products.html">
                Shop Cameras <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className="reference-hero-image">
              <img
                src="/assets/images/hero-cameras.jpg"
                alt="SecureLens indoor and outdoor security cameras on display"
              />
            </div>
          </div>
        </section>

        <section className="reference-featured" id="featured">
          <div className="reference-section-head">
            <h2>Featured Systems</h2>
            <p>Engineered for absolute visual fidelity in demanding conditions.</p>
          </div>
          <div id="home-product-grid" className="reference-products" aria-live="polite">
            <p className="product-loading-state">Loading available systems…</p>
          </div>
          <div className="home-catalog-link">
            <Link className="reference-primary" to="/pages/user/products.html">
              Browse the full catalog <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>

        <section className="offers-strip offers-strip-home" aria-labelledby="home-offers-title">
          <div>
            <span className="reference-kicker">OFFERS &amp; SAVINGS</span>
            <h2 id="home-offers-title">Find your next camera deal</h2>
            <p>See current price reductions on selected SecureLens systems.</p>
          </div>
          <Link className="reference-primary" to="/pages/user/offers.html">
            View offers <span aria-hidden="true">→</span>
          </Link>
        </section>

        <section className="reference-why" id="why">
          <div className="reference-why-inner">
            <span className="reference-kicker">WHY CHOOSE SECURELENS</span>
            <h2>Reliable Security for Peace of Mind</h2>
            <p className="reference-why-intro">
              Clear video, smart detection, and reliable security day and night.
            </p>
            <div className="reference-benefits">
              <article>
                <span className="reference-benefit-icon" aria-hidden="true">
                  ▣
                </span>
                <h3>Full HD &amp; 4K Clarity</h3>
                <p>
                  Ultra-dense sensor matrices capture license plates and facial contours with
                  crystalline fidelity even during digital zoom operations.
                </p>
              </article>
              <article>
                <span className="reference-benefit-icon" aria-hidden="true">
                  ☾
                </span>
                <h3>Starlight Night Vision</h3>
                <p>
                  Full-spectrum low-light sensors illuminate pitch darkness without harsh glare,
                  grain, or false trigger light bleed.
                </p>
              </article>
              <article>
                <span className="reference-benefit-icon" aria-hidden="true">
                  ▯
                </span>
                <h3>Mobile App Viewing</h3>
                <p>
                  Instant low-latency live streaming, instant event notifications, and end-to-end
                  encrypted multi-user role access on iOS &amp; Android.
                </p>
              </article>
              <article>
                <span className="reference-benefit-icon" aria-hidden="true">
                  ☑
                </span>
                <h3>3-Year Warranty &amp; 24/7 Support</h3>
                <p>
                  White-glove installation guidance, lifetime firmware support, and guaranteed
                  advance hardware replacement coverage.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className="home-reviews-section" id="reviews" aria-labelledby="home-reviews-title">
          <div className="home-reviews-inner">
            <div className="home-reviews-heading">
              <div>
                <span className="reference-kicker">VERIFIED CUSTOMER FEEDBACK</span>
                <h2 id="home-reviews-title">Reviews from delivered orders</h2>
                <p>Customers can share feedback after their order has been delivered.</p>
              </div>
              <Link className="reference-primary" to="/pages/user/reviews.html">
                Read all reviews <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div id="home-review-grid" className="home-review-grid" aria-live="polite">
              <p className="product-loading-state">Loading customer reviews…</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="reference-footer" id="contact">
        <div className="reference-footer-main">
          <div className="reference-footer-about">
            <Link className="reference-brand footer-brand" to="/">
              <span className="reference-brand-mark" aria-hidden="true">
                ◉
              </span>
              SecureLens
            </Link>
            <p>
              High-quality CCTV and security camera systems designed for homes and businesses.
              Reliable video clarity with 24/7 protection.
            </p>
            <div className="reference-certifications">
              <span>NDAA Compliant</span>
              <span>ISO 9001:2015</span>
              <span>CE Certified</span>
            </div>
          </div>
          <div>
            <h2>Solutions</h2>
            <a href="#featured">Enterprise Optical Units</a>
            <a href="#featured">Perimeter Analytics AI</a>
            <a href="#featured">Low-Illumination HDR</a>
            <a href="#featured">Thermal Surveillance</a>
            <a href="#featured">Encrypted Cloud Video</a>
          </div>
          <div>
            <h2>Quick Links</h2>
            <Link to="/pages/user/products.html">System Catalog</Link>
            <a href="#why">Optical Heritage</a>
            <a href="#why">Compliance Reports</a>
            <Link to="/pages/user/contact.html">Contact Us</Link>
            <a href="#contact">5-Year Warranty</a>
          </div>
          <div>
            <h2>Customer Care</h2>
            <Link to="/pages/user/contact.html">Contact Us</Link>
            <a href="#contact">Firmware &amp; Drivers</a>
            <Link to="/pages/user/profile.html">My Account</Link>
            <Link to="/pages/user/orders.html">Order Tracking</Link>
            <Link to="/pages/user/wallet.html">My Wallet</Link>
            <a href="#contact">Enterprise SLA</a>
          </div>
        </div>
        <div className="reference-footer-lower">
          <strong>Subscribe to SecureLens Engineering Bulletins</strong>
          <p>Quarterly security firmware notes, optical whitepapers, and hardware disclosures.</p>
        </div>
        <div className="reference-footer-bottom">
          <span>© 2025 SecureLens Optical Systems Inc. NDAA Certified. All rights reserved.</span>
          <span>
            <a href="#contact">Privacy Policy</a>
            <a href="#contact">Terms of Service</a>
            <a href="#contact">Security Architecture</a>
          </span>
        </div>
      </footer>
    </>
  );
}

HomePage.pageTitle = pageTitle;
HomePage.bodyClass = bodyClass;
