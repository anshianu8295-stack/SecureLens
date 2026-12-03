import Cart from '../models/Cart.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import Wishlist from '../models/Wishlist.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const MAX_QUANTITY = 10;
const cents = (value) => Math.round(Number(value || 0) * 100);

const cartView = async (cart) => {
  const products = (cart?.items || []).map((item) => item.product).filter(Boolean);
  const categoryIds = [...new Set(products.map((product) => String(product.category)))];
  const activeCategories = categoryIds.length
    ? await Category.find({ _id: { $in: categoryIds }, isDeleted: false })
        .select('_id')
        .lean()
    : [];
  const activeCategoryIds = new Set(activeCategories.map((category) => String(category._id)));

  const items = (cart?.items || []).map((item) => {
    const product = item.product;
    const productExists = product && typeof product === 'object' && product._id;
    const availableStock = productExists
      ? Math.max(0, Number(product.stock || 0) - Number(product.reservedStock || 0))
      : 0;
    const available = Boolean(
      productExists &&
        product.status === 'published' &&
        !product.isDeleted &&
        activeCategoryIds.has(String(product.category)) &&
        availableStock > 0,
    );
    const priceChanged = Boolean(productExists && cents(item.priceAtAdd) !== cents(product.price));
    let issue = '';
    if (
      !productExists ||
      product.isDeleted ||
      product.status !== 'published' ||
      !activeCategoryIds.has(String(product.category))
    )
      issue = 'This product is no longer available';
    else if (availableStock < 1) issue = 'Out of stock';
    else if (item.quantity > availableStock) issue = `Only ${availableStock} left in stock`;
    else if (priceChanged) issue = 'The price changed; review and accept the current price';

    const unitPrice = productExists ? product.price : 0;
    return {
      productId: String(productExists ? product._id : item.product),
      product: productExists
        ? {
            id: product._id,
            name: product.name,
            sku: product.sku,
            price: product.price,
            compareAtPrice: product.compareAtPrice,
            stock: availableStock,
            images: product.images || [],
            status: product.status,
            isDeleted: product.isDeleted,
          }
        : null,
      quantity: item.quantity,
      priceAtAdd: item.priceAtAdd,
      unitPrice,
      lineTotal: cents(unitPrice * item.quantity) / 100,
      available,
      priceChanged,
      issue,
    };
  });
  const issues = items
    .filter((item) => item.issue)
    .map((item) => ({ productId: item.productId, message: item.issue }));
  const subtotal = cents(items.reduce((sum, item) => sum + item.lineTotal, 0)) / 100;
  return {
    id: cart?._id || null,
    items,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal,
    checkoutAllowed: items.length > 0 && issues.length === 0,
    issues,
  };
};

const loadCart = async (userId) =>
  Cart.findOne({ user: userId })
    .populate({
      path: 'items.product',
      select: 'name sku price compareAtPrice stock reservedStock images status isDeleted category',
    })
    .exec();

const findAvailableProduct = async (productId) => {
  const product = await Product.findOne({ _id: productId, isDeleted: false, status: 'published' });
  if (!product) throw new ApiError(404, 'This product is no longer available');
  const availableStock = Number(product.stock || 0) - Number(product.reservedStock || 0);
  if (availableStock < 1) throw new ApiError(409, 'This product is out of stock');
  const category = await Category.findOne({ _id: product.category, isDeleted: false }).select(
    '_id',
  );
  if (!category) throw new ApiError(404, 'This product is no longer available');
  return product;
};

const findOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) cart = await Cart.create({ user: userId, items: [] });
  return cart;
};

export const getCart = asyncHandler(async (req, res) => {
  const cart = await loadCart(req.user._id);
  res.json({ success: true, cart: await cartView(cart) });
});

