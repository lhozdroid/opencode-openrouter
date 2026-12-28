/**
 * Structured provider failure passed to the routing fallback policy.
 *
 * @property type - OpenCode session error type.
 * @property message - Human-readable error message.
 * @property status - Optional HTTP status code.
 * @property response - Optional response body from the provider.
 * @property retryAfterMs - Optional provider-requested retry delay in milliseconds.
 */
export interface RouteFailure {
  readonly type: string;
  readonly message: string;
  readonly status?: number | undefined;
  readonly response?: { readonly body: string } | undefined;
  readonly retryAfterMs?: number | undefined;
}
