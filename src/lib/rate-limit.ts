import { NextResponse } from "next/server";

type RateLimitPolicyName =
  | "authIp"
  | "authAccount"
  | "public"
  | "publicRead"
  | "authenticated";

type RateLimitPolicy = {
  limit: number;
  windowMs: number;
  backoff?: {
    baseMs: number;
    factor: number;
    maxMs: number;
  };
};

type RateLimitRecord = {
  count: number;
  resetAt: number;
  blockedUntil?: number;
};

type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterMs: number;
  policy: RateLimitPolicyName;
};

const rateLimitMap = new Map<string, RateLimitRecord>();

function readNumberEnv(name: string, fallback: number) {
  const rawValue = process.env[name];
  if (!rawValue) {
    return fallback;
  }

  const parsed = Number(rawValue);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const policies: Record<RateLimitPolicyName, RateLimitPolicy> = {
  authIp: {
    limit: readNumberEnv("RATE_LIMIT_AUTH_IP_LIMIT", 20),
    windowMs: readNumberEnv("RATE_LIMIT_AUTH_IP_WINDOW_MS", 60_000),
    backoff: {
      baseMs: readNumberEnv("RATE_LIMIT_AUTH_IP_BACKOFF_BASE_MS", 2_000),
      factor: readNumberEnv("RATE_LIMIT_AUTH_IP_BACKOFF_FACTOR", 2),
      maxMs: readNumberEnv("RATE_LIMIT_AUTH_IP_BACKOFF_MAX_MS", 5 * 60_000),
    },
  },
  authAccount: {
    limit: readNumberEnv("RATE_LIMIT_AUTH_ACCOUNT_LIMIT", 5),
    windowMs: readNumberEnv("RATE_LIMIT_AUTH_ACCOUNT_WINDOW_MS", 15 * 60_000),
    backoff: {
      baseMs: readNumberEnv("RATE_LIMIT_AUTH_ACCOUNT_BACKOFF_BASE_MS", 5_000),
      factor: readNumberEnv("RATE_LIMIT_AUTH_ACCOUNT_BACKOFF_FACTOR", 2),
      maxMs: readNumberEnv("RATE_LIMIT_AUTH_ACCOUNT_BACKOFF_MAX_MS", 15 * 60_000),
    },
  },
  public: {
    limit: readNumberEnv("RATE_LIMIT_PUBLIC_LIMIT", 30),
    windowMs: readNumberEnv("RATE_LIMIT_PUBLIC_WINDOW_MS", 60_000),
  },
  publicRead: {
    limit: readNumberEnv("RATE_LIMIT_PUBLIC_READ_LIMIT", 120),
    windowMs: readNumberEnv("RATE_LIMIT_PUBLIC_READ_WINDOW_MS", 60_000),
  },
  authenticated: {
    limit: readNumberEnv("RATE_LIMIT_AUTHENTICATED_LIMIT", 180),
    windowMs: readNumberEnv("RATE_LIMIT_AUTHENTICATED_WINDOW_MS", 60_000),
  },
};

function normalizeAccountIdentifier(account: string) {
  return account.trim().toLowerCase();
}

function getRateLimitKey(policyName: RateLimitPolicyName, key: string) {
  return `${policyName}:${key}`;
}

function getRetryAfterSeconds(retryAfterMs: number) {
  return Math.max(1, Math.ceil(retryAfterMs / 1000));
}

function consume(
  key: string,
  policy: RateLimitPolicy,
  policyName: RateLimitPolicyName
): RateLimitResult {
  const now = Date.now();
  const recordKey = getRateLimitKey(policyName, key);
  const existingRecord = rateLimitMap.get(recordKey);

  if (existingRecord?.blockedUntil && existingRecord.blockedUntil > now) {
    return {
      allowed: false,
      limit: policy.limit,
      remaining: 0,
      resetAt: existingRecord.resetAt,
      retryAfterMs: existingRecord.blockedUntil - now,
      policy: policyName,
    };
  }

  const record =
    !existingRecord || existingRecord.resetAt <= now
      ? { count: 0, resetAt: now + policy.windowMs }
      : existingRecord;

  record.count += 1;

  if (record.count > policy.limit) {
    const overflowCount = record.count - policy.limit - 1;
    const backoffMs = policy.backoff
      ? Math.min(
          policy.backoff.maxMs,
          policy.backoff.baseMs * policy.backoff.factor ** overflowCount
        )
      : record.resetAt - now;

    record.blockedUntil = now + backoffMs;
    rateLimitMap.set(recordKey, record);

    return {
      allowed: false,
      limit: policy.limit,
      remaining: 0,
      resetAt: record.resetAt,
      retryAfterMs: backoffMs,
      policy: policyName,
    };
  }

  record.blockedUntil = undefined;
  rateLimitMap.set(recordKey, record);

  return {
    allowed: true,
    limit: policy.limit,
    remaining: Math.max(0, policy.limit - record.count),
    resetAt: record.resetAt,
    retryAfterMs: 0,
    policy: policyName,
  };
}

function reset(policyName: RateLimitPolicyName, key: string) {
  rateLimitMap.delete(getRateLimitKey(policyName, key));
}

export function getIp(req: Request) {
  const forwardedFor = req.headers.get("x-forwarded-for");
  const ip =
    forwardedFor?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    req.headers.get("cf-connecting-ip") ||
    "127.0.0.1";

  return ip;
}

export function rateLimitResponse(result: RateLimitResult, message = "Too many requests") {
  return NextResponse.json(
    {
      error: message,
      retryAfter: getRetryAfterSeconds(result.retryAfterMs),
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(getRetryAfterSeconds(result.retryAfterMs)),
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": String(result.remaining),
        "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
      },
    }
  );
}

export function rateLimitPublicRequest(req: Request) {
  const result = consume(getIp(req), policies.public, "public");
  return result.allowed
    ? null
    : rateLimitResponse(result, "Too many requests. Please try again shortly.");
}

export function rateLimitPublicReadRequest(req: Request) {
  const result = consume(getIp(req), policies.publicRead, "publicRead");
  return result.allowed
    ? null
    : rateLimitResponse(result, "Too many requests. Please slow down polling.");
}

export function rateLimitAuthenticatedRequest(req: Request, userId: string) {
  const result = consume(userId || getIp(req), policies.authenticated, "authenticated");
  return result.allowed
    ? null
    : rateLimitResponse(result, "Too many requests. Please try again shortly.");
}

export function rateLimitAuthRequest(req: Request, account?: string | null) {
  const ipResult = consume(getIp(req), policies.authIp, "authIp");
  if (!ipResult.allowed) {
    return rateLimitResponse(ipResult, "Too many authentication attempts. Please wait before trying again.");
  }

  if (!account) {
    return null;
  }

  const accountResult = consume(
    normalizeAccountIdentifier(account),
    policies.authAccount,
    "authAccount"
  );

  return accountResult.allowed
    ? null
    : rateLimitResponse(accountResult, "Too many attempts for this account. Please wait before trying again.");
}

export function rateLimitAuthAccount(account: string) {
  const result = consume(
    normalizeAccountIdentifier(account),
    policies.authAccount,
    "authAccount"
  );

  return result.allowed
    ? null
    : rateLimitResponse(result, "Too many attempts for this account. Please wait before trying again.");
}

export function resetAuthAccountRateLimit(account: string) {
  reset("authAccount", normalizeAccountIdentifier(account));
}
