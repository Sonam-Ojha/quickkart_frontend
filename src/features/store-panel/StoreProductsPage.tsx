import { ProductListPage } from '../catalog/ProductListPage';

/** The store panel's home: the same Products page the admin uses, running in store mode
 *  (its own data source, and only the actions a store's staff are allowed). */
export function StoreProductsPage() {
  return <ProductListPage store />;
}
