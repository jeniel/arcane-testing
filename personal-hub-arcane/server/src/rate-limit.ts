import type { NextFunction, Request, Response } from "express";

/**
 * Small in-memory sliding-window limiter.
 *
 * One process, one bucket map: enough for a single-container deployment. If the
 * app is ever scaled to several instances, move this to Redis so all instances
 * share the counters.
 */
const buckets = new Map<string, number[]>();
const MAX_KEYS = 10000;

function sweep(now: number, windowMs: number) {
  for (const [key, hits] of buckets) {
    const fresh = hits.filter((time) => now - time < windowMs);
    if (fresh.length) buckets.set(key, fresh);
    else buckets.delete(key);
  }
}

export function rateLimit(options: { windowMs: number; max: number; message?: string }) {
  const { windowMs, max } = options;
  const message = options.message ?? "Too many attempts. Please wait and try again.";

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    if (buckets.size > MAX_KEYS) sweep(now, windowMs);

    const key = `${req.method} ${req.baseUrl}${req.path}|${req.ip ?? "unknown"}`;
    const hits = (buckets.get(key) ?? []).filter((time) => now - time < windowMs);

    if (hits.length >= max) {
      const retryAfter = Math.max(1, Math.ceil((windowMs - (now - hits[0])) / 1000));
      res.setHeader("Retry-After", String(retryAfter));
      return res.status(429).json({ error: message });
    }

    hits.push(now);
    buckets.set(key, hits);
    next();
  };
}