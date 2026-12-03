import { useState } from 'react';
import { Link } from 'react-router-dom';
import { request } from '../../services/orderApi.js';
import '../../styles/contact.css';

export const pageTitle = 'Contact SecureLens';
export const bodyClass = 'storefront reference-home contact-page';

const emptyForm = {
  name: '',
  email: '',
  topic: 'product',
  orderNumber: '',
  message: '',
};

export default function ContactPage() {
  const [form, setForm] = useState(emptyForm);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const submitMessage = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setStatus({ type: '', message: '' });

    try {
      const result = await request('/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm(emptyForm);
      setStatus({ type: 'success', message: result.message || 'Your message has been sent.' });
    } catch (error) {
      setStatus({
        type: 'error',
        message: error.message || 'Your message could not be sent. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <header className="reference-header">
        <div className="reference-header-inner">
          <Link className="reference-brand" to="/" aria-label="SecureLens home">
            <span className="reference-brand-mark" aria-hidden="true">
              ◉
            </span>
            <span>SecureLens</span>
          </Link>
          <nav className="reference-nav" aria-label="Main navigation">
            <Link to="/">Home</Link>
            <Link to="/pages/user/products.html">Shop</Link>
            <Link to="/pages/user/offers.html">Offers</Link>
            <Link to="/pages/user/reviews.html">Reviews</Link>
            <Link to="/#why">About Us</Link>
            <Link className="is-current" to="/pages/user/contact.html">
              Contact Us
            </Link>
          </nav>
          <div className="reference-actions">
            <Link
              className="reference-account"
              to="/pages/user/profile.html"
              aria-label="My account"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="8" r="3.2" />
                <path d="M5 20a7 7 0 0 1 14 0Z" />
              </svg>
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="contact-hero">
          <div className="contact-hero-inner">
            <div>
              <span className="reference-kicker">WE’RE HERE TO HELP</span>
              <h1>Let’s talk about your security needs.</h1>
              <p>
                Need help choosing a camera, checking an order, or setting up your system? Send us a
                message and we’ll reply to the email you provide.
              </p>
              <Link className="reference-primary" to="/pages/user/products.html">
                Explore SecureLens <span aria-hidden="true">→</span>
              </Link>
            </div>
            <aside className="contact-hero-card">
              <span className="contact-hero-icon" aria-hidden="true">
                ✉
              </span>
              <span className="reference-kicker">CUSTOMER SUPPORT</span>
              <h2>Tell us what you need.</h2>
              <p>
                Choose a topic and include your order number when your question is about a purchase.
              </p>
            </aside>
          </div>
        </section>

        <section className="contact-content catalog-page-width">
          <div className="contact-intro">
            <span className="reference-kicker">CONTACT SECURELENS</span>
            <h2>How can we help?</h2>
            <p>Use the form and our team will receive your message by email.</p>
          </div>

          <div className="contact-layout">
            <div className="contact-support-cards">
              <article className="contact-support-card">
                <span aria-hidden="true">◉</span>
                <h3>Product guidance</h3>
                <p>
                  Tell us about the space you want to secure and the features you’re looking for.
                </p>
                <Link to="/pages/user/products.html">
                  Browse cameras <span aria-hidden="true">→</span>
                </Link>
              </article>
              <article className="contact-support-card">
                <span aria-hidden="true">▤</span>
                <h3>Orders and delivery</h3>
                <p>
                  Choose the order topic and add your order number so we can identify your purchase.
                </p>
                <Link to="/pages/user/orders.html">
                  View my orders <span aria-hidden="true">→</span>
                </Link>
              </article>
              <article className="contact-support-card">
                <span aria-hidden="true">⌂</span>
                <h3>Account and addresses</h3>
                <p>Manage your profile, saved addresses, and account details from one place.</p>
                <Link to="/pages/user/profile.html">
                  Open my account <span aria-hidden="true">→</span>
                </Link>
              </article>
            </div>

            <form className="contact-form" onSubmit={submitMessage}>
              <div className="contact-form-heading">
                <span className="reference-kicker">SEND A MESSAGE</span>
                <h2>We’ll get back to you.</h2>
                <p>Fields marked with * are required.</p>
              </div>

              <div className="contact-form-grid">
                <label>
                  Full name *
                  <input
                    autoComplete="name"
                    maxLength={60}
                    name="name"
                    onChange={updateField}
                    required
                    value={form.name}
                  />
                </label>
                <label>
                  Email address *
                  <input
                    autoComplete="email"
                    maxLength={254}
                    name="email"
                    onChange={updateField}
                    required
                    type="email"
                    value={form.email}
                  />
                </label>
                <label>
                  What can we help with? *
                  <select name="topic" onChange={updateField} required value={form.topic}>
                    <option value="product">Product advice</option>
                    <option value="order">Order and delivery</option>
                    <option value="payment">Payment help</option>
                    <option value="returns">Returns and cancellations</option>
                    <option value="technical">Technical support</option>
                    <option value="other">Other question</option>
                  </select>
                </label>
                <label>
                  Order number <span className="contact-optional-label">Optional</span>
                  <input
                    autoComplete="off"
                    maxLength={40}
                    name="orderNumber"
                    onChange={updateField}
                    placeholder="For order-related questions"
                    value={form.orderNumber}
                  />
                </label>
                <label className="contact-message-field">
                  Your message *
                  <textarea
                    maxLength={2000}
                    minLength={10}
                    name="message"
                    onChange={updateField}
                    placeholder="Share a few details so we can help."
                    required
                    rows={6}
                    value={form.message}
                  />
                  <span className="contact-character-count">
                    {form.message.length}/2,000 characters
                  </span>
                </label>
              </div>

              <button
                className="reference-primary contact-submit"
                disabled={submitting}
                type="submit"
              >
                {submitting ? 'Sending message…' : 'Send message'}
                {!submitting && <span aria-hidden="true">→</span>}
              </button>

              <p
                className={`contact-status ${status.type ? `is-${status.type}` : ''}`}
                role="status"
                aria-live="polite"
              >
                {status.message}
              </p>
              <p className="contact-privacy-note">
                Your details are used only to respond to this request.
              </p>
            </form>
          </div>
        </section>
      </main>

      <footer className="reference-footer contact-footer">
        <div className="reference-footer-bottom">
          <Link to="/">© 2025 SecureLens</Link>
          <span>
            <Link to="/pages/user/products.html">Shop cameras</Link>
            <Link to="/pages/user/reviews.html">Customer reviews</Link>
            <Link to="/#why">About SecureLens</Link>
          </span>
        </div>
      </footer>
    </>
  );
}

ContactPage.pageTitle = pageTitle;
ContactPage.bodyClass = bodyClass;
