import { Link } from 'react-router-dom';

export const pageTitle = 'Verify your email | SecureLens';
export const bodyClass = 'auth-page';

export default function VerifyOtpPage() {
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
      <main className="auth-card auth-otp-card">
        {' '}
        <div className="auth-symbol auth-symbol-dark" aria-hidden="true">
          ✉
        </div>
        <span className="auth-eyebrow">Two-factor authentication</span>
        <h1>Verify Your Identity</h1>{' '}
        <p className="intro">A 6-digit verification code was sent to your email address.</p>{' '}
        <p className="otp-recipient">
          <span aria-hidden="true">✉</span>{' '}
          <strong id="otp-email-label">your email address</strong>
        </p>{' '}
        <form id="otp-form" noValidate>
          <input id="otp-email" name="email" type="hidden" />
          <input id="otp" name="otp" type="hidden" />{' '}
          <div className="otp-boxes" aria-label="Six-digit verification code">
            {' '}
            <input
              className="otp-box"
              data-otp-digit=""
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength="1"
              pattern="[0-9]"
              aria-label="Digit 1"
              required
            />{' '}
            <input
              className="otp-box"
              data-otp-digit=""
              type="text"
              inputMode="numeric"
              maxLength="1"
              aria-label="Digit 2"
              required
            />{' '}
            <input
              className="otp-box"
              data-otp-digit=""
              type="text"
              inputMode="numeric"
              maxLength="1"
              aria-label="Digit 3"
              required
            />{' '}
            <input
              className="otp-box"
              data-otp-digit=""
              type="text"
              inputMode="numeric"
              maxLength="1"
              aria-label="Digit 4"
              required
            />{' '}
            <input
              className="otp-box"
              data-otp-digit=""
              type="text"
              inputMode="numeric"
              maxLength="1"
              aria-label="Digit 5"
              required
            />{' '}
            <input
              className="otp-box"
              data-otp-digit=""
              type="text"
              inputMode="numeric"
              maxLength="1"
              aria-label="Digit 6"
              required
            />{' '}
          </div>{' '}
          <button className="button primary" type="submit">
            Authorize &amp; Continue <span aria-hidden="true">→</span>
          </button>{' '}
        </form>{' '}
        <div className="auth-links otp-controls">
          <span id="otp-timer" className="timer" aria-live="polite">
            Code expires in 01:00
          </span>
          <button id="resend-otp" className="text-button" type="button" disabled>
            Resend code
          </button>
        </div>{' '}
        <div className="auth-assurance-inline">
          <span>256-bit SSL safeguarded</span>
          <span>Secure verification</span>
        </div>{' '}
        <p className="auth-foot">
          <Link to="/pages/user/register.html">← Back to create account</Link>
        </p>{' '}
      </main>{' '}
    </>
  );
}

VerifyOtpPage.pageTitle = pageTitle;
VerifyOtpPage.bodyClass = bodyClass;
