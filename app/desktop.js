// Runs in the page of the desktop app, after the website's own scripts.
// Files opened from the right-click menu or the File menu come from the main
// process. LocalFile has the parts of the browser's File that the site uses,
// and reads the content in pieces, so large files never sit in memory.
class LocalFile {
  constructor({ id, name, size }, start = 0, end = size) {
    this.source = { id, name, size };
    this.name = name;
    this.start = start;
    this.size = end - start;
  }

  slice(start, end) {
    const last = Math.min(end, this.size);
    return new LocalFile({ ...this.source }, this.start + start, this.start + last);
  }

  arrayBuffer() {
    return window.desktop.read(this.source.id, this.start, this.size);
  }
}

window.desktop.onFiles((files) => addFiles(files.map((file) => new LocalFile(file))));
