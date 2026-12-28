import { Plugin } from "@opencode/plugin";
import type { RouteAgent } from "../domain/RouteAgent";

/**
 * Registers the `route_stop` tool that stops a running routed subagent.
 */
export class RouteStopTool {
  private readonly routeIds: ReadonlySet<string>;

  /**
   * Stores the route agents that may be stopped with the tool.
   *
   * @param agents - Route agents registered by the plugin.
   */
  constructor(agents: readonly RouteAgent[]) {
    this.routeIds = new Set(agents.map((agent) => agent.id));
  }

  /**
   * Registers the `route_stop` tool.
   *
   * @param ctx - OpenCode plugin context.
   * @returns Resolves when the tool is registered.
   */
  async install(ctx: Plugin.Context): Promise<void> {
    await ctx.tool.transform((editor) => {
      editor.add({
        name: "route_stop",
        description:
          "Stop a running OpenRouter subagent. Pass the child sessionID returned by the subagent tool. Only routed subagent child sessions can be stopped.",
        input: {
          type: "object",
          properties: {
            sessionID: { type: "string", description: "Child session ID returned by the subagent tool." },
          },
          required: ["sessionID"],
          additionalProperties: false,
        },
        execute: async (input) => {
          const { sessionID } = input as { sessionID: string };
          return await this.stop(ctx, sessionID);
        },
      });
    });
  }

  /**
   * Interrupts a routed child session after verifying that it belongs to one of this plugin's subagents.
   *
   * @param ctx - OpenCode plugin context.
   * @param sessionID - Session ID supplied to the tool.
   * @returns A tool result describing whether the session was stopped.
   */
  private async stop(ctx: Plugin.Context, sessionID: string): Promise<{ content: string }> {
    try {
      const session = await ctx.session.get({ sessionID });
      const agentId = session.agent as string | undefined;
      if (!session.parentID || !agentId || !this.routeIds.has(agentId)) {
        return { content: `Refused: session ${sessionID} is not a routed subagent session.` };
      }
      const result = await ctx.session.interrupt({ sessionID, resume: false });
      return {
        content: result.interrupted
          ? `Stopped routed subagent session ${sessionID}.`
          : `Routed subagent session ${sessionID} was not running.`,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { content: `Failed to stop session ${sessionID}: ${message}` };
    }
  }
}
