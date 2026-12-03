// Minimal zip reader for the AI chat: returns the text files inside a .zip.
// Handles stored (0) and deflate (8) entries using the browser/node DecompressionStream.
// Binary entries are skipped. No dependencies.
const MAX_ENTRIES = 40;
const MAX_TOTAL = 400000; // characters of text we are willing to hand to the AI

async function inflateRaw(bytes) {
  if (typeof DecompressionStream === 'undefined') throw new Error('no DecompressionStream');
  const ds = new DecompressionStream('deflate-raw');
  const stream = new Blob([bytes]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

const looksText = (b) => {
  const n = Math.min(b.length, 512);
  for (let i = 0; i < n; i++) if (b[i] === 0) return false;
  return true;
};

export async function unzipText(buf) {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let eocd = -1;
  for (let i = u8.length - 22; i >= 0 && i > u8.length - 66000; i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('not a zip');
  const count = dv.getUint16(eocd + 10, true);
  let off = dv.getUint32(eocd + 16, true);
  const files = [];
  let total = 0;
  for (let n = 0; n < count && files.length < MAX_ENTRIES; n++) {
    if (dv.getUint32(off, true) !== 0x02014b50) break;
    const method = dv.getUint16(off + 10, true);
    const csize = dv.getUint32(off + 20, true);
    const nameLen = dv.getUint16(off + 28, true);
    const extraLen = dv.getUint16(off + 30, true);
    const commentLen = dv.getUint16(off + 32, true);
    const lho = dv.getUint32(off + 42, true);
    const name = new TextDecoder().decode(u8.subarray(off + 46, off + 46 + nameLen));
    off += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith('/')) continue;
    const lNameLen = dv.getUint16(lho + 26, true);
    const lExtraLen = dv.getUint16(lho + 28, true);
    const start = lho + 30 + lNameLen + lExtraLen;
    const raw = u8.subarray(start, start + csize);
    let data;
    try { data = method === 0 ? raw : method === 8 ? await inflateRaw(raw) : null; } catch (e) { data = null; }
    if (!data || !looksText(data)) continue;
    const text = new TextDecoder().decode(data);
    if (total + text.length > MAX_TOTAL) break;
    total += text.length;
    files.push({ name, text });
  }
  return files;
}

export const ZIP_LIMITS = { MAX_ENTRIES, MAX_TOTAL };
