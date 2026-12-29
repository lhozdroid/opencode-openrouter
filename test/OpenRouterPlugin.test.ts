import { describe, expect, test } from "vitest";
import type { Plugin } from "@opencode/plugin";
import { OpenRouterPlugin } from "../src/subtype/OpenRouterPlugin";

type ContextHook = (event: { agent: string; system: Array<{ type: string; text: string }> }) => void;
type RetryHook = (event: {
  sessionID: string;
  agent: string;
  model: { providerID: string; id: string; variant?: string };
  error: { type: string; message: string; status?: number; response?: { body: string }; retryAfterMs?: number };
  attempt: number;
  decision: { retry: false } | { retry: true; delay: number };
}) => Promise<void> | void;
type Tool = {
  name: string;
  execute: (input: unknown, context: unknown) => Promise<{ content?: string }>;
};

/**
 * Builds a fake plugin context that records registrations.
 * @returns The fake context plus captured hook, tool, and session store.
 */
function createFakeContext() {
  const agents = new Map<string, any>();
  let contextHook: ContextHook | undefined;
  let retryHook: RetryHook | undefined;
  let tool: Tool | undefined;
  const sessions = new Map<string, any>();
  const interrupted: string[] = [];
  const switchedModels: Array<{ sessionID: string; model: any }> = [];
  const switchedAgents: Array<{ sessionID: string; agent: string }> = [];
  const updatedSessions: unknown[] = [];

  const ctx = {
    options: {
      models: [
        { provider: "anthropic", model: "claude-sonnet", effort: "high", cost: 400 },
        { provider: "openai", model: "gpt-mini", cost: 100 },
      ],
    },
    agent: {
      transform: async (callback: (editor: unknown) => void) => {
        callback({
          update: (id: string, update: (agent: any) => void) => {
            const agent = agents.get(id) ?? {
              id,
              name: "",
              request: {},
              mode: "primary",
              hidden: false,
              permissions: [],
            };
            update(agent);
            agents.set(id, agent);
          },
          list: () => [...agents.values()],
          get: (id: string) => agents.get(id),
          default: () => undefined,
          remove: () => undefined,
        });
        return { dispose: async () => undefined };
      },
      list: async () => ({
        data: [{ id: "build", mode: "primary" }, ...agents.values()],
      }),
    },
    session: {
      hook: async (name: string, callback: ContextHook | RetryHook) => {
        if (name === "context") {
          contextHook = callback as ContextHook;
        }
        if (name === "retry") {
          retryHook = callback as RetryHook;
        }
        return { dispose: async () => undefined };
      },
      get: async ({ sessionID }: { sessionID: string }) => sessions.get(sessionID),
      interrupt: async ({ sessionID }: { sessionID: string }) => {
        interrupted.push(sessionID);
        return { interrupted: true };
      },
      update: async (input: unknown) => { updatedSessions.push(input); },
      switchModel: async (input: { sessionID: string; model: any }) => {
        switchedModels.push(input);
      },
      switchAgent: async (input: { sessionID: string; agent: string }) => {
        switchedAgents.push(input);
      },
    },
    tool: {
      transform: async (callback: (editor: unknown) => void) => {
        callback({
          add: (definition: Tool) => {
            tool = definition;
          },
          list: () => [],
          get: () => undefined,
          namespace: () => undefined,
          update: () => undefined,
          remove: () => undefined,
        });
        return { dispose: async () => undefined };
      },
    },
    event: {
      subscribe: async function* () {
        await new Promise<void>(() => undefined);
      },
    },
  } as unknown as Plugin.Context;

  return {
    ctx,
    agents,
    sessions,
    interrupted,
    switchedModels,
    switchedAgents,
    updatedSessions,
    getHook: () => contextHook,
    getRetryHook: () => retryHook,
    getTool: () => tool,
  };
}

