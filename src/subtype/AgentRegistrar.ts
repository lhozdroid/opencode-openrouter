import { Agent, Model, Plugin, Provider } from "@opencode/plugin";
import type { RouteAgent } from "../domain/RouteAgent";

/**
 * Registers one model-pinned OpenCode subagent per route agent.
 */
export class AgentRegistrar {
  /**
   * Stores the route agents to register.
   *
   * @param agents - Route agents ordered from cheapest to most expensive.
   */
  constructor(private readonly agents: readonly RouteAgent[]) {}

  /**
   * Registers or updates every route agent through an agent transform.
   *
   * @param ctx - OpenCode plugin context.
   * @returns Resolves when the transform is installed.
   */
  async register(ctx: Plugin.Context): Promise<void> {
    await ctx.agent.transform((editor) => {
      for (const route of this.agents) {
        editor.update(route.id, (agent) => {
          agent.name = Agent.Name.make(route.label);
          agent.description = route.description;
          agent.mode = "subagent";
          agent.model = {
            providerID: Provider.ID.make(route.provider),
            id: Model.ID.make(route.model),
            ...(route.effort === undefined ? {} : { variant: Model.VariantID.make(route.effort) }),
          };
        });
      }
    });
  }
}
