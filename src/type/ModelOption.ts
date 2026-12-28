/**
 * A validated allowed subagent model from the plugin options.
 *
 * @property provider - OpenCode provider ID.
 * @property model - OpenCode model ID.
 * @property effort - Optional model variant used as the reasoning effort.
 * @property cost - User-assigned cost rank from 0 (cheapest) to 1000 (most expensive).
 */
export interface ModelOption {
  readonly provider: string;
  readonly model: string;
  readonly effort?: string;
  readonly cost: number;
}
