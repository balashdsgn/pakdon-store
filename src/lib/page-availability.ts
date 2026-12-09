// Remove a path here to restore its page and navigation after the pause.
const pausedPages: ReadonlySet<string> = new Set(["/wholesale", "/about"]);

export function isPageAvailable(path: string) {
  return !pausedPages.has(path);
}
