import { Link } from 'react-router-dom';
import AdminWorkspaceNav from '../../components/AdminWorkspaceNav.jsx';

export const pageTitle = 'Products | SecureLens Admin';
export const bodyClass = 'admin-page';

export default function AdminProductsPage() {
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
                <h1>Products</h1>
                <p>Create camera listings, update stock, and control what customers can see.</p>
              </div>
              <Link className="button secondary" to="/pages/admin/categories.html">
                Manage categories →
              </Link>
            </div>{' '}
            <section className="catalog-admin-form-card">
              <div className="catalog-admin-form-heading">
                <div>
                  <h2 id="product-form-title">Add a product</h2>
                  <p>Product images are center-cropped to 4:3 and resized before upload.</p>
                </div>
                <span className="catalog-admin-icon">▣</span>
              </div>{' '}
              <form id="admin-product-form" className="catalog-product-form">
                {' '}
                <input id="product-id" type="hidden" />{' '}
                <div className="catalog-form-grid">
                  <label>
                    Product name
                    <input
                      id="product-name"
                      maxLength="120"
                      minLength="3"
                      placeholder="e.g. Apex Dome 4K"
                      required
                    />
                  </label>
                  <label>
                    SKU <span>(optional)</span>
                    <input id="product-sku" maxLength="40" placeholder="SL-APX-4K" />
                  </label>
                </div>{' '}
                <label>
                  Description
                  <textarea
                    id="product-description"
                    minLength="10"
                    maxLength="5000"
                    rows="4"
                    placeholder="Describe the camera, its intended use, and included features."
                    required
                  ></textarea>
                </label>{' '}
                <div className="catalog-form-grid catalog-form-grid-four">
                  <label>
                    Price
                    <input
                      id="product-price"
                      type="number"
                      min="0.01"
                      max="99999999.99"
                      step="0.01"
                      required
                    />
                  </label>
                  <label>
                    Original price <span>(optional)</span>
                    <input
                      id="product-compare-price"
                      type="number"
                      min="0.01"
                      max="99999999.99"
                      step="0.01"
                    />
                  </label>
                  <label>
                    Category
                    <select id="product-category-admin" required>
                      <option value="">Choose a category</option>
                    </select>
                  </label>
                  <label>
                    Stock
                    <input
                      id="product-stock"
                      type="number"
                      min="0"
                      max="999999"
                      step="1"
                      required
                    />
                  </label>
                </div>{' '}
                <div className="catalog-form-grid">
                  <label>
                    Publication
                    <select id="product-publication">
                      <option value="draft">Draft — hidden from customers</option>
                      <option value="published">Published — available to customers</option>
                    </select>
                  </label>
                  <label>
                    Product highlights <span>(up to 8, one per line)</span>
                    <textarea
                      id="product-highlights"
                      rows="3"
                      maxLength="1000"
                      placeholder="4K UHD video\\nColor night vision\\nWeather-resistant housing"
                    ></textarea>
                  </label>
                </div>{' '}
                <label>
                  Product images <span>(up to 8 images; JPG, PNG, or WEBP, 5 MB each)</span>
                  <input
                    id="product-images"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                  />
                  <small className="catalog-image-help">
                    Each image will be center-cropped and resized to 1200 × 900 before it is sent.
                  </small>
                </label>{' '}
                <div
                  id="product-image-previews"
                  className="product-image-previews"
                  aria-live="polite"
                ></div>{' '}
                <div className="catalog-form-actions">
                  <button id="save-product-button" className="button primary" type="submit">
                    Save product
                  </button>
                  <button
                    id="cancel-product-edit"
                    className="button secondary"
                    type="button"
                    hidden
                  >
                    Cancel edit
                  </button>
                  <p id="product-form-message" className="commerce-message" aria-live="polite"></p>
                </div>{' '}
              </form>{' '}
            </section>{' '}
            <section className="table-card catalog-admin-table-card">
              <div className="table-toolbar">
                <div>
                  <h2>Product list</h2>
                  <p>Sorted by most recently created</p>
                </div>
                <div className="search-box catalog-admin-search">
                  <input
                    id="admin-product-search"
                    type="search"
                    maxLength="100"
                    placeholder="Search name, SKU, or description"
                    aria-label="Search products"
                  />
                  <button
                    id="clear-admin-product-search"
                    className="button secondary"
                    type="button"
                  >
                    Clear
                  </button>
                  <select id="admin-product-category" aria-label="Filter category">
                    <option value="">All categories</option>
                  </select>
                  <select id="admin-product-status" aria-label="Filter publication status">
                    <option value="all">All products</option>
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="deleted">Deleted</option>
                  </select>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Visibility</th>
                      <th>Created</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody id="products-body">
                    <tr>
                      <td colSpan="7" className="empty-state">
                        Loading products…
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="pagination">
                <span id="admin-product-page-label" className="muted">
                  Page 1
                </span>
                <button id="admin-product-prev" type="button" aria-label="Previous page">
                  ‹
                </button>
                <button id="admin-product-next" type="button" aria-label="Next page">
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

AdminProductsPage.pageTitle = pageTitle;
AdminProductsPage.bodyClass = bodyClass;
