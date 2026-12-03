import { Link } from 'react-router-dom';

export const pageTitle = 'My profile | SecureLens';
export const bodyClass = 'account-page reference-account-page';

export default function ProfilePage() {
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
          <span>My Account</span>
          <span>/</span>
          <strong>Profile Settings</strong>
        </div>
      </div>{' '}
      <section className="profile-summary account-max-width">
        {' '}
        <div
          className="profile-avatar reference-profile-avatar"
          id="profile-avatar"
          aria-label="Profile photo"
        >
          S
        </div>{' '}
        <div className="profile-summary-copy">
          <div className="verified-label">
            <span>✓</span> Verified Customer
          </div>
          <h1 id="profile-name">My profile</h1>
          <p>
            SecureLens customer <span aria-hidden="true">·</span>{' '}
            <strong id="profile-email">Loading account details…</strong>
          </p>
        </div>{' '}
        <div className="profile-summary-actions">
          <Link className="button secondary" to="/pages/user/orders.html">
            ▤ My orders
          </Link>
          <Link className="button primary" to="/pages/user/edit-profile.html">
            ✎ Edit profile
          </Link>
          <button id="logout-button" className="button secondary" type="button">
            Sign out
          </button>
        </div>{' '}
      </section>{' '}
      <main className="reference-account-layout account-max-width">
        {' '}
        <aside className="account-sidebar">
          {' '}
          <span className="account-sidebar-title">Account overview</span>{' '}
          <Link className="active" to="/pages/user/profile.html">
            <span>▣</span> Personal information
          </Link>{' '}
          <Link to="/pages/user/addresses.html">
            <span>⌖</span> Saved addresses
          </Link>
          <Link to="/pages/user/orders.html">
            <span>▤</span> My orders
          </Link>{' '}
          <Link to="/pages/user/profile.html#security">
            <span>♢</span> Security &amp; password
          </Link>{' '}
          <Link to="/">
            <span>⌂</span> Continue shopping
          </Link>{' '}
        </aside>{' '}
        <section className="account-content profile-content">
          {' '}
          <section className="profile-card reference-profile-card">
            {' '}
            <div className="reference-card-heading">
              <div>
                <h2>Personal Details</h2>
                <p>Manage your contact details and account information.</p>
              </div>
              <Link className="button secondary button-small" to="/pages/user/edit-profile.html">
                Edit profile
              </Link>
            </div>{' '}
            <div className="reference-personal-grid">
              <div className="detail-item">
                <small>Full name</small>
                <strong id="profile-name-detail">—</strong>
              </div>
              <div className="detail-item">
                <small>Company / organization</small>
                <strong id="profile-company">—</strong>
              </div>
              <div className="detail-item">
                <small>Email address</small>
                <strong id="profile-email-detail">—</strong>
                <span className="verified-inline">✓ Verified</span>
              </div>
              <div className="detail-item">
                <small>Phone number</small>
                <strong id="profile-phone">—</strong>
              </div>
            </div>{' '}
          </section>{' '}
          <section className="profile-card reference-profile-card">
            {' '}
            <div className="reference-card-heading">
              <div>
                <h2>Profile Photo</h2>
                <p>Use a clear photo for your SecureLens account.</p>
              </div>
            </div>{' '}
            <div className="profile-photo-row">
              <img id="profile-image-preview" src="" alt="Current profile photo" hidden />
              <form id="profile-image-form" encType="multipart/form-data">
                <div className="form-group">
                  <label htmlFor="profile-image-file">Choose a new image</label>
                  <input
                    id="profile-image-file"
                    name="profileImage"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                  />
                </div>
                <button className="button secondary" type="submit">
                  Upload photo
                </button>
              </form>
            </div>{' '}
          </section>{' '}
          <section className="profile-card reference-profile-card">
            {' '}
            <div className="reference-card-heading">
              <div>
                <h2>Default Delivery Address</h2>
                <p>Address selected for your account.</p>
              </div>
              <Link className="button secondary button-small" to="/pages/user/addresses.html">
                Manage addresses
              </Link>
            </div>{' '}
            <div id="default-address-preview" className="reference-address-preview">
              <p>Loading your saved address…</p>
            </div>{' '}
          </section>{' '}
          <section className="profile-card reference-profile-card" id="security">
            {' '}
            <div className="reference-card-heading">
              <div>
                <h2>Security &amp; Login</h2>
                <p>Update the password used to sign in to your account.</p>
              </div>
              <span className="secure-status">Secure account</span>
            </div>{' '}
            <form id="change-password-form" noValidate>
              {' '}
              <div className="form-group">
                <label htmlFor="currentPassword">Current password</label>
                <input
                  id="currentPassword"
                  name="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </div>{' '}
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="newPassword">New password</label>
                  <input
                    id="newPassword"
                    name="newPassword"
                    type="password"
                    autoComplete="new-password"
                    minLength="8"
                    maxLength="72"
                    pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{8,}"
                    title="Use 8-72 characters, including uppercase, lowercase, and a number"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="confirmPassword">Confirm new password</label>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    minLength="8"
                    maxLength="72"
                    required
                  />
                </div>
              </div>{' '}
              <button className="button primary" type="submit">
                Change password
              </button>{' '}
            </form>{' '}
          </section>{' '}
        </section>{' '}
      </main>{' '}
    </>
  );
}

ProfilePage.pageTitle = pageTitle;
ProfilePage.bodyClass = bodyClass;
