import type { RouteAgent } from "./RouteAgent";

/**
 * Builds the mandatory routing instructions injected into primary-agent requests.
 */
export class RoutingPrompt {
  /**
   * Stores the route agents offered to the main agent.
   *
   * @param agents - Route agents ordered from cheapest to most expensive.
   */
  constructor(private readonly agents: readonly RouteAgent[]) {}

  /**
   * Renders the full routing instruction block.
   *
   * @returns The system text listing the workflow, naming rule, and allowed agents.
   */
  render(): string {
    return [
      "## OpenRouter routing (mandatory)",
      "",
      "Route work through the OpenRouter subagents below to finish fast and cheap.",
      "",
      "1. Analyze the task first. Ask the user clarifying questions with the question tool whenever anything is ambiguous, and wait for the answers before routing.",
      "2. Split the work into the smallest subtasks that can run in parallel without affecting each other. For every work subtask, also plan one review subtask that checks its output for correctness and quality; start a review only after its work subtask reports back.",
      "3. For each subtask, choose the option with the lowest cost rank whose model and effort can handle it reliably. Reserve higher cost for harder reasoning, design, or review; never pay more when a cheaper option fits.",
      "4. Start every ready subtask at once with the subagent tool: pass the option's agent ID, a complete self-contained prompt, and a short description of the task only (no provider, model, effort, or dash).",
      "5. Do not block on the subagents. Stay free to continue the conversation with the user and follow their steering. To steer a running subagent, call subagent again with its sessionID. To stop one, call route_stop with its sessionID.",
      "6. Use each report as it arrives, start its review subtask, and fix or rerun work when a review finds issues.",
      "7. If a routed subagent runs out of usage or is rate-limited, the plugin retries it automatically on the next cheapest available option; do not restart it yourself.",
      "",
      "Allowed options (cost rank 0 is cheapest, 1000 is most expensive):",
      ...this.agents.map((agent) => agent.promptLine),
    ].join("\n");
  }
}
