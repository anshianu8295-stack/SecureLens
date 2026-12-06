import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatMoney, launchRazorpay, request } from '../../services/orderApi.js';

export const pageTitle = 'Checkout | SecureLens';
export const bodyClass = 'storefront reference-home';

const blankAddress = () => ({
  label: 'Home',
  fullName: '',
  company: '',
  phone: '',
  line1: '',
  line2: '',
  landmark: '',
  city: '',
  state: '',
  pincode: '',
  isDefault: false,
});

function AddressForm({ value, saving, onChange, onCancel, onSubmit }) {
  const set = (field) => (event) => {
    let nextValue = field === 'isDefault' ? event.target.checked : event.target.value;

    if (field === 'pincode') {
      nextValue = nextValue.replace(/\D/g, '').slice(0, 6);
    }

    onChange({ ...value, [field]: nextValue });
  };

  return (
    <form className="order-address-form" onSubmit={onSubmit}>
      <div className="order-form-heading">
        <div>
          <span className="reference-kicker">DELIVERY ADDRESS</span>
          <h3>{value._id ? 'Edit address' : 'Add a new address'}</h3>
        </div>
      </div>

      <div className="checkout-form-grid">
        <label>
          Label
          <select value={value.label || 'Home'} onChange={set('label')}>
            <option>Home</option>
            <option>Office</option>
            <option>Warehouse</option>
          </select>
        </label>

        <label>
          Recipient name
          <input
            value={value.fullName}
            onChange={set('fullName')}
            autoComplete="name"
            minLength="2"
            maxLength="80"
            required
          />
        </label>

        <label>
          Phone
          <input
            value={value.phone}
            onChange={set('phone')}
            type="tel"
            inputMode="numeric"
            pattern="[6-9][0-9]{9}"
            maxLength="10"
            title="Enter a valid 10-digit Indian mobile number"
            required
          />
        </label>

        <label>
          Company <span>(optional)</span>
          <input value={value.company || ''} onChange={set('company')} maxLength="100" />
        </label>

        <label className="checkout-form-wide">
          Address line 1
          <input
            value={value.line1}
            onChange={set('line1')}
            minLength="3"
            maxLength="150"
            required
          />
        </label>

        <label className="checkout-form-wide">
          Address line 2 <span>(optional)</span>
          <input value={value.line2 || ''} onChange={set('line2')} maxLength="150" />
        </label>

        <label className="checkout-form-wide">
          Landmark <span>(optional)</span>
          <input value={value.landmark || ''} onChange={set('landmark')} maxLength="100" />
        </label>

        <label>
          City
          <input value={value.city} onChange={set('city')} minLength="2" maxLength="80" required />
        </label>

        <label>
          State
          <input
            value={value.state}
            onChange={set('state')}
            minLength="2"
            maxLength="80"
            required
          />
        </label>

        <label>
          PIN code
          <input
            type="text"
            value={value.pincode}
            onChange={set('pincode')}
            inputMode="numeric"
            pattern="[1-9][0-9]{5}"
            maxLength="6"
            title="Enter a valid 6-digit PIN code"
            required
          />
        </label>
      </div>

      <label className="order-default-checkbox">
        <input type="checkbox" checked={Boolean(value.isDefault)} onChange={set('isDefault')} />
        Save this as my default address
      </label>

      <div className="order-actions">
        <button className="button secondary" type="button" onClick={onCancel}>
          Cancel
        </button>

        <button className="button primary" type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save address'}
        </button>
      </div>
    </form>
  );
}

