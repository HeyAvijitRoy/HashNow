// Reads and writes pasted hashes and checksum files such as SHA256SUMS.
const Checksums = (() => {
  const ALGORITHM_BY_LENGTH = { 32: 'MD5', 40: 'SHA-1', 64: 'SHA-256', 128: 'SHA-512' };
  const ALGORITHM_BY_TAG = { MD5: 'MD5', SHA1: 'SHA-1', SHA256: 'SHA-256', SHA512: 'SHA-512' };
  const STRENGTH = ['MD5', 'SHA-1', 'SHA-256', 'SHA-512'];

  // SHA256 (file.iso) = <hash>
  const TAGGED_LINE = /^([a-z0-9/-]+) ?\((.+)\) ?= ?([0-9a-f]+)$/i;
  // <hash>  file.iso   or   <hash> *file.iso
  // A leading backslash means the name has escaped characters.
  const PLAIN_LINE = /^(\\?)([0-9a-f]+)(?:[ \t]+\*?(.+))?$/i;

  const LIST_NAME = /sums?([.-]|$)|checksums?|\.(md5|sha1|sha256|sha512)$/i;
  // Same hash lengths as SHA-256 or SHA-512, so they would look like mismatches.
  const UNSUPPORTED_NAME = /b2sum|b3sum|blake|sha3|keccak|\.(b2|b3)$/i;

  const baseName = (path) => path.split(/[\\/]/).pop();
  const strongest = (algorithms) => STRENGTH.findLast((name) => algorithms.includes(name));

  function parseTagged(line) {
    const match = TAGGED_LINE.exec(line);
    if (!match) return undefined;
    const algorithm = ALGORITHM_BY_TAG[match[1].toUpperCase().replace('-', '')];
    if (!algorithm || ALGORITHM_BY_LENGTH[match[3].length] !== algorithm) return null;
    return { name: baseName(match[2]), hash: match[3].toLowerCase(), algorithm };
  }

  // Finds the hash in pasted text, which may be a whole checksum line.
  // Returns null if there is none, or if its algorithm is not supported.
  function parseHash(text) {
    const tagged = parseTagged(text.trim());
    if (tagged !== undefined) return tagged && { hash: tagged.hash, algorithm: tagged.algorithm };
    for (const run of text.match(/(?<![0-9a-z])[0-9a-f]+(?![0-9a-z])/gi) || []) {
      const algorithm = ALGORITHM_BY_LENGTH[run.length];
      if (algorithm) return { hash: run.toLowerCase(), algorithm };
    }
    return null;
  }

  // Returns [{ name, hash, algorithm }]. `listName` names a hash that stands
  // alone, as in a file.iso.sha256 that holds only the hash.
  function parseList(text, listName = '') {
    const entries = [];
    for (const raw of text.split(/\r?\n/)) {
      const line = raw.trim();
      const tagged = parseTagged(line);
      if (tagged) entries.push(tagged);
      if (tagged !== undefined) continue;

      const match = PLAIN_LINE.exec(line);
      const algorithm = match && ALGORITHM_BY_LENGTH[match[2].length];
      if (!algorithm) continue;
      let name = match[3];
      if (name && match[1]) {
        name = name.replace(/\\([\\nr])/g, (_, c) => ({ '\\': '\\', n: '\n', r: '\r' })[c]);
      } else if (name) {
        name = baseName(name);
      } else {
        name = listName.replace(/\.(md5|sha1|sha256|sha512)(sum)?$/i, '');
        if (!name || name === listName) continue;
      }
      entries.push({ name, hash: match[2].toLowerCase(), algorithm });
    }
    return entries;
  }

  function formatList(files) {
    return files.map(({ name, hash }) => {
      const escaped = name.replace(/[\\\n\r]/g, (c) => ({ '\\': '\\\\', '\n': '\\n', '\r': '\\r' })[c]);
      return `${escaped === name ? '' : '\\'}${hash}  ${escaped}\n`;
    }).join('');
  }

  // PowerShell's ">" writes UTF-16, so go by the byte order mark.
  function decode(buffer) {
    const bytes = new Uint8Array(buffer);
    const utf16 = bytes[0] === 0xff && bytes[1] === 0xfe;
    return new TextDecoder(utf16 ? 'utf-16le' : 'utf-8').decode(bytes);
  }

  return {
    parseHash,
    parseList,
    formatList,
    decode,
    strongest,
    isListName: (name) => LIST_NAME.test(name),
    isUnsupportedList: (name) => LIST_NAME.test(name) && UNSUPPORTED_NAME.test(name) || /\.(b2|b3)$/i.test(name)
  };
})();
