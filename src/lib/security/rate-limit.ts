import { isIP } from "node:net";

export const perMinute = {
  orders: 5,
  leads: 5,
  promo: 10,
  company: 20,
  search: 60,
} as const;
type Action = keyof typeof perMinute;
type Allowance = { allowed: true } | { allowed: false; retryAfter: number };
export interface RateLimiter {
  take(client: string, action: Action): Promise<Allowance>;
}
const minute = 60_000;

// Each bucket stores at most one minute of accepted timestamps. Idle buckets expire.
export class MemoryRateLimiter implements RateLimiter {
  private buckets = new Map<string, number[]>();
  private nextSweep = 0;
  constructor(
    private now = Date.now,
    private capacity = 10_000,
  ) {}
  async take(client: string, action: Action): Promise<Allowance> {
    const now = this.now(),
      cutoff = now - minute;
    if (now >= this.nextSweep) {
      for (const [key, timestamps] of this.buckets) {
        if (timestamps.at(-1)! <= cutoff) this.buckets.delete(key);
      }
      this.nextSweep = now + minute;
    }
    const key = action + "/" + client;
    const existing = this.buckets.get(key);
    if (!existing && this.buckets.size >= this.capacity)
      return {
        allowed: false,
        retryAfter: Math.max(1, Math.ceil((this.nextSweep - now) / 1000)),
      };
    const accepted = (existing ?? []).filter((time) => time > cutoff);
    if (accepted.length >= perMinute[action])
      return {
        allowed: false,
        retryAfter: Math.max(1, Math.ceil((accepted[0]! - cutoff) / 1000)),
      };
    accepted.push(now);
    this.buckets.set(key, accepted);
    return { allowed: true };
  }
}

export function clientKey(
  request: Request,
  trustProxy = process.env.TRUST_PROXY === "true",
): string {
  // A single trusted ingress appends or replaces the last address. Without it
  // a Fetch Request exposes no socket, so all direct clients share a quota.
  if (!trustProxy) return "direct";
  const ip = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  if (!ip || !isIP(ip)) return "direct";
  return isIP(ip) === 6 ? new URL("http://[" + ip + "]").hostname : ip;
}

const scope = globalThis as typeof globalThis & { __padLimits?: RateLimiter };
const limits = (scope.__padLimits ??= new MemoryRateLimiter());

export function limited(
  action: Action,
  handler: (request: Request) => Promise<Response>,
  limiter: RateLimiter = limits,
) {
  return async (request: Request) => {
    const result = await limiter.take(clientKey(request), action);
    if (result.allowed) return handler(request);
    return Response.json(
      { error: "Слишком много запросов. Попробуйте чуть позже." },
      {
        status: 429,
        headers: {
          "Retry-After": String(result.retryAfter),
          "Cache-Control": "no-store",
        },
      },
    );
  };
}
