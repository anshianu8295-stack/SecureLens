import { Link } from 'react-router-dom';

export const pageTitle = 'Sign in | SecureLens';
export const bodyClass = 'auth-page';

export default function LoginPage() {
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
      <main className="auth-card auth-card-left">
        {' '}
        <h1>Sign In to Your Account</h1>
        <p className="intro">
          Access your SecureLens camera orders, warranties, and installations.
        </p>{' '}
        <form id="login-form" noValidate>
          {' '}
          <div className="form-group">
            <label htmlFor="identifier">Email address or mobile number</label>
            <input
              id="identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              placeholder="corporate@enterprise.com or mobile number"
              required
            />
          </div>{' '}
          <div className="form-group">
            <div className="auth-label-row">
              <label htmlFor="password">Password</label>
              <Link className="link-button" to="/pages/user/forgot-password.html">
                Forgot Password?
              </Link>
            </div>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter account password"
              required
            />
          </div>{' '}
          <label className="checkbox-row auth-remember">
            <input type="checkbox" name="remember" defaultChecked />
            <span>Remember me on this device</span>
          </label>{' '}
          <button className="button primary" type="submit">
            Sign In <span aria-hidden="true">→</span>
          </button>{' '}
        </form>{' '}
        <div className="auth-divider">OR CONTINUE WITH</div>{' '}
        <div
          id="google-signin-button"
          className="google-signin-slot"
          data-button-text="signin_with"
        ></div>{' '}
        <p
          id="google-signin-status"
          className="google-signin-status"
          role="status"
          aria-live="polite"
        ></p>{' '}
        <p className="auth-foot">
          New to SecureLens CCTV Systems?{' '}
          <Link className="link-button" to="/pages/user/register.html">
            Create an account / Register
          </Link>
        </p>{' '}
      </main>{' '}
      <div className="auth-assurance" aria-label="Secure account access">
        <span>♧ Secure customer access</span>
        <span>256-bit SSL protection</span>
      </div>{' '}
    </>
  );
}

LoginPage.pageTitle = pageTitle;
LoginPage.bodyClass = bodyClass;
