import type { RouteFailure } from "../type/RouteFailure";

/**
 * Decides whether a provider failure should switch routes and for how long.
 */
export class FailurePolicy {
  /** Cooldown used for rate-limit failures without a provider retry hint. */
  private static readonly RATE_LIMIT_COOLDOWN_MS = 60_000;
  /** Cooldown used for exhausted quota, usage, budget, or auth failures. */
  private static readonly EXHAUSTED_COOLDOWN_MS = 30 * 60_000;
  /** Session error types that indicate a route is unavailable. */
  private static readonly EXHAUSTED_TYPES = new Set([
    "provider.quota",
    "provider.rate-limit",
    "provider.auth",
    "provider.free-limit",
    "provider.go-limit",
    "provider.go-active",
    "provider.go-access",
    "provider.budget-limit",
    "provider.model-budget-limit",
    "provider.chatgpt-limit",
    "provider.chatgpt-workspace-limit",
  ]);
  /** Session error types that should cool down the entire provider. */
  private static readonly PROVIDER_WIDE_TYPES = new Set([
    "provider.auth",
    "provider.free-limit",
    "provider.go-limit",
    "provider.go-active",
    "provider.go-access",
    "provider.budget-limit",
    "provider.chatgpt-limit",
    "provider.chatgpt-workspace-limit",
  ]);

  /**
   * Determines whether a failure means the route should be skipped.
   *
   * @param failure - Structured provider failure.
   * @returns True when the route is out of usage, rate-limited, or unauthorized.
   */
  static isExhausted(failure: RouteFailure): boolean {
    if (FailurePolicy.EXHAUSTED_TYPES.has(failure.type) || failure.type.includes("limit")) {
      return true;
    }
    if (![401, 402, 403, 429].includes(failure.status ?? 0)) {
      return false;
    }
    const detail = `${failure.message} ${failure.response?.body ?? ""}`;
    return /quota|usage|limit|rate|budget|credit|balance|exceed|auth/i.test(detail);
  }

  /**
   * Determines whether a failure applies to every route from the same provider.
   *
   * @param failure - Structured provider failure.
   * @returns True when the whole provider should be treated as unavailable.
   */
  static isProviderWide(failure: RouteFailure): boolean {
    return FailurePolicy.PROVIDER_WIDE_TYPES.has(failure.type);
  }

  /**
   * Computes how long a failed route should be skipped.
   *
   * @param failure - Structured provider failure.
   * @returns Cooldown duration in milliseconds.
   */
  static cooldownMs(failure: RouteFailure): number {
    if (typeof failure.retryAfterMs === "number" && Number.isFinite(failure.retryAfterMs) && failure.retryAfterMs > 0) {
      return failure.retryAfterMs;
    }
    if (failure.type === "provider.rate-limit") {
      return FailurePolicy.RATE_LIMIT_COOLDOWN_MS;
    }
    return FailurePolicy.EXHAUSTED_COOLDOWN_MS;
  }
}
