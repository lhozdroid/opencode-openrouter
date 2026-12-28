import { Plugin } from "@opencode/plugin";
import type { RouteAgent } from "../domain/RouteAgent";

/**
 * Normalizes titles of child sessions created for routed subagents.
 */
export class SubagentTitleSync {
  private readonly agentsById: ReadonlyMap<string, RouteAgent>;

  /**
   * Stores the route agents indexed by agent ID.
   *
   * @param agents - Route agents registered by the plugin.
   */
  constructor(agents: readonly RouteAgent[]) {
    this.agentsById = new Map(agents.map((agent) => [agent.id, agent]));
  }

  /**
   * Subscribes to session creation events until the returned cleanup is called.
   *
   * @param ctx - OpenCode plugin context.
   * @returns A cleanup function that aborts the event subscription.
   */
  async install(ctx: Plugin.Context): Promise<Plugin.Cleanup> {
    const controller = new AbortController();
    void this.consume(ctx, controller.signal);
    return () => controller.abort();
  }

  /**
   * Consumes session creation events and normalizes matching child session titles.
   *
   * @param ctx - OpenCode plugin context.
   * @param signal - Abort signal that ends the subscription on cleanup.
   * @returns Resolves when the subscription ends.
   */
  private async consume(ctx: Plugin.Context, signal: AbortSignal): Promise<void> {
    try {
      for await (const event of ctx.event.subscribe({ types: ["session.created"], signal })) {
        void this.normalize(ctx, event.data);
      }
    } catch (error) {
      if (!signal.aborted) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`openrouter: session event subscription failed: ${message}`);
      }
    }
  }

  /**
   * Renames a routed child session to `<provider>/<model>[:<effort>] - <task description>`.
   *
   * @param ctx - OpenCode plugin context.
   * @param data - Created session event data.
   * @returns Resolves after any title update attempt.
   */
  private async normalize(
    ctx: Plugin.Context,
    data: { sessionID: string; parentID?: string; agent?: string; title?: string },
  ): Promise<void> {
    if (!data.parentID || !data.agent) {
      return;
    }
    const route = this.agentsById.get(data.agent);
    if (!route) {
      return;
    }
    try {
      let title = data.title;
      if (!title) {
        const session = await ctx.session.get({ sessionID: data.sessionID });
        title = session.title;
      }
      const next = route.titleFor(title);
      if (next !== title) {
        await ctx.session.update({ sessionID: data.sessionID, title: next });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`openrouter: failed to name subagent session ${data.sessionID}: ${message}`);
    }
  }
}
