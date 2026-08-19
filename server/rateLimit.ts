import type { Request, Response, NextFunction } from 'express'

interface WindowEntry {
  count: number
  resetAt: number
}

interface RateLimitOptions {
  windowMs: number
  max: number
  name: string
}

const stores = new Map<string, Map<string, WindowEntry>>()

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim()
  }
  return req.socket.remoteAddress ?? 'unknown'
}

function getStore(name: string): Map<string, WindowEntry> {
  let store = stores.get(name)
  if (!store) {
    store = new Map()
    stores.set(name, store)
  }
  return store
}

function pruneStore(store: Map<string, WindowEntry>, now: number) {
  if (store.size < 500) return
  for (const [key, entry] of store) {
    if (entry.resetAt <= now) store.delete(key)
  }
}

export function createRateLimiter({
  windowMs,
  max,
  name,
}: RateLimitOptions) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = getClientIp(req)
    const store = getStore(name)
    const now = Date.now()

    pruneStore(store, now)

    let entry = store.get(ip)
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs }
      store.set(ip, entry)
    }

    entry.count += 1

    const remaining = Math.max(0, max - entry.count)
    const resetSec = Math.ceil((entry.resetAt - now) / 1000)

    res.setHeader('X-RateLimit-Limit', String(max))
    res.setHeader('X-RateLimit-Remaining', String(remaining))
    res.setHeader('X-RateLimit-Reset', String(resetSec))

    if (entry.count > max) {
      res.setHeader('Retry-After', String(resetSec))
      res.status(429).json({
        error: 'Too many requests — please slow down',
        retryAfterSec: resetSec,
      })
      return
    }

    next()
  }
}

export function envInt(name: string, fallback: number): number {
  const raw = process.env[name]
  if (!raw) return fallback
  const n = Number.parseInt(raw, 10)
  return Number.isFinite(n) && n > 0 ? n : fallback
}

export const chatRateLimit = createRateLimiter({
  name: 'chat',
  windowMs: envInt('RATE_LIMIT_CHAT_WINDOW_MS', 60_000),
  max: envInt('RATE_LIMIT_CHAT_MAX', 12),
})

export const transcribeRateLimit = createRateLimiter({
  name: 'transcribe',
  windowMs: envInt('RATE_LIMIT_TRANSCRIBE_WINDOW_MS', 60_000),
  max: envInt('RATE_LIMIT_TRANSCRIBE_MAX', 8),
})

export const sceneRateLimit = createRateLimiter({
  name: 'scene',
  windowMs: envInt('RATE_LIMIT_SCENE_WINDOW_MS', 60_000),
  max: envInt('RATE_LIMIT_SCENE_MAX', 3),
})
