import { describe, expect, test } from "vitest";
import { RouteAgent } from "../src/domain/RouteAgent";
import { RoutingPrompt } from "../src/domain/RoutingPrompt";

describe("RoutingPrompt", () => {
  test("lists allowed options in given order with their IDs and costs", () => {
    const used = new Set<string>();
    const agents = [
      RouteAgent.fromOption({ provider: "openai", model: "gpt-mini", cost: 100 }, used),
      RouteAgent.fromOption({ provider: "anthropic", model: "claude-sonnet", effort: "high", cost: 400 }, used),
    ];
    const text = new RoutingPrompt(agents).render();
    expect(text.indexOf("route-openai-gpt-mini")).toBeLessThan(text.indexOf("route-anthropic-claude-sonnet-high"));
    expect(text).toContain("openai/gpt-mini — cost 100");
    expect(text).toContain("anthropic/claude-sonnet:high — cost 400");
  });

  test("includes the required routing rules", () => {
    const agents = [RouteAgent.fromOption({ provider: "openai", model: "gpt-mini", cost: 100 }, new Set())];
    const text = new RoutingPrompt(agents).render();
    expect(text).toContain("question tool");
    expect(text).toContain("review subtask");
    expect(text).toContain("lowest cost rank");
    expect(text).toContain("`<provider>/<model>[:<effort>] - <task description>`");
    expect(text).toContain("route_stop");
    expect(text).toContain("Do not block");
  });
});
