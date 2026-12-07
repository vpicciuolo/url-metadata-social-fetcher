import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { keyForUrl, isSafeUrl, extractMetadata } from '../dist/index.js';

const url = 'https://example.com/image.png';
const hash = createHash('sha256').update(url).digest('hex').slice(0, 32);
assert.equal(await keyForUrl(url), 'media/' + hash.slice(0, 2) + '/' + hash);
assert.equal(isSafeUrl('https://localhost.'), false);
assert.equal(extractMetadata('<title>Example</title>', url).title, 'Example');
