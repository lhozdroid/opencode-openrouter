---
name: array-index-access
description: Extracting array and tuple element types with [number] indexing
---

# Array Index Access with `[number]`

`T[number]` is a union of all element types (conceptually `T[0 | 1 | ...]`, length-agnostic).

```ts
const roles = ["user", "admin", "anonymous"] as const;
type FirstRole = typeof roles[0];      // "user"
type AnyRole = typeof roles[number];   // "user" | "admin" | "anonymous"

const tuple = ["hello", 42, true] as const;
type TupleElements = typeof tuple[number]; // "hello" | 42 | true

const arr: string[] = ["a", "b"];
type El = typeof arr[number]; // string
```

## Combined with object keys
```ts
const userAccessModel = {
  user: ["update-self", "view"],
  admin: ["create", "update-self", "update-any", "delete", "view"],
  anonymous: ["view"],
} as const;

type Role = keyof typeof userAccessModel;             // "user" | "admin" | "anonymous"
type Action = typeof userAccessModel[Role][number];   // "update-self" | "view" | "create" | "update-any" | "delete"
```

## Function parameters
```ts
type ParamsTuple = Parameters<typeof fn>;          // [string, string, number, boolean]
type ParamsUnion = Parameters<typeof fn>[number];  // string | number | boolean
```

## Pitfalls
- Without `as const` on arrays, `typeof arr[number]` widens to `string`.
- `.includes()` on a readonly literal tuple rejects wider values; cast:
```ts
(userAccessModel[role] as ReadonlyArray<Action>).includes(action);
```
