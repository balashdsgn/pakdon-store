export function sessionRead<T>(key: string): T | null {
  try {
    const value = sessionStorage.getItem('pad:' + key);
    return value ? (JSON.parse(value) as T) : null;
  } catch {
    return null;
  }
}
export function sessionWrite(key: string, value: unknown) {
  try {
    sessionStorage.setItem('pad:' + key, JSON.stringify(value));
  } catch {
    /* Storage is optional. */
  }
}
export function sessionRemove(key: string) {
  try {
    sessionStorage.removeItem('pad:' + key);
  } catch {
    /* Storage is optional. */
  }
}
