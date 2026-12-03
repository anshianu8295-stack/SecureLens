import { Link } from 'react-router-dom';

export const pageTitle = 'Forgot password | SecureLens';
export const bodyClass = 'auth-page';

export default function ForgotPasswordPage() {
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
      <main className="auth-card auth-card-centered">
        {' '}
        <div className="auth-symbol" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <circle cx="8" cy="9" r="4"></circle>
            <path d="m11 12 8 8m-2-2 2-2m-5-1 2-2"></path>
          </svg>
        </div>
        <h1>Forgot Your Password?</h1>{' '}
        <p className="intro">
          No worries! Enter the email address linked to your account. We’ll send a one-time code to
          reset your password.
        </p>{' '}
        <form id="forgot-form" noValidate>
          {' '}
          <div className="form-group">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
            />
          </div>{' '}
          <button className="button primary" type="submit">
            Send Reset Code <span aria-hidden="true">→</span>
          </button>{' '}
        </form>{' '}
        <p className="auth-note">
          <span aria-hidden="true">◷</span> Verification codes expire after{' '}
          <strong>1 minute</strong>.
        </p>{' '}
        <div className="auth-divider">SECURE ACCOUNT RECOVERY</div>{' '}
        <p className="auth-foot">
          Remember your password?{' '}
          <Link className="link-button" to="/pages/user/login.html">
            Sign in →
          </Link>
        </p>{' '}
      </main>{' '}
      <div className="auth-assurance">
        <span>256-bit SSL protection</span>
        <span>Secure recovery</span>
      </div>{' '}
    </>
  );
}

ForgotPasswordPage.pageTitle = pageTitle;
ForgotPasswordPage.bodyClass = bodyClass;
