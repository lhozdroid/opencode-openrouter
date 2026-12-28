import type { ModelOption } from "../type/ModelOption";

/**
 * One model-pinned OpenCode subagent that the main agent can launch.
 */
export class RouteAgent {
  /**
   * Stores the derived route agent fields.
   *
   * @param id - Safe OpenCode agent ID.
   * @param label - Display label in `<provider>/<model>[:<effort>]` form.
   * @param cost - User-assigned cost rank.
   * @param provider - OpenCode provider ID.
   * @param model - OpenCode model ID.
   * @param effort - Optional model variant.
   */
  private constructor(
    readonly id: string,
    readonly label: string,
    readonly cost: number,
    readonly provider: string,
    readonly model: string,
    readonly effort: string | undefined,
  ) {}

  /**
   * Builds a route agent from a validated model option.
   *
   * @param option - Validated model option.
   * @param usedIds - Agent IDs already assigned; updated with the new ID.
   * @returns The route agent with a unique agent ID.
   */
  static fromOption(option: ModelOption, usedIds: Set<string>): RouteAgent {
    const label = `${option.provider}/${option.model}${option.effort ? `:${option.effort}` : ""}`;
    const baseId = ["route", RouteAgent.slug(option.provider), RouteAgent.slug(option.model), option.effort ? RouteAgent.slug(option.effort) : ""]
      .filter((part) => part.length > 0)
      .join("-");
    let id = baseId;
    let suffix = 2;
    while (usedIds.has(id)) {
      id = `${baseId}-${suffix}`;
      suffix += 1;
    }
    usedIds.add(id);
    return new RouteAgent(id, label, option.cost, option.provider, option.model, option.effort);
  }

  /**
   * Returns the model reference used to pin the subagent to this model and variant.
   *
   * @returns The OpenCode model reference.
   */
  get modelRef(): { providerID: string; id: string; variant?: string } {
    return this.effort === undefined
      ? { providerID: this.provider, id: this.model }
      : { providerID: this.provider, id: this.model, variant: this.effort };
  }

  /**
   * Returns the subagent catalog description shown to the main agent.
   *
   * @returns The catalog description with the label and cost rank.
   */
  get description(): string {
    return `OpenRouter option ${this.label}. Cost rank ${this.cost}/1000 (lower is cheaper). Pick it only when it can handle the subtask.`;
  }

  /**
   * Returns the routing prompt line for this option.
   *
   * @returns A single bullet line with agent ID, label, and cost rank.
   */
  get promptLine(): string {
    return `- \`${this.id}\` — ${this.label} — cost ${this.cost}`;
  }

  /**
   * Returns the child session title for a task, already prefixed with this route label.
   *
   * @param title - Current child session title or task description.
   * @returns The title in `<label> - <task description>` form.
   */
  titleFor(title: string | undefined): string {
    const prefix = `${this.label} - `;
    const task = (title ?? "").trim();
    if (task.startsWith(prefix)) {
      return task;
    }
    return `${prefix}${task.length > 0 ? task : "subagent task"}`;
  }

  /**
   * Converts text into a lowercase kebab-case identifier fragment.
   *
   * @param value - Raw text such as a provider or model ID.
   * @returns The slug fragment without leading or trailing hyphens.
   */
  private static slug(value: string): string {
    return value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }
}
