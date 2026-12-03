import { Link } from 'react-router-dom';

export const pageTitle = 'Saved addresses | SecureLens';
export const bodyClass = 'account-page reference-account-page';

export default function AddressesPage() {
  return (
    <>
      {' '}
      <header className="reference-header">
        <div className="reference-header-inner">
          {' '}
          <Link className="reference-brand" to="/">
            <span className="reference-brand-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32">
                <path d="M5 11h14a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z"></path>
                <path d="m23 15 6-3v11l-6-3M9 11l2-3h5l2 3"></path>
              </svg>
            </span>
            SecureLens
          </Link>{' '}
          <nav className="reference-nav" aria-label="Main navigation">
            <Link to="/">Home</Link>
            <Link to="/#featured">Shop</Link>
            <Link to="/#featured">Offers</Link>
            <Link to="/pages/user/reviews.html">Reviews</Link>
            <Link to="/#why">About Us</Link>
            <Link to="/pages/user/contact.html">Contact Us</Link>
          </nav>{' '}
          <div className="reference-actions">
            <Link
              className="reference-account"
              to="/pages/user/profile.html"
              aria-label="My account"
            >
              <svg viewBox="0 0 24 24">
                <circle cx="12" cy="8" r="3.2"></circle>
                <path d="M5 20a7 7 0 0 1 14 0Z"></path>
              </svg>
            </Link>
          </div>{' '}
        </div>
      </header>{' '}
      <div className="account-breadcrumb">
        <div className="account-max-width">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/pages/user/profile.html">My Account</Link>
          <span>/</span>
          <strong>Saved Addresses</strong>
        </div>
      </div>{' '}
      <main className="reference-address-page account-max-width">
        {' '}
        <div className="reference-address-title">
          <div>
            <div className="reference-title-row">
              <h1>Saved Addresses</h1>
              <span className="address-count" id="address-count">
                Loading…
              </span>
            </div>
            <p>Manage delivery locations linked to your SecureLens account.</p>
          </div>
          <button id="add-address" className="button primary" type="button">
            ＋ Add New Address
          </button>
        </div>{' '}
        <div className="address-info-strip" aria-label="Address management details">
          <article>
            <span>⌖</span>
            <div>
              <small>YOUR ADDRESSES</small>
              <strong>Keep delivery details up to date</strong>
            </div>
          </article>
          <article>
            <span>◉</span>
            <div>
              <small>DEFAULT LOCATION</small>
              <strong>Choose your preferred address</strong>
            </div>
          </article>
          <article>
            <span>♢</span>
            <div>
              <small>ACCOUNT ACCESS</small>
              <strong>Only you can manage saved details</strong>
            </div>
          </article>
        </div>{' '}
        <div id="address-message" className="form-message" hidden></div>{' '}
        <div id="address-list" className="address-list reference-address-list" aria-live="polite">
          <div className="content-card">
            <p>Loading saved addresses…</p>
          </div>
        </div>{' '}
      </main>{' '}
      <div id="address-modal" className="modal-backdrop" aria-hidden="true">
        <section
          className="address-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="address-modal-title"
        >
          <div className="address-modal-heading">
            <div>
              <span className="eyebrow">Delivery details</span>
              <h2 id="address-modal-title">Add a new address</h2>
            </div>
            <button
              id="close-address-modal"
              className="icon-button modal-close"
              type="button"
              aria-label="Close"
            >
              ×
            </button>
          </div>{' '}
          <form id="address-form" noValidate>
            <input id="address-id" name="addressId" type="hidden" />{' '}
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="label">Address label</label>
                <select id="label" name="label">
                  <option>Home</option>
                  <option>Office</option>
                  <option>Warehouse</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="fullName">Recipient name</label>
                <input
                  id="fullName"
                  name="fullName"
                  autoComplete="name"
                  minLength="2"
                  maxLength="80"
                  required
                />
              </div>
            </div>{' '}
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="company">Company (optional)</label>
                <input id="company" name="company" autoComplete="organization" maxLength="100" />
              </div>
              <div className="form-group">
                <label htmlFor="phone">Phone number</label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  pattern="[6-9][0-9]{9}"
                  title="Enter a valid 10-digit Indian mobile number"
                  maxLength="10"
                  required
                />
              </div>
            </div>{' '}
            <div className="form-group">
              <label htmlFor="line1">Address line 1</label>
              <input
                id="line1"
                name="line1"
                autoComplete="address-line1"
                minLength="3"
                maxLength="150"
                required
              />
            </div>{' '}
            <div className="form-group">
              <label htmlFor="line2">
                Address line 2 <span className="optional-label">(optional)</span>
              </label>
              <input id="line2" name="line2" autoComplete="address-line2" maxLength="150" />
            </div>{' '}
            <div className="form-group">
              <label htmlFor="landmark">
                Landmark <span className="optional-label">(optional)</span>
              </label>
              <input id="landmark" name="landmark" placeholder="Nearby landmark" maxLength="100" />
            </div>{' '}
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="city">City</label>
                <input
                  id="city"
                  name="city"
                  autoComplete="address-level2"
                  minLength="2"
                  maxLength="80"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="state">State</label>
                <input
                  id="state"
                  name="state"
                  autoComplete="address-level1"
                  minLength="2"
                  maxLength="80"
                  required
                />
              </div>
            </div>{' '}
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="pincode">PIN code</label>
                <input
                  id="pincode"
                  name="pincode"
                  type="text"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  pattern="[1-9][0-9]{5}"
                  title="Enter a valid 6-digit PIN code"
                  maxLength="6"
                  required
                />
              </div>
              <label className="checkbox-row address-default-check">
                <input id="address-default" name="isDefault" type="checkbox" />
                <span>Set as default address</span>
              </label>
            </div>{' '}
            <div className="address-modal-actions">
              <button id="cancel-address" className="button secondary" type="button">
                Cancel
              </button>
              <button className="button primary" type="submit">
                Save Address
              </button>
            </div>{' '}
          </form>{' '}
        </section>
      </div>{' '}
    </>
  );
}

AddressesPage.pageTitle = pageTitle;
AddressesPage.bodyClass = bodyClass;
