import { Plugin } from "@opencode/plugin";
import type { RouteAgent } from "../domain/RouteAgent";
import { RoutingPrompt } from "../domain/RoutingPrompt";

/**
 * Appends the routing instructions to primary-agent model requests.
 */
export class ContextInstruction {
  /**
   * Stores the route agents offered in the instructions.
   *
   * @param agents - Route agents ordered from cheapest to most expensive.
   */
  constructor(private readonly agents: readonly RouteAgent[]) {}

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
    const prompt = new RoutingPrompt(this.agents).render();
    await ctx.session.hook("context", (event) => {
      if (!primaryIds.has(event.agent)) {
        return;
      }
      event.system.push({ type: "text", text: prompt });
    });
  }
}
