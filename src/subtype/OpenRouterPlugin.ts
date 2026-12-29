import { Plugin } from "@opencode/plugin";
import { RouteAgent } from "../domain/RouteAgent";
import { RoutePool } from "../domain/RoutePool";
import { RouterConfig } from "../domain/RouterConfig";
import { AgentRegistrar } from "./AgentRegistrar";
import { ContextInstruction } from "./ContextInstruction";
import { RouteFallback } from "./RouteFallback";
import { RouteStopTool } from "./RouteStopTool";

/**
 * Wires the OpenRouter configuration into agents, instructions, stop tool, and fallback.
 */
export class OpenRouterPlugin {
  /**
   * Loads the plugin into an OpenCode server.
   *
   * @param ctx - OpenCode plugin context.
   * @returns A cleanup function that stops the fallback hook.
   * @throws {Error} When the plugin options are invalid.
   */
  async setup(ctx: Plugin.Context): Promise<Plugin.Cleanup> {
    const config = RouterConfig.fromOptions(ctx.options);
    const agents = config.models.map((option) => RouteAgent.fromOption(option));
    if (new Set(agents.map((agent) => agent.id)).size !== agents.length) {
      throw new Error("openrouter: model options must have unique provider/model/effort labels");
    }
    const pool = new RoutePool(agents);
    await new AgentRegistrar(agents).register(ctx);
    await new ContextInstruction(pool).install(ctx);
    await new RouteStopTool(agents).install(ctx);
    const stopFallback = await new RouteFallback(pool).install(ctx);
    return async () => {
      await stopFallback();
    };
  }
}
