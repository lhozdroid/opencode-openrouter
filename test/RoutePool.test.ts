import { describe, expect, test } from "vitest";
import { RouteAgent } from "../src/domain/RouteAgent";
import { RoutePool } from "../src/domain/RoutePool";

/**
 * Builds a three-route pool with two OpenAI routes and one Anthropic route.
 *
 * @returns The route pool ordered cheapest first.
 */
function createPool(): RoutePool {
  return new RoutePool([
    RouteAgent.fromOption({ provider: "openai", model: "gpt-mini", cost: 100 }),
    RouteAgent.fromOption({ provider: "openai", model: "gpt-big", cost: 200 }),
    RouteAgent.fromOption({ provider: "anthropic", model: "claude-haiku", cost: 300 }),
  ]);
}

describe("RoutePool", () => {
  test("skips a failed route until its cooldown expires", () => {
    const pool = createPool();
    const mini = pool.get("openai/gpt-mini");
    expect(mini).toBeDefined();
    pool.markFailed(
      mini!,
      { type: "provider.rate-limit", message: "slow down", status: 429, retryAfterMs: 500 },
      1_000,
    );
    expect(pool.next(1_200, new Set(["openai/gpt-mini"]))?.id).toBe("openai/gpt-big");
    expect(pool.next(1_600, new Set())?.id).toBe("openai/gpt-mini");
  });

  test("cools down every route from a provider on provider-wide failures", () => {
    const pool = createPool();
    const mini = pool.get("openai/gpt-mini");
    expect(mini).toBeDefined();
    pool.markFailed(mini!, { type: "provider.auth", message: "invalid key", status: 401 }, 1_000);
    expect(pool.available(2_000).map((route) => route.id)).toEqual(["anthropic/claude-haiku"]);
    expect(pool.next(2_000, new Set(["openai/gpt-mini"]))?.id).toBe("anthropic/claude-haiku");
  });

  test("falls back to all options in the prompt when every route is cooling down", () => {
    const pool = createPool();
    for (const route of pool.all) {
      pool.markFailed(route, { type: "provider.quota", message: "out of usage", status: 402 }, 1_000);
    }
    expect(pool.available(2_000).map((route) => route.id)).toEqual(["openai/gpt-mini", "openai/gpt-big", "anthropic/claude-haiku"]);
    expect(pool.next(2_000, new Set(["openai/gpt-mini"]))).toBeUndefined();
  });
});
