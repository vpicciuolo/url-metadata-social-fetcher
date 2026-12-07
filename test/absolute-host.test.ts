import { expect, it } from 'vitest';
import { isSafeUrl } from '../src/core/url-guard.js';

it('applies the same host policy to absolute DNS names', () => {
  for (const host of ['localhost.', 'metadata.google.internal.', 'service.local.', 'db.internal.']) {
    expect(isSafeUrl('https://' + host)).toBe(false);
  }
  expect(isSafeUrl('https://store.example.com.', { denyHosts: ['example.com'] })).toBe(false);
  expect(isSafeUrl('https://example.com.', { allowHosts: ['example.com'] })).toBe(true);
});
