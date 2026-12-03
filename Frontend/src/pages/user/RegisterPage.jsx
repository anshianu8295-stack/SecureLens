import { Link } from 'react-router-dom';

export const pageTitle = 'Create account | SecureLens';
export const bodyClass = 'auth-page';

export default function RegisterPage() {
  return (
    <>
      {' '}
      <header className="auth-page-header">
        <Link className="auth-shell-brand" to="/">
          <span className="auth-shell-mark">◉</span>
          SecureLens
        </Link>
        <Link className="auth-shell-account" to="/" aria-label="Return home">
          <svg viewBox="0 0 24 24">
            <circle cx="12" cy="8" r="3.2"></circle>
            <path d="M5 20a7 7 0 0 1 14 0Z"></path>
          </svg>
        </Link>
      </header>{' '}
      <main className="auth-card wide auth-register-card">
        {' '}
        <div className="auth-symbol" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <circle cx="9" cy="8" r="3"></circle>
            <path d="M3.5 19a5.5 5.5 0 0 1 11 0M15 10l2 2 4-4"></path>
          </svg>
        </div>
        <h1>Create Your Account</h1>
        <p className="intro">
          Join SecureLens to manage CCTV camera orders, warranty cards, and 24/7 technical support.
        </p>{' '}
        <form id="register-form" noValidate>
          {' '}
          <div className="form-group">
            <label htmlFor="name">Full name</label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="e.g., Anshi Varma"
              minLength="2"
              maxLength="50"
              required
            />
          </div>{' '}
          <div className="form-group">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength="254"
              placeholder="name@example.com"
              required
            />
          </div>{' '}
          <div className="form-group">
            <label htmlFor="phone">Mobile number</label>
            <div className="phone-field">
              <span>+91</span>
              <input
                id="phone"
                name="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="98765 43210"
                pattern="[6-9][0-9]{9}"
                title="Enter a valid 10-digit Indian mobile number"
                maxLength="10"
                required
              />
            </div>
          </div>{' '}
          <div className="form-group">
            <div className="auth-label-row">
              <label htmlFor="password">Password</label>
              <small>Min. 8 characters</small>
            </div>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="Create a secure password"
              minLength="8"
              maxLength="72"
              pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{8,}"
              title="Use 8-72 characters, including uppercase, lowercase, and a number"
              required
            />
            <p id="password-strength" className="password-strength" aria-live="polite">
              Use uppercase, lowercase and a number
            </p>
          </div>{' '}
          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm password</label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter your password"
              minLength="8"
              maxLength="72"
              required
            />
          </div>{' '}
          <label className="checkbox-row auth-terms">
            <input type="checkbox" name="termsAccepted" value="true" required />
            <span>I agree to the Terms of Service and Privacy Policy.</span>
          </label>{' '}
          <button className="button primary" type="submit">
            Create Account <span aria-hidden="true">→</span>
          </button>{' '}
        </form>{' '}
        <div className="auth-divider">OR CONTINUE WITH</div>{' '}
        <div
          id="google-signin-button"
          className="google-signin-slot"
          data-button-text="signup_with"
        ></div>{' '}
        <p
          id="google-signin-status"
          className="google-signin-status"
          role="status"
          aria-live="polite"
        ></p>{' '}
        <p className="auth-foot">
          Already have a SecureLens account?{' '}
          <Link className="link-button" to="/pages/user/login.html">
            Sign in →
          </Link>
        </p>{' '}
      </main>{' '}
    </>
  );
}

RegisterPage.pageTitle = pageTitle;
RegisterPage.bodyClass = bodyClass;
