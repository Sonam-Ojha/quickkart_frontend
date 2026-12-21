export interface NavItem {
  label: string;
  href: string;
  icon: string;
  permission?: string;
  children?: NavItem[];
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard',    href: '/',                 icon: 'LayoutDashboard' },
  { label: 'Orders',       href: '/orders',           icon: 'ShoppingBag',     permission: 'orders.view' },
  { label: 'Print Orders', href: '/print-orders',     icon: 'Printer',         permission: 'orders.view' },
  { label: 'Live Tracking',href: '/tracking',         icon: 'MapPin',          permission: 'orders.view' },
  {
    label: 'Catalog', href: '#', icon: 'Package', permission: 'catalog.view',
    children: [
      { label: 'Categories', href: '/catalog/categories', icon: 'Tag' },
      { label: 'Fresh',      href: '/catalog/fresh',      icon: 'Leaf' },
      { label: 'Products',   href: '/catalog/products',   icon: 'Box' },
      { label: 'Inventory',  href: '/catalog/inventory',  icon: 'Warehouse' },
    ]
  },
  {
    label: 'Food', href: '#food', icon: 'UtensilsCrossed',
    children: [
      { label: 'Food Orders', href: '/food/orders',      icon: 'ShoppingBag', permission: 'orders.view' },
      { label: 'Restaurants', href: '/food/restaurants', icon: 'Store',       permission: 'catalog.view' },
    ]
  },
  {
    label: 'Grocery Sellers', href: '#sellers', icon: 'Store',
    children: [
      { label: 'Sellers',           href: '/sellers',           icon: 'Store',     permission: 'catalog.view' },
      { label: 'Product Approvals', href: '/sellers/approvals', icon: 'Box',       permission: 'catalog.view' },
      { label: 'Partner Payouts',   href: '/partner-payouts',   icon: 'IndianRupee', permission: 'payments.view' },
    ]
  },
  { label: 'Banners',       href: '/banners',         icon: 'Image',           permission: 'banners.view' },
  { label: 'Festival Themes', href: '/themes',        icon: 'Sparkles',        permission: 'banners.view' },
  { label: 'Coupons',       href: '/coupons',         icon: 'Ticket',          permission: 'coupons.view' },
  { label: 'Info Pages',    href: '/info-pages',      icon: 'FileText',        permission: 'banners.view' },
  // { label: 'Referrals',     href: '/referrals',       icon: 'Users2',          permission: 'referrals.view' },
  {
    label: 'Stores & Geo', href: '#geo', icon: 'MapPin', permission: 'dark_stores.view',
    children: [
      { label: 'Dark Stores',  href: '/dark-stores',  icon: 'Store' },
      { label: 'Geo Masters',  href: '/geo-masters',  icon: 'Globe2' },
    ]
  },
  { label: 'Riders',        href: '/riders',          icon: 'Bike',            permission: 'riders.view' },
  { label: 'Customers',          href: '/customers',          icon: 'Users',    permission: 'customers.view' },
  { label: 'Support',       href: '/support',         icon: 'MessageSquare',   permission: 'support.view' },
  { label: 'Payments',      href: '/payments',        icon: 'CreditCard',      permission: 'payments.view' },
  { label: 'Wallet',        href: '/wallet',          icon: 'Wallet',          permission: 'wallet.view' },
  { label: 'Notifications', href: '/notifications',   icon: 'Bell',            permission: 'notifications.view' },
  {
    label: 'Reports', href: '#reports', icon: 'BarChart2', permission: 'reports.view',
    children: [
      { label: 'Sales Report', href: '/reports',          icon: 'TrendingUp' },
      { label: 'OTP Logs',     href: '/reports/otp-logs', icon: 'MessageSquare' },
    ],
  },
  { label: 'Admin Users',   href: '/admin-users',     icon: 'Shield',          permission: 'admin_users.view' },
  {
    label: 'Settings', href: '#settings', icon: 'Settings', permission: 'settings.view',
    children: [
      { label: 'General',   href: '/settings', icon: 'Settings' },
      { label: 'FAQs',      href: '/faqs',     icon: 'HelpCircle', permission: 'banners.view' },
    ]
  },
];
