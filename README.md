<div align="center">

# OpenRouter

### Cost-aware subagent routing for OpenCode V2

Route work through the cheapest capable model and effort, run independent subtasks in parallel, and stay in control while they work.

[![GitHub stars](https://img.shields.io/github/stars/lhozdroid/opencode-openrouter?style=flat-square&logo=github)](https://github.com/lhozdroid/opencode-openrouter/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/lhozdroid/opencode-openrouter?style=flat-square&logo=github)](https://github.com/lhozdroid/opencode-openrouter/forks)
[![GitHub release](https://img.shields.io/github/v/release/lhozdroid/opencode-openrouter?style=flat-square)](https://github.com/lhozdroid/opencode-openrouter/releases)
[![Last commit](https://img.shields.io/github/last-commit/lhozdroid/opencode-openrouter?style=flat-square&logo=git)](https://github.com/lhozdroid/opencode-openrouter/commits/master)
[![License](https://img.shields.io/github/license/lhozdroid/opencode-openrouter?style=flat-square)](LICENSE)

[![OpenCode V2](https://img.shields.io/badge/OpenCode-2.x-6E56CF?style=flat-square)](https://opencode.ai/docs/)
[![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](tsconfig.json)
[![pnpm](https://img.shields.io/badge/pnpm-11-F69220?style=flat-square&logo=pnpm&logoColor=white)](https://pnpm.io/)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen?style=flat-square)](https://github.com/lhozdroid/opencode-openrouter/pulls)
[![GitHub issues](https://img.shields.io/github/issues/lhozdroid/opencode-openrouter?style=flat-square&logo=github)](https://github.com/lhozdroid/opencode-openrouter/issues)

</div>

---

## Why?

I built this because I needed it. OpenCode subagents are powerful, but picking a model and effort for every task by hand gets old fast, and sending everything to one strong model wastes money on mechanical work. I wanted the main agent to analyze the task, split it into parallel pieces, and route each piece to the cheapest model and effort I trust to handle it, with a reviewer checking the output. So I gave it a list of models with my own cost ranks and let OpenCode's native subagents do the rest.

## Why OpenRouter?

- **Cheap by default**: every subtask gets the lowest-cost model and effort that can handle it from *your* list.
- **Fast by design**: independent subtasks launch in parallel through OpenCode's native `subagent` tool.
- **Reliable**: every work subtask gets its own reviewer, and higher-cost models are reserved for work that needs them.
- **Non-blocking**: the main agent stays free to chat, steer, or stop running subagents.
- **Deterministic pricing**: you assign each allowed model a cost rank from `0` to `1000`; the plugin never guesses.
- **Native OpenCode V2**: no external services, no wrappers, no model calls for routing decisions.

## How it works

```mermaid
flowchart TD
    A[Task received] --> B[Analyze task]
    B --> C{Ambiguous?}
    C -- yes --> D[Ask with question tool]
    D --> B
    C -- no --> E[Split into independent subtasks]
    E --> F[Pick lowest-cost capable model + effort]
    F --> G[Launch native subagent in parallel]
    G --> H[Workers report back]
    H --> I[Start one reviewer per work subtask]
    I --> J{Review passed?}
    J -- no --> K[Fix or rerun]
    K --> I
    J -- yes --> L[Done]
    G -.-> M[You can keep steering, or stop with route_stop]
```

## Install

Add the plugin with your allowed subagent models in `opencode.json(c)`:

```jsonc
{
  "plugins": [
    {
      "package": "github:lhozdroid/opencode-openrouter#v1.1.2",
      "options": {
        "models": [
          { "provider": "ollama-cloud", "model": "gemma4:31b", "cost": 100 },
          { "provider": "ollama-cloud", "model": "deepseek-v4-pro", "effort": "high", "cost": 400 }
        ]
      }
    }
  ]
}
```

Or with the CLI, then add the `options` block to the generated entry:

```sh
opencode plugin add github:lhozdroid/opencode-openrouter#v1.1.2
```

> `options.models` is required. Global config (`~/.config/opencode/opencode.jsonc`) makes the plugin available in every workspace.

## Configuration

| Field | Required | Type | Description |
| --- | :---: | --- | --- |
| `provider` | yes | `string` | OpenCode provider ID. |
| `model` | yes | `string` | OpenCode model ID. |
| `effort` | no | `string` | Model variant used as reasoning effort. |
| `cost` | yes | `number` | Your cost rank from `0` (cheapest) to `1000` (most expensive). |

Example with multiple effort levels:

```jsonc
{
  "models": [
    { "provider": "anthropic", "model": "claude-haiku-4-5", "effort": "low", "cost": 50 },
    { "provider": "anthropic", "model": "claude-haiku-4-5", "effort": "high", "cost": 120 },
    { "provider": "anthropic", "model": "claude-sonnet-4-5", "effort": "high", "cost": 400 }
  ]
}
```

## What the plugin adds

### Routed subagents

Each model option registers a pinned OpenCode subagent:

| Item | Format |
| --- | --- |
| Agent ID | `<provider>/<model>[:<effort>]` |
| Display name | `<provider>/<model>[:<effort>]` |
| Child session title | Task description |

Model option labels must be unique. The session picker prefixes the title with the agent ID.

### Routing behavior

A `context` hook appends mandatory routing instructions to primary agents:

1. Analyze the task and ask clarifying questions with the built-in `question` tool.
2. Split work into independent parallel subtasks and plan one reviewer per work subtask.
3. Choose the lowest-cost option that can reliably handle each subtask.
4. Launch everything with OpenCode's native `subagent` tool.
5. Stay non-blocking; use reports to start reviews and iterate.
6. Steer a running subagent by following up with its `sessionID`.
7. Let the plugin retry automatically when a routed model runs out of usage.

### Automatic fallback

When a routed subagent hits a quota, usage, rate-limit, or auth error, a `retry` hook switches the session to the next cheapest available option and retries the failed step without restarting the task. Options that fail are cooled down in memory so new work avoids them; provider-wide errors cool down every route from that provider until the cooldown expires.

### `route_stop` tool

Stop a running routed subagent by child session ID:

```json
{ "sessionID": "ses_..." }
```

The tool refuses to interrupt anything that is not a routed subagent child session.

## Development

```sh
pnpm install
pnpm typecheck
pnpm test
```

```
src/
├── domain/   # config parsing, route agents/pool, failure policy, routing prompt
├── type/     # shared model option and failure types
└── subtype/  # OpenCode adapters: agents, hooks, tools, fallback, events
```

## License

[MIT](LICENSE)
