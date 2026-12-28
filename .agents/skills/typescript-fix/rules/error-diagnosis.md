---
name: error-diagnosis
description: Strategies for diagnosing TypeScript errors
---

# Diagnosing TypeScript Errors

## Strategies

1. **Read bottom-up.** TS writes errors top-down; the root cause is usually the deepest line.
   ```
   Type '{ name: string; }' is not assignable to type 'User'.
     Types of property 'email' are incompatible.
       Type 'undefined' is not assignable to type 'string'.  <- root cause
   ```
2. **Hover types.** Check inferred type of each intermediate value.
3. **Go-to-definition** on functions to inspect overloads (`(+N overload)` in tooltips; first match wins).
4. **Break down complex types**: assign `type Step1 = ...`, `Step2 = Step1[...]` and hover each.
5. **Simplify** chains into intermediate variables until the error isolates.
6. **Add explicit annotations** to force errors at the source.
7. **Use `// @ts-expect-error`** to assert a line should fail; an "unused" error means it is actually valid.
8. **Find library types** in `node_modules/@types/<lib>` or `node_modules/<lib>/dist/*.d.ts`.

## Pattern fixes

### "Type 'X' is not assignable to type 'Y'"
Check missing properties, incompatible property types, literal vs widened mismatch.
```ts
const status = "active"; // string
setStatus(status); // error if param is "active" | "inactive"
const fixed = "active" as const; // "active"
```

### "Property 'X' does not exist on type 'Y'"
If `Y` is `unknown`, narrow first:
```ts
if (typeof data === "object" && data !== null && "name" in data) data.name;
```

### "Type 'X' cannot be used to index type 'Y'"
Constrain the key:
```ts
function getValue<T, K extends keyof T>(obj: T, key: K) { return obj[key]; }
```

### "Argument of type 'X' is not assignable to parameter of type 'Y'"
Often readonly/literal arrays:
```ts
const items = ["a", "b", "c"] as const;
(items as readonly string[]).includes(someString);
```

### Generic constraint errors
```ts
function process<T extends (...args: any[]) => any>(items: Parameters<T>) {}
```

## Massive error messages
Find the single missing/incompatible property; alias actual vs expected types to compare:
```ts
type Actual = typeof problematicValue;
type Expected = ExpectedType;
```

## When library types are wrong
1. Type assertion (`as HTMLDivElement`) — last resort.
2. Declaration merging:
```ts
declare module "some-library" {
  interface SomeType { missingProperty: string; }
}
```
3. Report upstream with a reproduction.

## Prevention
- Enable `"strict": true`.
- Replace `any` with `unknown` and narrow.
- Constrain generics (`<T extends object>`, not `<T = any>`).
