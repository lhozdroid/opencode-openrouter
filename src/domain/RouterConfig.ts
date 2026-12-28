import type { PluginOptions } from "@opencode/plugin";
import type { ModelOption } from "../type/ModelOption";

/**
 * Validated, cost-sorted list of allowed subagent models.
 */
export class RouterConfig {
  /**
   * Stores the validated model options.
   *
   * @param entries - Validated model options sorted by cost.
   */
  private constructor(private readonly entries: readonly ModelOption[]) {}

  /**
   * Parses plugin options into a router configuration.
   *
   * @param options - Raw plugin options from `opencode.json(c)`.
   * @returns A configuration with models sorted from cheapest to most expensive.
   * @throws {Error} When `models` is missing, empty, or contains an invalid entry.
   */
  static fromOptions(options: PluginOptions): RouterConfig {
    const raw = options.models;
    if (!Array.isArray(raw) || raw.length === 0) {
      throw new Error("openrouter: options.models must be a non-empty array");
    }
    const entries = raw.map((item, index) => RouterConfig.parseOption(item, index));
    entries.sort((left, right) => left.cost - right.cost);
    return new RouterConfig(entries);
  }

  /**
   * Returns the allowed model options ordered from cheapest to most expensive.
   *
   * @returns The sorted model options.
   */
  get models(): readonly ModelOption[] {
    return this.entries;
  }

  /**
   * Validates one raw model entry.
   *
   * @param raw - Raw entry from `options.models`.
   * @param index - Position of the entry for error messages.
   * @returns The validated model option.
   * @throws {Error} When any field is missing or invalid.
   */
  private static parseOption(raw: unknown, index: number): ModelOption {
    const where = `openrouter: options.models[${index}]`;
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
      throw new Error(`${where} must be an object`);
    }
    const record = raw as Record<string, unknown>;
    const provider = RouterConfig.requireString(record.provider, `${where}.provider`);
    const model = RouterConfig.requireString(record.model, `${where}.model`);
    const cost = RouterConfig.requireCost(record.cost, `${where}.cost`);
    const effort = record.effort;
    if (effort === undefined) {
      return { provider, model, cost };
    }
    return { provider, model, effort: RouterConfig.requireString(effort, `${where}.effort`), cost };
  }

  /**
   * Validates a required non-empty string field.
   *
   * @param value - Raw field value.
   * @param where - Field path for error messages.
   * @returns The trimmed string value.
   * @throws {Error} When the value is not a non-empty string.
   */
  private static requireString(value: unknown, where: string): string {
    if (typeof value !== "string" || value.trim().length === 0) {
      throw new Error(`${where} must be a non-empty string`);
    }
    return value.trim();
  }

  /**
   * Validates a cost rank.
   *
   * @param value - Raw cost value.
   * @param where - Field path for error messages.
   * @returns The cost rank.
   * @throws {Error} When the value is not a finite number between 0 and 1000.
   */
  private static requireCost(value: unknown, where: string): number {
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1000) {
      throw new Error(`${where} must be a number from 0 to 1000`);
    }
    return value;
  }
}
