---
name: deep-inference
description: Preserving literal types deeply in generic APIs (const type params, F.Narrow, as const)
---

# Deep Type Inference

By default TS widens nested literals: `<TConfig>(config: TConfig)` infers `search: string[]`, not `["query", "page"]`.

## Options

1. **`const` type parameter (TS 5.0+) — preferred**
```ts
const makeRouter = <const TConfig extends BaseRouterConfig>(config: TConfig) => ({ config });
// TConfig narrowed like as const; supports constraints
```
2. **`F.Narrow` from `ts-toolbelt`** — automatic deep narrowing without readonly:
```ts
import { F } from "ts-toolbelt";
const makeRouter = <TConfig extends BaseRouterConfig>(config: F.Narrow<TConfig>) => ({ config });
```
Always give a constraint; unconstrained `F.Narrow<TConfig>` has no base to infer from.
3. **User-provided `as const`** — no dependency, but callers must remember and types become readonly.
4. **Custom** (simplified, may miss edge cases):
```ts
type Narrow<T> = T extends Function ? T
  : T extends [] ? []
  : T extends readonly [infer F, ...infer R] ? [Narrow<F>, ...Narrow<R>]
  : T extends object ? { [K in keyof T]: Narrow<T[K]> }
  : T;
```

## Pitfalls
- Deeply nested types can slow the compiler.
- `as const` makes tuples readonly; `.push` errors and `.includes` may need casting.
- Adding constraints improves inference reliability; test with representative complex configs.
