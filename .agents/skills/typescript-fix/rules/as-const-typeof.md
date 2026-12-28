---
name: as-const-typeof
description: Deriving literal types from runtime values with as const and typeof
---

# Deriving Types from Runtime Values

`as const` makes values deeply `readonly` and preserves literal types; `typeof` lifts runtime values into the type world.

```ts
const config = { GROUP: "group", ANNOUNCEMENT: "announcement" } as const;
// { readonly GROUP: "group"; readonly ANNOUNCEMENT: "announcement" }
// Without as const: { GROUP: string; ANNOUNCEMENT: string }

type Keys = keyof typeof config;                    // "GROUP" | "ANNOUNCEMENT"
type Values = typeof config[keyof typeof config];   // "group" | "announcement"
type Subset = typeof config["GROUP"];               // "group"
```

Arrays become readonly tuples:
```ts
const routes = ["home", "about", "contact"] as const;
// readonly ["home", "about", "contact"] vs string[]
```

## Common pitfalls
- **Forgetting `as const`** widens literals to `string`/`number` and loses the union.
- **Mutating** a const-asserted object/array errors (`Cannot assign to 'timeout' because it is a read-only property`; `.push` does not exist on readonly tuples).
- Readonly array `.includes` rejects wider strings; cast `(arr as readonly string[]).includes(s)`.

## Use for
Config objects, enum alternatives, route/event definitions, API mappings — one runtime source of truth for both runtime and types.
