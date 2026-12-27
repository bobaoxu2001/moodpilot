// Per-process fixed windows, in expiry order. New identities cannot evict
// another client's active window or grow the map without bound.
export function createRequestWindow(limit: number, windowMs: number, capacity = 10_000) {
  const windows = new Map<string, { count: number; resetAt: number }>();

  return function retryAfterSeconds(clientId: string, now: number): number {
    let nextExpiry = now;
    for (const [key, entry] of windows) {
      if (entry.resetAt > now) {
        nextExpiry = entry.resetAt;
        break;
      }
      windows.delete(key);
    }
    const entry = windows.get(clientId);
    if (entry) {
      if (entry.count >= limit) return Math.ceil((entry.resetAt - now) / 1000);
      entry.count += 1;
    } else {
      if (windows.size >= capacity) return Math.ceil((nextExpiry - now) / 1000);
      windows.set(clientId, { count: 1, resetAt: now + windowMs });
    }
    return 0;
  };
}
