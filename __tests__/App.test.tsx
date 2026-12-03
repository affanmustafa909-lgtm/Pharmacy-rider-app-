/**
 * Smoke placeholder — full App mount needs Navigation ESM transforms.
 * Logic coverage lives in src/lib/*.test.ts (run via `npm run test:unit`).
 */
test('rider app package identity', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const pkg = require('../package.json') as { name: string };
  expect(pkg.name).toBe('hera-rider');
});
