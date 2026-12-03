import { Link } from 'react-router-dom';
import AdminWorkspaceNav from '../../components/AdminWorkspaceNav.jsx';

export const pageTitle = 'Categories | SecureLens Admin';
export const bodyClass = 'admin-page';

export default function AdminCategoriesPage() {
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
        </aside>{' '}
        <div className="admin-main">
          <header className="admin-topbar">
            <strong>Catalog management</strong>
            <span className="badge">Administrator</span>
          </header>
          <main className="admin-content catalog-admin-content">
            {' '}
            <div className="admin-title-row">
              <div>
                <span className="eyebrow">SecureLens workspace</span>
                <h1>Categories</h1>
                <p>Organize products into searchable storefront categories.</p>
              </div>
              <Link className="button secondary" to="/pages/admin/products.html">
                Manage products →
              </Link>
            </div>{' '}
            <section className="catalog-admin-form-card">
              <div className="catalog-admin-form-heading">
                <div>
                  <h2 id="category-form-title">Add a category</h2>
                  <p>Deleted categories are hidden from customers and product filters.</p>
                </div>
                <span className="catalog-admin-icon">▤</span>
              </div>
              <form id="category-form" className="catalog-admin-form">
                <input id="category-id" type="hidden" />
                <label>
                  Category name
                  <input
                    id="category-name"
                    maxLength="80"
                    minLength="2"
                    placeholder="e.g. Indoor Cameras"
                    required
                  />
                </label>
                <label>
                  Description <span>(optional)</span>
                  <textarea
                    id="category-description"
                    maxLength="500"
                    rows="3"
                    placeholder="A short note about the products in this category"
                  ></textarea>
                </label>
                <div className="catalog-form-actions">
                  <button className="button primary" type="submit">
                    Save category
                  </button>
                  <button
                    id="cancel-category-edit"
                    className="button secondary"
                    type="button"
                    hidden
                  >
                    Cancel edit
                  </button>
                  <p id="category-form-message" className="commerce-message" aria-live="polite"></p>
                </div>
              </form>
            </section>{' '}
            <section className="table-card catalog-admin-table-card">
              <div className="table-toolbar">
                <div>
                  <h2>Category list</h2>
                  <p>Sorted by most recently created</p>
                </div>
                <div className="search-box catalog-admin-search">
                  <input
                    id="category-search"
                    type="search"
                    maxLength="100"
                    placeholder="Search categories"
                    aria-label="Search categories"
                  />
                  <button id="clear-category-search" className="button secondary" type="button">
                    Clear
                  </button>
                  <select id="category-status" aria-label="Filter category status">
                    <option value="all">All categories</option>
                    <option value="active">Active</option>
                    <option value="deleted">Deleted</option>
                  </select>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Description</th>
                      <th>Products</th>
                      <th>Created</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody id="categories-body">
                    <tr>
                      <td colSpan="6" className="empty-state">
                        Loading categories…
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="pagination">
                <span id="category-page-label" className="muted">
                  Page 1
                </span>
                <button id="category-prev" type="button" aria-label="Previous page">
                  ‹
                </button>
                <button id="category-next" type="button" aria-label="Next page">
                  ›
                </button>
              </div>
            </section>{' '}
          </main>
        </div>
      </div>{' '}
    </>
  );
}

AdminCategoriesPage.pageTitle = pageTitle;
AdminCategoriesPage.bodyClass = bodyClass;
