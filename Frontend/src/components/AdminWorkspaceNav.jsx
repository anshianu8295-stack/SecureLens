import { Link, useLocation } from 'react-router-dom';

const links = [
  ['/pages/admin/customers.html', '▦ Customers'],
  ['/pages/admin/wallet.html', '▣ Wallet credits'],
  ['/pages/admin/categories.html', '▤ Categories'],
  ['/pages/admin/products.html', '▣ Products'],
  ['/pages/admin/coupons.html', '％ Coupons'],
  ['/pages/admin/orders.html', '▤ Orders'],
  ['/pages/admin/inventory.html', '▥ Inventory'],
];

export default function AdminWorkspaceNav() {
  const { pathname } = useLocation();
  return (
    <nav className="admin-catalog-nav">
      {links.map(([to, label]) => (
        <Link key={to} className={pathname === to ? 'active' : ''} to={to}>
          {label}
        </Link>
      ))}
      <Link to="/">⌂ View storefront</Link>
    </nav>
  );
}
