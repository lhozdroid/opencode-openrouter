---
name: opencode-plugin
description: Build or port OpenCode V2 plugins with @opencode/plugin (server, TUI, GUI, RPC parts). Use when writing a new plugin, migrating a V1 plugin, adding tools/hooks/transforms, or auto-starting companion processes like opencode serve.
---

# OpenCode Plugin

Docs: https://opencode.ai/docs/build/plugins/,
https://opencode.ai/docs/build/plugins/server/,
https://opencode.ai/docs/build/plugins/migrate-v1/,
https://opencode.ai/docs/plugins/,
https://opencode.ai/docs/cli/plugins/.

Written against CLI v2.4.5. V1 plugin implementations do not run in V2 — port them.

## Packages

```json
{ "dependencies": { "@opencode/plugin": "latest" } }
```

`@opencode/plugin` is the single dependency for every part (server, TUI, GUI, RPC). `@opencode-ai/plugin` and `@opencode-ai/sdk` are V1. For external HTTP clients, use `@opencode/client` (see https://opencode.ai/docs/build/client/).

## Parts

Each part is an export of the package; every part's SDK comes from `@opencode/plugin`.

```json
{
  "name": "opencode-acme-plugin",
  "version": "1.0.0",
  "type": "module",
  "exports": {
    ".": "./src/index.ts",
    "./server": "./src/server.ts",
    "./tui": "./src/tui.tsx",
    "./gui-experimental": "./gui/plugin.toml",
    "./rpc": "./src/rpc.ts"
  },
  "files": ["src", "gui"],
  "dependencies": { "@opencode/plugin": "latest" }
}
```

- **Server** (`.` or `./server`) runs in the OpenCode server with `@opencode/plugin`. It adds tools, hooks, integrations, commands, and agents. See `opencode-effect` for the Effect API.
- **TUI** (`./tui`) runs in the terminal UI with `@opencode/plugin/tui`. Docs: https://opencode.ai/docs/build/plugins/cli/.
- **GUI** (`./gui-experimental`) is a `plugin.toml` manifest plus `.js`/`.jsx`/`.ts`/`.tsx` source loaded by OpenCode Desktop. Docs: https://opencode.ai/docs/build/plugins/gui/.
- **RPC** (`./rpc`) is a typed contract the server part implements and other parts and clients call. Docs: https://opencode.ai/docs/build/plugins/rpc/.

The plugin `id` comes from its server part's `Plugin.define`. A package with a GUI part and no server part uses its package name (or local directory name). A TUI part declares its own `id`; declare the GUI `id` in `plugin.toml`.

## Load

Plugins under `.opencode/plugins/` load automatically (direct `.ts`/`.js` files and immediate package directories; `.opencode/plugin/` is also discovered for migrated V1 plugins). Global plugins live in `~/.config/opencode/plugins/`. A project-root `plugins/` folder next to `opencode.jsonc` is **not** auto-discovered.

To load published packages or plugin directories from other locations, add them to `plugins` in `opencode.json(c)`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": [
    "opencode-acme-plugin",
    "opencode-acme-plugin@1.2.0",
    "@acme/opencode-plugin",
    "./plugins/local",
    "../shared/plugin",
    "/absolute/path/plugin",
    "file:///home/me/plugins/local",
    {
      "package": "@acme/opencode-plugin",
      "options": { "agent": "reviewer", "strict": true }
    }
  ]
}
```

- One entry loads every part. The TUI loads the TUI parts of plugins its server loads; OpenCode Desktop loads GUI parts of plugins in global or active local project `opencode.json(c)` after confirmation.
- A package with only a TUI part goes in `cli.json` instead.
- A local plugin directory with a `package.json` `name` and `exports` resolves parts through them, like a published package. Without them, use root file names: `server` (else `index`), `tui`, and `rpc` with `.ts`, `.tsx`, or `.js`, and `plugin.toml` for GUI.
- Arrays merge low-to-high precedence: global config → project config → `.opencode/opencode.jsonc`.
- Enable/disable directives: `"*"` enables all, `"-id"` disables one, `"id"` or `"prefix.*"` re-enables. `plugin.use` policies can also disable plugins; the Console plugin and policy plugin cannot be disabled. See https://opencode.ai/docs/config/ for `plugins` and `plugin.use` policy details.

## Entry shape

```ts
import { Plugin } from "@opencode/plugin";

