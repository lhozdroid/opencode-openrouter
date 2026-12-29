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
   * @param position - Zero-based position in the cost-sorted model list.
   * @returns The route agent with a neutral `option-<n>` agent ID.
   */
  static fromOption(option: ModelOption, position: number): RouteAgent {
    const label = `${option.provider}/${option.model}${option.effort ? `:${option.effort}` : ""}`;
    return new RouteAgent(`option-${position + 1}`, label, option.cost, option.provider, option.model, option.effort);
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
    const task = (title ?? "").trim().replace(/^Option \d+:\s*/i, "");
    if (task.startsWith(prefix)) {
      return task;
    }
    return `${prefix}${task.length > 0 ? task : "subagent task"}`;
  }
}
