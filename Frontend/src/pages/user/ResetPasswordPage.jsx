import { Link } from 'react-router-dom';

export const pageTitle = 'Create new password | SecureLens';
export const bodyClass = 'auth-page';

export default function ResetPasswordPage() {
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
      <main className="auth-card wide auth-reset-card">
        {' '}
        <div className="auth-symbol" aria-hidden="true">
          ↻
        </div>
        <h1>Create New Password</h1>
        <p className="intro">
          Enter the verification code from your email and choose a strong, unique password for your
          account.
        </p>{' '}
        <form id="reset-form" noValidate>
          {' '}
          <div className="form-group">
            <label htmlFor="reset-email">Email address</label>
            <input id="reset-email" name="email" type="email" autoComplete="email" required />
          </div>{' '}
          <div className="form-group">
            <div className="auth-label-row">
              <label htmlFor="otp">6-digit verification code</label>
              <span className="required-note">Required</span>
            </div>
            <input
              id="otp"
              name="otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength="6"
              minLength="6"
              pattern="[0-9]{6}"
              placeholder="Enter the code"
              required
            />
          </div>{' '}
          <div className="form-group">
            <div className="auth-label-row">
              <label htmlFor="newPassword">New password</label>
              <span className="required-note">Required</span>
            </div>
            <input
              id="newPassword"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              minLength="8"
              maxLength="72"
              pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{8,}"
              title="Use 8-72 characters, including uppercase, lowercase, and a number"
              placeholder="At least 8 characters"
              required
            />
            <p className="password-strength">Use uppercase, lowercase and a number</p>
          </div>{' '}
          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm new password</label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength="8"
              maxLength="72"
              placeholder="Enter it again"
              required
            />
          </div>{' '}
          <div className="otp-controls">
            <span id="otp-timer" className="timer" aria-live="polite">
              Code expires in 01:00
            </span>
            <button id="resend-otp" className="text-button" type="button" disabled>
              Resend code
            </button>
          </div>{' '}
          <button className="button primary" type="submit">
            Reset &amp; Save Password <span aria-hidden="true">→</span>
          </button>{' '}
        </form>{' '}
        <p className="auth-foot">
          Remember your password?{' '}
          <Link className="link-button" to="/pages/user/login.html">
            Sign in →
          </Link>
        </p>{' '}
      </main>{' '}
    </>
  );
}

ResetPasswordPage.pageTitle = pageTitle;
ResetPasswordPage.bodyClass = bodyClass;
