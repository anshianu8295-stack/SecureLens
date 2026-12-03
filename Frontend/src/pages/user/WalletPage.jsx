import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatMoney, request } from '../../services/orderApi.js';

export const pageTitle = 'My wallet | SecureLens';
export const bodyClass = 'storefront reference-home';

const labels = {
  admin_credit: 'Store credit',
  refund: 'Order refund',
  order_payment: 'Order payment',
};

export default function WalletPage() {
  const [wallet, setWallet] = useState({ balance: 0, currency: 'INR' });
  const [transactions, setTransactions] = useState([]);
  const [message, setMessage] = useState('Loading wallet…');
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    request('/wallet')
      .then((data) => {
        if (!active) return;
        setWallet(data.wallet || { balance: 0, currency: 'INR' });
        setTransactions(data.transactions || []);
        setMessage('');
      })
      .catch((loadError) => {
        if (!active) return;
        setMessage(loadError.message || 'Could not load wallet details.');
        setError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <header className="reference-header">
        <div className="reference-header-inner">
          <Link className="reference-brand" to="/">
            <span className="reference-brand-mark">◉</span>
            <span>SecureLens</span>
          </Link>
          <nav className="reference-nav" aria-label="Main navigation">
            <Link to="/">Home</Link>
            <Link to="/pages/user/products.html">Shop</Link>
            <Link to="/pages/user/orders.html">My orders</Link>
          </nav>
        </div>
      </header>
      <main className="catalog-page-width commerce-page wallet-page">
        <div className="commerce-page-heading">
          <span className="reference-kicker">YOUR SECURELENS ACCOUNT</span>
          <h1>My wallet</h1>
          <p>Use your wallet balance to pay at checkout. Refunds and store credits appear here.</p>
        </div>
        <section className="wallet-balance-card" aria-label="Wallet balance">
          <div>
            <span>Available balance</span>
            <strong>{formatMoney(wallet.balance)}</strong>
          </div>
          <Link className="button primary" to="/pages/user/products.html">
            Continue shopping
          </Link>
        </section>
        <section className="wallet-history-card">
          <div className="wallet-history-heading">
            <div>
              <h2>Wallet activity</h2>
              <p>Latest credits, refunds, and payments</p>
            </div>
          </div>
          {message ? (
            <p className={`wallet-message ${error ? 'is-error' : ''}`} role="status">
              {message}
            </p>
          ) : transactions.length ? (
            <div className="wallet-transaction-list">
              {transactions.map((entry) => (
                <article className="wallet-transaction" key={entry._id}>
                  <span className={`wallet-transaction-icon ${entry.type}`} aria-hidden="true">
                    {entry.type === 'credit' ? '+' : '−'}
                  </span>
                  <div className="wallet-transaction-copy">
                    <strong>{labels[entry.source] || 'Wallet transaction'}</strong>
                    <span>{entry.reason || 'SecureLens wallet activity'}</span>
                    <small>
                      {new Date(entry.createdAt).toLocaleString()}
                      {entry.order?.orderNumber ? ` · ${entry.order.orderNumber}` : ''}
                    </small>
                  </div>
                  <div className="wallet-transaction-amount">
                    <strong className={entry.type === 'credit' ? 'is-credit' : 'is-debit'}>
                      {entry.type === 'credit' ? '+' : '−'} {formatMoney(entry.amount)}
                    </strong>
                    <small>Balance {formatMoney(entry.balanceAfter)}</small>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="wallet-empty-state">
              <strong>No wallet activity yet</strong>
              <p>Approved refunds and store credits will show up here.</p>
            </div>
          )}
        </section>
      </main>
    </>
  );
}

WalletPage.pageTitle = pageTitle;
WalletPage.bodyClass = bodyClass;
