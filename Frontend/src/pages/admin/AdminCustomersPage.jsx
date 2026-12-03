import { Link } from 'react-router-dom';
import AdminWorkspaceNav from '../../components/AdminWorkspaceNav.jsx';

export const pageTitle = 'Customers | SecureLens Admin';
export const bodyClass = 'admin-page';

export default function AdminCustomersPage() {
  return (
    <>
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
            <div>
              <strong>Customer management</strong>
            </div>
            <span className="badge">Administrator</span>
          </header>
          <main className="admin-content">
            <div className="admin-title-row">
              <div>
                <span className="eyebrow">SecureLens workspace</span>
                <h1>Customers</h1>
                <p>View registered accounts and manage customer access.</p>
              </div>
            </div>
            <section className="stats-grid" aria-label="Customer statistics">
              <article className="stat-card">
                <small>Total customers</small>
                <strong id="stat-customers">—</strong>
              </article>
              <article className="stat-card">
                <small>Blocked accounts</small>
                <strong id="stat-blocked">—</strong>
              </article>
              <article className="stat-card">
                <small>New this month</small>
                <strong id="stat-new">—</strong>
              </article>
            </section>
            <section className="table-card">
              <div className="table-toolbar">
                <div>
                  <h2
                    style={{ fontFamily: "'DM Sans',sans-serif", fontSize: '1.08rem', margin: '0' }}
                  >
                    Registered customers
                  </h2>
                  <p style={{ margin: '4px 0 0', fontSize: '.86rem' }}>
                    Sorted by most recently registered
                  </p>
                </div>
                <div className="search-box">
                  <input
                    id="user-search"
                    type="search"
                    placeholder="Search name, email or phone"
                    aria-label="Search customers"
                  />
                  <button id="clear-search" className="button secondary" type="button">
                    Clear
                  </button>
                  <select id="user-status" aria-label="Filter by account status">
                    <option value="all">All accounts</option>
                    <option value="active">Active</option>
                    <option value="blocked">Blocked</option>
                  </select>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Registered</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody id="users-body">
                    <tr>
                      <td colSpan="6" className="empty-state">
                        Loading registered customers…
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="pagination">
                <span id="page-label" className="muted">
                  Page 1
                </span>
                <button id="page-prev" type="button" aria-label="Previous page">
                  ‹
                </button>
                <button id="page-next" type="button" aria-label="Next page">
                  ›
                </button>
              </div>
            </section>
          </main>
        </div>
      </div>{' '}
    </>
  );
}

AdminCustomersPage.pageTitle = pageTitle;
AdminCustomersPage.bodyClass = bodyClass;
