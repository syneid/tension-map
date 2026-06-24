const sessions = new Map();

const MAX_REQUESTS = 10;
const WINDOW_MS = 60 * 60 * 1000; // 1 hour per session

export function checkRateLimit(sessionId) {
  const now = Date.now();
  let entry = sessions.get(sessionId);

  if (!entry || now - entry.windowStart >= WINDOW_MS) {
    entry = { windowStart: now, count: 0 };
    sessions.set(sessionId, entry);
  }

  if (entry.count >= MAX_REQUESTS) {
    const retryAfterSec = Math.ceil((entry.windowStart + WINDOW_MS - now) / 1000);
    return { allowed: false, retryAfterSec };
  }

  entry.count += 1;
  return { allowed: true, remaining: MAX_REQUESTS - entry.count };
}

// Prune stale sessions periodically so the map does not grow forever.
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [id, entry] of sessions) {
      if (now - entry.windowStart >= WINDOW_MS) sessions.delete(id);
    }
  }, 15 * 60 * 1000);
}
