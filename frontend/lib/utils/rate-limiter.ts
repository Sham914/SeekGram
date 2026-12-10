/**
 * Client-side rate limiting utilities
 * Provides local rate limiting to reduce unnecessary API calls
 */

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

class RateLimiter {
  private storage: Map<string, RateLimitEntry> = new Map();
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor() {
    // Cleanup expired entries every minute
    if (typeof window !== 'undefined') {
      this.cleanupInterval = setInterval(() => {
        this.cleanup();
      }, 60000);
    }
  }

  /**
   * Check if an action is allowed based on rate limit
   */
  isAllowed(key: string, maxRequests: number, windowMs: number): boolean {
    const now = Date.now();
    const entry = this.storage.get(key);

    // No previous entry or window expired
    if (!entry || now >= entry.resetTime) {
      this.storage.set(key, {
        count: 1,
        resetTime: now + windowMs,
      });
      return true;
    }

    // Within window and under limit
    if (entry.count < maxRequests) {
      entry.count++;
      return true;
    }

    // Rate limit exceeded
    return false;
  }

  /**
   * Get time until rate limit resets (in milliseconds)
   */
  getTimeUntilReset(key: string): number {
    const entry = this.storage.get(key);
    if (!entry) return 0;

    const now = Date.now();
    const remaining = entry.resetTime - now;
    return remaining > 0 ? remaining : 0;
  }

  /**
   * Get remaining requests in current window
   */
  getRemainingRequests(key: string, maxRequests: number): number {
    const entry = this.storage.get(key);
    if (!entry) return maxRequests;

    const now = Date.now();
    if (now >= entry.resetTime) return maxRequests;

    return Math.max(0, maxRequests - entry.count);
  }

  /**
   * Reset rate limit for a specific key
   */
  reset(key: string): void {
    this.storage.delete(key);
  }

  /**
   * Clear all rate limit data
   */
  clear(): void {
    this.storage.clear();
  }

  /**
   * Cleanup expired entries
   */
  private cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.storage.entries()) {
      if (now >= entry.resetTime) {
        this.storage.delete(key);
      }
    }
  }

  /**
   * Destroy rate limiter and cleanup interval
   */
  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.clear();
  }
}

// Global rate limiter instance
let globalRateLimiter: RateLimiter | null = null;

export function getRateLimiter(): RateLimiter {
  if (!globalRateLimiter) {
    globalRateLimiter = new RateLimiter();
  }
  return globalRateLimiter;
}

/**
 * Rate limit configurations for different endpoints
 */
export const RATE_LIMITS = {
  // Authentication endpoints
  LOGIN: { maxRequests: 5, windowMs: 15 * 60 * 1000 }, // 5 per 15 minutes
  SIGNUP: { maxRequests: 3, windowMs: 60 * 60 * 1000 }, // 3 per hour
  RESET_PASSWORD: { maxRequests: 3, windowMs: 60 * 60 * 1000 }, // 3 per hour

  // Search endpoints
  SEARCH: { maxRequests: 20, windowMs: 60 * 1000 }, // 20 per minute
  AUTOCOMPLETE: { maxRequests: 30, windowMs: 60 * 1000 }, // 30 per minute

  // Data fetching
  COLLEGES: { maxRequests: 60, windowMs: 60 * 1000 }, // 60 per minute
  EVENTS: { maxRequests: 60, windowMs: 60 * 1000 }, // 60 per minute
  REVIEWS: { maxRequests: 60, windowMs: 60 * 1000 }, // 60 per minute

  // Write operations
  CREATE_REVIEW: { maxRequests: 5, windowMs: 60 * 60 * 1000 }, // 5 per hour
  UPDATE_PROFILE: { maxRequests: 10, windowMs: 60 * 60 * 1000 }, // 10 per hour
  UPLOAD_FILE: { maxRequests: 20, windowMs: 60 * 60 * 1000 }, // 20 per hour

  // Admin operations
  ADMIN_CREATE: { maxRequests: 30, windowMs: 60 * 1000 }, // 30 per minute
  ADMIN_UPDATE: { maxRequests: 50, windowMs: 60 * 1000 }, // 50 per minute
  ADMIN_DELETE: { maxRequests: 20, windowMs: 60 * 1000 }, // 20 per minute

  // General API calls
  DEFAULT: { maxRequests: 100, windowMs: 60 * 1000 }, // 100 per minute
};

/**
 * Check if a request is allowed based on endpoint rate limit
 */
export function checkRateLimit(
  endpoint: keyof typeof RATE_LIMITS,
  userId?: string
): { allowed: boolean; retryAfter?: number } {
  const limiter = getRateLimiter();
  const config = RATE_LIMITS[endpoint];
  
  // Create a unique key combining endpoint and userId
  const key = userId ? `${endpoint}:${userId}` : endpoint;

  const allowed = limiter.isAllowed(key, config.maxRequests, config.windowMs);

  if (!allowed) {
    const retryAfter = limiter.getTimeUntilReset(key);
    return { allowed: false, retryAfter };
  }

  return { allowed: true };
}

/**
 * Decorator for rate-limited async functions
 */
export function withRateLimit<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  endpoint: keyof typeof RATE_LIMITS,
  getUserId?: (...args: Parameters<T>) => string | undefined
): T {
  return (async (...args: Parameters<T>) => {
    const userId = getUserId ? getUserId(...args) : undefined;
    const { allowed, retryAfter } = checkRateLimit(endpoint, userId);

    if (!allowed) {
      const error = new Error('Rate limit exceeded');
      (error as any).code = 'RATE_LIMIT_EXCEEDED';
      (error as any).retryAfter = retryAfter;
      throw error;
    }

    return fn(...args);
  }) as T;
}

/**
 * Debounce function for search and autocomplete
 */
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout | null = null;

  return (...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    timeoutId = setTimeout(() => {
      fn(...args);
    }, delay);
  };
}

/**
 * Throttle function for scroll and resize events
 */
export function throttle<T extends (...args: any[]) => any>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;

  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => {
        inThrottle = false;
      }, limit);
    }
  };
}