describe("OpenRouterPlugin", () => {
  test("registers pinned subagents, context hook, and stop tool", async () => {
    const fake = createFakeContext();
    await new OpenRouterPlugin().setup(fake.ctx);

    const cheap = fake.agents.get("openai/gpt-mini");
    expect(cheap?.mode).toBe("subagent");
    expect(cheap?.name).toBe("openai/gpt-mini");
    expect(cheap?.model.providerID).toBe("openai");
    expect(cheap?.model.id).toBe("gpt-mini");
    expect(cheap?.model.variant).toBeUndefined();

    const expensive = fake.agents.get("anthropic/claude-sonnet:high");
    expect(expensive?.name).toBe("anthropic/claude-sonnet:high");
    expect(expensive?.model.variant).toBe("high");

    const hook = fake.getHook();
    expect(hook).toBeDefined();
    const primaryEvent = { agent: "build", system: [] as Array<{ type: string; text: string }> };
    hook?.(primaryEvent);
    expect(primaryEvent.system).toHaveLength(1);
    expect(primaryEvent.system[0]?.text).toContain("openai/gpt-mini");

    const subagentEvent = { agent: "openai/gpt-mini", system: [] as Array<{ type: string; text: string }> };
    hook?.(subagentEvent);
    expect(subagentEvent.system).toHaveLength(0);

    expect(fake.getTool()?.name).toBe("route_stop");
  });

  test("route_stop only interrupts routed child sessions", async () => {
    const fake = createFakeContext();
    await new OpenRouterPlugin().setup(fake.ctx);
    fake.sessions.set("parent", { id: "parent", agent: "build" });
    fake.sessions.set("child", { id: "child", parentID: "parent", agent: "openai/gpt-mini" });
    const tool = fake.getTool();
    const run = (sessionID: string) => tool?.execute({ sessionID }, {});

    const refused = await run("parent");
    expect(refused?.content).toContain("Refused");
    const stopped = await run("child");
    expect(stopped?.content).toContain("Stopped routed subagent session child");
    expect(fake.interrupted).toEqual(["child"]);
  });

  test("retries a quota-failed routed session on the next cheapest route", async () => {
    const fake = createFakeContext();
    await new OpenRouterPlugin().setup(fake.ctx);
    const retry = fake.getRetryHook();
    expect(retry).toBeDefined();
    const event = {
      sessionID: "child",
      agent: "openai/gpt-mini",
      model: { providerID: "openai", id: "gpt-mini" },
      error: { type: "provider.quota", message: "usage limit reached", status: 402 },
      attempt: 1,
      decision: { retry: false } as { retry: false } | { retry: true; delay: number },
    };
    await retry?.(event);
    expect(event.decision).toEqual({ retry: true, delay: 0 });
    expect(fake.switchedModels).toEqual([
      { sessionID: "child", model: { providerID: "anthropic", id: "claude-sonnet", variant: "high" } },
    ]);
    expect(fake.switchedAgents).toEqual([{ sessionID: "child", agent: "anthropic/claude-sonnet:high" }]);
    expect(fake.updatedSessions).toEqual([]);

    const exhausted = {
      ...event,
      agent: "anthropic/claude-sonnet:high",
      decision: { retry: false } as { retry: false } | { retry: true; delay: number },
    };
    await retry?.(exhausted);
    expect(exhausted.decision).toEqual({ retry: false });
    expect(fake.switchedAgents).toHaveLength(1);
  });

  test("fails setup on invalid options", async () => {
    const fake = createFakeContext();
    (fake.ctx.options as { models: unknown }).models = [];
    await expect(new OpenRouterPlugin().setup(fake.ctx)).rejects.toThrow("non-empty array");
  });

  test("rejects duplicate route labels", async () => {
    const fake = createFakeContext();
    (fake.ctx.options as { models: unknown }).models = [
      { provider: "openai", model: "gpt-mini", cost: 100 },
      { provider: "openai", model: "gpt-mini", cost: 200 },
    ];
    await expect(new OpenRouterPlugin().setup(fake.ctx)).rejects.toThrow("unique provider/model/effort labels");
  });
});