export default Plugin.define({
  id: "my-plugin",
  async setup(ctx) {
    const options = ctx.options; // plugin options object (narrow before use)
    await ctx.storage.set("loaded", true);
    // ...register hooks/tools...
  },
});
```

V2 has no `client.app.log` / `client.config.get` inside setup. The context is an OpenCode server client: use `ctx.<domain>` methods (`ctx.session`, `ctx.agent`, `ctx.plugin`, `ctx.mcp`, …), process logging, and `ctx.storage.set/get/remove/scan` for persisted state. Return a cleanup function from `setup` for timers, subprocesses, and sockets; hook/transform/tool registrations are disposed automatically.

## Server API and hooks

- Context domains: `app`, `aisdk`, `agent`, `command`, `event`, `experimental`, `integration`, `location`, `mcp`, `model`, `options`, `permission`, `plugin`, `provider`, `reference`, `rpc`, `session`, `shell`, `skill`, `storage`, `tool`, `vcs`, `websearch`, `worktree`.
- Tools: `await ctx.tool.transform((editor) => { editor.namespace(...); editor.add(...); editor.update(...); editor.remove(...); editor.get(id); editor.list(); })`. Callback is synchronous, cheap, replayable, and side-effect free. Supports `context.signal`, `freeform`, and `options.codemode` (object form since v2.4.0, replacing `options.pinned`). `registration.dispose()` unregisters; `ctx.tool.reload()` reloads.
- Hooks: `ctx.session.hook("prompt"|"context"|"compaction"|"generate"|"title"|"model.request"|"http.request"|"http.response"|"retry"|"fork"|"experimental.ws.*")`, `ctx.tool.hook("execute.before"/"execute.after")`, `ctx.shell.hook("create.before")`, `ctx.permission.hook("evaluate")`. Provider-specific hooks accept `{ providerID: "..." }` as the third argument.
- Transforms: `ctx.command.transform`, `ctx.provider.transform`, `ctx.model.transform`, `ctx.mcp.transform`, `ctx.reference.transform`, `ctx.skill.transform`, `ctx.vcs.transform`, `ctx.worktree.transform`, `ctx.websearch.transform`.
- HTTP hooks: `await ctx.session.hook("http.request", (event) => { event.request.headers.set(...) })`; `await ctx.session.hook("http.response", (event) => { event.response = new Response(event.response.body, { status: event.response.status, headers: {...} }) })`. `event.kind` is `"primary"|"compaction"|"title"|"generate"`. A `http.request` hook may set `event.response` to answer model HTTP requests directly (custom gateways, mocks, interception).
- Events: `ctx.event.subscribe({ types: [...], signal })` returns an async iterable; plugins never receive `server.connected`; unknown event types warn.
- v2.4.x additions: `ctx.session.form.{create,list,get,reply,cancel}`, `ctx.session.instructions.entry.{put,list,remove}`, tool call IDs in hooks/traces, `ctx.experimental.automation.{create,list,delete}`. `ctx.generate` is deprecated → `ctx.experimental.generate.text`.

## V1 -> V2 porting checklist

- [ ] Use `Plugin.define` and `@opencode/plugin`; keep `tsc --noEmit` clean.
- [ ] Rename `plugin` to `plugins`; replace package-and-options tuples with `{ "package": "...", "options": {...} }`.
- [ ] Replace spawned `opencode web ...` with `opencode serve --hostname <h> --port <p>` (verify flags against `/docs/cli/`).
- [ ] Drop reads of `server.*` from opencode.json (V2 ignores the key).
- [ ] Drop mDNS support (`serve` has no mDNS flags).
- [ ] Use `serve` process check + `/api/info` for liveness probes (see https://opencode.ai/docs/build/api/).
- [ ] Detached children intentionally outlive OpenCode — document it; use the cleanup return / `registration.dispose()` / `ctx.signal` instead of asserting a no-op cleanup.
- [ ] Migrate hooks: `chat.headers` -> `session.hook("model.request")` or `"http.request"`; `chat.message` -> `"prompt"`; `chat.params` -> `"context"`; `shell.env` -> `shell.hook("create.before")`; `experimental.session.compacting` -> `session.hook("compaction")`; `auth` -> `integration.transform`; `permission.ask` -> `permission.hook("evaluate")`; `tool` map -> `tool.transform`; `event` -> `event.subscribe()`; `dispose` -> cleanup returned by `setup`.
- [ ] Replace `ctx.catalog` with `ctx.provider.transform` + `ctx.model.transform`.
- [ ] Use directory paths for configured local plugins (e.g. `./plugin/local/index.ts`, not `./plugin/local.ts`); `.opencode/plugin/` and `.opencode/plugins/` are both discovered.

Full migration guide: https://opencode.ai/docs/build/plugins/migrate-v1/.

## Publish and manage

- Export `./rpc` when other plugins and clients should import your RPC contract without loading your implementation (see https://opencode.ai/docs/build/plugins/rpc/).
- Build the GUI bundle before publishing and include it through `files`.
- Use versions compatible with the targeted OpenCode release; test the installed package, not only a workspace-linked copy. Publish an update when adopting a newer API contract.
- CLI: `opencode plugin add|list|list --builtin|check|update|remove`. Version-following updates: `@latest`, ranges (`^`, `~`, `1.x`, `>=1.2.0 <2`), Git `#main`, `semver:`, `::path:`; bare names/tags pin. Local plugins and exact revisions are skipped by `check`/`update`. Version-following plugins auto-update on a 24h check (v2.4.0+).

## Related skills

`opencode-effect` (Effect API server plugins), `code-standards` (personal coding rules), `typescript-typing`, `typescript-fix`.
