import { describe, expect, test } from "vitest";
import { RouterConfig } from "../src/domain/RouterConfig";

describe("RouterConfig", () => {
  test("parses and sorts models from cheapest to most expensive", () => {
    const config = RouterConfig.fromOptions({
      models: [
        { provider: "anthropic", model: "claude-sonnet", effort: "high", cost: 400 },
        { provider: "openai", model: "gpt-mini", cost: 100 },
      ],
    });
    expect(config.models).toEqual([
      { provider: "openai", model: "gpt-mini", cost: 100 },
      { provider: "anthropic", model: "claude-sonnet", effort: "high", cost: 400 },
    ]);
  });

  test("trims strings and accepts boundary costs", () => {
    const config = RouterConfig.fromOptions({
      models: [{ provider: " openai ", model: " gpt-mini ", effort: " low ", cost: 0 }],
    });
    expect(config.models).toEqual([{ provider: "openai", model: "gpt-mini", effort: "low", cost: 0 }]);
  });

  test("rejects missing or empty models", () => {
    expect(() => RouterConfig.fromOptions({})).toThrow("non-empty array");
    expect(() => RouterConfig.fromOptions({ models: [] })).toThrow("non-empty array");
  });

  test("rejects invalid entries", () => {
    expect(() => RouterConfig.fromOptions({ models: ["x"] })).toThrow("must be an object");
    expect(() => RouterConfig.fromOptions({ models: [{ provider: "", model: "m", cost: 1 }] })).toThrow("provider");
    expect(() => RouterConfig.fromOptions({ models: [{ provider: "p", model: "m", cost: -1 }] })).toThrow("0 to 1000");
    expect(() => RouterConfig.fromOptions({ models: [{ provider: "p", model: "m", cost: 1001 }] })).toThrow("0 to 1000");
    expect(() => RouterConfig.fromOptions({ models: [{ provider: "p", model: "m", effort: "", cost: 5 }] })).toThrow("effort");
  });
});
