import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { verifyPickupCodeAgainstOrder } from './pickupVerify';
import type { RiderOrder } from '../types';

const sample: RiderOrder = {
  id: '1',
  number: 'ORD-1001',
  status: 'preparing',
  deliveryType: 'delivery',
  paymentLabel: 'COD',
  total: 500,
  items: [
    {
      productId: 'p1',
      name: 'Panadol',
      sku: 'SKU-7788',
      barcode: '6281001234567',
      unitPrice: 100,
      quantity: 2,
      lineTotal: 200,
    },
  ],
};

describe('verifyPickupCodeAgainstOrder', () => {
  it('matches order number', () => {
    const result = verifyPickupCodeAgainstOrder('ord-1001', sample);
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(result.matched, 'order_number');
  });

  it('matches item sku', () => {
    const result = verifyPickupCodeAgainstOrder('SKU-7788', sample);
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(result.matched, 'sku');
  });

  it('matches product barcode', () => {
    const result = verifyPickupCodeAgainstOrder('6281001234567', sample);
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(result.matched, 'barcode');
  });

  it('rejects unrelated codes', () => {
    const result = verifyPickupCodeAgainstOrder('OTHER-999', sample);
    assert.equal(result.ok, false);
  });
});
