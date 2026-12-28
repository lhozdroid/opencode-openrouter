---
name: function-overloads
description: Using function overloads for signatures whose return type depends on input
---

# Function Overloads

Overloads define multiple caller-visible signatures; the implementation signature is not visible to callers.

```ts
function greet(name: string): string;
function greet(firstName: string, lastName: string): string;
function greet(nameOrFirst: string, lastName?: string): string {
  return lastName ? `Hello, ${nameOrFirst} ${lastName}!` : `Hello, ${nameOrFirst}!`;
}
```

- Resolution is **top to bottom; first match wins**. Put specific overloads before general ones.
- Implementation signature must be compatible with all overloads (`x: string | number`).
- Overloads are for return types that depend on input type. If the return type is fixed, use a union or generic instead.
- For methods/classes: declare overloads on the method, implement once. Object types can declare multiple call signatures.

## Wrapping a function: mirror its overloads
```ts
export function nonNullQuerySelector<K extends keyof HTMLElementTagNameMap>(
  tag: K
): HTMLElementTagNameMap[K];
export function nonNullQuerySelector(tag: string): Element;
export function nonNullQuerySelector(tag: string): Element {
  const el = document.querySelector(tag);
  if (!el) throw new Error(`Element not found: ${tag}`);
  return el;
}
```

## Event map pattern
```ts
interface EventMap { click: MouseEvent; keydown: KeyboardEvent; submit: SubmitEvent; }
interface EventEmitter {
  on<K extends keyof EventMap>(event: K, handler: (e: EventMap[K]) => void): void;
  on(event: string, handler: (e: Event) => void): void;
}
```

## Pitfalls
- Wrong order: `(x: any)` first swallows all later overloads.
- Callers cannot pass types not covered by an overload even if the implementation accepts them.
- In implementation with overloads, the signature must handle every case; use narrowing inside.