export const addCartItem = asyncHandler(async (req, res) => {
  const product = await findAvailableProduct(req.body.productId);
  const requested = req.body.quantity === undefined ? 1 : Number(req.body.quantity);
  if (!Number.isInteger(requested) || requested < 1 || requested > MAX_QUANTITY) {
    throw new ApiError(400, `Quantity must be from 1 to ${MAX_QUANTITY}`);
  }

  const cart = await findOrCreateCart(req.user._id);
  let item = cart.items.find((entry) => String(entry.product) === String(product._id));
  const nextQuantity = (item?.quantity || 0) + requested;
  if (nextQuantity > MAX_QUANTITY)
    throw new ApiError(400, `You can add up to ${MAX_QUANTITY} of this product`);
  const availableStock = Number(product.stock || 0) - Number(product.reservedStock || 0);
  if (nextQuantity > availableStock)
    throw new ApiError(409, `Only ${availableStock} available in stock`);

  if (!item) {
    cart.items.push({ product: product._id, quantity: requested, priceAtAdd: product.price });
  } else {
    item.quantity = nextQuantity;
    item.priceAtAdd = product.price;
  }
  await cart.save();
  await Wishlist.updateOne({ user: req.user._id }, { $pull: { products: product._id } });
  res.status(201).json({
    success: true,
    message: 'Added to cart',
    cart: await cartView(await loadCart(req.user._id)),
  });
});

export const setCartItemQuantity = asyncHandler(async (req, res) => {
  const quantity = Number(req.body.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
    throw new ApiError(400, `Quantity must be from 1 to ${MAX_QUANTITY}`);
  }
  const product = await findAvailableProduct(req.params.productId);
  const availableStock = Number(product.stock || 0) - Number(product.reservedStock || 0);
  if (quantity > availableStock)
    throw new ApiError(409, `Only ${availableStock} available in stock`);
  const cart = await Cart.findOne({ user: req.user._id });
  const item = cart?.items.find((entry) => String(entry.product) === String(product._id));
  if (!item) throw new ApiError(404, 'Cart item not found');
  item.quantity = quantity;
  if (req.body.acceptPrice === true) item.priceAtAdd = product.price;
  await cart.save();
  res.json({
    success: true,
    message: 'Cart updated',
    cart: await cartView(await loadCart(req.user._id)),
  });
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(404, 'Cart item not found');
  const originalCount = cart.items.length;
  cart.items = cart.items.filter((item) => String(item.product) !== String(req.params.productId));
  if (cart.items.length === originalCount) throw new ApiError(404, 'Cart item not found');
  await cart.save();
  res.json({
    success: true,
    message: 'Removed from cart',
    cart: await cartView(await loadCart(req.user._id)),
  });
});

export const validateCheckout = asyncHandler(async (req, res) => {
  const cart = await loadCart(req.user._id);
  const current = await cartView(cart);
  res.json({
    success: true,
    valid: current.checkoutAllowed,
    checkedAt: new Date().toISOString(),
    message: current.checkoutAllowed
      ? 'Stock and prices are up to date'
      : current.items.length
        ? 'Review the unavailable items, quantities, or changed prices before continuing'
        : 'Your cart is empty',
    cart: current,
  });
});

const wishlistView = async (wishlist) => {
  const ids = wishlist?.products || [];
  if (!ids.length) return [];
  const products = await Product.find({ _id: { $in: ids } })
    .populate('category', 'name slug isDeleted')
    .lean();
  const byId = new Map(products.map((product) => [String(product._id), product]));
  return ids
    .map((id) => byId.get(String(id)))
    .filter(Boolean)
    .map((product) => ({
      ...product,
      id: product._id,
      available:
        !product.isDeleted &&
        product.status === 'published' &&
        product.stock - Number(product.reservedStock || 0) > 0 &&
        !product.category?.isDeleted,
      category:
        product.category && !product.category.isDeleted
          ? { id: product.category._id, name: product.category.name, slug: product.category.slug }
          : null,
    }));
};

export const getWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user._id });
  res.json({ success: true, items: await wishlistView(wishlist) });
});

export const addWishlistItem = asyncHandler(async (req, res) => {
  const product = await findAvailableProduct(req.body.productId);
  const wishlist = await Wishlist.findOneAndUpdate(
    { user: req.user._id },
    { $addToSet: { products: product._id } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  res
    .status(201)
    .json({ success: true, message: 'Added to wishlist', items: await wishlistView(wishlist) });
});

export const removeWishlistItem = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOneAndUpdate(
    { user: req.user._id },
    { $pull: { products: req.params.productId } },
    { new: true },
  );
  if (!wishlist) throw new ApiError(404, 'Wishlist item not found');
  res.json({
    success: true,
    message: 'Removed from wishlist',
    items: await wishlistView(wishlist),
  });
});
