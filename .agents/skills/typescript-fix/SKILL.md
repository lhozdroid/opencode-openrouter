---
name: typescript-fix
description: Diagnose and fix TypeScript compiler errors, eliminate `any`, add type guards and narrowing, and refactor code to strict types. Use for TS errors, strict typing, `unknown` handling, assertion functions, function overloads, or type-safe builders and inference fixes.
---

# TypeScript Fix

Fixing and refactoring errors in existing TypeScript. For designing new advanced type-system patterns (conditional, mapped, template literal, `infer`, utility, opaque types), use the `typescript-typing` skill instead.

## Workflow

1. Run `tsc --noEmit` and capture the full error output.
2. Read errors bottom-up; isolate the root cause (widening, unsound inference, missing constraint, implicit `any`, wrong overload order).
3. Fix with the narrowest sound change; avoid new `any`.
4. Re-run `tsc --noEmit` until clean.

## Rules

- Replace every `any` with a real type, `unknown` + narrow, or a generic constraint. Validate call sites still type-check.
- Prefer `unknown` over `any` at boundaries (API responses, `JSON.parse`, callbacks).
- Constrain generics to the properties you actually use: `<T, K extends keyof T>(obj: T, key: K): T[K]`.
- Use a generic only when it appears in the argument or preserves a literal; otherwise use the concrete type.
- Assertion functions (`asserts x is T`) must use `function` declarations, not arrow functions.
- Prefer `as const` over widening to `string`/`number` when literal types are needed.
- For errors, show the minimal fix and explain the compiler rule that caused it.

## Examples

### Eliminate `any` with a constrained generic

```ts
// Before
function getProperty(obj: any, key: string): any {
  return obj[key];
}
// After
function getProperty<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}
```

### Narrow an unknown API response

```ts
interface User { id: number; name: string }

function isUser(value: unknown): value is User {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    "name" in value
  );
}

async function fetchUser(): Promise<User> {
  const res = await fetch("/api/user");
  const data: unknown = await res.json();
  if (!isUser(data)) throw new Error("Invalid user shape");
  return data;
}
```

### Useful extraction helpers

- `Parameters<typeof fn>`, `ReturnType<typeof fn>`, `Awaited<ReturnType<typeof fn>>` for wrapping functions.
- `typeof obj[keyof typeof obj]` and `typeof arr[number]` for values from `as const` objects/arrays.

## Reference

- [rules/error-diagnosis.md](rules/error-diagnosis.md) — diagnosing cryptic/generic errors
- [rules/type-narrowing.md](rules/type-narrowing.md) — typeof/instanceof/in guards, discriminated unions, predicates, assertions
- [rules/function-overloads.md](rules/function-overloads.md) — overload order, wrapping, event maps
- [rules/as-const-typeof.md](rules/as-const-typeof.md) — deriving literal types from runtime values
- [rules/array-index-access.md](rules/array-index-access.md) — `[number]` element union extraction
- [rules/deep-inference.md](rules/deep-inference.md) — preserving literals with `const` type params / `F.Narrow`
- [rules/builder-pattern.md](rules/builder-pattern.md) — type-safe chainable builders and required-step enforcement
