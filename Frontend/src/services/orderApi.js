const API = '/api';

export const request = async (path, options = {}) => {
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers,
    credentials: 'same-origin',
  });
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : {};
  if (!response.ok) {
    const error = new Error(data.message || 'Something went wrong. Please try again.');
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
};

export const formatMoney = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

export const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
    : '—';

let razorpayScriptPromise;
const loadRazorpay = () => {
  if (window.Razorpay) return Promise.resolve(true);
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }
  return razorpayScriptPromise;
};

export const launchRazorpay = async (payment, order, user) => {
  if (!(await loadRazorpay()))
    throw new Error('Razorpay could not load. Check your internet connection and retry.');
  return new Promise((resolve) => {
    let finished = false;
    let verifying = false;
    const finish = async (success, reason = '') => {
      if (finished) return;
      finished = true;
      if (!success) {
        try {
          await request(`/orders/${encodeURIComponent(order._id)}/payment/failure`, {
            method: 'POST',
            body: JSON.stringify({ razorpayOrderId: payment.orderId, reason }),
          });
        } catch (_) {
          /* Keep the retry route available even if the network drops. */
        }
      }
      resolve(success);
    };

    const checkout = new window.Razorpay({
      key: payment.keyId,
      amount: payment.amount,
      currency: payment.currency,
      name: payment.name || 'SecureLens',
      description: payment.description || `Order ${order.orderNumber}`,
      order_id: payment.orderId,
      prefill: {
        name: user?.name || order.address?.fullName,
        email: user?.email,
        contact: order.address?.phone,
      },
      theme: { color: '#172d58' },
      modal: {
        ondismiss: () => {
          if (!verifying)
            void finish(false, 'Payment window was closed before completing payment.');
        },
      },
      handler: async (result) => {
        verifying = true;
        try {
          await request(`/orders/${encodeURIComponent(order._id)}/payment/verify`, {
            method: 'POST',
            body: JSON.stringify(result),
          });
          await finish(true);
        } catch (error) {
          await finish(false, error.message);
        }
      },
    });
    checkout.on('payment.failed', (event) => {
      void finish(false, event?.error?.description || 'Payment failed. Try again.');
    });
    checkout.open();
  });
};

export const orderStatusLabel = (status = '') =>
  ({
    pending: 'Pending',
    confirmed: 'Confirmed',
    shipped: 'Shipped',
    out_for_delivery: 'Out for Delivery',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
  })[status] || status.replaceAll('_', ' ');

export const orderStatuses = ['pending', 'confirmed', 'shipped', 'out_for_delivery', 'delivered'];
