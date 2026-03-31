// Stub for color-diff-napi (native addon, not published)
export class ColorDiff {
  constructor(patch, firstLine, filePath, fileContent) {
    this.patch = patch;
    this.firstLine = firstLine;
    this.filePath = filePath;
    this.fileContent = fileContent;
  }
  render(theme, width, dim) {
    return null;
  }
  diff() { return [] }
}

export class ColorFile {}

export function getSyntaxTheme() { return {} }
