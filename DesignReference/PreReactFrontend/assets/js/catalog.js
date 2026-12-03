(() => {
  const API = '/api';
  const $ = (selector, root = document) => root.querySelector(selector);
  const escape = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char]));
  const idOf = (value) => String(value && (value.id || value._id) || '');
  const imagePath = (value) => value ? (String(value).startsWith('http') ? value : `/${String(value).replace(/^\/+/, '')}`) : '';
  const money = (value) => `$${Number(value || 0).toFixed(2)}`;
  const dateLabel = (value) => value ? new Date(value).toLocaleDateString() : '—';
  const userPage = (page) => `${window.location.pathname.includes('/pages/user/') ? '' : 'pages/user/'}${page}`;

  const request = async (path, options = {}) => {
    const headers = new Headers(options.headers || {});
    if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    const response = await fetch(API + path, { ...options, headers, credentials: 'same-origin' });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.message || 'Something went wrong. Please try again.');
      error.status = response.status;
      error.data = data;
      throw error;
    }
    return data;
  };

  const notify = (message, error = false) => {
    const toast = document.createElement('div');
    toast.textContent = message;
    toast.setAttribute('role', 'status');
    Object.assign(toast.style, {
      position: 'fixed', right: '20px', bottom: '20px', zIndex: '80',
      padding: '13px 17px', borderRadius: '9px', maxWidth: 'min(420px, calc(100% - 32px))',
      background: error ? '#fff0ef' : '#e9f7ef', color: error ? '#ad3d3d' : '#187b4f',
      boxShadow: '0 8px 25px #18243a20',
    });
    document.body.appendChild(toast);
    window.setTimeout(() => toast.remove(), 3600);
  };

  const requireSignIn = () => {
    notify('Please sign in to save products and manage your cart.', true);
    window.setTimeout(() => { window.location.href = userPage('login.html'); }, 600);
  };

  async function loadCartCount() {
    const badges = Array.from(document.querySelectorAll('[data-cart-count]'));
    if (!badges.length) return;
    try {
      const data = await request('/cart');
      badges.forEach((badge) => { badge.textContent = String(data.cart?.itemCount || 0); });
    } catch (_) {
      badges.forEach((badge) => { badge.textContent = '0'; });
    }
  }

  async function wishlistIds() {
    try {
      const data = await request('/wishlist');
      return new Set((data.items || []).map((item) => idOf(item)));
    } catch (_) {
      return new Set();
    }
  }

  function productCard(product, saved = false, options = {}) {
    const id = idOf(product);
    const image = imagePath(product.images && product.images[0]);
    const unavailable = options.showAvailability && !product.available;
    const link = unavailable ? '#' : `${userPage('product.html')}?id=${encodeURIComponent(id)}`;
    const category = product.category && (product.category.name || product.category);
    const discount = Number(product.discountPercent || 0);
    return `<article class="reference-product-card catalog-product-card ${unavailable ? 'is-unavailable' : ''}">
      <div class="catalog-card-image-wrap"><a class="reference-product-image catalog-card-image" href="${escape(link)}" aria-label="View ${escape(product.name)}">${image ? `<img src="${escape(image)}" alt="${escape(product.name)}">` : '<span class="catalog-image-placeholder">SecureLens</span>'}</a>
        ${discount ? `<span class="catalog-discount-badge">${discount}% off</span>` : ''}
        ${options.showAvailability ? '' : `<button class="catalog-wishlist-toggle ${saved ? 'is-saved' : ''}" type="button" data-wishlist-toggle data-product-id="${escape(id)}" data-selected="${saved}" aria-label="${saved ? 'Remove from' : 'Add to'} wishlist" aria-pressed="${saved}">${saved ? '♥' : '♡'}</button>`}
      </div>
      <div class="catalog-product-copy">${category ? `<span class="catalog-card-category">${escape(category)}</span>` : ''}<h3><a href="${escape(link)}">${escape(product.name || 'SecureLens product')}</a></h3>
        ${product.sku ? `<p class="catalog-sku">SKU ${escape(product.sku)}</p>` : ''}
        <div class="catalog-price-row"><strong>${money(product.price)}</strong>${product.compareAtPrice > product.price ? `<del>${money(product.compareAtPrice)}</del>` : ''}</div>
        ${unavailable ? '<span class="catalog-stock-unavailable">Currently unavailable</span>' : `<button class="catalog-add-button" type="button" data-add-to-cart data-product-id="${escape(id)}">Add to cart <span aria-hidden="true">→</span></button>`}
      </div>
    </article>`;
  }

  async function addToCart(productId, quantity = 1) {
    try {
      await request('/cart/items', { method: 'POST', body: JSON.stringify({ productId, quantity }) });
      notify('Added to your cart.');
      await loadCartCount();
      return true;
    } catch (error) {
      if (error.status === 401) requireSignIn();
      else notify(error.message, true);
      return false;
    }
  }

  async function toggleWishlist(button) {
    const productId = button.dataset.productId;
    const selected = button.dataset.selected === 'true';
    try {
      await request(`/wishlist/items${selected ? `/${encodeURIComponent(productId)}` : ''}`, {
        method: selected ? 'DELETE' : 'POST',
        ...(selected ? {} : { body: JSON.stringify({ productId }) }),
      });
      document.querySelectorAll('[data-wishlist-toggle]').forEach((other) => {
        if (other.dataset.productId !== productId) return;
        other.dataset.selected = String(!selected);
        other.setAttribute('aria-pressed', String(!selected));
        other.setAttribute('aria-label', `${!selected ? 'Remove from' : 'Add to'} wishlist`);
        other.classList.toggle('is-saved', !selected);
        other.textContent = !selected ? '♥' : '♡';
      });
      if ($('#wishlist-grid')) await initWishlistPage();
      else notify(selected ? 'Removed from wishlist.' : 'Saved to your wishlist.');
    } catch (error) {
      if (error.status === 401) requireSignIn();
      else notify(error.message, true);
    }
  }

  document.addEventListener('click', (event) => {
    const wishlistButton = event.target.closest('[data-wishlist-toggle]');
    if (wishlistButton) {
      event.preventDefault();
      toggleWishlist(wishlistButton);
      return;
    }
    const cartButton = event.target.closest('[data-add-to-cart]');
    if (cartButton) {
      event.preventDefault();
      const quantity = Number($('#detail-quantity')?.value || 1);
      addToCart(cartButton.dataset.productId, quantity);
    }
  });

  async function loadHomeProducts() {
    const grid = $('#home-product-grid');
    if (!grid) return;
    try {
      const [data, saved] = await Promise.all([request('/products?limit=4&sort=newest'), wishlistIds()]);
      grid.innerHTML = data.products.length
        ? data.products.map((product) => productCard(product, saved.has(idOf(product)))).join('')
        : '<p class="catalog-empty-state">No published products are available yet. Please check back soon.</p>';
    } catch (error) {
      grid.innerHTML = `<p class="catalog-empty-state">${escape(error.message)} <a href="pages/user/products.html">Open the catalog</a></p>`;
    }
  }

  async function loadCategories(select, selected = '') {
    if (!select) return [];
    try {
      const data = await request('/categories');
      select.innerHTML = `<option value="">${select.dataset.allLabel || 'All categories'}</option>` + (data.categories || []).map((category) =>
        `<option value="${escape(idOf(category))}" ${idOf(category) === selected ? 'selected' : ''}>${escape(category.name)}</option>`
      ).join('');
      return data.categories || [];
    } catch (error) {
      select.innerHTML = `<option value="">Categories unavailable</option>`;
      return [];
    }
  }

  async function loadCatalogProducts(state, grid, countLabel, pageLabel, previous, next) {
    grid.innerHTML = '<p class="product-loading-state">Loading available systems…</p>';
    const params = new URLSearchParams({ page: String(state.page), limit: '12', sort: state.sort });
    if (state.search.trim()) params.set('search', state.search.trim());
    if (state.category) params.set('category', state.category);
    if (state.minPrice !== '') params.set('minPrice', state.minPrice);
    if (state.maxPrice !== '') params.set('maxPrice', state.maxPrice);
    try {
      const [data, saved] = await Promise.all([request(`/products?${params}`), wishlistIds()]);
      state.page = Number(data.page || 1);
      state.totalPages = Number(data.totalPages || 1);
      grid.innerHTML = data.products.length
        ? data.products.map((product) => productCard(product, saved.has(idOf(product)))).join('')
        : '<p class="catalog-empty-state">No available products match these filters. Try a different search or price range.</p>';
      countLabel.textContent = `${data.total} ${data.total === 1 ? 'product' : 'products'} available`;
      pageLabel.textContent = `Page ${state.page} of ${state.totalPages}`;
      previous.disabled = state.page <= 1;
      next.disabled = state.page >= state.totalPages;
    } catch (error) {
      grid.innerHTML = `<p class="catalog-empty-state">${escape(error.message)}</p>`;
      countLabel.textContent = 'Products could not be loaded';
      previous.disabled = true;
      next.disabled = true;
    }
  }

  async function initProductListing() {
    const grid = $('#product-grid');
    if (!grid) return;
    const search = $('#product-search');
    const category = $('#product-category');
    const minPrice = $('#min-price');
    const maxPrice = $('#max-price');
    const sort = $('#product-sort');
    const countLabel = $('#product-result-count');
    const pageLabel = $('#product-page-label');
    const previous = $('#product-prev');
    const next = $('#product-next');
    const query = new URLSearchParams(window.location.search);
    const state = {
      page: 1,
      totalPages: 1,
      search: query.get('search') || '',
      category: query.get('category') || '',
      minPrice: query.get('minPrice') || '',
      maxPrice: query.get('maxPrice') || '',
      sort: ['newest', 'price-asc', 'price-desc', 'name-asc', 'name-desc'].includes(query.get('sort')) ? query.get('sort') : 'newest',
    };
    search.value = state.search;
    minPrice.value = state.minPrice;
    maxPrice.value = state.maxPrice;
    sort.value = state.sort;
    await loadCategories(category, state.category);
    state.category = category.value;

    let timer;
    const reload = () => { state.page = 1; loadCatalogProducts(state, grid, countLabel, pageLabel, previous, next); };
    search.addEventListener('input', () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { state.search = search.value; reload(); }, 280);
    });
    category.addEventListener('change', () => { state.category = category.value; reload(); });
    sort.addEventListener('change', () => { state.sort = sort.value; reload(); });
    minPrice.addEventListener('change', () => { state.minPrice = minPrice.value.trim(); reload(); });
    maxPrice.addEventListener('change', () => { state.maxPrice = maxPrice.value.trim(); reload(); });
    $('#clear-product-search')?.addEventListener('click', () => { search.value = ''; state.search = ''; reload(); search.focus(); });
    $('#clear-product-filters')?.addEventListener('click', () => {
      search.value = '';
      category.value = '';
      minPrice.value = '';
      maxPrice.value = '';
      sort.value = 'newest';
      Object.assign(state, { search: '', category: '', minPrice: '', maxPrice: '', sort: 'newest' });
      reload();
    });
    previous.addEventListener('click', () => { if (state.page > 1) { state.page -= 1; loadCatalogProducts(state, grid, countLabel, pageLabel, previous, next); } });
    next.addEventListener('click', () => { if (state.page < state.totalPages) { state.page += 1; loadCatalogProducts(state, grid, countLabel, pageLabel, previous, next); } });
    await loadCatalogProducts(state, grid, countLabel, pageLabel, previous, next);
  }

  function renderProductDetails(product) {
    const root = $('#product-detail');
    const images = product.images || [];
    const categoryUrl = product.category?.id ? `products.html?category=${encodeURIComponent(product.category.id)}` : 'products.html';
    const outOfStock = !product.available;
    root.innerHTML = `<nav class="product-breadcrumbs" aria-label="Breadcrumb"><a href="../../index.html">Home</a><span>›</span><a href="products.html">Shop</a><span>›</span><a href="${escape(categoryUrl)}">${escape(product.category?.name || 'Products')}</a><span>›</span><strong>${escape(product.name)}</strong></nav>
      <section class="product-detail-layout"><div class="product-gallery"><div class="product-gallery-main">${images[0] ? `<img id="product-main-image" src="${escape(imagePath(images[0]))}" alt="${escape(product.name)}" tabindex="0" title="Select to zoom">` : '<div class="catalog-image-placeholder">No product image</div>'}<span class="product-zoom-hint">Select image to zoom</span></div>
        ${images.length > 1 ? `<div class="product-gallery-thumbs" aria-label="Product images">${images.map((image, index) => `<button type="button" data-gallery-image="${index}" class="${index === 0 ? 'is-active' : ''}" aria-label="View image ${index + 1}"><img src="${escape(imagePath(image))}" alt=""></button>`).join('')}</div>` : ''}</div>
        <div class="product-detail-copy"><span class="reference-kicker">${escape(product.category?.name || 'SECURELENS SYSTEM')}</span><h1>${escape(product.name)}</h1>${product.sku ? `<p class="detail-sku">SKU ${escape(product.sku)}</p>` : ''}
          <div class="detail-price">${money(product.price)}${product.compareAtPrice > product.price ? `<del>${money(product.compareAtPrice)}</del><span class="catalog-discount-badge">${product.discountPercent}% off</span>` : ''}</div>
          <p class="detail-description">${escape(product.description)}</p><div class="detail-stock ${outOfStock ? 'is-out' : ''}"><span></span>${outOfStock ? 'Currently unavailable' : `${product.stock} available in stock`}</div>
          ${product.highlights?.length ? `<div class="detail-highlights"><h2>Product highlights</h2><ul>${product.highlights.map((item) => `<li>${escape(item)}</li>`).join('')}</ul></div>` : ''}
          <div class="product-detail-actions">${outOfStock ? '<button class="button primary" type="button" disabled>Currently unavailable</button>' : `<label class="detail-quantity">Quantity<select id="detail-quantity">${Array.from({ length: Math.min(10, product.stock) }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('')}</select></label><button class="button primary" type="button" data-add-to-cart data-product-id="${escape(idOf(product))}">Add to cart</button>`}<button class="button secondary" type="button" data-wishlist-toggle data-product-id="${escape(idOf(product))}" data-selected="false" aria-label="Add to wishlist" aria-pressed="false">♡ <span>Save for later</span></button></div>
          ${outOfStock ? '<a class="cart-continue-link" href="products.html">Browse available products →</a>' : ''}</div></section>`;
    root.addEventListener('click', (event) => {
      const thumb = event.target.closest('[data-gallery-image]');
      if (thumb) {
        const image = images[Number(thumb.dataset.galleryImage)];
        const main = $('#product-main-image', root);
        if (main && image) main.src = imagePath(image);
        root.querySelectorAll('[data-gallery-image]').forEach((button) => button.classList.toggle('is-active', button === thumb));
        return;
      }
      const mainImage = event.target.closest('#product-main-image');
      if (mainImage) mainImage.classList.toggle('is-zoomed');
    });
  }

  async function initProductDetails() {
    const root = $('#product-detail');
    if (!root) return;
    const id = new URLSearchParams(window.location.search).get('id');
    if (!id || !/^[a-f\d]{24}$/i.test(id)) {
      root.innerHTML = '<div class="catalog-empty-state"><h1>Product not found</h1><p>Choose an available item from the catalog.</p><a class="button primary" href="products.html">Browse products</a></div>';
      return;
    }
    try {
      const [data, saved] = await Promise.all([request(`/products/${encodeURIComponent(id)}`), wishlistIds()]);
      renderProductDetails(data.product);
      document.title = `${data.product.name} | SecureLens`;
      const related = $('#related-product-grid');
      if (related) related.innerHTML = data.related?.length
        ? data.related.map((product) => productCard(product, saved.has(idOf(product)))).join('')
        : '<p class="catalog-empty-state">More systems are coming soon.</p>';
      const wishButton = $('#product-detail [data-wishlist-toggle]');
      if (wishButton && saved.has(idOf(data.product))) {
        wishButton.dataset.selected = 'true';
        wishButton.setAttribute('aria-pressed', 'true');
        wishButton.setAttribute('aria-label', 'Remove from wishlist');
        wishButton.classList.add('is-saved');
        wishButton.innerHTML = '♥ <span>Saved to wishlist</span>';
      }
    } catch (error) {
      root.innerHTML = `<div class="catalog-empty-state"><h1>Product unavailable</h1><p>${escape(error.message)} We will return you to the catalog.</p><a class="button primary" href="products.html">Browse products now</a></div>`;
      if (error.status === 404) window.setTimeout(() => { window.location.href = 'products.html'; }, 2200);
    }
  }

  async function customerSession() {
    try {
      const data = await request('/auth/me');
      if (data.user?.role === 'admin') {
        window.location.href = '../admin/customers.html';
        return false;
      }
      return true;
    } catch (_) {
      notify('Sign in to access your cart and wishlist.', true);
      window.setTimeout(() => { window.location.href = 'login.html'; }, 600);
      return false;
    }
  }

  function cartItemMarkup(item) {
    const product = item.product;
    const id = item.productId;
    const title = product?.name || 'Unavailable product';
    const image = imagePath(product?.images?.[0]);
    const minusQuantity = product?.stock && item.quantity > product.stock ? product.stock : item.quantity - 1;
    return `<article class="cart-item ${item.issue ? 'has-issue' : ''}"><div class="cart-item-image">${image ? `<img src="${escape(image)}" alt="${escape(title)}">` : '<span>◉</span>'}</div>
      <div class="cart-item-main"><div class="cart-item-title-row"><div><h2>${escape(title)}</h2>${product?.sku ? `<small>SKU ${escape(product.sku)}</small>` : ''}</div><button class="plain-remove" type="button" data-cart-action="remove" data-product-id="${escape(id)}">Remove</button></div>
        ${item.issue ? `<p class="cart-item-issue">${escape(item.issue)}${item.priceChanged ? ` · Current price ${money(item.unitPrice)}` : ''}</p>` : ''}
        ${item.priceChanged && product ? `<button class="cart-price-accept" type="button" data-cart-action="accept-price" data-product-id="${escape(id)}">Accept current price</button>` : ''}
        <div class="cart-item-bottom"><div class="cart-quantity-controls"><button type="button" data-cart-action="minus" data-product-id="${escape(id)}" aria-label="Decrease quantity" ${!product || product.stock < 1 || item.quantity <= 1 ? 'disabled' : ''}>−</button><span>${item.quantity}</span><button type="button" data-cart-action="plus" data-product-id="${escape(id)}" aria-label="Increase quantity" ${!item.available || item.quantity >= 10 || item.quantity >= product?.stock ? 'disabled' : ''}>+</button></div><div class="cart-item-price"><small>${money(item.unitPrice)} each</small><strong>${money(item.lineTotal)}</strong></div></div>
      </div></article>`;
  }

  function renderCart(cart) {
    const list = $('#cart-items');
    if (!list) return;
    list.innerHTML = cart.items.length
      ? cart.items.map(cartItemMarkup).join('')
      : '<div class="cart-empty-state"><span>⌑</span><h2>Your cart is empty</h2><p>Explore the catalog and add a camera system to get started.</p><a class="button primary" href="products.html">Browse products</a></div>';
    $('#cart-item-count').textContent = String(cart.itemCount || 0);
    $('#cart-subtotal').textContent = money(cart.subtotal);
    $('#checkout-button').disabled = !cart.checkoutAllowed;
  }

  async function initCartPage() {
    const list = $('#cart-items');
    if (!list || !(await customerSession())) return;
    const message = $('#checkout-message');
    let cart;
    const load = async () => {
      try {
        const data = await request('/cart');
        cart = data.cart;
        renderCart(cart);
        await loadCartCount();
      } catch (error) {
        list.innerHTML = `<p class="catalog-empty-state">${escape(error.message)}</p>`;
      }
    };
    list.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-cart-action]');
      if (!button || !cart) return;
      const item = cart.items.find((entry) => entry.productId === button.dataset.productId);
      if (!item) return;
      const action = button.dataset.cartAction;
      try {
        if (action === 'remove') {
          await request(`/cart/items/${encodeURIComponent(item.productId)}`, { method: 'DELETE' });
          message.textContent = '';
        } else {
          let quantity = item.quantity;
          if (action === 'minus') quantity = item.quantity > item.product?.stock ? item.product.stock : item.quantity - 1;
          if (action === 'plus') quantity += 1;
          await request(`/cart/items/${encodeURIComponent(item.productId)}`, {
            method: 'PATCH', body: JSON.stringify({ quantity }),
          });
          message.textContent = action === 'accept-price' ? 'Current price accepted.' : '';
        }
        await load();
      } catch (error) {
        message.textContent = error.message;
        message.classList.add('is-error');
      }
    });
    $('#checkout-button').addEventListener('click', async () => {
      message.textContent = 'Checking current stock and prices…';
      message.classList.remove('is-error');
      try {
        const result = await request('/cart/checkout/validate', { method: 'POST', body: JSON.stringify({}) });
        cart = result.cart;
        renderCart(cart);
        message.textContent = result.valid ? 'Stock and prices are current. Your cart is ready to continue.' : result.message;
        message.classList.toggle('is-error', !result.valid);
      } catch (error) {
        message.textContent = error.message;
        message.classList.add('is-error');
      }
    });
    await load();
  }

  function wishlistCard(product) {
    const image = imagePath(product.images?.[0]);
    const available = product.available;
    const link = available ? `product.html?id=${encodeURIComponent(idOf(product))}` : '#';
    return `<article class="reference-product-card catalog-product-card wishlist-card ${available ? '' : 'is-unavailable'}"><div class="catalog-card-image-wrap"><a class="reference-product-image catalog-card-image" href="${escape(link)}">${image ? `<img src="${escape(image)}" alt="${escape(product.name)}">` : '<span class="catalog-image-placeholder">SecureLens</span>'}</a></div><div class="catalog-product-copy">${product.category?.name ? `<span class="catalog-card-category">${escape(product.category.name)}</span>` : ''}<h3><a href="${escape(link)}">${escape(product.name)}</a></h3><div class="catalog-price-row"><strong>${money(product.price)}</strong>${product.compareAtPrice > product.price ? `<del>${money(product.compareAtPrice)}</del>` : ''}</div>${available ? `<button class="catalog-add-button" type="button" data-wishlist-add-cart data-product-id="${escape(idOf(product))}">Add to cart</button>` : '<span class="catalog-stock-unavailable">Currently unavailable</span>'}<button class="plain-remove wishlist-remove" type="button" data-wishlist-remove data-product-id="${escape(idOf(product))}">Remove from wishlist</button></div></article>`;
  }

  async function initWishlistPage() {
    const grid = $('#wishlist-grid');
    if (!grid || !(await customerSession())) return;
    try {
      const data = await request('/wishlist');
      grid.innerHTML = data.items?.length
        ? data.items.map(wishlistCard).join('')
        : '<p class="catalog-empty-state">Your wishlist is empty. Save a camera from the catalog to see it here.</p>';
      grid.onclick = async (event) => {
        const remove = event.target.closest('[data-wishlist-remove]');
        const add = event.target.closest('[data-wishlist-add-cart]');
        try {
          if (remove) {
            await request(`/wishlist/items/${encodeURIComponent(remove.dataset.productId)}`, { method: 'DELETE' });
            await initWishlistPage();
          } else if (add) {
            const added = await addToCart(add.dataset.productId);
            if (added) await initWishlistPage();
          }
        } catch (error) { notify(error.message, true); }
      };
    } catch (error) {
      grid.innerHTML = `<p class="catalog-empty-state">${escape(error.message)}</p>`;
    }
  }

  async function requireAdmin() {
    try {
      const data = await request('/auth/admin/me');
      if (data.user?.role !== 'admin') throw new Error('Admin access required');
      return true;
    } catch (_) {
      window.location.href = 'login.html';
      return false;
    }
  }

  function bindAdminLogout() {
    $('#admin-logout')?.addEventListener('click', async (event) => {
      event.preventDefault();
      try { await request('/auth/admin/logout', { method: 'POST' }); } catch (_) { /* Keep returning to sign-in. */ }
      window.location.href = 'login.html';
    });
  }

  async function initAdminCategories() {
    const body = $('#categories-body');
    if (!body || !(await requireAdmin())) return;
    bindAdminLogout();
    const form = $('#category-form');
    const name = $('#category-name');
    const description = $('#category-description');
    const id = $('#category-id');
    const message = $('#category-form-message');
    const search = $('#category-search');
    const status = $('#category-status');
    let page = 1;
    let totalPages = 1;
    let rows = [];
    let timer;

    const load = async () => {
      body.innerHTML = '<tr><td colspan="6">Loading categories…</td></tr>';
      const params = new URLSearchParams({ page: String(page), limit: '10', status: status.value });
      if (search.value.trim()) params.set('search', search.value.trim());
      try {
        const data = await request(`/admin/categories?${params}`);
        rows = data.categories || [];
        page = Number(data.page || 1);
        totalPages = Number(data.totalPages || 1);
        body.innerHTML = rows.length ? rows.map((category) => `<tr><td><strong>${escape(category.name)}</strong><small class="admin-cell-subtext">${escape(category.slug)}</small></td><td>${escape(category.description || '—')}</td><td>${category.productCount || 0}</td><td>${dateLabel(category.createdAt)}</td><td><span class="badge ${category.isDeleted ? 'red' : 'green'}">${category.isDeleted ? 'Deleted' : 'Active'}</span></td><td><div class="table-actions">${category.isDeleted ? `<button class="button secondary button-small" type="button" data-category-restore="${escape(idOf(category))}">Restore</button>` : `<button class="button secondary button-small" type="button" data-category-edit="${escape(idOf(category))}">Edit</button><button class="button secondary button-small danger-outline" type="button" data-category-delete="${escape(idOf(category))}">Delete</button>`}</div></td></tr>`).join('') : '<tr><td colspan="6" class="empty-state">No categories match this search.</td></tr>';
        $('#category-page-label').textContent = `Page ${page} of ${totalPages} · ${data.total} categories`;
        $('#category-prev').disabled = page <= 1;
        $('#category-next').disabled = page >= totalPages;
      } catch (error) {
        body.innerHTML = `<tr><td colspan="6" class="empty-state">${escape(error.message)}</td></tr>`;
      }
    };

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const save = $('button[type="submit"]', form);
      save.disabled = true;
      message.textContent = 'Saving category…';
      message.classList.remove('is-error');
      try {
        const payload = JSON.stringify({ name: name.value.trim(), description: description.value.trim() });
        const result = await request(`/admin/categories${id.value ? `/${encodeURIComponent(id.value)}` : ''}`, {
          method: id.value ? 'PUT' : 'POST', body: payload,
        });
        message.textContent = result.message;
        form.reset();
        id.value = '';
        $('#category-form-title').textContent = 'Add a category';
        $('#cancel-category-edit').hidden = true;
        page = 1;
        await load();
      } catch (error) {
        message.textContent = error.message;
        message.classList.add('is-error');
      } finally { save.disabled = false; }
    });
    $('#cancel-category-edit').addEventListener('click', () => {
      form.reset(); id.value = ''; message.textContent = '';
      $('#category-form-title').textContent = 'Add a category';
      $('#cancel-category-edit').hidden = true;
    });
    search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { page = 1; load(); }, 280); });
    status.addEventListener('change', () => { page = 1; load(); });
    $('#clear-category-search').addEventListener('click', () => { search.value = ''; status.value = 'all'; page = 1; load(); search.focus(); });
    $('#category-prev').addEventListener('click', () => { if (page > 1) { page -= 1; load(); } });
    $('#category-next').addEventListener('click', () => { if (page < totalPages) { page += 1; load(); } });
    body.addEventListener('click', async (event) => {
      const edit = event.target.closest('[data-category-edit]');
      const remove = event.target.closest('[data-category-delete]');
      const restore = event.target.closest('[data-category-restore]');
      if (edit) {
        const category = rows.find((item) => idOf(item) === edit.dataset.categoryEdit);
        if (!category) return;
        id.value = idOf(category); name.value = category.name; description.value = category.description || '';
        $('#category-form-title').textContent = 'Edit category';
        $('#cancel-category-edit').hidden = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (remove || restore) {
        const categoryId = remove ? remove.dataset.categoryDelete : restore.dataset.categoryRestore;
        if (remove && !window.confirm('Soft-delete this category? Its products will no longer appear in the shop.')) return;
        try {
          await request(`/admin/categories/${encodeURIComponent(categoryId)}${restore ? '/restore' : ''}`, { method: restore ? 'PATCH' : 'DELETE' });
          notify(restore ? 'Category restored.' : 'Category deleted.');
          await load();
        } catch (error) { notify(error.message, true); }
      }
    });
    await load();
  }

  async function cropResizeImage(file) {
    const bitmap = await createImageBitmap(file);
    const targetRatio = 4 / 3;
    let cropWidth = bitmap.width;
    let cropHeight = bitmap.height;
    if (cropWidth / cropHeight > targetRatio) cropWidth = cropHeight * targetRatio;
    else cropHeight = cropWidth / targetRatio;
    const sourceX = (bitmap.width - cropWidth) / 2;
    const sourceY = (bitmap.height - cropHeight) / 2;
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 900;
    const context = canvas.getContext('2d');
    context.drawImage(bitmap, sourceX, sourceY, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.86));
    if (!blob) throw new Error(`Could not prepare ${file.name}. Choose another image.`);
    const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[^a-z0-9_-]+/gi, '-').slice(0, 60) || 'product-image';
    return new File([blob], `${baseName}.webp`, { type: 'image/webp' });
  }

  async function initAdminProducts() {
    const body = $('#products-body');
    if (!body || !(await requireAdmin())) return;
    bindAdminLogout();
    const form = $('#admin-product-form');
    const formMessage = $('#product-form-message');
    const imageInput = $('#product-images');
    const previews = $('#product-image-previews');
    const existingImages = [];
    const preparedImages = [];
    let rows = [];
    let page = 1;
    let totalPages = 1;
    let timer;

    const activeCategories = await loadCategories($('#product-category-admin'));
    await loadCategories($('#admin-product-category'));
    const productCategory = $('#product-category-admin');
    const categoryFilter = $('#admin-product-category');
    productCategory.dataset.allLabel = 'Choose a category';
    productCategory.querySelector('option').textContent = 'Choose a category';

    const renderPreviews = () => {
      previews.innerHTML = [
        ...existingImages.map((url, index) => `<div class="product-image-preview"><img src="${escape(imagePath(url))}" alt="Saved product image ${index + 1}"><button type="button" data-remove-saved-image="${index}" aria-label="Remove saved image ${index + 1}">×</button><small>Saved image</small></div>`),
        ...preparedImages.map((item, index) => `<div class="product-image-preview"><img src="${escape(item.previewUrl)}" alt="New image preview ${index + 1}"><button type="button" data-remove-new-image="${index}" aria-label="Remove selected image ${index + 1}">×</button><small>Prepared for upload</small></div>`),
      ].join('');
    };
    const resetForm = () => {
      preparedImages.splice(0).forEach((item) => URL.revokeObjectURL(item.previewUrl));
      existingImages.splice(0);
      form.reset();
      $('#product-id').value = '';
      $('#product-form-title').textContent = 'Add a product';
      $('#cancel-product-edit').hidden = true;
      formMessage.textContent = '';
      previews.innerHTML = '';
    };

    const load = async () => {
      body.innerHTML = '<tr><td colspan="7">Loading products…</td></tr>';
      const params = new URLSearchParams({ page: String(page), limit: '10', status: $('#admin-product-status').value });
      if ($('#admin-product-search').value.trim()) params.set('search', $('#admin-product-search').value.trim());
      if (categoryFilter.value) params.set('category', categoryFilter.value);
      try {
        const data = await request(`/admin/products?${params}`);
        rows = data.products || [];
        page = Number(data.page || 1);
        totalPages = Number(data.totalPages || 1);
        body.innerHTML = rows.length ? rows.map((product) => {
          const image = product.images?.[0];
          const statusLabel = product.isDeleted ? 'Deleted' : product.status === 'published' ? (product.stock > 0 ? 'Published' : 'Published · out of stock') : 'Draft';
          const statusClass = product.isDeleted || product.status === 'draft' || !product.stock ? 'red' : 'green';
          return `<tr><td><div class="admin-product-cell">${image ? `<img src="${escape(imagePath(image))}" alt="">` : '<span class="admin-product-image-empty">◉</span>'}<div><strong>${escape(product.name)}</strong><small class="admin-cell-subtext">${escape(product.sku || product.slug)}</small></div></div></td><td>${escape(product.category?.name || 'Deleted category')}</td><td>${money(product.price)}</td><td>${product.stock}</td><td><span class="badge ${statusClass}">${escape(statusLabel)}</span></td><td>${dateLabel(product.createdAt)}</td><td><div class="table-actions">${product.isDeleted ? `<button class="button secondary button-small" type="button" data-restore-product="${escape(idOf(product))}">Restore</button>` : `<button class="button secondary button-small" type="button" data-edit-product="${escape(idOf(product))}">Edit</button><button class="button secondary button-small danger-outline" type="button" data-delete-product="${escape(idOf(product))}">Delete</button>`}</div></td></tr>`;
        }).join('') : '<tr><td colspan="7" class="empty-state">No products match these filters.</td></tr>';
        $('#admin-product-page-label').textContent = `Page ${page} of ${totalPages} · ${data.total} products`;
        $('#admin-product-prev').disabled = page <= 1;
        $('#admin-product-next').disabled = page >= totalPages;
      } catch (error) {
        body.innerHTML = `<tr><td colspan="7" class="empty-state">${escape(error.message)}</td></tr>`;
      }
    };

    imageInput.addEventListener('change', async () => {
      const files = Array.from(imageInput.files || []);
      imageInput.value = '';
      if (existingImages.length + preparedImages.length + files.length > 8) {
        formMessage.textContent = 'A product can have up to 8 images. Remove one before adding another.';
        formMessage.classList.add('is-error');
        return;
      }
      formMessage.textContent = 'Cropping and resizing selected images…';
      formMessage.classList.remove('is-error');
      try {
        for (const file of files) {
          if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 5 * 1024 * 1024) {
            throw new Error(`${file.name} must be JPG, PNG, or WEBP and no larger than 5 MB.`);
          }
          const prepared = await cropResizeImage(file);
          preparedImages.push({ file: prepared, previewUrl: URL.createObjectURL(prepared) });
        }
        formMessage.textContent = `${preparedImages.length + existingImages.length} image(s) ready.`;
        renderPreviews();
      } catch (error) {
        formMessage.textContent = error.message;
        formMessage.classList.add('is-error');
      }
    });
    previews.addEventListener('click', (event) => {
      const saved = event.target.closest('[data-remove-saved-image]');
      const fresh = event.target.closest('[data-remove-new-image]');
      if (saved) existingImages.splice(Number(saved.dataset.removeSavedImage), 1);
      if (fresh) {
        const [removed] = preparedImages.splice(Number(fresh.dataset.removeNewImage), 1);
        if (removed) URL.revokeObjectURL(removed.previewUrl);
      }
      renderPreviews();
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (existingImages.length + preparedImages.length < 1) {
        formMessage.textContent = 'Add at least one product image.';
        formMessage.classList.add('is-error');
        return;
      }
      if (!productCategory.value || !activeCategories.some((item) => idOf(item) === productCategory.value)) {
        formMessage.textContent = 'Choose an active category first.';
        formMessage.classList.add('is-error');
        return;
      }
      const save = $('#save-product-button');
      save.disabled = true;
      formMessage.textContent = 'Saving product…';
      formMessage.classList.remove('is-error');
      try {
        let uploadedImages = [];
        if (preparedImages.length) {
          const files = new FormData();
          preparedImages.forEach((item) => files.append('images', item.file));
          const uploaded = await request('/admin/products/images', { method: 'POST', body: files });
          uploadedImages = uploaded.images || [];
        }
        const payload = {
          name: $('#product-name').value.trim(),
          sku: $('#product-sku').value.trim(),
          description: $('#product-description').value.trim(),
          price: Number($('#product-price').value),
          compareAtPrice: $('#product-compare-price').value ? Number($('#product-compare-price').value) : null,
          category: productCategory.value,
          stock: Number($('#product-stock').value),
          status: $('#product-publication').value,
          highlights: $('#product-highlights').value.split('\n').map((item) => item.trim()).filter(Boolean).slice(0, 8),
          images: [...existingImages, ...uploadedImages],
        };
        const productId = $('#product-id').value;
        const result = await request(`/admin/products${productId ? `/${encodeURIComponent(productId)}` : ''}`, {
          method: productId ? 'PUT' : 'POST', body: JSON.stringify(payload),
        });
        notify(result.message || 'Product saved.');
        resetForm();
        page = 1;
        await load();
      } catch (error) {
        formMessage.textContent = error.message;
        formMessage.classList.add('is-error');
      } finally { save.disabled = false; }
    });

    $('#cancel-product-edit').addEventListener('click', resetForm);
    const search = $('#admin-product-search');
    search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { page = 1; load(); }, 280); });
    categoryFilter.addEventListener('change', () => { page = 1; load(); });
    $('#admin-product-status').addEventListener('change', () => { page = 1; load(); });
    $('#clear-admin-product-search').addEventListener('click', () => {
      search.value = ''; categoryFilter.value = ''; $('#admin-product-status').value = 'all'; page = 1; load(); search.focus();
    });
    $('#admin-product-prev').addEventListener('click', () => { if (page > 1) { page -= 1; load(); } });
    $('#admin-product-next').addEventListener('click', () => { if (page < totalPages) { page += 1; load(); } });
    body.addEventListener('click', async (event) => {
      const edit = event.target.closest('[data-edit-product]');
      const remove = event.target.closest('[data-delete-product]');
      const restore = event.target.closest('[data-restore-product]');
      if (edit) {
        const product = rows.find((item) => idOf(item) === edit.dataset.editProduct);
        if (!product) return;
        resetForm();
        $('#product-id').value = idOf(product);
        $('#product-name').value = product.name || '';
        $('#product-sku').value = product.sku || '';
        $('#product-description').value = product.description || '';
        $('#product-price').value = product.price;
        $('#product-compare-price').value = product.compareAtPrice || '';
        $('#product-stock').value = product.stock;
        $('#product-publication').value = product.status;
        $('#product-highlights').value = (product.highlights || []).join('\n');
        productCategory.value = idOf(product.category);
        existingImages.push(...(product.images || []));
        renderPreviews();
        $('#product-form-title').textContent = 'Edit product';
        $('#cancel-product-edit').hidden = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (remove || restore) {
        const productId = remove ? remove.dataset.deleteProduct : restore.dataset.restoreProduct;
        if (remove && !window.confirm('Soft-delete this product? Customers will no longer see or add it to their cart.')) return;
        try {
          await request(`/admin/products/${encodeURIComponent(productId)}${restore ? '/restore' : ''}`, { method: restore ? 'PATCH' : 'DELETE' });
          notify(restore ? 'Product restored.' : 'Product deleted.');
          await load();
        } catch (error) { notify(error.message, true); }
      }
    });
    await load();
  }

  document.addEventListener('DOMContentLoaded', () => {
    loadCartCount();
    loadHomeProducts();
    initProductListing();
    initProductDetails();
    initCartPage();
    initWishlistPage();
    initAdminCategories();
    initAdminProducts();
  });
})();
