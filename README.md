# openrouter

OpenCode V2 plugin that routes work through cost-ranked subagents.

The main agent analyzes the task, asks clarifying questions, splits work into parallel subtasks with a reviewer per work subtask, picks the lowest-cost model/effort that fits, and launches native OpenCode subagents without blocking the conversation.

## Install

```sh
opencode plugin add openrouter
```

Or add the plugin with options in `opencode.json(c)`:

```jsonc
{
  "plugins": [
    {
      "package": "openrouter",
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

## Options

| Field | Required | Description |
| --- | --- | --- |
| `provider` | yes | OpenCode provider ID. |
| `model` | yes | OpenCode model ID. |
| `effort` | no | Model variant used as reasoning effort. |
| `cost` | yes | Cost rank from 0 (cheapest) to 1000 (most expensive), user-assigned. |

Each entry registers a subagent named `<provider>/<model>[:<effort>]`. Subagent sessions are titled `<provider>/<model>[:<effort>] - <task description>`. Use `route_stop` with a child `sessionID` to stop a running subagent.
