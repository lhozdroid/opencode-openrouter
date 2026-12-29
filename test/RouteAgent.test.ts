import { describe, expect, test } from "vitest";
import { RouteAgent } from "../src/domain/RouteAgent";

describe("RouteAgent", () => {
  test("builds label, agent ID, and model reference with effort", () => {
    const agent = RouteAgent.fromOption(
      { provider: "openrouter", model: "anthropic/claude-sonnet-5.5", effort: "high", cost: 250 },
    );
    expect(agent.label).toBe("openrouter/anthropic/claude-sonnet-5.5:high");
    expect(agent.id).toBe("openrouter/anthropic/claude-sonnet-5.5:high");
    expect(agent.modelRef).toEqual({ providerID: "openrouter", id: "anthropic/claude-sonnet-5.5", variant: "high" });
  });

  test("omits effort from label and model reference when absent", () => {
    const agent = RouteAgent.fromOption({ provider: "openai", model: "gpt-mini", cost: 100 });
    expect(agent.label).toBe("openai/gpt-mini");
    expect(agent.id).toBe("openai/gpt-mini");
    expect(agent.modelRef).toEqual({ providerID: "openai", id: "gpt-mini" });
  });
});
