import { Link } from 'react-router-dom';

export const pageTitle = 'Admin sign in | SecureLens';
export const bodyClass = 'auth-page';

export default function AdminLoginPage() {
  return (
    <>
      {' '}
      <header className="auth-page-header">
        <Link className="auth-shell-brand" to="/">
          <span className="auth-shell-mark">◉</span>
          SecureLens
        </Link>
        <Link className="auth-shell-account" to="/" aria-label="Return to storefront">
          <svg viewBox="0 0 24 24">
            <circle cx="12" cy="8" r="3.2"></circle>
            <path d="M5 20a7 7 0 0 1 14 0Z"></path>
          </svg>
        </Link>
      </header>{' '}
      <main className="auth-card admin-login-card">
        {' '}
        <span className="auth-eyebrow">Secure administrator access</span>
        <h1>Admin Login</h1>
        <p className="intro">Sign in to manage SecureLens customer accounts.</p>{' '}
        <form id="login-form" data-admin="true" noValidate>
          {' '}
          <div className="form-group">
            <label htmlFor="email">Admin email</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="admin@example.com"
              required
            />
          </div>{' '}
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              required
            />
          </div>{' '}
          <button className="button primary" type="submit">
            Sign In <span aria-hidden="true">→</span>
          </button>{' '}
        </form>{' '}
        <p className="auth-foot">
          <Link to="/">← Return to Customer Storefront</Link>
        </p>{' '}
      </main>{' '}
      <div className="auth-assurance">
        <span>SecureLens Admin Portal</span>
        <span>Authorized staff access only</span>
      </div>{' '}
    </>
  );
}

AdminLoginPage.pageTitle = pageTitle;
AdminLoginPage.bodyClass = bodyClass;
