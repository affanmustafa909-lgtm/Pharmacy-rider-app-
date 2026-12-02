import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { nextActionFromStatus, withNextAction } from './orderStatus';

describe('orderStatus nextAction helpers', () => {
  it('derives nextAction from status when mutation payload omits it', () => {
    assert.equal(nextActionFromStatus('placed'), 'confirm');
    assert.equal(nextActionFromStatus('preparing'), 'pickup');
    assert.equal(nextActionFromStatus('out_for_delivery'), 'deliver');
    assert.equal(nextActionFromStatus('delivered'), null);
  });

  it('preserves explicit nextAction and fills missing ones', () => {
    assert.equal(withNextAction({ status: 'preparing', nextAction: 'pickup' }).nextAction, 'pickup');
    assert.equal(withNextAction({ status: 'preparing' }).nextAction, 'pickup');
    assert.equal(withNextAction({ status: 'placed' }).nextAction, 'confirm');
  });
});
