import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { estimateEtaMinutes, formatEtaLabel } from './eta';

describe('navigation ETA helpers', () => {
  it('estimates minutes from distance', () => {
    assert.equal(estimateEtaMinutes(null), null);
    assert.ok((estimateEtaMinutes(5) || 0) >= 5);
  });

  it('formats label', () => {
    assert.equal(formatEtaLabel(null), '');
    assert.match(formatEtaLabel(4.2) || '', /min/);
  });
});
