import assert from 'node:assert/strict';
import test from 'node:test';

import { formatLoginError } from './loginErrors';

function err(message: string, code?: string): Error & { code?: string; status?: number } {
  return Object.assign(new Error(message), { code, status: 401 });
}

test('maps rider auth failures to exact operator-facing messages', () => {
  assert.equal(formatLoginError(err('No account found', 'USER_NOT_FOUND')), 'Account not found.');
  assert.equal(formatLoginError(err('bad', 'INVALID_CREDENTIALS')), 'Invalid credentials.');
  assert.equal(formatLoginError(err('wait', 'RIDER_PENDING')), 'Application pending approval.');
  assert.equal(formatLoginError(err('Application rejected.', 'RIDER_REJECTED')), 'Application rejected.');
  assert.equal(formatLoginError(err('off', 'RIDER_INACTIVE')), 'Account inactive.');
});
