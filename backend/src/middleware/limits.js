import { refuse } from "./http.js";

// Bound even the number of counters. Never evict an active window to admit another IP.
export function fixedWindow(
  points,
  duration,
  clock = Date.now,
  capacity = 16384,
) {
  const counters = new Map();
  return (key) => {
    const now = clock();
    for (const [id, value] of counters) {
      if (value.until > now) break;
      counters.delete(id);
    }
    let current = counters.get(key);
    if (!current) {
      if (counters.size >= capacity) return 1;
      current = { used: 0, until: now + duration };
      counters.set(key, current);
    }
    if (current.used >= points)
      return Math.max(1, Math.ceil((current.until - now) / 1000));
    current.used++;
    return 0;
  };
}
export function healthLimit() {
  const consume = fixedWindow(60, 60000);
  return (req, res, next) => {
    if (!req.ip) return refuse(res, "SERVICE_UNAVAILABLE");
    const retryAfter = consume(req.ip);
    if (retryAfter) return refuse(res, "RATE_LIMITED", { retryAfter });
    next();
  };
}
