import { Plugin } from "@opencode/plugin";
import { FailurePolicy } from "../domain/FailurePolicy";
import type { RouteAgent } from "../domain/RouteAgent";
import type { RoutePool } from "../domain/RoutePool";
import type { RouteFailure } from "../type/RouteFailure";

/**
 * Retry event payload used to switch a routed session to a cheaper available model.
 */
interface RetryEvent {
  readonly sessionID: string;
  readonly agent: string;
  readonly error: RouteFailure;
  decision: { retry: false } | { retry: true; delay: number };
}

/**
 * Retries routed sessions on the next cheapest available route when a model runs out.
 */
export class RouteFallback {
  private readonly attemptedBySession = new Map<string, Set<string>>();

  /**
   * Stores the route pool used for availability tracking and fallback selection.
   *
   * @param pool - Shared route pool ordered from cheapest to most expensive.
   */
  constructor(private readonly pool: RoutePool) {}

  /**
   * Installs the retry hook and clears attempted-route tracking after successful runs.
   *
   * @param ctx - OpenCode plugin context.
   * @returns A cleanup function that disposes the hook and stops event consumption.
   */
  async install(ctx: Plugin.Context): Promise<Plugin.Cleanup> {
    const controller = new AbortController();
    void this.consume(ctx, controller.signal);
    const registration = await ctx.session.hook("retry", async (event) => {
      await this.handle(ctx, event);
    });
    return async () => {
      controller.abort();
      await registration.dispose();
    };
  }

  /**
   * Switches a failed routed session to the next available route and retries immediately.
   *
   * @param ctx - OpenCode plugin context.
   * @param event - Retry hook payload; its decision is mutated to request a retry.
   * @returns Resolves after the switch or decision update completes.
   */
  private async handle(ctx: Plugin.Context, event: RetryEvent): Promise<void> {
    const failed = this.pool.get(event.agent);
    if (!failed || !FailurePolicy.isExhausted(event.error)) {
      return;
    }
    const attempted = this.attemptedFor(event.sessionID);
    attempted.add(failed.id);
    const now = Date.now();
    this.pool.markFailed(failed, event.error, now);
    const next = this.pool.next(now, attempted);
    if (!next) {
      event.decision = { retry: false };
      return;
    }
    try {
      await ctx.session.switchModel({ sessionID: event.sessionID, model: next.modelRef });
      await ctx.session.switchAgent({ sessionID: event.sessionID, agent: next.id });
    } catch (error) {
      event.decision = { retry: false };
      const message = error instanceof Error ? error.message : String(error);
      console.error(`openrouter: failed to switch session ${event.sessionID} to ${next.id}: ${message}`);
      return;
    }
    await this.retitle(ctx, event.sessionID, failed, next);
    event.decision = { retry: true, delay: 0 };
  }

  /**
   * Renames the child session to reflect its new route while keeping the task text.
   *
   * @param ctx - OpenCode plugin context.
   * @param sessionID - Routed child session ID.
   * @param failed - Route that was abandoned.
   * @param next - Route that replaced it.
   * @returns Resolves after the best-effort title update.
   */
  private async retitle(ctx: Plugin.Context, sessionID: string, failed: RouteAgent, next: RouteAgent): Promise<void> {
    try {
      const session = await ctx.session.get({ sessionID });
      const title = session.title;
      if (!title) {
        return;
      }
      const prefix = `${failed.label} - `;
      const task = title.startsWith(prefix) ? title.slice(prefix.length) : title;
      await ctx.session.update({ sessionID, title: next.titleFor(task) });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`openrouter: failed to retitle session ${sessionID}: ${message}`);
    }
  }

  /**
   * Returns the attempted-route set for one session, creating it on first use.
   *
   * @param sessionID - Session ID that is retrying.
   * @returns The mutable set of route IDs already tried for the session.
   */
  private attemptedFor(sessionID: string): Set<string> {
    const existing = this.attemptedBySession.get(sessionID);
    if (existing) {
      return existing;
    }
    const created = new Set<string>();
    this.attemptedBySession.set(sessionID, created);
    return created;
  }

  /**
   * Subscribes to successful executions and forgets their attempted-route sets.
   *
   * @param ctx - OpenCode plugin context.
   * @param signal - Abort signal that ends the subscription on cleanup.
   * @returns Resolves when the subscription ends.
   */
  private async consume(ctx: Plugin.Context, signal: AbortSignal): Promise<void> {
    try {
      for await (const event of ctx.event.subscribe({ types: ["session.execution.succeeded"], signal })) {
        this.attemptedBySession.delete(event.data.sessionID);
      }
    } catch (error) {
      if (!signal.aborted) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`openrouter: fallback event subscription failed: ${message}`);
      }
    }
  }
}
