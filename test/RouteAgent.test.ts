import { describe, expect, test } from "vitest";
import { RouteAgent } from "../src/domain/RouteAgent";

describe("RouteAgent", () => {
  test("builds label, agent ID, and model reference with effort", () => {
    const agent = RouteAgent.fromOption(
      { provider: "openrouter", model: "anthropic/claude-sonnet-5.5", effort: "high", cost: 250 },
      new Set(),
    );
    expect(agent.label).toBe("openrouter/anthropic/claude-sonnet-5.5:high");
    expect(agent.id).toBe("route-openrouter-anthropic-claude-sonnet-5-5-high");
    expect(agent.modelRef).toEqual({ providerID: "openrouter", id: "anthropic/claude-sonnet-5.5", variant: "high" });
  });

  test("omits effort from label and model reference when absent", () => {
    const agent = RouteAgent.fromOption({ provider: "openai", model: "gpt-mini", cost: 100 }, new Set());
    expect(agent.label).toBe("openai/gpt-mini");
    expect(agent.id).toBe("route-openai-gpt-mini");
    expect(agent.modelRef).toEqual({ providerID: "openai", id: "gpt-mini" });
  });

  test("keeps agent IDs unique", () => {
    const used = new Set<string>();
    const first = RouteAgent.fromOption({ provider: "openai", model: "gpt-mini", cost: 1 }, used);
    const second = RouteAgent.fromOption({ provider: "openai", model: "gpt-mini", cost: 2 }, used);
    expect(first.id).toBe("route-openai-gpt-mini");
    expect(second.id).toBe("route-openai-gpt-mini-2");
  });

  test("formats child session titles without duplicating the label", () => {
    const agent = RouteAgent.fromOption({ provider: "openai", model: "gpt-mini", effort: "low", cost: 100 }, new Set());
    expect(agent.titleFor("Fix the parser")).toBe("openai/gpt-mini:low - Fix the parser");
    expect(agent.titleFor("openai/gpt-mini:low - Fix the parser")).toBe("openai/gpt-mini:low - Fix the parser");
    expect(agent.titleFor(undefined)).toBe("openai/gpt-mini:low - subagent task");
  });
});
