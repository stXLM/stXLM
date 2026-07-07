import type { NextFunction, Request, Response } from "express";

interface CacheEntry {
  body: unknown;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();

export function cacheFor(ttlMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.originalUrl;
    const cached = cache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.body);
      return;
    }

    const originalJson = res.json.bind(res);
    res.json = (body: unknown) => {
      // Only cache successful responses - the app-level error handler also
      // calls res.json() (for RPC failures etc.), and this wrapper stays
      // attached to `res` for the rest of the request, so without this
      // check a transient failure gets cached and replayed as a fake 200
      // for every request until the entry expires.
      if (res.statusCode >= 200 && res.statusCode < 300) {
        cache.set(key, { body, expiresAt: Date.now() + ttlMs });
      }
      return originalJson(body);
    };
    next();
  };
}
