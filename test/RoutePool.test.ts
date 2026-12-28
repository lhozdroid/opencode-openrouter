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
    RouteAgent.fromOption({ provider: "openai", model: "gpt-mini", cost: 100 }, 0),
    RouteAgent.fromOption({ provider: "openai", model: "gpt-big", cost: 200 }, 1),
    RouteAgent.fromOption({ provider: "anthropic", model: "claude-haiku", cost: 300 }, 2),
  ]);
}

describe("RoutePool", () => {
  test("skips a failed route until its cooldown expires", () => {
    const pool = createPool();
    const mini = pool.get("option-1");
    expect(mini).toBeDefined();
    pool.markFailed(
      mini!,
      { type: "provider.rate-limit", message: "slow down", status: 429, retryAfterMs: 500 },
      1_000,
    );
    expect(pool.next(1_200, new Set(["option-1"]))?.id).toBe("option-2");
    expect(pool.next(1_600, new Set())?.id).toBe("option-1");
  });

  test("cools down every route from a provider on provider-wide failures", () => {
    const pool = createPool();
    const mini = pool.get("option-1");
    expect(mini).toBeDefined();
    pool.markFailed(mini!, { type: "provider.auth", message: "invalid key", status: 401 }, 1_000);
    expect(pool.available(2_000).map((route) => route.id)).toEqual(["option-3"]);
    expect(pool.next(2_000, new Set(["option-1"]))?.id).toBe("option-3");
  });

  test("falls back to all options in the prompt when every route is cooling down", () => {
    const pool = createPool();
    for (const route of pool.all) {
      pool.markFailed(route, { type: "provider.quota", message: "out of usage", status: 402 }, 1_000);
    }
    expect(pool.available(2_000).map((route) => route.id)).toEqual(["option-1", "option-2", "option-3"]);
    expect(pool.next(2_000, new Set(["option-1"]))).toBeUndefined();
  });
});