export default function CheckoutPage() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [cart, setCart] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [couponMessage, setCouponMessage] = useState('');
  const [couponError, setCouponError] = useState(false);
  const [paymentOptions, setPaymentOptions] = useState({
    cod: true,
    razorpay: false,
    wallet: 0,
  });
  const [addressForm, setAddressForm] = useState(null);
  const [savingAddress, setSavingAddress] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);

  const subtotal = useMemo(() => Number(cart?.subtotal || 0), [cart]);
  const payableAmount = Math.max(0, subtotal - Number(appliedCoupon?.discountAmount || 0));

  useEffect(() => {
    let active = true;

    Promise.all([
      request('/auth/me'),
      request('/cart'),
      request('/addresses'),
      request('/orders/payment-options'),
    ])
      .then(([session, cartData, addressData, optionsData]) => {
        if (!active) return;

        if (session.user?.role !== 'user') {
          throw Object.assign(new Error('Sign in with a customer account to continue.'), {
            status: 403,
          });
        }

        setUser(session.user);
        setCart(cartData.cart);
        setAddresses(addressData.addresses || []);
        setSelectedAddress(
          addressData.addresses?.find((item) => item.isDefault)?._id ||
            addressData.addresses?.[0]?._id ||
            '',
        );
        setPaymentOptions(optionsData.paymentOptions || { cod: true, razorpay: false, wallet: 0 });
        setLoading(false);
      })
      .catch((loadError) => {
        if (!active) return;

        setMessage(
          loadError.status === 401 ? 'Please sign in to continue to checkout.' : loadError.message,
        );
        setError(true);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const applyCoupon = async () => {
    const code = couponCode.trim().toUpperCase();
    if (!code) {
      setCouponMessage('Enter a coupon code first.');
      setCouponError(true);
      return;
    }
    if (!cart?.checkoutAllowed) {
      setCouponMessage('Review the cart items and prices before applying a coupon.');
      setCouponError(true);
      return;
    }

    setApplyingCoupon(true);
    setCouponMessage('');
    setCouponError(false);
    setAppliedCoupon(null);

    try {
      const result = await request('/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code }),
      });
      setCouponCode(result.coupon.code);
      setAppliedCoupon(result.coupon);
      setCouponMessage(
        `${result.coupon.code} applied. You save ${formatMoney(result.coupon.discountAmount)}.`,
      );
      if (Number(result.totalAmount) <= 0) setPaymentMethod('cod');

      if (Number(result.subtotal) !== subtotal) {
        const latestCart = await request('/cart');
        setCart(latestCart.cart);
      }
    } catch (couponErrorResult) {
      setCouponMessage(couponErrorResult.message || 'This coupon could not be applied.');
      setCouponError(true);
    } finally {
      setApplyingCoupon(false);
    }
  };

  const clearCoupon = () => {
    setCouponCode('');
    setAppliedCoupon(null);
    setCouponMessage('Coupon removed.');
    setCouponError(false);
  };

  const openAddressForm = (address = null) => {
    setMessage('');
    setAddressForm(
      address ? { ...address } : { ...blankAddress(), isDefault: addresses.length === 0 },
    );
  };

  const saveAddress = async (event) => {
    event.preventDefault();
    setSavingAddress(true);
    setMessage('');
    setError(false);

    const editing = Boolean(addressForm._id);

    try {
      const data = await request(
        editing ? `/addresses/${encodeURIComponent(addressForm._id)}` : '/addresses',
        {
          method: editing ? 'PUT' : 'POST',
          body: JSON.stringify(addressForm),
        },
      );

      const updated = await request('/addresses');
      setAddresses(updated.addresses || []);
      setSelectedAddress(data.address._id);
      setAddressForm(null);
      setMessage(editing ? 'Delivery address updated.' : 'Delivery address saved.');
    } catch (saveError) {
      setMessage(saveError.message);
      setError(true);
    } finally {
      setSavingAddress(false);
    }
  };

  const placeOrder = async (event) => {
    event?.preventDefault?.();

    if (!cart?.checkoutAllowed) {
      setMessage(
        'Your cart has unavailable items or a changed price. Go back to your cart and review it.',
      );
      setError(true);
      return;
    }

    if (!selectedAddress) {
      setMessage('Choose a delivery address first.');
      setError(true);
      return;
    }

    if (couponCode.trim() && !appliedCoupon) {
      setMessage('Apply or clear the coupon code before placing your order.');
      setError(true);
      return;
    }

    if (paymentMethod === 'razorpay' && !paymentOptions.razorpay) {
      setMessage(
        'Razorpay is not set up yet. Add your Razorpay test keys in Backend/.env or choose Cash on Delivery.',
      );
      setError(true);
      return;
    }
    if (paymentMethod === 'razorpay' && payableAmount <= 0) {
      setMessage('This coupon covers the full order. Choose Cash on Delivery to place it.');
      setError(true);
      return;
    }
    if (paymentMethod === 'wallet' && Number(paymentOptions.wallet || 0) < payableAmount) {
      setMessage(
        'Your wallet balance is not enough. Choose another payment method or contact the administrator.',
      );
      setError(true);
      return;
    }

    setPlacingOrder(true);
    setMessage('');
    setError(false);

    try {
      const storageKey = `securelens-checkout:${user?._id || user?.id || 'customer'}`;

      const fingerprint = JSON.stringify({
        addressId: selectedAddress,
        paymentMethod,
        couponCode: appliedCoupon?.code || '',
        items: (cart.items || []).map((item) => [item.productId, item.quantity, item.unitPrice]),
      });

      let savedAttempt;

      try {
        savedAttempt = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
      } catch {
        savedAttempt = null;
      }

      const idempotencyKey =
        savedAttempt?.fingerprint === fingerprint
          ? savedAttempt.idempotencyKey
          : globalThis.crypto?.randomUUID?.() ||
            'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
              const value = Math.floor(Math.random() * 16);
              return (char === 'x' ? value : (value & 3) | 8).toString(16);
            });

      try {
        sessionStorage.setItem(storageKey, JSON.stringify({ fingerprint, idempotencyKey }));
      } catch (_) {
        // Idempotency still works for this click if browser storage is disabled.
      }

      const result = await request('/orders', {
        method: 'POST',
        body: JSON.stringify({
          addressId: selectedAddress,
          paymentMethod,
          ...(appliedCoupon?.code ? { couponCode: appliedCoupon.code } : {}),
          idempotencyKey,
        }),
      });

      try {
        sessionStorage.removeItem(storageKey);
      } catch (_) {
        // Nothing to clean up if browser storage is disabled.
      }

      if (paymentMethod === 'cod') {
        navigate(`/pages/user/payment-success.html?order=${encodeURIComponent(result.order._id)}`);
        return;
      }

      if (paymentMethod === 'wallet') {
        navigate(`/pages/user/payment-success.html?order=${encodeURIComponent(result.order._id)}`);
        return;
      }

      try {
        const paid = await launchRazorpay(result.payment, result.order, user);
        navigate(
          `/pages/user/${paid ? 'payment-success' : 'payment-failure'}.html?order=${encodeURIComponent(result.order._id)}`,
        );
      } catch (paymentError) {
        navigate(
          `/pages/user/payment-failure.html?order=${encodeURIComponent(result.order._id)}&message=${encodeURIComponent(paymentError.message)}`,
        );
      }
    } catch (placeError) {
      setMessage(placeError.message);
      setError(true);
      setPlacingOrder(false);
    }
  };

  const selected = addresses.find((address) => address._id === selectedAddress);

  return (
    <>
      <header className="reference-header">
        <div className="reference-header-inner">
          <Link className="reference-brand" to="/">
            <span className="reference-brand-mark" aria-hidden="true">
              ◉
            </span>
            SecureLens
          </Link>

          <nav className="reference-nav">
            <Link to="/">Home</Link>
            <Link to="/pages/user/products.html">Shop</Link>
            <Link to="/pages/user/orders.html">My orders</Link>
            <Link to="/pages/user/contact.html">Contact Us</Link>
          </nav>

          <div className="reference-actions">
            <Link
              className="reference-account"
              to="/pages/user/profile.html"
              aria-label="My account"
            >
              My account
            </Link>
          </div>
        </div>
      </header>

      <main className="catalog-page-width commerce-page checkout-page">
        <nav className="order-breadcrumbs" aria-label="Checkout steps">
          <Link to="/pages/user/cart.html">Cart</Link>
          <span>›</span>
          <strong>Checkout</strong>
          <span>›</span>
          <span>Payment</span>
        </nav>

        <div className="commerce-title">
          <span className="reference-kicker">SECURE CHECKOUT</span>
          <h1>Delivery and payment</h1>
          <p>Confirm where to deliver your SecureLens order and how you want to pay.</p>
        </div>

        {loading ? (
          <div className="order-empty-state">Loading checkout…</div>
        ) : (
          <div className="checkout-layout">
            <div className="checkout-main-column">
              {message && (
                <p className={`order-alert ${error ? 'is-error' : ''}`} role="status">
                  {message}
                  {error && message.includes('sign in') && (
                    <>
                      {' '}
                      <Link to="/pages/user/login.html">Sign in</Link>
                    </>
                  )}
                </p>
              )}

              <section className="checkout-section">
                <div className="checkout-section-heading">
                  <div>
                    <span className="order-step">01</span>
                    <div>
                      <h2>Delivery address</h2>
                      <p>Choose a saved address or add a new one.</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="button secondary"
                    onClick={() => openAddressForm()}
                  >
                    ＋ Add address
                  </button>
                </div>

                {!addresses.length && !addressForm && (
                  <div className="order-empty-state">
                    You have no saved addresses yet. Add one to continue.
                  </div>
                )}

                {addresses.length > 0 && !addressForm && (
                  <div className="checkout-address-grid">
                    {addresses.map((address) => (
                      <label
                        key={address._id}
                        className={`checkout-address-card ${
                          selectedAddress === address._id ? 'is-selected' : ''
                        }`}
                      >
                        <span className="checkout-address-choice">
                          <input
                            type="radio"
                            name="deliveryAddress"
                            checked={selectedAddress === address._id}
                            onChange={() => setSelectedAddress(address._id)}
                          />
                          <strong>{address.label}</strong>
                          {address.isDefault && <small>DEFAULT</small>}
                        </span>

                        <span className="checkout-address-name">{address.fullName}</span>
                        <span>
                          {address.line1}
                          {address.line2 ? `, ${address.line2}` : ''}
                        </span>
                        {address.landmark && <span>{address.landmark}</span>}
                        <span>
                          {address.city}, {address.state} {address.pincode}
                        </span>
                        <span>+91 {address.phone}</span>

                        <button
                          className="checkout-address-edit"
                          type="button"
                          onClick={(event) => {
                            event.preventDefault();
                            openAddressForm(address);
                          }}
                        >
                          Edit address
                        </button>
                      </label>
                    ))}
                  </div>
                )}

                {addressForm && (
                  <AddressForm
                    value={addressForm}
                    saving={savingAddress}
                    onChange={setAddressForm}
                    onCancel={() => setAddressForm(null)}
                    onSubmit={saveAddress}
                  />
                )}

                {selected && !addressForm && (
                  <p className="checkout-help-text">
                    Delivery details can be changed before placing your order.
                  </p>
                )}
              </section>

              <section className="checkout-section">
                <div className="checkout-section-heading">
                  <div>
                    <span className="order-step">02</span>
                    <div>
                      <h2>Payment method</h2>
                      <p>Choose how you want to pay.</p>
                    </div>
                  </div>
                </div>

                <div className="checkout-payment-options">
                  <label
                    className={`checkout-payment-option ${
                      paymentMethod === 'cod' ? 'is-selected' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cod"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                    />
                    <span className="checkout-payment-icon">₹</span>
                    <span>
                      <strong>Cash on Delivery</strong>
                      <small>Pay when your order arrives</small>
                    </span>
                    <span className="checkout-payment-check">✓</span>
                  </label>

                  <label
                    className={`checkout-payment-option ${
                      paymentMethod === 'wallet' ? 'is-selected' : ''
                    } ${Number(paymentOptions.wallet || 0) < payableAmount ? 'is-disabled' : ''}`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="wallet"
                      checked={paymentMethod === 'wallet'}
                      onChange={() => setPaymentMethod('wallet')}
                      disabled={
                        Number(paymentOptions.wallet || 0) < payableAmount || payableAmount <= 0
                      }
                    />
                    <span className="checkout-payment-icon">▣</span>
                    <span>
                      <strong>SecureLens Wallet</strong>
                      <small>
                        Balance {formatMoney(paymentOptions.wallet || 0)}
                        {Number(paymentOptions.wallet || 0) < payableAmount
                          ? ' · Not enough balance for this order'
                          : ' · Pay from your wallet'}
                      </small>
                    </span>
                    <span className="checkout-payment-check">✓</span>
                  </label>

                  <label
                    className={`checkout-payment-option ${
                      paymentMethod === 'razorpay' ? 'is-selected' : ''
                    } ${!paymentOptions.razorpay || payableAmount <= 0 ? 'is-disabled' : ''}`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="razorpay"
                      checked={paymentMethod === 'razorpay'}
                      onChange={() => setPaymentMethod('razorpay')}
                      disabled={!paymentOptions.razorpay || payableAmount <= 0}
                    />
                    <span className="checkout-payment-icon">⌁</span>
                    <span>
                      <strong>Pay online with Razorpay</strong>
                      <small>
                        {payableAmount <= 0 && appliedCoupon
                          ? 'Choose Cash on Delivery; no payment is due'
                          : paymentOptions.razorpay
                            ? 'UPI, cards, net banking and more'
                            : 'Available after Razorpay test keys are configured'}
                      </small>
                    </span>
                    <span className="checkout-payment-check">✓</span>
                  </label>
                </div>
              </section>

              <section className="checkout-section checkout-review-section">
                <div className="checkout-section-heading">
                  <div>
                    <span className="order-step">03</span>
                    <div>
                      <h2>Review items</h2>
                      <p>{cart?.itemCount || 0} item(s) in this order</p>
                    </div>
                  </div>
                  <Link to="/pages/user/cart.html">Edit cart</Link>
                </div>

                <div className="checkout-order-items">
                  {cart?.items?.map((item) => (
                    <article className="checkout-order-item" key={item.productId}>
                      <div className="checkout-order-image">
                        {item.product?.images?.[0] ? (
                          <img
                            src={
                              item.product.images[0].startsWith('http')
                                ? item.product.images[0]
                                : `/${item.product.images[0].replace(/^\/+/, '')}`
                            }
                            alt=""
                          />
                        ) : (
                          <span>◉</span>
                        )}
                      </div>

                      <div>
                        <h3>{item.product?.name || 'Unavailable product'}</h3>
                        <p>
                          Quantity: {item.quantity} × {formatMoney(item.unitPrice)}
                        </p>
                      </div>

                      <strong>{formatMoney(item.lineTotal)}</strong>
                    </article>
                  ))}
                </div>
              </section>
            </div>

            <aside className="cart-summary checkout-summary">
              <span className="reference-kicker">YOUR ORDER</span>
              <h2>Payment summary</h2>

              <div className="checkout-coupon-box">
                <label htmlFor="checkout-coupon-code">Coupon code</label>
                <div className="checkout-coupon-controls">
                  <input
                    id="checkout-coupon-code"
                    autoComplete="off"
                    maxLength={24}
                    onChange={(event) => {
                      const nextCode = event.target.value.toUpperCase();
                      setCouponCode(nextCode);
                      if (appliedCoupon && nextCode !== appliedCoupon.code) setAppliedCoupon(null);
                      setCouponMessage('');
                    }}
                    placeholder="Enter code"
                    value={couponCode}
                  />
                  {appliedCoupon ? (
                    <button className="button secondary" type="button" onClick={clearCoupon}>
                      Remove
                    </button>
                  ) : (
                    <button
                      className="button secondary"
                      type="button"
                      onClick={applyCoupon}
                      disabled={applyingCoupon}
                    >
                      {applyingCoupon ? 'Checking…' : 'Apply'}
                    </button>
                  )}
                </div>
                {couponMessage && (
                  <p
                    className={`checkout-coupon-message ${couponError ? 'is-error' : 'is-success'}`}
                    role="status"
                    aria-live="polite"
                  >
                    {couponMessage}
                  </p>
                )}
              </div>

              <div className="cart-summary-row">
                <span>Items ({cart?.itemCount || 0})</span>
                <strong>{formatMoney(subtotal)}</strong>
              </div>

              {appliedCoupon && (
                <div className="cart-summary-row checkout-discount-row">
                  <span>Coupon · {appliedCoupon.code}</span>
                  <strong>− {formatMoney(appliedCoupon.discountAmount)}</strong>
                </div>
              )}

              <div className="cart-summary-row">
                <span>Shipping</span>
                <strong className="checkout-free-label">FREE</strong>
              </div>

              <div className="cart-summary-row">
                <span>Taxes</span>
                <strong>Included</strong>
              </div>

              <div className="cart-summary-row cart-summary-total">
                <span>Payable total</span>
                <strong>{formatMoney(payableAmount)}</strong>
              </div>

              <p className="cart-summary-note">
                Free delivery. The catalogue price is final; no extra tax is added at checkout.
              </p>

              {!cart?.checkoutAllowed && (
                <p className="order-alert is-error">
                  Please review your cart availability and prices before payment.
                </p>
              )}

              <button
                className="button primary"
                type="button"
                onClick={placeOrder}
                disabled={
                  placingOrder || !cart?.checkoutAllowed || !selectedAddress || Boolean(addressForm)
                }
              >
                {placingOrder
                  ? 'Preparing your order…'
                  : paymentMethod === 'cod'
                    ? 'Place order · Cash on Delivery'
                    : paymentMethod === 'wallet'
                      ? 'Place order · Pay with wallet'
                      : 'Continue to secure payment'}
              </button>

              <p className="checkout-secure-note">🔒 Your address and payment are protected.</p>
              <Link className="cart-continue-link" to="/pages/user/cart.html">
                ← Back to cart
              </Link>
            </aside>
          </div>
        )}
      </main>
    </>
  );
}

CheckoutPage.pageTitle = pageTitle;
CheckoutPage.bodyClass = bodyClass;
