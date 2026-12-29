import { describe, expect, test } from "vitest";
import { RouteAgent } from "../src/domain/RouteAgent";

describe("RouteAgent", () => {
  test("builds label, neutral agent ID, and model reference with effort", () => {
    const agent = RouteAgent.fromOption(
      { provider: "openrouter", model: "anthropic/claude-sonnet-5.5", effort: "high", cost: 250 },
      0,
    );
    expect(agent.label).toBe("openrouter/anthropic/claude-sonnet-5.5:high");
    expect(agent.id).toBe("option-1");
    expect(agent.modelRef).toEqual({ providerID: "openrouter", id: "anthropic/claude-sonnet-5.5", variant: "high" });
  });

  test("omits effort from label and model reference when absent", () => {
    const agent = RouteAgent.fromOption({ provider: "openai", model: "gpt-mini", cost: 100 }, 1);
    expect(agent.label).toBe("openai/gpt-mini");
    expect(agent.id).toBe("option-2");
    expect(agent.modelRef).toEqual({ providerID: "openai", id: "gpt-mini" });
  });

  test("keeps agent IDs unique by position", () => {
    const first = RouteAgent.fromOption({ provider: "openai", model: "gpt-mini", cost: 1 }, 0);
    const second = RouteAgent.fromOption({ provider: "openai", model: "gpt-mini", cost: 2 }, 1);
    expect(first.id).toBe("option-1");
    expect(second.id).toBe("option-2");
  });

  test("formats child session titles without duplicating the label", () => {
    const agent = RouteAgent.fromOption({ provider: "openai", model: "gpt-mini", effort: "low", cost: 100 }, 0);
    expect(agent.titleFor("Fix the parser")).toBe("openai/gpt-mini:low - Fix the parser");
    expect(agent.titleFor("Option 1: Fix the parser")).toBe("openai/gpt-mini:low - Fix the parser");
    expect(agent.titleFor("Option 1: openai/gpt-mini:low - Fix the parser")).toBe("openai/gpt-mini:low - Fix the parser");
    expect(agent.titleFor("Option 12: ")).toBe("openai/gpt-mini:low - subagent task");
    expect(agent.titleFor("Fix Option 1: parser")).toBe("openai/gpt-mini:low - Fix Option 1: parser");
    expect(agent.titleFor("openai/gpt-mini:low - Fix the parser")).toBe("openai/gpt-mini:low - Fix the parser");
    expect(agent.titleFor(undefined)).toBe("openai/gpt-mini:low - subagent task");
  });
});
