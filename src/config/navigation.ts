import type { ElementType } from 'react';
import {
  House, ShoppingBag, Package, Store, Bike, Users, Megaphone, IndianRupee, Settings,
} from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
  /** Permission needed to see it. None = everyone. */
  permission?: string;
}

export interface NavGroup {
  label: string;
  /** Outlined lucide icon. */
  icon: ElementType;
  items: NavItem[];
}

/** The side menu. Breadcrumbs are built from this too, so a page is named in one place. */
export const NAV: NavGroup[] = [
  { label: 'Home', icon: House, items: [{ label: 'Home', href: '/' }] },
  {
    label: 'Orders', icon: ShoppingBag,
    items: [
      { label: 'All Orders',    href: '/orders',       permission: 'orders.view' },
      { label: 'Live Board',    href: '/orders/board', permission: 'orders.view' },
      { label: 'Food Orders',   href: '/food/orders',  permission: 'orders.view' },
      { label: 'Print Orders',  href: '/print-orders', permission: 'orders.view' },
      { label: 'Live Tracking', href: '/tracking',     permission: 'orders.view' },
    ],
  },
  {
    label: 'Catalog', icon: Package,
    items: [
      { label: 'Products',   href: '/catalog/products',   permission: 'catalog.view' },
      { label: 'Categories', href: '/catalog/categories', permission: 'catalog.view' },
      { label: 'Fresh',      href: '/catalog/fresh',      permission: 'catalog.view' },
      { label: 'Inventory',  href: '/catalog/inventory',  permission: 'catalog.view' },
    ],
  },
  {
    label: 'Partners', icon: Store,
    items: [
      { label: 'Restaurants', href: '/food/restaurants',  permission: 'catalog.view' },
      { label: 'Sellers',     href: '/sellers',           permission: 'catalog.view' },
      { label: 'Approvals',   href: '/sellers/approvals', permission: 'catalog.view' },
      { label: 'Payouts',     href: '/partner-payouts',   permission: 'payments.view' },
    ],
  },
  {
    label: 'Delivery', icon: Bike,
    items: [
      { label: 'Riders',      href: '/riders',      permission: 'riders.view' },
      { label: 'Dark Stores', href: '/dark-stores', permission: 'dark_stores.view' },
      { label: 'Areas',       href: '/geo-masters', permission: 'dark_stores.view' },
    ],
  },
  {
    label: 'Customers', icon: Users,
    items: [
      { label: 'All Customers', href: '/customers', permission: 'customers.view' },
      { label: 'Support',       href: '/support',   permission: 'support.view' },
    ],
  },
  {
    label: 'Marketing', icon: Megaphone,
    items: [
      { label: 'Banners',         href: '/banners',       permission: 'banners.view' },
      { label: 'Festival Themes', href: '/themes',        permission: 'banners.view' },
      { label: 'Coupons',         href: '/coupons',       permission: 'coupons.view' },
      { label: 'Notifications',   href: '/notifications', permission: 'notifications.view' },
    ],
  },
  {
    label: 'Money', icon: IndianRupee,
    items: [
      { label: 'Payments',     href: '/payments', permission: 'payments.view' },
      { label: 'Wallet',       href: '/wallet',   permission: 'wallet.view' },
      { label: 'Sales Report', href: '/reports',  permission: 'reports.view' },
    ],
  },
  {
    label: 'Settings', icon: Settings,
    items: [
      { label: 'General',     href: '/settings',         permission: 'settings.view' },
      { label: 'FAQs',        href: '/faqs',             permission: 'banners.view' },
      { label: 'Info Pages',  href: '/info-pages',       permission: 'banners.view' },
      { label: 'Admin Users', href: '/admin-users',      permission: 'admin_users.view' },
      { label: 'OTP Logs',    href: '/reports/otp-logs', permission: 'reports.view' },
    ],
  },
];

/** The menu entry for a path. The longest match wins, so /sellers/approvals isn't read as /sellers. */
export function findNav(pathname: string): { group: NavGroup; item: NavItem } | null {
  let best: { group: NavGroup; item: NavItem } | null = null;
  for (const group of NAV) {
    for (const item of group.items) {
      const match = pathname === item.href || (item.href !== '/' && pathname.startsWith(`${item.href}/`));
      if (match && (!best || item.href.length > best.item.href.length)) best = { group, item };
    }
  }
  return best;
}
