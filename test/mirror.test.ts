import {afterEach,describe,expect,it,vi} from 'vitest';import {mirrorImage,keyForUrl} from '../src/storage/mirror.js';import {createMemoryTarget} from '../src/storage/targets.js';
const PNG=new Uint8Array([137,80,78,71,13,10,26,10]);const mock=()=>new Response(PNG as unknown as BodyInit,{status:200,headers:{'content-type':'image/png'}});afterEach(()=>vi.unstubAllGlobals());
describe('mirror',()=>{it('uses stable sharded keys',async()=>expect(await keyForUrl('https://cdn.example.com/a.png')).toMatch(/^media\/[0-9a-f]{2}\/[0-9a-f]{32}$/));it('reuses existing mirror',async()=>{const fetchMock=vi.fn(async()=>mock());vi.stubGlobal('fetch',fetchMock);const target=createMemoryTarget('https://cdn.mine/');const a=await mirrorImage('https://cdn.example.com/a.png',target),b=await mirrorImage('https://cdn.example.com/a.png',target);expect(a.ok).toBe(true);expect(b.url).toBe(a.url);expect(fetchMock).toHaveBeenCalledTimes(1);});it('blocks private hosts',async()=>expect((await mirrorImage('http://169.254.169.254/a.png',createMemoryTarget())).ok).toBe(false));});

it('keeps the same SHA-256 key without global Web Crypto', async () => {
  const url = 'https://cdn.example.com/a.png';
  const { createHash } = await import('node:crypto');
  const hash = createHash('sha256').update(url).digest('hex').slice(0, 32);
  vi.stubGlobal('crypto', undefined);
  expect(await keyForUrl(url)).toBe('media/' + hash.slice(0, 2) + '/' + hash);
});
