---
name: typescript-typing
description: Design and apply advanced TypeScript types: generics, conditional, mapped, template literal, infer, and utility types, plus type-level patterns. Use when writing or refactoring generic APIs, reusable type utilities, mapped/conditional/template-literal types, compile-time inference, or type tests.
---

# TypeScript Typing

Design and apply advanced TypeScript types. For diagnosing/fixing `tsc` errors, removing `any`, narrowing, type guards, and strict refactors, use `typescript-fix`.

## Generics

```typescript
function identity<T>(value: T): T {
  return value;
}

interface HasLength {
  length: number;
}
function logLength<T extends HasLength>(item: T): T {
  return item;
}
```

Merging objects: later object wins. `extends unknown` distributes over union members so none lose fields. `Required<U>` rejects optional keys in `U`, which would otherwise silently keep `T`'s value.

```typescript
type Merge<T, U> = T extends unknown
  ? U extends unknown
    ? Omit<T, keyof U> & U
    : never
  : never;

function merge<T extends object, U extends object & Required<U>>(obj1: T, obj2: U): Merge<T, U> {
  return { ...obj1, ...obj2 } as unknown as Merge<T, U>;
}

merge(new Date(), {}).getTime(); // compiles but throws: spread drops methods
```

## Conditional Types and `infer`

```typescript
type IsString<T> = T extends string ? true : false;

type InferReturnType<T> = T extends (...args: never[]) => infer R ? R : never;
type User = InferReturnType<typeof getUser>; // { id: number; name: string }

// Naked type parameter distributes over unions: string[] | number[]
type ToArray<T> = T extends any ? T[] : never;
type StrOrNumArray = ToArray<string | number>;
```

## Mapped Types

```typescript
type MakeReadonly<T> = { readonly [P in keyof T]: T[P] };
type MakePartial<T> = { [P in keyof T]?: T[P] };

// Key remapping
type Getters<T> = {
  [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K];
};

// Filter properties by value type
type PickByType<T, U> = {
  [K in keyof T as T[K] extends U ? K : never]: T[K];
};
```

## Template Literal Types

```typescript
type EventName = "click" | "focus" | "blur";
type EventHandler = `on${Capitalize<EventName>}`; // "onClick" | "onFocus" | "onBlur"

type A = Uppercase<"hi">; // "HI"
type B = Lowercase<"HI">; // "hi"
type C = Capitalize<"john">; // "John"
type D = Uncapitalize<"John">; // "john"
```

## Built-in Utility Types

- `Partial<T>`, `Required<T>`, `Readonly<T>`
- `Pick<T, K>`, `Omit<T, K>`
- `Exclude<T, U>`, `Extract<T, U>`, `NonNullable<T>`
- `Record<K, T>`, `ReturnType<F>`, `Parameters<F>`
- `Awaited<T>`, `Uppercase<S>`, `Lowercase<S>`, `Capitalize<S>`, `Uncapitalize<S>`

```typescript
type UserName = Pick<User, "name" | "email">;
type UserWithoutPassword = Omit<User, "password">;
type T1 = Exclude<"a" | "b" | "c", "a">; // "b" | "c"
type T2 = Extract<"a" | "b" | "c", "a" | "b">; // "a" | "b"
type PageInfo = Record<"home" | "about", { title: string }>;
```

## Advanced Patterns

See `references/details.md` for: typed event emitter, typed API client, deep readonly/partial, form validation, discriminated unions, `infer` helpers, nested conditions, path building, and type tests.

## Guidelines

- Prefer `interface` for object shapes; `type` for unions, intersections, and mapped/complex types.
- Let TypeScript infer simple generics; annotate public API boundaries.
- Use `const` assertions to preserve literal types.
- Document complex or non-obvious type helpers with JSDoc.
- Add compile-time type tests for reusable type utilities (see `references/details.md`).
- Avoid deeply nested conditionals and unbounded recursion; cache complex computations and bound recursion depth to keep compilation fast.
