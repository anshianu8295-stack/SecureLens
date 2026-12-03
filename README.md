# SecureLens CCTV Store

This project uses a React frontend, an Express/MongoDB backend, and Postman requests.

## Run the project

1. Install dependencies once: run `npm install` inside `Frontend`, then inside `Backend`.
2. Start MongoDB. Order and inventory writes use multi-document transactions, so the local MongoDB service must run as a replica set. Run `Backend/scripts/enableMongoReplicaSet.ps1` from PowerShell; it requests Administrator access, backs up the MongoDB config, enables the single-node `rs0` replica set, and adds `replicaSet=rs0` to `Backend/.env`.
3. Make sure `Backend/.env` has the project settings.
   For real registration and password-reset email delivery, configure Gmail SMTP using [Backend/EMAIL_SETUP.md](Backend/EMAIL_SETUP.md).
4. Run `npm run migrate:inventory` once to migrate any orders created before inventory reservations were added. It is safe to rerun; already-migrated orders are skipped.
5. From this project folder, run `npm run dev`.
6. Open `http://localhost:5000`.

The Express backend and Vite-powered React screens share port 5000 in development. React changes update in the browser; restart the server after changing backend files.

## Checkout and order payments

- Checkout, order history, order details, payment result, return request, cancellation, and invoice screens are React pages.
- Cash on Delivery works without payment-provider credentials.
- To enable Razorpay test checkout, copy the **test** Key ID and Key Secret from your Razorpay account into `Backend/.env` as `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`, then restart the server. Keep the secret in the backend `.env` only; do not put it in React files or commit it.
- The server creates Razorpay orders and verifies the payment signature before marking an order paid. Failed payments can be retried against the saved order.
- Razorpay confirmation fetches the payment from Razorpay and checks its provider order ID, amount, currency, and captured status before reducing reserved stock into sold stock. Refunds use a stable idempotency key; pending refunds remain visible in admin order history and can be retried.
- This project currently offers free shipping and adds no separate tax amount; the amount shown in the product catalogue is the checkout price. Change the server checkout calculation if the project later needs a shipping fee or tax rate.
- Admin coupon management is available at `/pages/admin/coupons.html`. It supports percentage and fixed discounts, minimum order values, optional percentage caps, active dates, search, status filters, pagination, soft deletion, and restore.
- Customers can apply or remove a coupon in checkout. The server recalculates the discount from current product prices and stores the coupon snapshot on the order; the discounted total is used for payment and invoices.

Customer order API routes require the customer login cookie:

- `POST /api/orders` creates an order from the saved cart and selected address.
- `GET /api/orders?page=1&limit=8&search=` lists and searches the signed-in customer's orders.
- `GET /api/orders/:id` shows that customer's order details.
- `POST /api/orders/:id/payment/retry` retries the existing unpaid online order.
- `PATCH /api/orders/:id/cancel` cancels an eligible unpaid order.
- `POST /api/orders/:id/return` submits a required-reason return request for a delivered order.
- `GET /api/orders/:id/invoice` downloads the PDF invoice.

Coupon API routes require the appropriate login cookie:

- `POST /api/coupons/validate` validates a coupon against the signed-in customer's current cart.
- `/api/admin/coupons` supports admin-only listing, creation, editing, activation, soft deletion, and restore.

## Admin order and inventory management

Sign in using the admin account, then open `/pages/admin/orders.html` or `/pages/admin/inventory.html`.

- `GET /api/admin/orders` supports search, order/payment filters, sorting, and backend pagination.
- `GET /api/admin/orders/:id` includes customer, item, delivery, order/payment history, and inventory adjustments.
- `POST /api/admin/orders/:id/payment/reconcile` asks Razorpay for the actual payment status and commits reserved stock only when the provider reports a captured payment.
- `PATCH /api/admin/orders/:id/status` accepts only the next delivery step: confirmed → shipped → out for delivery → delivered.
- `PATCH /api/admin/orders/:id/return/review` accepts or rejects a requested return. `POST /api/admin/orders/:id/return/complete` records the required refund and stock restoration; COD refunds require an explicit admin confirmation.
- `POST /api/admin/orders/:id/cancel` cancels eligible orders and refunds captured Razorpay orders. `POST /api/admin/orders/:id/refund/retry` safely retries a pending or failed provider refund.
- `GET /api/admin/inventory` lists stock with backend search, sort, pagination, and available/reserved quantities. `PATCH /api/admin/inventory/:productId/stock` requires a quantity, adjustment reason, and idempotency UUID. `GET /api/admin/inventory/:productId/history` shows every stock movement.
- COD stock is committed when the order is confirmed. Razorpay checkout reserves stock until the server verifies the captured payment. Cancellation and completed returns restore stock once, with inventory ledger entries written in the same transaction.

The script does not remove or recreate the MongoDB data directory. If Windows Administrator access is unavailable, ask the machine administrator to run the script, then restart `npm run dev`.

## Build the React frontend

Run `npm run build` from this folder. The compiled site is created in `Frontend/dist`. Set `NODE_ENV=production` when starting the backend to serve that build.

## Main folders

- `Backend`: Express API, MongoDB models, routes, and uploads.
- `Frontend/src`: React app, customer/admin pages, page behavior, and styles.
- `Frontend/public`: static images copied into the production build.
- `DesignReference`: design notes and a recoverable copy of the pre-React pages/assets.
- `postman`: API request collection.
