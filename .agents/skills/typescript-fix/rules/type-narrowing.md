---
name: type-narrowing
description: Narrowing types through control flow, guards, assertions, and discriminated unions
---

# Type Narrowing

## Built-in guards
- `typeof x === "string"`, `Array.isArray(x)`, `x instanceof Error`
- Truthiness: `if (name)` excludes `null | undefined | "" | 0`
- Equality: `x === y` narrows both to the common type
- `"prop" in obj` narrows unions by property presence
- Discriminated unions: a shared literal property plus `switch`/`if` narrows each branch.

## Exhaustiveness check
```ts
default: {
  const _exhaustive: never = shape;
  throw new Error(`Unhandled: ${_exhaustive}`);
}
```

## Type predicates
Return `value is Type`; TypeScript only narrows when the predicate annotation exists.
```ts
function isFish(pet: Fish | Bird): pet is Fish {
  return "swim" in pet;
}
```
- Generic null filter: `function isNotNull<T>(v: T | null | undefined): v is T { return v != null; }` (works with `.filter`).
- Property guard: `function hasProperty<T extends object, K extends string>(obj: T, key: K): obj is T & Record<K, unknown> { return key in obj; }`

For validated/branded strings:
```ts
type ValidEmail = string & { __brand: "ValidEmail" };
function isValidEmail(email: string): email is ValidEmail {
  return email.includes("@") && email.includes(".");
}
```

## Assertion functions
Throw on invalid input so subsequent code is narrowed.
```ts
function assertIsUser(value: unknown): asserts value is User {
  if (typeof value !== "object" || value === null || !("id" in value) || !("name" in value)) {
    throw new Error("Invalid user object");
  }
}
```
**Must use `function` declaration, not arrow functions**:
```ts
// Error: assertions require explicit type annotation on the call target
const assertString = (v: unknown): asserts v is string => { ... };
```

## Array filtering
```ts
const typeA = items.filter((item): item is { type: "a"; value: string } => item.type === "a");
```

## Limitations
- Narrowing via a stored boolean does not persist; call the guard inline:
```ts
const isStr = isString(value);
if (isStr) { /* value still string | number */ }
```
- Narrowing does not persist inside callbacks (e.g. `setTimeout`).
- `value.a || value.b` narrows neither; check `value.a !== undefined` explicitly.
