import type { RouteFailure } from "../type/RouteFailure";
import { FailurePolicy } from "./FailurePolicy";
import type { RouteAgent } from "./RouteAgent";

/**
 * Tracks route availability and selects fallback options in cost order.
 */
export class RoutePool {
  private readonly agentsById: ReadonlyMap<string, RouteAgent>;
  private readonly routeUnavailableUntil = new Map<string, number>();
  private readonly providerUnavailableUntil = new Map<string, number>();

  /**
   * Stores the cost-sorted route agents.
   *
   * @param agents - Route agents ordered from cheapest to most expensive.
   */
  constructor(private readonly agents: readonly RouteAgent[]) {
    this.agentsById = new Map(agents.map((agent) => [agent.id, agent]));
  }

  /**
   * Returns the cost-sorted route agents.
   *
   * @returns All route agents from cheapest to most expensive.
   */
  get all(): readonly RouteAgent[] {
    return this.agents;
  }

  /**
   * Looks up a route agent by its agent ID.
   *
   * @param id - OpenCode agent ID.
   * @returns The matching route agent, or undefined when the ID is not routed.
   */
  get(id: string): RouteAgent | undefined {
    return this.agentsById.get(id);
  }

  /**
   * Returns route agents that are currently usable for new work.
   *
   * @param now - Current time in milliseconds since the epoch.
   * @returns Available route agents, or all agents when every option is cooling down.
   */
  available(now: number): readonly RouteAgent[] {
    const available = this.agents.filter((agent) => !this.isCooling(agent, now));
    return available.length > 0 ? available : this.agents;
  }

  /**
   * Picks the cheapest route agent that has not been attempted and is not cooling down.
   *
   * @param now - Current time in milliseconds since the epoch.
   * @param attempted - Route IDs already tried for the current session.
   * @returns The next route agent, or undefined when none remain.
   */
  next(now: number, attempted: ReadonlySet<string>): RouteAgent | undefined {
    return this.agents.find((agent) => !attempted.has(agent.id) && !this.isCooling(agent, now));
  }

  /**
   * Marks a route, and optionally its provider, unavailable for the failure cooldown.
   *
   * @param route - Route agent that failed.
   * @param failure - Structured provider failure.
   * @param now - Current time in milliseconds since the epoch.
   * @returns Nothing.
   */
  markFailed(route: RouteAgent, failure: RouteFailure, now: number): void {
    const until = now + FailurePolicy.cooldownMs(failure);
    this.routeUnavailableUntil.set(route.id, until);
    if (FailurePolicy.isProviderWide(failure)) {
      this.providerUnavailableUntil.set(route.provider, until);
    }
  }

  /**
   * Checks whether a route or its provider is still cooling down.
   *
   * @param route - Route agent to check.
   * @param now - Current time in milliseconds since the epoch.
   * @returns True while the route or provider remains unavailable.
   */
  private isCooling(route: RouteAgent, now: number): boolean {
    return (this.routeUnavailableUntil.get(route.id) ?? 0) > now || (this.providerUnavailableUntil.get(route.provider) ?? 0) > now;
  }
}
