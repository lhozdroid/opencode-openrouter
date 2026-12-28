import { Plugin } from "@opencode/plugin";
import { RouteAgent } from "../domain/RouteAgent";
import { RouterConfig } from "../domain/RouterConfig";
import { AgentRegistrar } from "./AgentRegistrar";
import { ContextInstruction } from "./ContextInstruction";
import { RouteStopTool } from "./RouteStopTool";
import { SubagentTitleSync } from "./SubagentTitleSync";

/**
 * Wires the OpenRouter configuration into agents, instructions, stop tool, and session naming.
 */
export class OpenRouterPlugin {
  /**
   * Loads the plugin into an OpenCode server.
   *
   * @param ctx - OpenCode plugin context.
   * @returns A cleanup function that stops the session event subscription.
   * @throws {Error} When the plugin options are invalid.
   */
  async setup(ctx: Plugin.Context): Promise<Plugin.Cleanup> {
    const config = RouterConfig.fromOptions(ctx.options);
    const usedIds = new Set<string>();
    const agents = config.models.map((option) => RouteAgent.fromOption(option, usedIds));
    await new AgentRegistrar(agents).register(ctx);
    await new ContextInstruction(agents).install(ctx);
    await new RouteStopTool(agents).install(ctx);
    return await new SubagentTitleSync(agents).install(ctx);
  }
}
