import type { Order } from './api';

/** The lines between the items and the total. */
export function billLines(order: Order): [label: string, value: number][] {
  // Platform, handling and COD fees are only stored inside the total.
  const other = order.total - (order.subtotal + order.deliveryFee - order.discount);
  const lines: [string, number][] = [['Items', order.subtotal], ['Delivery', order.deliveryFee], ['Other charges', other], ['Discount', -order.discount]];
  return lines.filter(([label, value]) => value || label === 'Items' || label === 'Delivery');
}

/** How the order is paid, e.g. "Collect cash". */
export function paymentText({ payment }: Order): string {
  if (!payment) return 'Total';
  if (payment.status === 'refunded') return 'Refunded';
  if (payment.status === 'paid') return payment.gateway === 'cod' ? 'Cash collected' : payment.gateway === 'wallet' ? 'Paid from wallet' : 'Paid online';
  return payment.gateway === 'cod' ? 'Collect cash' : 'Not paid';
}

export type Paper = 'slip' | 'bill';

/** Opens the print window: a packing slip (what to pack, where it goes) or the customer's bill. */
export const openPrint = (paper: Paper, ids: number[]) => window.open(`/orders/print?paper=${paper}&ids=${ids.join(',')}`, '_blank');
