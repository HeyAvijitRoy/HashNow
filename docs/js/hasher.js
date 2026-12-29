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

  const ALGORITHM_BY_LENGTH = { 32: 'MD5', 40: 'SHA-1', 64: 'SHA-256', 128: 'SHA-512' };

  // Finds the hash in pasted text, which may be a whole checksum line such as
  // "<hash>  file.iso" or "SHA256 (file.iso) = <hash>". Returns null if none.
  function parseHash(text) {
    for (const run of text.match(/(?<![0-9a-z])[0-9a-f]+(?![0-9a-z])/gi) || []) {
      const algorithm = ALGORITHM_BY_LENGTH[run.length];
      if (algorithm) return { hash: run.toLowerCase(), algorithm };
    }
    return null;
  }

  return { CHUNK_SIZE, hashText, hashBlob, parseHash };
})();
