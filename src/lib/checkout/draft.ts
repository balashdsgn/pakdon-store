export function sessionRead<T>(key: string): T | null {
  try {
    const value = sessionStorage.getItem("pad:" + key);
    return value ? (JSON.parse(value) as T) : null;
  } catch {
    return null;
  }
}
export function sessionWrite(key: string, value: unknown) {
  try {
    sessionStorage.setItem("pad:" + key, JSON.stringify(value));
  } catch {
    /* Storage is optional. */
  }
}
export function sessionRemove(key: string) {
  try {
    sessionStorage.removeItem("pad:" + key);
  } catch {
    /* Storage is optional. */
  }
}

export interface PendingPayment {
  id: string;
  method: "card" | "sbp";
}
export function readPendingPayment(): PendingPayment | null {
  const value = sessionRead<Partial<PendingPayment>>("pending-payment");
  if (
    value &&
    typeof value.id === "string" &&
    /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(value.id) &&
    (value.method === "sbp" || value.method === "card")
  )
    return { id: value.id, method: value.method };
  return null;
}
