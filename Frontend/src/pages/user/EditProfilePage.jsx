import { Link } from 'react-router-dom';

export const pageTitle = 'Edit profile | SecureLens';
export const bodyClass = 'account-page reference-account-page';

export default function EditProfilePage() {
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
          <strong>Edit Profile</strong>
        </div>
      </div>{' '}
      <section className="profile-summary account-max-width edit-summary">
        <div className="edit-summary-icon">✎</div>
        <div className="profile-summary-copy">
          <span className="verified-label">Account settings</span>
          <h1>Edit Profile</h1>
          <p>Update your details and verify any new email address.</p>
        </div>
        <Link className="button secondary" to="/pages/user/profile.html">
          Back to My Profile
        </Link>
      </section>{' '}
      <main className="reference-account-layout account-max-width edit-account-layout">
        {' '}
        <aside className="account-sidebar">
          <span className="account-sidebar-title">Account overview</span>
          <Link to="/pages/user/profile.html">
            <span>▣</span> Personal information
          </Link>
          <Link to="/pages/user/addresses.html">
            <span>⌖</span> Saved addresses
          </Link>
          <Link className="active" to="/pages/user/edit-profile.html">
            <span>✎</span> Edit profile
          </Link>
          <Link to="/pages/user/profile.html#security">
            <span>♢</span> Security &amp; password
          </Link>
        </aside>{' '}
        <section className="account-content profile-content">
          <div id="edit-message" className="form-message" hidden></div>{' '}
          <section className="profile-card reference-profile-card">
            <div className="reference-card-heading">
              <div>
                <h2>Personal Information</h2>
                <p>Keep your account contact details current.</p>
              </div>
            </div>{' '}
            <form id="edit-profile-form" noValidate>
              <div className="form-group">
                <label htmlFor="edit-name">Full name</label>
                <input
                  id="edit-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  minLength="2"
                  maxLength="50"
                  required
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="edit-phone">Phone number</label>
                  <input
                    id="edit-phone"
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
                <div className="form-group">
                  <label htmlFor="edit-company">
                    Company / organization <span className="optional-label">(optional)</span>
                  </label>
                  <input
                    id="edit-company"
                    name="company"
                    type="text"
                    autoComplete="organization"
                    maxLength="100"
                  />
                </div>
              </div>
              <button className="button primary" type="submit">
                Save Changes
              </button>
            </form>{' '}
          </section>{' '}
          <section className="profile-card reference-profile-card" id="email-verification">
            <div className="reference-card-heading">
              <div>
                <h2>Email Address</h2>
                <p>Your new email becomes active after you verify the one-time code.</p>
              </div>
              <span className="secure-status">Verified change</span>
            </div>{' '}
            <div id="email-message" className="form-message" hidden></div>
            <form id="email-request-form" noValidate>
              <div className="form-group">
                <label htmlFor="new-email">New email address</label>
                <input
                  id="new-email"
                  name="newEmail"
                  type="email"
                  autoComplete="email"
                  placeholder="new-address@example.com"
                  required
                />
              </div>
              <button className="button secondary" type="submit">
                Send Verification Code
              </button>
            </form>{' '}
            <div id="email-verify-panel" className="email-verify-panel" hidden>
              <div className="divider"></div>
              <p>Enter the 6-digit code sent to your new email address.</p>
              <form id="email-verify-form" noValidate>
                <div className="form-group">
                  <label htmlFor="email-change-otp">Verification code</label>
                  <input
                    id="email-change-otp"
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength="6"
                    minLength="6"
                    pattern="[0-9]{6}"
                    placeholder="Enter 6-digit code"
                    required
                  />
                </div>
                <button className="button primary" type="submit">
                  Verify Email Address
                </button>
              </form>
              <div className="otp-controls">
                <span id="otp-timer" className="timer" aria-live="polite">
                  Code expires in 01:00
                </span>
                <button id="resend-otp" className="text-button" type="button" disabled>
                  Resend code
                </button>
              </div>
            </div>{' '}
          </section>{' '}
        </section>{' '}
      </main>{' '}
    </>
  );
}

EditProfilePage.pageTitle = pageTitle;
EditProfilePage.bodyClass = bodyClass;
