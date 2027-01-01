// The samosa's shape and skin, fetched as files so they can be cached.
import META from './samosa.json';
const r = await fetch('/samosa/samosa.bin');
if (!r.ok) throw new Error('samosa.bin: ' + r.status);
export const RAW = await r.arrayBuffer();
export { META };
export const TEXA = '/samosa/skin.webp', TEXN = '/samosa/bumps.webp';
