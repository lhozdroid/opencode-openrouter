import { Plugin } from "@opencode/plugin";
import { RoutingPrompt } from "../domain/RoutingPrompt";
import type { RoutePool } from "../domain/RoutePool";

/**
 * Appends the routing instructions to primary-agent model requests.
 */
export class ContextInstruction {
  /**
   * Stores the route pool used to list currently available options.
   *
   * @param pool - Shared route pool ordered from cheapest to most expensive.
   */
  constructor(private readonly pool: RoutePool) {}

  /**
   * Installs a context hook that adds the routing prompt to primary agents only.
   *
   * @param ctx - OpenCode plugin context.
   * @returns Resolves when the hook is registered.
   */
  async install(ctx: Plugin.Context): Promise<void> {
    const listed = await ctx.agent.list();
    const primaryIds = new Set(
      listed.data.filter((agent) => agent.mode !== "subagent").map((agent) => agent.id as string),
    );
    await ctx.session.hook("context", (event) => {
      if (!primaryIds.has(event.agent)) {
        return;
      }
      const prompt = new RoutingPrompt(this.pool.available(Date.now())).render();
      event.system.push({ type: "text", text: prompt });
    });
  }
}
