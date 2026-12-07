import {fetchImage} from '../core/safe-fetch.js';import type {MirrorResult,MirrorTarget,SafeFetchOptions} from '../types.js';
const EXT_BY_TYPE:Record<string,string>={'image/jpeg':'jpg','image/jpg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif','image/gif':'gif','image/svg+xml':'svg'};const KNOWN_EXTENSIONS=[...new Set(Object.values(EXT_BY_TYPE))];
export async function keyForUrl(sourceUrl: string, prefix = 'media'): Promise<string> {
  // Node 18 may expose Web Crypto only through node:crypto. Keep edge runtimes native.
  const subtle = globalThis.crypto?.subtle ?? (await import('node:crypto')).webcrypto.subtle;
  const digest = await subtle.digest('SHA-256', new TextEncoder().encode(sourceUrl));
  const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0'))
    .join('').slice(0, 32);
  return `${prefix}/${hash.slice(0, 2)}/${hash}`;
}
export interface MirrorOptions extends SafeFetchOptions{prefix?:string;maxBytes?:number;reuseExisting?:boolean;}
export async function mirrorImage(sourceUrl:string,target:MirrorTarget,options:MirrorOptions={}):Promise<MirrorResult>{let key:string;try{key=await keyForUrl(sourceUrl,options.prefix??'media');}catch{return{ok:false,reason:'key_failed'};}if(options.reuseExisting!==false&&target.get){for(const ext of KNOWN_EXTENSIONS){const existing=await target.get(`${key}.${ext}`).catch(()=>null);if(existing)return{ok:true,url:existing};}}let response;try{response=await fetchImage(sourceUrl,{...options,maxBytes:options.maxBytes??5_000_000});}catch(error){return{ok:false,reason:error instanceof Error?error.name:'fetch_failed'};}if(!response.ok||response.bytes.length===0)return{ok:false,reason:`upstream_${response.status||'error'}`};if(response.truncated)return{ok:false,reason:'too_large'};const contentType=response.contentType.split(';')[0]?.trim()??'image/jpeg',ext=EXT_BY_TYPE[contentType];if(!ext)return{ok:false,reason:`unsupported_type_${contentType}`};try{const url=await target.put(`${key}.${ext}`,response.bytes,contentType);return{ok:true,url,contentType,bytes:response.bytes.length};}catch(error){return{ok:false,reason:error instanceof Error?error.message:'store_failed'};}}
export async function mirrorImages(sourceUrls:string[],target:MirrorTarget,options:MirrorOptions&{concurrency?:number}={}):Promise<MirrorResult[]>{const limit=Math.max(1,options.concurrency??3),out:MirrorResult[]=[];for(let i=0;i<sourceUrls.length;i+=limit){const batch=sourceUrls.slice(i,i+limit);out.push(...await Promise.all(batch.map(u=>mirrorImage(u,target,options))));}return out;}
