import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminWorkspaceNav from '../../components/AdminWorkspaceNav.jsx';
import { showCustomModal } from '../../services/customModal.js';
import { formatMoney, request } from '../../services/orderApi.js';

export const pageTitle = 'Wallet credits | SecureLens Admin';
export const bodyClass = 'admin-page';

const reasonLabel = (source) =>
  ({ admin_credit: 'Store credit', refund: 'Order refund', order_payment: 'Order payment' })[
    source
  ] || 'Wallet activity';

export default function AdminWalletPage() {
  const [email, setEmail] = useState('');
  const [customer, setCustomer] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const pendingCreditKey = useRef('');

  const loadCustomer = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setCustomer(null);
    try {
      const data = await request(
        `/admin/wallet/customer?email=${encodeURIComponent(email.trim())}`,
      );
      setCustomer({ ...data.customer, balance: data.wallet?.balance || 0 });
      setTransactions(data.transactions || []);
    } catch (loadError) {
      setMessage(loadError.message);
      setIsError(true);
    } finally {
      setBusy(false);
    }
  };

  const creditWallet = async (event) => {
    event.preventDefault();
    if (!customer) return;
    const creditAmount = Number(amount);
    if (!Number.isFinite(creditAmount) || creditAmount <= 0 || !reason.trim()) {
      setMessage('Enter a valid amount and a reason for the credit.');
      setIsError(true);
      return;
    }
    const confirmation = await showCustomModal({
      title: 'Add wallet credit?',
      message: `Add ${formatMoney(creditAmount)} to ${customer.name}'s wallet? This creates spendable store credit.`,
      confirmText: 'Add credit',
      cancelText: 'Go back',
      danger: true,
    });
    if (!confirmation.confirmed) return;

    setBusy(true);
    setMessage('');
    try {
      if (!pendingCreditKey.current) pendingCreditKey.current = globalThis.crypto.randomUUID();
      await request('/admin/wallet/credit', {
        method: 'POST',
        body: JSON.stringify({
          email: customer.email,
          amount: creditAmount,
          reason: reason.trim(),
          idempotencyKey: pendingCreditKey.current,
        }),
      });
      pendingCreditKey.current = '';
      setAmount('');
      setReason('');
      const updated = await request(
        `/admin/wallet/customer?email=${encodeURIComponent(customer.email)}`,
      );
      setCustomer({ ...updated.customer, balance: updated.wallet?.balance || 0 });
      setTransactions(updated.transactions || []);
      setMessage('Wallet credit added and recorded.');
      setIsError(false);
    } catch (creditError) {
      setMessage(creditError.message);
      setIsError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="brand" to="/">
          <span className="brand-mark">◉</span>
          <span className="brand-name">SecureLens</span>
        </Link>
        <div>
          <small className="eyebrow" style={{ color: '#aeb2c6', padding: '0 14px' }}>
            Workspace
          </small>
          <AdminWorkspaceNav />
        </div>
        <div style={{ marginTop: 'auto' }}>
          <a id="admin-logout" href="#">
            ↪ Sign out
          </a>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <strong>Customer wallet credits</strong>
          <span className="badge">Administrator</span>
        </header>
        <main className="admin-content">
          <div className="admin-title-row">
            <div>
              <span className="eyebrow">SecureLens workspace</span>
              <h1>Wallet credits</h1>
              <p>Look up a customer and issue a traceable store credit with a reason.</p>
            </div>
          </div>
          <section className="admin-wallet-card">
            <form className="admin-wallet-search" onSubmit={loadCustomer}>
              <label htmlFor="wallet-customer-email">Customer email</label>
              <div>
                <input
                  id="wallet-customer-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="customer@example.com"
                  required
                />
                <button className="button primary" disabled={busy} type="submit">
                  Find customer
                </button>
              </div>
            </form>
            {message && (
              <p className={`wallet-admin-message ${isError ? 'is-error' : ''}`}>{message}</p>
            )}
            {customer && (
              <div className="admin-wallet-customer">
                <div className="admin-wallet-customer-summary">
                  <div>
                    <h2>{customer.name}</h2>
                    <p>{customer.email}</p>
                  </div>
                  <div>
                    <small>Current wallet balance</small>
                    <strong>{formatMoney(customer.balance)}</strong>
                  </div>
                </div>
                <form className="admin-wallet-credit-form" onSubmit={creditWallet}>
                  <label>
                    Credit amount (₹)
                    <input
                      type="number"
                      min="0.01"
                      max="99999999.99"
                      step="0.01"
                      value={amount}
                      onChange={(event) => setAmount(event.target.value)}
                      required
                    />
                  </label>
                  <label>
                    Reason
                    <input
                      type="text"
                      minLength="5"
                      maxLength="300"
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      placeholder="For example: goodwill credit"
                      required
                    />
                  </label>
                  <button className="button primary" disabled={busy} type="submit">
                    {busy ? 'Saving…' : 'Add wallet credit'}
                  </button>
                </form>
                <h3>Latest wallet activity</h3>
                {transactions.length ? (
                  <div className="admin-wallet-transaction-list">
                    {transactions.map((entry) => (
                      <div key={entry._id}>
                        <span>
                          <strong>{reasonLabel(entry.source)}</strong>
                          <small>
                            {entry.reason || '—'} · {new Date(entry.createdAt).toLocaleString()}
                          </small>
                        </span>
                        <strong className={entry.type === 'credit' ? 'is-credit' : 'is-debit'}>
                          {entry.type === 'credit' ? '+' : '−'} {formatMoney(entry.amount)}
                        </strong>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p>No wallet transactions yet.</p>
                )}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}

AdminWalletPage.pageTitle = pageTitle;
AdminWalletPage.bodyClass = bodyClass;
