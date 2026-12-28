import { describe, expect, test } from "vitest";
import { RouteAgent } from "../src/domain/RouteAgent";
import { RoutingPrompt } from "../src/domain/RoutingPrompt";

describe("RoutingPrompt", () => {
  test("lists allowed options in given order with their IDs and costs", () => {
    const agents = [
      RouteAgent.fromOption({ provider: "openai", model: "gpt-mini", cost: 100 }, 0),
      RouteAgent.fromOption({ provider: "anthropic", model: "claude-sonnet", effort: "high", cost: 400 }, 1),
    ];
    const text = new RoutingPrompt(agents).render();
    expect(text.indexOf("option-1")).toBeLessThan(text.indexOf("option-2"));
    expect(text).toContain("openai/gpt-mini — cost 100");
    expect(text).toContain("anthropic/claude-sonnet:high — cost 400");
  });

  test("includes the required routing rules", () => {
    const agents = [RouteAgent.fromOption({ provider: "openai", model: "gpt-mini", cost: 100 }, 0)];
    const text = new RoutingPrompt(agents).render();
    expect(text).toContain("question tool");
    expect(text).toContain("review subtask");
    expect(text).toContain("lowest cost rank");
    expect(text).toContain("short description of the task only");
    expect(text).toContain("route_stop");
    expect(text).toContain("Do not block");
  });
});
