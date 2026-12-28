---
name: code-standards
description: Personal coding rules for all code. Use when writing, reviewing, or refactoring code. Enforces OOP, one unit per file, doc comments on every class and method, KISS/YAGNI/DRY/Occam, simplification through design patterns, and package order domain → type → subtype.
---

# Code Standards

Apply these rules to every code change.

## Structure

- Use object-oriented design.
- **One file = one unit**: one class, type, interface, or equivalent per file. Name the file after the unit.
- Organize packages in this order: `domain`, `type`, `subtype` (only when needed). Do not add other top-level groupings.

## Documentation

- Write a block comment for every class and every method describing what it does, its parameters, its return value, and the exceptions it throws. Use the language's doc-comment form (JSDoc for TypeScript, Javadoc for Java, Google-style docstrings for Python).
- Every parameter, return, and thrown exception must be named explicitly. Omit a field only when the method has none of that kind.

```ts
/**
 * Charges a customer for an order.
 *
 * @param customerId - Identifier of the customer to charge.
 * @param amount - Amount in minor currency units; must be positive.
 * @returns The created payment record.
 * @throws {PaymentError} When the gateway rejects the charge.
 * @throws {RangeError} When amount is not a positive integer.
 */
```

## Simplicity

- KISS, YAGNI, DRY, and Occam's razor: choose the simplest design that works, build only what is needed, keep one source of truth, and prefer the explanation with the fewest assumptions.
- Use design patterns to simplify repetitive or tangled logic. Do not add a pattern unless it removes code or makes the design clearer.

## Check

- One unit per file.
- Every class and method has the block comment with params, returns, and exceptions.
- No speculative code; no duplicated logic.
- Package order is `domain` → `type` → `subtype`.
- A simpler design does not exist.
