import type { RiderOrder } from '../types';

export type PickupVerifyMatch =
  | { ok: true; matched: 'order_number' | 'sku' | 'barcode' | 'product_id'; reason: string }
  | { ok: false; reason: string };

function normalizeCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[\s_-]+/g, '');
}

/**
 * Client-side gate: scanned/entered code must belong to THIS assigned order.
 * Does not authorize pickup by itself — backend must still enforce assignment.
 */
export function verifyPickupCodeAgainstOrder(
  code: string,
  order: RiderOrder | null | undefined,
): PickupVerifyMatch {
  const normalized = normalizeCode(code);
  if (!normalized) {
    return { ok: false, reason: 'Enter or scan the order number or medicine SKU barcode.' };
  }
  if (!order?.number) {
    return { ok: false, reason: 'Order details are not loaded yet.' };
  }

  const orderNorm = normalizeCode(order.number);
  if (normalized === orderNorm || normalized.endsWith(orderNorm) || orderNorm.endsWith(normalized)) {
    return {
      ok: true,
      matched: 'order_number',
      reason: `Matched assigned order ${order.number}.`,
    };
  }

  for (const item of order.items || []) {
    const sku = normalizeCode(item.sku || '');
    if (sku && (normalized === sku || normalized.includes(sku) || sku.includes(normalized))) {
      return {
        ok: true,
        matched: 'sku',
        reason: `Matched line item SKU ${item.sku} on this order.`,
      };
    }
    const barcode = normalizeCode(item.barcode || '');
    if (barcode && normalized === barcode) {
      return {
        ok: true,
        matched: 'barcode',
        reason: `Matched medicine barcode on this order.`,
      };
    }
    const productId = normalizeCode(item.productId || '');
    if (productId && normalized === productId) {
      return {
        ok: true,
        matched: 'product_id',
        reason: 'Matched a product on this assigned order.',
      };
    }
  }

  return {
    ok: false,
    reason: 'Code does not match this assigned order number or its medicine barcodes/SKUs.',
  };
}
