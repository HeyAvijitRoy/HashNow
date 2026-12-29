// Streaming hashing on top of hash-wasm. Blobs are read in chunks, so memory use
// stays flat for any file size and the page can repaint between chunks.
const HashNow = (() => {
  const CHUNK_SIZE = 4 * 1024 * 1024;

  const ALGORITHMS = {
    'SHA-256': () => hashwasm.createSHA256(),
    'SHA-512': () => hashwasm.createSHA512(),
    'SHA-1': () => hashwasm.createSHA1(),
    'MD5': () => hashwasm.createMD5()
  };

  async function hashText(text, algorithm) {
    const hasher = await ALGORITHMS[algorithm]();
    return hasher.init().update(new TextEncoder().encode(text)).digest('hex');
  }

  // onProgress(bytesDone) runs after every chunk; return false to stop early.
  // Resolves to the hex digest, or null if stopped.
  async function hashBlob(blob, algorithm, onProgress = () => true) {
    const hasher = await ALGORITHMS[algorithm]();
    hasher.init();
    for (let offset = 0; offset < blob.size; offset += CHUNK_SIZE) {
      const chunk = await blob.slice(offset, offset + CHUNK_SIZE).arrayBuffer();
      hasher.update(new Uint8Array(chunk));
      if (onProgress(offset + chunk.byteLength) === false) return null;
    }
    return hasher.digest('hex');
  }

  return { CHUNK_SIZE, hashText, hashBlob };
})();
